"""Base compartilhada do som dos Reels da Matiz.

Reúne o que trilha, efeitos, voz e mixagem usam em comum: caminhos (vindos de
variáveis de ambiente), leitura e escrita de WAV, filtros, reverb sintético,
medição de loudness (ITU-R BS.1770) e limitador de pico real.

Todo áudio interno é float32 a 48 kHz; estéreo tem formato (amostras, 2).
"""

import os
import shutil
import subprocess
from functools import lru_cache
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import signal
from scipy.ndimage import maximum_filter1d, uniform_filter1d

SR = 48_000
CACHE = Path(__file__).resolve().parent.parent / ".cache"
PASTA_VOZ = Path(os.environ.get("MKT_VOZ", CACHE / "voz"))


def ffmpeg() -> str:
    """Caminho do ffmpeg: MKT_FFMPEG, depois o cache local, depois o PATH."""
    local = CACHE / "ffmpeg"
    achado = os.environ.get("MKT_FFMPEG") or (str(local) if local.is_file() else shutil.which("ffmpeg"))
    if not achado:
        raise SystemExit("ffmpeg não encontrado: defina MKT_FFMPEG com o caminho do executável.")
    return achado


# ------------------------------------------------------------------ arquivos

def ler_wav(caminho) -> np.ndarray:
    """Lê um WAV e devolve estéreo float32 em 48 kHz."""
    audio, taxa = sf.read(str(caminho), dtype="float32", always_2d=True)
    if taxa != SR:
        audio = signal.resample_poly(audio, SR, taxa, axis=0).astype(np.float32)
    return np.repeat(audio, 2, axis=1) if audio.shape[1] == 1 else audio[:, :2]


def gravar_wav(caminho, audio: np.ndarray) -> None:
    """Grava em 24 bits, criando a pasta se preciso."""
    Path(caminho).parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(caminho), audio, SR, subtype="PCM_24")


# ------------------------------------------------------------------- básicos

def db(valor_db: float) -> float:
    """Decibéis para ganho linear."""
    return 10.0 ** (valor_db / 20.0)


def em_db(ganho: float) -> float:
    """Ganho linear para decibéis."""
    return 20.0 * float(np.log10(max(float(ganho), 1e-9)))


def estereo(mono: np.ndarray, pan: float = 0.0) -> np.ndarray:
    """Mono para estéreo com pan de potência constante (-1 esquerda, 1 direita)."""
    ang = (np.clip(pan, -1, 1) + 1) * np.pi / 4
    return np.stack([mono * np.cos(ang), mono * np.sin(ang)], axis=1).astype(np.float32) * np.float32(2**0.5)


def somar(destino: np.ndarray, trecho: np.ndarray, inicio: int, ganho: float = 1.0) -> None:
    """Soma um trecho dentro do destino, recortando o que passar das bordas."""
    a, b = max(inicio, 0), min(inicio + len(trecho), len(destino))
    if b > a:
        destino[a:b] += trecho[a - inicio:b - inicio] * np.float32(ganho)


def suavizar_pontas(x: np.ndarray, entrada: float = 0.002, saida: float = 0.01) -> np.ndarray:
    """Rampas curtas no começo e no fim, para nunca estalar."""
    x = np.array(x, dtype=np.float32)
    a, b = min(int(entrada * SR), len(x) // 2), min(int(saida * SR), len(x) // 2)
    forma = (-1,) + (1,) * (x.ndim - 1)
    if a:
        x[:a] *= np.linspace(0, 1, a, dtype=np.float32).reshape(forma)
    if b:
        x[-b:] *= np.linspace(1, 0, b, dtype=np.float32).reshape(forma)
    return x


# ------------------------------------------------------------------- filtros

@lru_cache(maxsize=512)
def _sos(tipo: str, freq, ordem: int):
    return signal.butter(ordem, freq, btype=tipo, fs=SR, output="sos")


def filtrar(x: np.ndarray, tipo: str, freq, ordem: int = 2) -> np.ndarray:
    """Butterworth causal: tipo 'lowpass', 'highpass' ou 'bandpass' (tupla)."""
    freq = tuple(float(f) for f in freq) if isinstance(freq, (tuple, list)) else float(freq)
    return signal.sosfilt(_sos(tipo, freq, ordem), x, axis=0).astype(np.float32)


def _biquad(tipo: str, freq: float, ganho_db: float, q: float):
    """Coeficientes de equalizador (fórmulas RBJ)."""
    a = 10 ** (ganho_db / 40)
    w = 2 * np.pi * freq / SR
    c, alfa = np.cos(w), np.sin(w) / (2 * q)
    if tipo == "sino":
        b_, a_ = [1 + alfa * a, -2 * c, 1 - alfa * a], [1 + alfa / a, -2 * c, 1 - alfa / a]
    else:
        s = 1 if tipo == "graves" else -1
        r = 2 * np.sqrt(a) * alfa
        b_ = [a * ((a + 1) - s * (a - 1) * c + r), s * 2 * a * ((a - 1) - s * (a + 1) * c),
              a * ((a + 1) - s * (a - 1) * c - r)]
        a_ = [(a + 1) + s * (a - 1) * c + r, -s * 2 * ((a - 1) + s * (a + 1) * c),
              (a + 1) + s * (a - 1) * c - r]
    return np.array([*b_, *a_]) / a_[0]


def equalizar(x: np.ndarray, *bandas) -> np.ndarray:
    """Aplica bandas (tipo, freq, ganho_db, q); tipo 'sino', 'graves' ou 'agudos'."""
    return signal.sosfilt(np.array([_biquad(*b) for b in bandas]), x, axis=0).astype(np.float32)


# -------------------------------------------------------------------- reverb

@lru_cache(maxsize=32)
def _resposta(duracao: float, brilho: float, semente: int) -> np.ndarray:
    """Resposta ao impulso sintética: reflexões iniciais e cauda difusa.

    O agudo morre antes do grave, como em uma sala de verdade. Canais
    independentes dão a largura estéreo.
    """
    rng = np.random.default_rng(semente)
    n = int(duracao * 1.15 * SR)
    t = np.arange(n) / SR
    ir = np.zeros((n, 2), dtype=np.float64)
    for (baixo, alto), fator in (((150, 700), 1.0), ((700, 2500), 0.8), ((2500, 9000), 0.5 * brilho)):
        ruido = signal.sosfilt(_sos("bandpass", (float(baixo), float(alto)), 2), rng.standard_normal((n, 2)), axis=0)
        ir += ruido * np.exp(-6.9 * t / (duracao * max(fator, 0.12)))[:, None]
    ir *= np.clip(t / 0.012, 0, 1)[:, None]
    for _ in range(10):
        ir[int(rng.uniform(0.006, 0.055) * SR), rng.integers(2)] += rng.choice([-1, 1]) * rng.uniform(1.5, 4)
    return (ir / np.sqrt((ir**2).sum(axis=0))).astype(np.float32)


def reverberar(x: np.ndarray, duracao: float = 1.4, brilho: float = 0.8, semente: int = 7) -> np.ndarray:
    """Só o sinal molhado do reverb, no mesmo tamanho da entrada."""
    x = x if x.ndim == 2 else np.stack([x, x], axis=1)
    return signal.oaconvolve(x, _resposta(duracao, brilho, semente), axes=0)[: len(x)].astype(np.float32)


# ------------------------------------------------------------------ dinâmica

def envoltoria(x: np.ndarray, janela: float = 0.02) -> np.ndarray:
    """RMS móvel centrado (já olha à frente meia janela)."""
    p = (x**2).mean(axis=1) if x.ndim == 2 else x**2
    return np.sqrt(np.maximum(uniform_filter1d(p.astype(np.float64), max(int(janela * SR), 1)), 1e-14))


def comprimir(x: np.ndarray, limiar_db: float, razao: float, joelho: float = 6.0, janela: float = 0.025) -> np.ndarray:
    """Compressor suave, de joelho macio, sem atraso."""
    nivel = 20 * np.log10(envoltoria(x, janela))
    acima = nivel - limiar_db
    reducao = np.where(acima <= -joelho / 2, 0,
                       np.where(acima >= joelho / 2, acima, (acima + joelho / 2) ** 2 / (2 * joelho)))
    ganho = 10 ** (uniform_filter1d(reducao * (1 / razao - 1), int(0.03 * SR)) / 20)
    return (x * (ganho[:, None] if x.ndim == 2 else ganho)).astype(np.float32)


# ------------------------------------------------------- loudness (BS.1770-4)

_K1 = np.array([[1.53512485958697, -2.69169618940638, 1.19839281085285, 1.0, -1.69065929318241, 0.73248077421585]])
_K2 = np.array([[1.0, -2.0, 1.0, 1.0, -1.99004745483398, 0.99007225036621]])


def loudness(x: np.ndarray) -> float:
    """LUFS integrado com os portões de -70 LUFS e -10 LU."""
    x = x if x.ndim == 2 else np.stack([x, x], axis=1)
    y = signal.sosfilt(np.vstack([_K1, _K2]), x.astype(np.float64), axis=0)
    bloco, passo = int(0.4 * SR), int(0.1 * SR)
    if len(y) < bloco:
        y = np.pad(y, ((0, bloco - len(y)), (0, 0)))
    soma = np.concatenate([[0.0], np.cumsum((y**2).sum(axis=1))])
    ini = np.arange(0, len(y) - bloco + 1, passo)
    z = (soma[ini + bloco] - soma[ini]) / bloco
    z = z[z > 10 ** ((-70 + 0.691) / 10)]
    if not len(z):
        return -120.0
    z = z[z > z.mean() / 10]
    return float(-0.691 + 10 * np.log10(z.mean()))


def pico_real(x: np.ndarray) -> float:
    """Pico real (dBTP) com sobreamostragem de 4x."""
    return em_db(np.abs(signal.resample_poly(x, 4, 1, axis=0)).max())


def limitar(x: np.ndarray, teto_db: float = -1.2) -> np.ndarray:
    """Limitador de pico real com antecipação de 4 ms e soltura de 90 ms."""
    teto = db(teto_db)
    pico = np.abs(signal.resample_poly(x, 4, 1, axis=0)).max(axis=1)[: len(x) * 4].reshape(-1, 4).max(axis=1)
    if pico.max() <= teto:
        return x.astype(np.float32)
    antecipa = int(0.004 * SR)
    reducao = -20 * np.log10(np.minimum(1.0, teto / np.maximum(pico, 1e-9)))
    reducao = maximum_filter1d(reducao, 2 * antecipa + 1)
    # A soltura é calculada a cada 16 amostras: inaudível e muito mais rápida.
    passo = 16
    curta = np.maximum.reduceat(reducao, np.arange(0, len(reducao), passo))
    queda, atual, solta = np.exp(-passo / (0.09 * SR)), 0.0, np.empty_like(curta)
    for i, r in enumerate(curta):
        atual = r if r > atual else r + (atual - r) * queda
        solta[i] = atual
    cheia = np.maximum(np.repeat(solta, passo)[: len(reducao)], reducao)
    ganho = 10 ** (-uniform_filter1d(cheia, antecipa) / 20)
    y = x * ganho[:, None]
    sobra = pico_real(y) - teto_db
    return (y * db(-sobra) if sobra > 0 else y).astype(np.float32)


def medir_ffmpeg(caminho) -> dict:
    """LUFS integrado, faixa e pico real medidos pelo ebur128 do ffmpeg."""
    saida = subprocess.run([ffmpeg(), "-hide_banner", "-nostats", "-i", str(caminho), "-af",
                            "ebur128=peak=true:framelog=quiet", "-f", "null", "-"],
                           capture_output=True, text=True).stderr
    resumo = saida[saida.rfind("Summary:"):]
    achar = lambda rotulo: float(resumo.split(rotulo)[1].split()[0])
    return {"lufs": achar("I:"), "lra": achar("LRA:"), "dbtp": achar("Peak:")}
