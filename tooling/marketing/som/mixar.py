"""Mixagem final de um Reel da Matiz: trilha, efeitos e voz em um só WAV.

Uso: python mixar.py projeto.json saida.wav [--batidas batidas.json]

projeto.json (caminhos de voz relativos ao próprio projeto.json):
{
  "dur": 30,
  "trilha": {"estilo": "lofi_manha", "bpm": 78, "semente": 1, "volume": 0.8,
             "tom": "F", "secoes": [{"ate": 6, "energia": 0.3}, ...]},   ou null
  "efeitos": [{"nome": "clique", "t": 3.2, "vol": 0.8, "pan": 0.2,
               "semente": 1, "ancora": "pico"}],
  "voz": [{"t": 0.4, "arquivo": "voz/l1.wav", "vol": 1.0}]
}
Com "ancora": "pico", `t` é o instante mais forte do efeito, não o começo.
A saída tem exatamente `dur` segundos, -14 LUFS e pico real até -1 dBTP.
"""

import argparse
import json
import sys
from pathlib import Path

import numpy as np
from scipy.ndimage import maximum_filter1d, uniform_filter1d

import efeitos
import trilha
from comum import (SR, comprimir, db, envoltoria, equalizar, estereo, gravar_wav, ler_wav, limitar, loudness,
                   pico_real, somar)

ALVO_LUFS = -14.0
TETO_DBTP = -1.3            # folga para o AAC do vídeo; o projeto pode pedir outro em "teto"
ABAIXA_DB = 9.0             # quanto a trilha recua sob a voz
GANHO_MAXIMO_DB = 14.0


def presenca_da_voz(voz: np.ndarray) -> np.ndarray:
    """Curva de 0 a 1 que diz onde há fala, ligando as pausas curtas."""
    passo = SR // 200
    ativa = (envoltoria(voz, 0.05)[::passo] > db(-42)).astype(np.float32)
    ativa = maximum_filter1d(ativa, int(0.7 * 200))             # segura 0,35 s para cada lado
    curva = uniform_filter1d(ativa, int(0.4 * 200))
    return np.interp(np.arange(len(voz)), np.arange(len(curva)) * passo, curva).astype(np.float32)


def abaixar_sob_voz(musica: np.ndarray, presenca: np.ndarray) -> np.ndarray:
    """Recuo geral e, na faixa das consoantes, um recuo a mais."""
    aberta = equalizar(musica, ("sino", 1800, -4.0, 0.6))
    p = presenca[:, None]
    return (musica * (1 - p) + aberta * p) * 10 ** (-ABAIXA_DB * p / 20)


def mixar(projeto: dict, pasta: Path = Path(".")) -> tuple:
    """Devolve (áudio, informações da trilha ou None, medidas)."""
    dur = float(projeto["dur"])
    n = int(round(dur * SR))
    voz, sons = (np.zeros((n, 2), dtype=np.float32) for _ in range(2))
    for fala in projeto.get("voz") or []:
        arquivo = Path(fala["arquivo"])
        som = ler_wav(arquivo if arquivo.is_absolute() else pasta / arquivo)
        _avisar_corte("voz " + str(arquivo), fala["t"], som, dur)
        somar(voz, som, int(fala["t"] * SR), fala.get("vol", 1.0))
    for e in projeto.get("efeitos") or []:
        som = efeitos.gerar(e["nome"], e.get("semente", 1))
        t = e["t"] - (efeitos.pico(som) if e.get("ancora") == "pico" else 0)
        if e.get("pan"):
            som = estereo(som.mean(axis=1), e["pan"])
        somar(sons, som, int(t * SR), e.get("vol", 1.0))

    musica, info = np.zeros((n, 2), dtype=np.float32), None
    cfg = projeto.get("trilha")
    if cfg:
        gerada, info = trilha.gerar(cfg["estilo"], dur, cfg.get("bpm"), cfg.get("semente", 1), cfg.get("tom"), cfg.get("secoes"))
        somar(musica, gerada, 0, cfg.get("volume", 1.0))
    if np.any(voz):
        musica = abaixar_sob_voz(musica, presenca_da_voz(voz))

    mix = musica + sons + voz
    if not np.any(mix):
        return mix, info, {"lufs": -120.0, "dbtp": -120.0}
    mix[-int(0.03 * SR):] *= np.linspace(1, 0, int(0.03 * SR), dtype=np.float32)[:, None]
    return (*_finalizar(mix, info, projeto.get("teto", TETO_DBTP)),)


def _finalizar(mix: np.ndarray, info, teto: float) -> tuple:
    """Cola leve, ganho até o alvo e limitador, repetidos até convergir."""
    mix = mix * db(min(-18 - loudness(mix), GANHO_MAXIMO_DB))
    mix = comprimir(mix, -16, 1.6, 8, 0.04)
    ganho = min(ALVO_LUFS - loudness(mix), GANHO_MAXIMO_DB)
    for _ in range(4):
        saida = limitar(mix * db(ganho), teto)
        falta = ALVO_LUFS - loudness(saida)
        if abs(falta) < 0.1 or ganho >= GANHO_MAXIMO_DB:
            break
        ganho = min(ganho + falta, GANHO_MAXIMO_DB)
    medidas = {"lufs": round(loudness(saida), 2), "dbtp": round(pico_real(saida), 2), "ganho_db": round(ganho, 1)}
    return saida, info, medidas


def _avisar_corte(nome: str, t: float, som: np.ndarray, dur: float) -> None:
    if t + len(som) / SR > dur + 0.02:
        print(f"aviso: {nome} termina em {t + len(som) / SR:.2f} s e foi cortada em {dur:g} s", file=sys.stderr)


def main() -> None:
    p = argparse.ArgumentParser(description="Mixa trilha, efeitos e voz de um Reel.")
    p.add_argument("projeto")
    p.add_argument("saida")
    p.add_argument("--batidas", help="grava as batidas da trilha em JSON")
    a = p.parse_args()
    caminho = Path(a.projeto)
    audio, info, medidas = mixar(json.loads(caminho.read_text(encoding="utf-8")), caminho.resolve().parent)
    gravar_wav(a.saida, audio)
    if a.batidas and info:
        Path(a.batidas).write_text(json.dumps(info, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{a.saida}: {len(audio) / SR:.3f} s, {medidas['lufs']} LUFS, {medidas['dbtp']} dBTP")


if __name__ == "__main__":
    main()
