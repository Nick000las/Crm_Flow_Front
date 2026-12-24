"""Narração em português do Brasil com o Piper: vozes treinadas com falantes brasileiros, em CC0.

Uso:
  python voz.py falas.json pasta_saida/ [--conferir]

falas.json: [{"id": "l1", "texto": "O CRM da sua equipe.", "voz": "faber",
              "velocidade": 1.0, "fala": "grafia fonética opcional"}]
Sai um WAV por linha (mono, 48 kHz, -16 LUFS) e um JSON por linha (`<id>.json`) com a
duração e o começo e o fim de cada palavra do `texto`, para a legenda.

Siglas e estrangeirismos vêm de pronuncia.json; reais, horas, porcentagens e
números são escritos por extenso aqui. `fala` ignora essas trocas. Um valor
entre barras em pronuncia.json ("/lˈidʒi/") é lido como fonemas.
Com o faster-whisper (modelo em MKT_ASR), cada fala é gravada várias vezes e fica a que se
entende melhor; `--conferir` mostra o que ele ouviu.
"""

import argparse
import json
import os
import re
import sys
from difflib import SequenceMatcher
from functools import cache
from pathlib import Path

import numpy as np
from scipy import signal
from scipy.ndimage import uniform_filter1d

from comum import CACHE, PASTA_VOZ, SR, comprimir, db, envoltoria, equalizar, filtrar, gravar_wav, ler_wav, limitar, loudness

# Vozes e o ritmo próprio de cada uma: com ele, `velocidade` 1,0 soa igual em todas.
VOZES = {"faber": 0.96, "cadu": 1.12}
VOZ_PADRAO = "faber"
PAUSA_ENTRE_FRASES = 0.28
TOMADAS = 6
LUFS_VOZ = -16.0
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
    """Carrega cada voz brasileira do Piper uma vez e narra quantas linhas forem precisas."""

    def __init__(self, pasta: Path = PASTA_VOZ):
        self.pasta, self.vozes = pasta, {}

    def _voz(self, nome: str):
        from piper_tts import PiperVoice
        if nome not in VOZES:
            raise ValueError(f"voz desconhecida: {nome}. Opções: {', '.join(VOZES)}")
        if nome not in self.vozes:
            modelo = self.pasta / f"pt_BR-{nome}-medium.onnx"
            if not modelo.is_file():
                raise SystemExit(f"modelo não encontrado em {modelo}: veja o preparo em som/LEIAME.md")
            self.vozes[nome] = PiperVoice.load(modelo, include_alignments=True)
        return self.vozes[nome]

    def narrar(self, texto: str, voz: str = VOZ_PADRAO, velocidade: float = 1.0, fala: str | None = None) -> tuple:
        """Devolve (mono 48 kHz tratado, [{texto, ini, fim}])."""
        from piper_tts import SynthesisConfig
        piper = self._voz(voz)
        pares = _parear(texto, fala) if fala else segmentar(texto)
        falado = [re.sub(r"/([^/]+)/", r"[[ \1 ]]", f) for _, f in pares]
        ajuste = SynthesisConfig(length_scale=1 / (velocidade * VOZES[voz]))
        taxa, partes, tempos, t = piper.config.sample_rate, [], [], 0.0
        for frase in piper.synthesize(" ".join(falado), ajuste, include_alignments=True):
            if partes:
                pausa = np.zeros(int(PAUSA_ENTRE_FRASES * taxa), dtype=np.float32)
                partes.append(pausa)
                t += len(pausa) / taxa
            inicio_da_frase = t
            for a in frase.phoneme_alignments:
                dur = a.num_samples / taxa
                tempos.append((a.phoneme, t, t + dur))
                t += dur
            partes.append(frase.audio_float_array.astype(np.float32))
            t = inicio_da_frase + len(partes[-1]) / taxa
        audio, inicio = _aparar(signal.resample_poly(np.concatenate(partes), SR, taxa).astype(np.float32))
        soltos = ["".join(p for f in piper.phonemize(f) for p in f) for f in falado]
        return tratar(audio), _tempos_das_palavras(pares, soltos, tempos, inicio, len(audio) / SR)


def _tempos_das_palavras(pares, soltos, tempos, inicio, dur) -> list:
    """Acha o trecho de cada palavra casando os fonemas dela, dita sozinha, com os da frase falada."""
    som = lambda p: len(p) == 1 and p not in " .,!?;:…^$_\"“”()—-ˈˌː"
    ditos = [(p, a, b) for p, a, b in tempos if som(p)]
    dono = [(p, i) for i, solto in enumerate(soltos) for p in solto if som(p)]
    trechos = [None] * len(pares)

    def marcar(i, a, b):
        antes = trechos[i]
        trechos[i] = (min(antes[0], a), max(antes[1], b)) if antes else (a, b)

    casar = SequenceMatcher(None, [p for p, _ in dono], [p for p, _, _ in ditos], autojunk=False)
    for _, a1, a2, b1, b2 in casar.get_opcodes():
        for k in range(b1, b2):                 # fonema que mudou na frase: reparte em proporção
            if a2 > a1:
                marcar(dono[a1 + (k - b1) * (a2 - a1) // (b2 - b1)][1], *ditos[k][1:])
    limite = lambda v: round(float(min(max(v - inicio, 0), dur)), 3)
    palavras, fim = [], 0.0
    for (visto, _), trecho in zip(pares, trechos):
        ini, fim = (limite(trecho[0]), limite(trecho[1])) if trecho else (fim, fim)
        palavras.append({"texto": visto, "ini": ini, "fim": fim})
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

ASR = Path(os.environ.get("MKT_ASR", str(CACHE / "asr")))


@cache
def _ouvinte():
    from faster_whisper import WhisperModel
    return WhisperModel(str(ASR), device="cpu", compute_type="int8", cpu_threads=3)


def ouvir(audio: np.ndarray) -> tuple:
    """Transcrição local de um áudio mono a 48 kHz e a confiança média de quem ouviu."""
    trechos = list(_ouvinte().transcribe(signal.resample_poly(audio, 1, 3).astype(np.float32), language="pt", beam_size=2)[0])
    confianca = float(np.mean([s.avg_logprob for s in trechos])) if trechos else -9.0
    return " ".join(s.text.strip() for s in trechos), confianca


def transcrever(arquivos: list) -> list:
    """Transcrição local, só para conferir a pronúncia."""
    return [ouvir(ler_wav(a).mean(axis=1))[0] for a in arquivos]


def melhor_tomada(narrador: "Narrador", *fala) -> tuple:
    """A voz varia a cada leitura: grava várias e fica com a que se entende melhor."""
    palavras = lambda t: re.sub(r"\W+", " ", t.lower()).split()
    esperado = palavras(fala[0])
    melhor = None
    for i in range(TOMADAS):
        tomada = narrador.narrar(*fala)
        ouvido, confianca = ouvir(tomada[0])
        iguais = sum(b.size for b in SequenceMatcher(None, esperado, palavras(ouvido), autojunk=False).get_matching_blocks())
        nota = (iguais - max(len(esperado), len(palavras(ouvido))), confianca)
        if melhor is None or nota > melhor[0]:
            melhor = (nota, tomada)
        if i >= 2 and melhor[0][0] == 0:         # três leituras e uma sem erro: basta
            break
    return melhor[1]


def main() -> None:
    p = argparse.ArgumentParser(description="Narra as falas de um Reel.")
    p.add_argument("falas")
    p.add_argument("saida")
    p.add_argument("--conferir", action="store_true", help="transcreve e mostra lado a lado")
    a = p.parse_args()
    linhas = json.loads(Path(a.falas).read_text(encoding="utf-8"))
    pasta, narrador, saida = Path(a.saida), Narrador(), []
    for linha in linhas:
        voz, velocidade = linha.get("voz", VOZ_PADRAO), float(linha.get("velocidade", 1.0))
        fala = (linha["texto"], voz, velocidade, linha.get("fala"))
        audio, palavras = melhor_tomada(narrador, *fala) if ASR.is_dir() else narrador.narrar(*fala)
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
