"""Narração em português do Brasil com o Kokoro (vozes sintéticas, uso livre).

Uso:
  python voz.py falas.json pasta_saida/ [--conferir]

falas.json: [{"id": "l1", "texto": "O CRM da sua equipe.", "voz": "pf_dora",
              "velocidade": 1.0, "fala": "grafia fonética opcional"}]
Sai um WAV por linha (mono, 48 kHz, -16 LUFS) e um JSON por linha (`<id>.json`) com a
duração e o começo e o fim de cada palavra do `texto`, para a legenda.

Siglas e estrangeirismos vêm de pronuncia.json; reais, horas, porcentagens e
números são escritos por extenso aqui. `fala` ignora essas trocas. Um valor
entre barras em pronuncia.json ("/lˈidʒi/") é lido como fonemas.
`--conferir` transcreve o resultado com faster-whisper (modelo em MKT_ASR).
"""

import argparse
import json
import os
import re
import sys
from difflib import SequenceMatcher
from pathlib import Path

import numpy as np
from scipy import signal
from scipy.ndimage import uniform_filter1d

from comum import CACHE, PASTA_VOZ, SR, comprimir, db, envoltoria, equalizar, filtrar, gravar_wav, ler_wav, limitar, loudness

VOZES = ("pf_dora", "pm_alex", "pm_santa")
LUFS_VOZ = -16.0
SAIDA_DURACAO = "/encoder/Clip_output_0"        # quadros por fonema, dentro do modelo
PRONUNCIA = json.loads((Path(__file__).parent / "pronuncia.json").read_text(encoding="utf-8"))

UNIDADES = ("zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis "
            "dezessete dezoito dezenove").split()
DEZENAS = "_ _ vinte trinta quarenta cinquenta sessenta setenta oitenta noventa".split()
CENTENAS = "_ cento duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos".split()


# ------------------------------------------------------------ texto por extenso

def _feminino(texto: str) -> str:
    return re.sub(r"\bum\b", "uma", re.sub(r"\bdois\b", "duas", texto))


def por_extenso(n: int) -> str:
    """Número inteiro por extenso, até 999 milhões."""
    if n < 20:
        return UNIDADES[n]
    if n < 100:
        return DEZENAS[n // 10] + (f" e {UNIDADES[n % 10]}" if n % 10 else "")
    if n == 100:
        return "cem"
    if n < 1000:
        return CENTENAS[n // 100] + (f" e {por_extenso(n % 100)}" if n % 100 else "")
    base, nome = (1_000_000, "milhão" if n < 2_000_000 else "milhões") if n >= 1_000_000 else (1000, "mil")
    cabeca = nome if base == 1000 and n < 2000 else f"{por_extenso(n // base)} {nome}"
    resto = n % base
    if not resto:
        return cabeca
    liga = " e " if resto < 100 or (resto < 1000 and resto % 100 == 0) else " "
    return cabeca + liga + por_extenso(resto)


def _inteiro(texto: str) -> int:
    return int(texto.replace(".", ""))


def _reais(m) -> str:
    reais, centavos, escala = _inteiro(m["reais"]), int((m["cent"] or "0").ljust(2, "0")), m["escala"]
    if escala:
        quebra = f" vírgula {por_extenso(int(m['cent']))}" if m["cent"] else ""
        return f"{por_extenso(reais)}{quebra} {escala}" + (" de reais" if escala != "mil" else " reais")
    partes = []
    if reais or not centavos:
        de = " de" if reais >= 1_000_000 and reais % 1_000_000 == 0 else ""
        partes.append(f"{por_extenso(reais)}{de} {'real' if reais == 1 else 'reais'}")
    if centavos:
        partes.append(f"{por_extenso(centavos)} {'centavo' if centavos == 1 else 'centavos'}")
    return " e ".join(partes)


def _horas(m) -> str:
    h, minutos = int(m["h"]), int(m["min"] or 0)
    texto = _feminino(por_extenso(h))
    if not minutos:
        return f"{texto} {'hora' if h == 1 else 'horas'}"
    return f"{texto} e " + ("meia" if minutos == 30 and 0 < h <= 12 else por_extenso(minutos))


def _decimais(texto: str) -> str:
    """Casas decimais: '5' cinco, '05' zero cinco."""
    return "zero " * (len(texto) - len(texto.lstrip("0"))) + (por_extenso(int(texto)) if int(texto) else "")


def _porcento(m) -> str:
    return por_extenso(_inteiro(m["pct"])) + (f" vírgula {_decimais(m['pdec'])}" if m["pdec"] else "") + " por cento"


def _numero(m) -> str:
    return por_extenso(_inteiro(m["num"])) + (f" vírgula {_decimais(m['dec'])}" if m["dec"] else "")


_TERMOS = "|".join(re.escape(k) for k in sorted(PRONUNCIA, key=len, reverse=True))
_MINUSCULAS = {k.lower(): v for k, v in PRONUNCIA.items()}
_TROCAS = re.compile(
    r"(?P<real>R\$\s?(?P<reais>\d{1,3}(?:\.\d{3})+|\d+)(?:,(?P<cent>\d{1,2}))?(?:\s(?P<escala>mil|milhão|milhões)\b)?)"
    r"|(?P<hora>\b(?P<h>[01]?\d|2[0-3])(?:h(?P<min>[0-5]\d)?|:(?P<min2>[0-5]\d))\b)"
    r"|(?P<porc>(?P<pct>\d+)(?:,(?P<pdec>\d+))?%)"
    rf"|(?P<termo>(?<![\w-])(?:{_TERMOS})(?![\w-]))"
    r"|(?P<n>(?<![\w,.])(?P<num>\d{1,3}(?:\.\d{3})+|\d+)(?:,(?P<dec>\d+))?(?!\w))", re.IGNORECASE)


def _trocar(m) -> str:
    if m["real"]:
        return _reais(m)
    if m["hora"]:
        return _horas({"h": m["h"], "min": m["min"] or m["min2"]})
    if m["porc"]:
        return _porcento(m)
    return _MINUSCULAS[m["termo"].lower()] if m["termo"] else _numero(m)


def segmentar(texto: str) -> list:
    """Divide em (palavra da legenda, como se fala), mantendo a pontuação nas duas."""
    texto = re.sub(r"\s+[—–-]\s+", ", ", texto.strip())
    pares, fim = [], 0
    falar = lambda p: re.sub(r"/(?=mês|ano|dia|hora|semana|pessoa|usuário)", " por ", p)
    for m in _TROCAS.finditer(texto):
        pares += [[p, falar(p)] for p in re.findall(r"\s+|\S+", texto[fim:m.start()])]
        falado = _trocar(m)
        # "2 propostas" se lê "duas propostas"; os masculinos em -a ficam de fora.
        if m["n"] and re.match(r"\s+(?!dias?\b|\w+(?:e|o)mas?\b|mapas?\b)\w+as?\b", texto[m.end():]):
            falado = _feminino(falado).replace("entos", "entas")
        pares.append([m[0], falado])
        fim = m.end()
    pares += [[p, falar(p)] for p in re.findall(r"\s+|\S+", texto[fim:])]
    juntos, novo = [], True
    for visto, falado in pares:                 # cola '(', aspas e pontuação na palavra vizinha
        if visto.isspace():
            novo = True
        elif novo:
            juntos.append([visto, falado])
            novo = False
        else:
            juntos[-1] = [juntos[-1][0] + visto, juntos[-1][1] + falado]
    return [(v, f) for v, f in juntos if re.search(r"\w", v)]


def _parear(texto: str, fala: str) -> list:
    """Com `fala` escrita à mão, descobre qual trecho falado cabe a cada palavra."""
    vistas, faladas = texto.split(), fala.split()
    limpa = lambda ps: [re.sub(r"\W", "", p).lower() for p in ps]
    pares = []
    for _, a1, a2, b1, b2 in SequenceMatcher(None, limpa(vistas), limpa(faladas), autojunk=False).get_opcodes():
        if a2 - a1 == b2 - b1:
            pares += list(zip(vistas[a1:a2], faladas[b1:b2]))
        elif a2 > a1:
            pares.append((" ".join(vistas[a1:a2]), " ".join(faladas[b1:b2])))
        elif pares:
            pares[-1] = (pares[-1][0], " ".join([pares[-1][1], *faladas[b1:b2]]))
    return pares


# ------------------------------------------------------------------- síntese

class Narrador:
    """Carrega o Kokoro uma vez e narra quantas linhas forem precisas."""

    def __init__(self, pasta: Path = PASTA_VOZ):
        from kokoro_onnx import Kokoro
        original = pasta / "kokoro.onnx"
        if not original.is_file():
            raise SystemExit(f"modelo não encontrado em {original}: defina MKT_VOZ com a pasta de kokoro.onnx e voices.bin")
        self.kokoro = Kokoro(str(self._com_duracoes(original)), str(pasta / "voices.bin"))

    @staticmethod
    def _com_duracoes(original: Path) -> Path:
        """Cria, uma única vez, uma cópia do modelo que também devolve as durações."""
        copia = original.with_name("kokoro-duracoes.onnx")
        if not copia.is_file():
            import onnx
            modelo = onnx.load(str(original))
            quadros = onnx.helper.make_node("Squeeze", [SAIDA_DURACAO], ["duration_f"])
            inteiro = onnx.helper.make_node("Cast", ["duration_f"], ["duration"], to=onnx.TensorProto.INT64)
            modelo.graph.node.extend([quadros, inteiro])
            modelo.graph.output.append(onnx.helper.make_tensor_value_info("duration", onnx.TensorProto.INT64, None))
            provisoria = copia.with_name(f"{copia.name}.{os.getpid()}")
            onnx.save(modelo, str(provisoria))
            provisoria.replace(copia)
        return copia

    def _fonemas(self, pares: list) -> tuple:
        """Fonemas da frase inteira e quantos grupos pertencem a cada palavra."""
        fonemizar = lambda t: self.kokoro.tokenizer.phonemize(t, "pt-br").split()
        ipa = lambda f: re.search(r"/([^/]+)/", f)
        faladas = [ipa(f)[0].strip("/") if ipa(f) else f for _, f in pares]
        grupos = fonemizar(" ".join(faladas))
        contagens = [len(f.split()) for f in faladas]
        if sum(contagens) != len(grupos) or any(ipa(f) for _, f in pares):
            # O fonemizador uniu ou separou palavras: refaz uma a uma.
            blocos = []
            for _, f in pares:
                m = ipa(f)
                blocos.append((f[:m.start()] + m[1] + f[m.end():]).split() if m else fonemizar(f))
            contagens, grupos = [len(b) for b in blocos], [g for b in blocos for g in b]
        return " ".join(grupos), contagens

    def narrar(self, texto: str, voz: str = "pf_dora", velocidade: float = 1.0, fala: str | None = None) -> tuple:
        """Devolve (mono 48 kHz tratado, [{p, ini, fim}])."""
        if voz not in VOZES:
            raise ValueError(f"voz desconhecida: {voz}. Opções: {', '.join(VOZES)}")
        pares = _parear(texto, fala) if fala else segmentar(texto)
        fonemas, contagens = self._fonemas(pares)
        bruto, taxa, tempos = self.kokoro.create_timed(fonemas, voz, velocidade, "pt-br", is_phonemes=True)
        audio, inicio = _aparar(signal.resample_poly(bruto, SR, taxa).astype(np.float32))
        return tratar(audio), _tempos_das_palavras(pares, contagens, tempos, inicio, len(audio) / SR)


def _tempos_das_palavras(pares, contagens, tempos, inicio, dur) -> list:
    """Agrupa os fonemas cronometrados em palavras da legenda."""
    grupos, aberto = [], None
    for f in tempos:
        if f.phoneme == " ":
            aberto = None
        elif f.phoneme in ".,!?;:…\"“”()—":       # pontuação é pausa, não palavra
            continue
        elif aberto is None:
            aberto = [f.start, f.end]
            grupos.append(aberto)
        else:
            aberto[1] = f.end
    palavras, i = [], 0
    limite = lambda v: round(float(min(max(v - inicio, 0), dur)), 3)
    for (visto, _), n in zip(pares, contagens):
        trecho = grupos[i:i + n]
        i += n
        if trecho:
            palavras.append({"texto": visto, "ini": limite(trecho[0][0]), "fim": limite(trecho[-1][1])})
    return palavras


def _aparar(x: np.ndarray) -> tuple:
    """Corta o silêncio das pontas; devolve o áudio e quantos segundos saíram do começo."""
    env = envoltoria(x, 0.01)
    fala = np.flatnonzero(env > env.max() * db(-42))
    a, b = max(fala[0] - int(0.03 * SR), 0), min(fala[-1] + int(0.09 * SR), len(x))
    return x[a:b], a / SR


def tratar(x: np.ndarray) -> np.ndarray:
    """Graves limpos, presença, de-esser, compressão leve e nível de -16 LUFS."""
    x = filtrar(x, "highpass", 75)
    x = equalizar(x, ("sino", 280, -2.0, 0.9), ("sino", 3200, 1.8, 0.8), ("agudos", 8500, 2.0, 0.7))
    sibilo = signal.sosfiltfilt(signal.butter(2, (5200, 10_500), "bandpass", fs=SR, output="sos"), x).astype(np.float32)
    excesso = 20 * np.log10(envoltoria(sibilo, 0.008) / envoltoria(x, 0.25)) + 9
    corte = uniform_filter1d(np.clip(excesso, 0, 12) * 0.6, int(0.006 * SR))
    x = x - sibilo * (1 - 10 ** (-corte / 20)).astype(np.float32)
    x = x * db(-20 - loudness(x))
    x = comprimir(x, -22, 2.3, 8, 0.02)
    n = int(0.012 * SR)
    x[:n] *= np.linspace(0, 1, n)
    x[-n:] *= np.linspace(1, 0, n)
    return limitar((x * db(LUFS_VOZ - loudness(x)))[:, None], -2.0)[:, 0]


# ----------------------------------------------------------------- conferência

def transcrever(arquivos: list) -> list:
    """Transcrição local, só para conferir a pronúncia."""
    from faster_whisper import WhisperModel
    modelo = WhisperModel(os.environ.get("MKT_ASR", str(CACHE / "asr")), device="cpu", compute_type="int8", cpu_threads=4)
    ouvir = lambda a: signal.resample_poly(ler_wav(a).mean(axis=1), 1, 3).astype(np.float32)    # 16 kHz
    return [" ".join(s.text.strip() for s in modelo.transcribe(ouvir(a), language="pt", beam_size=5)[0]) for a in arquivos]


def main() -> None:
    p = argparse.ArgumentParser(description="Narra as falas de um Reel.")
    p.add_argument("falas")
    p.add_argument("saida")
    p.add_argument("--conferir", action="store_true", help="transcreve e mostra lado a lado")
    a = p.parse_args()
    linhas = json.loads(Path(a.falas).read_text(encoding="utf-8"))
    pasta, narrador, saida = Path(a.saida), Narrador(), []
    for linha in linhas:
        voz, velocidade = linha.get("voz", "pf_dora"), float(linha.get("velocidade", 1.0))
        audio, palavras = narrador.narrar(linha["texto"], voz, velocidade, linha.get("fala"))
        arquivo = pasta / f"{linha['id']}.wav"
        gravar_wav(arquivo, audio)
        saida.append({"id": linha["id"], "arquivo": arquivo.name, "dur": round(len(audio) / SR, 3), "voz": voz,
                      "velocidade": velocidade, "texto": linha["texto"], "palavras": palavras})
        # Um JSON por fala: vídeos exportados em paralelo dividem a pasta sem se sobrescrever.
        (pasta / f"{linha['id']}.json").write_text(json.dumps(saida[-1], ensure_ascii=False), encoding="utf-8")
        print(f"{arquivo}: {len(audio) / SR:.2f} s, {len(palavras)} palavras")
    if a.conferir:
        for s, ouvido in zip(saida, transcrever([pasta / s["arquivo"] for s in saida])):
            print(f"[{s['id']}] texto : {s['texto']}\n{' ' * (len(s['id']) + 3)}ouvido: {ouvido}")


if __name__ == "__main__":
    sys.exit(main())
