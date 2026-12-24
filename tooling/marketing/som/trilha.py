"""Gerador de trilhas da Matiz: música original, sintetizada e livre de direitos.

A mesma combinação de parâmetros devolve sempre o mesmo áudio. O andamento é
ajustado de leve (poucos por cento) para que cada fronteira de `secoes` caia
exatamente em um tempo da música: é isso que faz a trilha crescer, calar e
voltar junto com a narrativa. Os estilos ficam em estilos.py.

Uso:
  python trilha.py --listar
  python trilha.py --estilo lofi_manha --dur 30 --saida t.wav --batidas t.json \
      [--bpm 78] [--semente 1] [--tom F] \
      [--secoes '[{"ate":6,"energia":0.3},{"ate":7,"corte":true},{"ate":30,"energia":0.8}]']
"""

import argparse
import itertools
import json
import math
import re
import sys
import zlib
from dataclasses import dataclass, field

import numpy as np
from scipy.ndimage import uniform_filter1d

import instrumentos as inst
from comum import (SR, comprimir, db, equalizar, estereo, filtrar, gravar_wav, limitar, loudness, reverberar, somar)

LUFS_TRILHA = -18.0
NOTAS = {"C": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3, "E": 4, "F": 5, "F#": 6, "Gb": 6,
         "G": 7, "G#": 8, "Ab": 8, "A": 9, "A#": 10, "Bb": 10, "B": 11}
GRAUS = (0, 2, 4, 5, 7, 9, 11)
ESCALAS = {"maior": (0, 2, 4, 5, 7, 9, 11), "menor": (0, 2, 3, 5, 7, 8, 10), "dorico": (0, 2, 3, 5, 7, 9, 10),
           "mixolidio": (0, 2, 4, 5, 7, 9, 10), "lidio": (0, 2, 4, 6, 7, 9, 11)}
PENTA = {"maior": (0, 2, 4, 7, 9), "menor": (0, 3, 5, 7, 10), "dorico": (0, 3, 5, 7, 10),
         "mixolidio": (0, 2, 4, 7, 9), "lidio": (0, 2, 4, 7, 9)}
QUALIDADES = {
    "": (0, 4, 7), "m": (0, 3, 7), "add9": (0, 4, 7, 2), "madd9": (0, 3, 7, 2), "sus": (0, 5, 7), "sus2": (0, 2, 7),
    "6": (0, 4, 7, 9), "69": (0, 4, 7, 9, 2), "M7": (0, 4, 7, 11), "M9": (0, 4, 7, 11, 2), "M7#11": (0, 4, 7, 11, 6),
    "7": (0, 4, 7, 10), "9": (0, 4, 7, 10, 2), "13": (0, 4, 7, 10, 2, 9), "7b9": (0, 4, 7, 10, 1),
    "7sus": (0, 5, 7, 10), "9sus": (0, 5, 7, 10, 2),
    "m7": (0, 3, 7, 10), "m9": (0, 3, 7, 10, 2), "m6": (0, 3, 7, 9), "m7b5": (0, 3, 6, 10),
}


# ------------------------------------------------------------------- modelos

@dataclass(frozen=True)
class Canal:
    """Um naipe da mixagem: nível em LUFS relativo, posição e efeitos."""
    nivel: float
    pan: float = 0.0
    reverb: float = 0.1
    eco: float = 0.0
    corta: float = 120.0
    bomba: bool = False


@dataclass(frozen=True)
class Estilo:
    """Receita de um estilo; `arranjo(musica, compasso)` escreve as notas."""
    nome: str
    clima: str
    uso: str
    bpm: int
    faixa: tuple
    tom: str
    modo: str
    a: tuple
    b: tuple
    cadencia: str
    final: str
    canais: dict
    arranjo: object
    fim: tuple                      # (canal, instrumento, espalhamento em s) do acorde final
    melodia: dict = field(default_factory=dict)
    sala: tuple = (1.4, 0.8)        # duração e brilho do reverb
    balanco: float = 0.0            # atraso das semicolcheias fracas (fração do passo)
    cauda: float = 2.6
    piso_baixo: float = 0.3         # energia a partir da qual o baixo toca
    fundo: float = 0.0              # nível do vinil, em LUFS (0 = sem)
    cor: tuple = (-2.5, 3.0)        # graves (90 Hz) e agudos (3,2 kHz) da masterização, em dB


@dataclass(frozen=True)
class Acorde:
    simbolo: str
    raiz: int                       # classe de altura
    notas: tuple                    # classes, na ordem da qualidade
    baixo: int


@dataclass
class Compasso:
    """Um compasso já posicionado no tempo; passo = semicolcheia."""
    indice: int
    secao: int
    na_secao: int
    tempos: int
    inicio: float
    passo_s: float
    energia: float
    corte: bool
    ultimo_da_secao: bool
    abre_secao: bool
    proxima_energia: float
    acordes: tuple = ()

    @property
    def passos(self) -> int:
        return self.tempos * 4

    @property
    def fim(self) -> float:
        return self.inicio + self.passos * self.passo_s

    def acorde(self, passo: float = 0) -> Acorde:
        """O acorde que soa no passo dado."""
        parte = min(int(passo / 16 * len(self.acordes)), len(self.acordes) - 1)
        return self.acordes[max(parte, 0)]


# ---------------------------------------------------------- forma e andamento

def _forma_padrao(corpo: float, bpm: float, dur: float) -> list:
    """Arco natural quando ninguém informa seções: abre, cresce, respira, fecha."""
    comp = 240 / bpm
    total = max(round(corpo / comp), 1)
    if total < 6:
        return [{"ate": dur, "energia": 0.7}]
    abre = 4 if total >= 14 else 2
    meio = abre + max(round((total - abre) * 0.45 / 2) * 2, 2)
    marcas = [(abre, 0.4), (meio, 0.65)]
    if total - meio >= 8:
        marcas.append((total - 4, 0.9))
    real = corpo / total
    return [{"ate": n * real, "energia": e} for n, e in marcas] + [{"ate": dur, "energia": 0.8}]


def _ler_secoes(secoes, dur: float) -> list:
    """Valida e ordena as seções, garantindo que a última termine em `dur`."""
    lidas, antes = [], 0.0
    for s in sorted(secoes, key=lambda s: s["ate"]):
        ate = min(float(s["ate"]), dur)
        if ate - antes < 0.25:
            continue
        lidas.append({"de": antes, "ate": ate, "corte": bool(s.get("corte")),
                      "energia": 0.0 if s.get("corte") else float(np.clip(s.get("energia", 0.6), 0, 1))})
        antes = ate
    if not lidas:
        raise ValueError("secoes não tem nenhum trecho com 0,25 s ou mais")
    if dur - antes >= 0.25:
        lidas.append({**lidas[-1], "de": antes, "ate": dur})
    lidas[-1]["ate"] = dur
    return lidas


def _encaixar(trechos: list, bpm: float) -> tuple:
    """Escolhe quantos tempos cabem em cada trecho, mexendo o mínimo no andamento."""
    melhor = None
    for alvo in bpm * np.linspace(0.95, 1.05, 41):
        custo, tempos = (math.log(alvo / bpm) / 0.03) ** 2, []
        for segundos in trechos:
            ideal = segundos * alvo / 60
            opcoes = range(max(int(ideal) - 2, 1), int(ideal) + 4)
            nota = lambda n: (math.log(n / ideal) / 0.022) ** 2 + (0, 2, 0.8, 2)[n % 4]
            n = min(opcoes, key=nota)
            custo, tempos = custo + nota(n), [*tempos, n]
        if melhor is None or custo < melhor[0]:
            melhor = (custo, tempos, alvo)
    return melhor[1], melhor[2]


def _dividir(tempos: int) -> list:
    """Compassos de 4 tempos; a sobra vai para o fim, sem compasso de 1 tempo."""
    cheios, sobra = divmod(tempos, 4)
    if sobra == 1 and cheios:
        return [4] * (cheios - 1) + [3, 2]
    return [4] * cheios + ([sobra] if sobra else [])


# -------------------------------------------------------------------- música

class Musica:
    """Monta a grade, recebe as notas do estilo e renderiza a mixagem."""

    def __init__(self, estilo: Estilo, dur: float, bpm=None, semente: int = 1, tom=None, secoes=None):
        self.estilo, self.dur, self.semente = estilo, float(dur), int(semente)
        self.bpm_pedido = float(bpm or estilo.bpm)
        self.tom = tom or estilo.tom
        if self.tom not in NOTAS:
            raise ValueError(f"tom desconhecido: {self.tom}")
        self.tonica = NOTAS[self.tom]
        self.escala = {(self.tonica + g) % 12 for g in ESCALAS[estilo.modo]}
        self.eventos, self.golpes, self._voz_anterior, self._cache = [], [], {}, {}
        self._ultimas = (0, 1)
        self._planejar(secoes)
        self.motivos = self._criar_motivos() if estilo.melodia else None

    def sorteio(self, nome: str):
        """Gerador próprio por assunto: mexer em um naipe não muda os outros."""
        return np.random.default_rng([self.semente, zlib.crc32(f"{self.estilo.nome}/{nome}".encode())])

    # ---- grade

    def _planejar(self, secoes) -> None:
        cauda = min(self.estilo.cauda, self.dur * 0.2)
        corpo = self.dur - cauda
        self.secoes = _ler_secoes(secoes or _forma_padrao(corpo, self.bpm_pedido, self.dur), self.dur)
        ultima = self.secoes[-1]
        # Seção final curta demais para ter compassos: ela inteira vira o acorde final.
        if ultima["corte"] or corpo - ultima["de"] < 1.2:
            corpo = ultima["de"] if self.dur - ultima["de"] >= 0.8 else corpo
        self.inicio_final = corpo
        tocadas = [s for s in self.secoes if s["de"] < corpo - 0.01]
        trechos = [min(s["ate"], corpo) - s["de"] for s in tocadas]
        tempos, self.bpm = _encaixar(trechos, self.bpm_pedido)
        self.compassos, self.batidas = [], []
        desloca = {"a": 0, "b": 0}
        for i, (s, segundos, n) in enumerate(zip(tocadas, trechos, tempos)):
            passo_s, inicio, partes = segundos / n / 4, s["de"], _dividir(n)
            s["bpm"] = round(60 * n / segundos, 2)
            self.batidas += [s["de"] + segundos * k / n for k in range(n)]
            proxima = tocadas[i + 1]["energia"] if i + 1 < len(tocadas) else s["energia"]
            # Seções fortes alternam para a parte B: contraste sem trocar de música.
            parte = "b" if s["energia"] >= 0.75 and i and len(partes) >= 4 and i % 2 == 0 else "a"
            for k, t in enumerate(partes):
                # Depois de 8 compassos na mesma parte, troca de parte.
                atual = parte if (k // 8) % 2 == 0 else "ab"[parte == "a"]
                prog = getattr(self.estilo, atual)
                simbolos = prog[(k + desloca[atual]) % len(prog)]
                self.compassos.append(Compasso(len(self.compassos), i, k, t, inicio, passo_s, s["energia"], s["corte"],
                                               k == len(partes) - 1, k == 0, proxima, self._acordes(simbolos)))
                inicio += t * 4 * passo_s
        vivos = [c for c in self.compassos if not c.corte]
        if len(vivos) > 1:
            vivos[-1].acordes = self._acordes(self.estilo.cadencia)
        self.acorde_final = self._acordes(self.estilo.final)[0]
        self.batidas.append(corpo)

    def _acordes(self, simbolos: str) -> tuple:
        return tuple(self._acorde(s) for s in simbolos.split())

    def _acorde(self, simbolo: str) -> Acorde:
        """Lê '2m9', 'b7M7', '1/3': grau, qualidade e baixo opcional."""
        acid, grau, qual, baixo = re.fullmatch(r"([b#]?)([1-7])([^/]*)(?:/([b#]?[1-7]))?", simbolo).groups()
        altura = lambda a, g: (self.tonica + GRAUS[int(g) - 1] + {"b": -1, "#": 1, "": 0}[a]) % 12
        raiz = altura(acid, grau)
        return Acorde(simbolo, raiz, tuple((raiz + i) % 12 for i in QUALIDADES[qual]),
                      altura(baixo[:-1], baixo[-1]) if baixo else raiz)

    # ---- escrita

    def quando(self, c: Compasso, passo: float) -> float:
        """Segundos de um passo, já com o balanço do estilo."""
        atraso = self.estilo.balanco if float(passo).is_integer() and int(passo) % 2 else 0
        return c.inicio + (passo + atraso) * c.passo_s

    def toca(self, canal: str, instrumento: str, nota: int, c: Compasso, passo: float, dur: float, vel: float = 0.7,
             atraso: float = 0.0) -> None:
        """Escreve uma nota; `dur` em passos. Fora do compasso, não toca."""
        if passo < c.passos:
            if len(c.acordes) > 1 and passo < 8 < passo + dur and nota % 12 not in c.acorde(8).notas:
                dur = 8 - passo
            self.eventos.append((canal, instrumento, int(nota), self.quando(c, passo) + atraso, dur * c.passo_s,
                                 vel * (0.62 + 0.38 * c.energia), c.acorde(passo)))

    def bate(self, canal: str, peca: str, c: Compasso, passo: float, vel: float = 0.8) -> None:
        """Escreve um golpe de percussão."""
        if passo < c.passos:
            self.golpes.append((canal, peca, self.quando(c, passo), vel * (0.62 + 0.38 * c.energia)))

    def padrao(self, canal: str, peca: str, c: Compasso, desenho: str, vel: float = 1.0) -> None:
        """Lê um desenho de 16 passos: '.' silêncio, 1 a 9 intensidade."""
        for i, s in enumerate(desenho.replace(" ", "")):
            if s != ".":
                self.bate(canal, peca, c, i, int(s) / 9 * vel)

    def vozes(self, acorde: Acorde, n: int = 4, baixo: int = 52, alto: int = 74, linha: str = "h") -> list:
        """Abertura do acorde com condução de vozes: anda o mínimo desde a anterior."""
        relativa = lambda p: (p - acorde.raiz) % 12
        ordem = {3: 0, 4: 0, 5: 0, 10: 1, 11: 1, 9: 1.5, 2: 2, 1: 2, 6: 2.5, 7: 3, 0: 4}
        notas = sorted(acorde.notas, key=lambda p: ordem[relativa(p)])
        if len(acorde.notas) <= 3 or n > len(notas):
            notas = list(acorde.notas) + [acorde.raiz] * max(n - len(acorde.notas), 0)
        notas = notas[:n]
        centro, antes = (baixo + alto) / 2, self._voz_anterior.get(linha)

        def custo(v):
            saltos = [b - a for a, b in zip(v, v[1:])]
            total = abs(sum(v) / len(v) - centro) * 0.4 + max(v[-1] - v[0] - 17, 0)
            total += sum(30 for s in saltos if s == 0) + sum(7 for s in saltos if s == 1)
            total += sum(5 for a, s in zip(v, saltos) if a < 53 and s < 4)
            total += 9 * (v[-1] - v[0] == 13)
            return total + (sum(abs(a - b) for a, b in zip(v, antes)) if antes and len(antes) == len(v) else 0)

        opcoes = [[m for m in range(baixo, alto + 1) if m % 12 == p] for p in notas]
        escolhida = min((sorted(v) for v in itertools.product(*opcoes)), key=custo)
        self._voz_anterior[linha] = escolhida
        return escolhida

    @staticmethod
    def grave(classe: int, piso: int = 31) -> int:
        """A nota da classe pedida logo acima do piso (31 = Sol 0)."""
        return piso + (classe - piso) % 12

    # ---- melodia

    def _criar_motivos(self) -> dict:
        """Dois motivos de dois compassos; a frase é A A' B A''."""
        rng, m = self.sorteio("melodia"), self.estilo.melodia
        motivos = {}
        for nome in "ab":
            celulas = rng.permutation(len(m["celulas"]))[:2]
            altura, linha = int(rng.integers(0, 3)) + (2 if nome == "b" else 0), []
            for cel in celulas:
                desenho = []
                for passo, dur in m["celulas"][cel]:
                    desenho.append((passo, dur, altura))
                    altura += int(rng.choice([-2, -1, -1, 1, 1, 2]))
                    altura = -6 - altura if altura < -3 else 8 - altura if altura > 4 else altura
                linha.append(desenho)
            motivos[nome] = linha
        return motivos

    def notas_seguras(self, acorde: Acorde, baixo: int, alto: int) -> list:
        """Pentatônica do tom sem as notas que chocam (semitom) com o acorde."""
        penta = {(self.tonica + g) % 12 for g in PENTA[self.estilo.modo]}
        livres = {p for p in penta if not any((p - a) % 12 in (1, 11) for a in acorde.notas)}
        return [n for n in range(baixo, alto + 1) if n % 12 in livres | set(acorde.notas[:4])]

    def melodia(self, c: Compasso, canal: str = "melodia", instrumento: str | None = None, vel: float = 0.7,
                minimo: float = 0.55, oitava: int = 0) -> None:
        """Toca a frase do estilo quando a energia permite; respira a cada 4 compassos."""
        if c.energia < minimo or c.corte or c is self.compassos[-1]:
            return
        m = self.estilo.melodia
        lugar = c.na_secao % 8
        parte, meio = ("b" if lugar in (4, 5) else "a"), lugar % 2
        desenho = self.motivos[parte][meio]
        if lugar in (3, 7):
            desenho = [(p, 6 if i else d, h) for i, (p, d, h) in enumerate(desenho[: 2 if lugar == 3 else 1])]
        for passo, dur, altura in desenho:
            if passo >= c.passos:
                continue
            acorde = c.acorde(passo)
            escada = self.notas_seguras(acorde, m["baixo"], m["alto"])
            centro = min(range(len(escada)), key=lambda i: abs(escada[i] - (m["baixo"] + m["alto"]) / 2))
            nota = escada[max(0, min(len(escada) - 1, centro + altura))]
            opcoes = [n for n in escada if n % 12 in acorde.notas] if passo % 8 == 0 or dur >= 4 else escada
            if self._ultimas[0] == self._ultimas[1]:        # nunca três notas iguais seguidas
                opcoes = [n for n in opcoes if n != self._ultimas[1]]
            nota = min(opcoes, key=lambda n: (abs(n - nota), n))
            self._ultimas = (self._ultimas[1], nota)
            acento = 1.0 if passo % 4 == 0 else 0.86
            self.toca(canal, instrumento or m["instrumento"], nota + oitava, c, passo, dur * 0.92, vel * acento)

    # ---- áudio

    def escrever(self) -> None:
        """Chama o arranjo compasso a compasso e acrescenta viradas e final."""
        for c in self.compassos:
            if not c.corte:
                self.estilo.arranjo(self, c)
        energia = next((c.energia for c in reversed(self.compassos) if not c.corte), 0.6)
        fim = Compasso(len(self.compassos), len(self.secoes), 0, 64, self.inicio_final, 0.1, max(energia, 0.4),
                       False, True, True, 0, (self.acorde_final,))
        self.compasso_final = fim
        dur = (self.dur - self.inicio_final) / 0.1
        canal, instrumento, espalha = self.estilo.fim
        baixo = self.grave(self.acorde_final.raiz, 36)
        for i, nota in enumerate([baixo + 12, *self.vozes(self.acorde_final, 4, 55, 77)]):
            self.toca(canal, instrumento, nota, fim, 0, dur, 0.72, atraso=i * espalha)
        if "baixo" in self.estilo.canais and energia >= self.estilo.piso_baixo:
            nome = next((e[1] for e in self.eventos if e[0] == "baixo"), "baixo_sub")
            self.toca("baixo", nome, baixo, fim, 0, dur * 0.8, 0.7)

    def _tocar_instrumento(self, nome: str, nota: int, dur: float, vel: float, rng) -> np.ndarray:
        """Renderiza com cache; notas iguais alternam entre duas execuções."""
        chave = (nome, nota, round(dur, 2), round(vel * 12), int(rng.integers(2)))
        if chave not in self._cache:
            freq = 440 * 2 ** ((nota - 69) / 12)
            proprio = np.random.default_rng(zlib.crc32(repr(chave).encode()))
            self._cache[chave] = getattr(inst, nome)(freq, max(chave[2], 0.04), max(chave[3], 1) / 12, proprio)
        return self._cache[chave]

    def _bater_peca(self, nome: str, vel: float, rng) -> np.ndarray:
        chave = (nome, round(vel * 10), int(rng.integers(4)))
        if chave not in self._cache:
            proprio = np.random.default_rng(zlib.crc32(repr(chave).encode()))
            self._cache[chave] = getattr(inst, nome)(max(chave[1], 1) / 10, proprio)
        return self._cache[chave]

    def _cortes(self, n: int) -> np.ndarray:
        """Portão das seções de corte: a música para, só o reverb escorre."""
        porta = np.ones(n, dtype=np.float32)
        for s in self.secoes:
            if s["corte"] and s["de"] < self.inicio_final - 0.01:
                a, b = int(s["de"] * SR), int(min(s["ate"], self.inicio_final) * SR)
                rampa = int(0.05 * SR)
                porta[max(a - rampa, 0):a] = np.linspace(1, 0, a - max(a - rampa, 0))
                porta[a:max(b - int(0.02 * SR), a)] = 0
        return porta

    def _automacao(self, n: int) -> np.ndarray:
        """Volume geral acompanhando a energia, com passagem de 0,3 s."""
        nivel = np.zeros(n)
        for s in self.secoes:
            nivel[int(s["de"] * SR):int(s["ate"] * SR) + 1] = -3.5 * (1 - s["energia"]) if not s["corte"] else 0
        return 10 ** (uniform_filter1d(nivel, int(0.3 * SR), mode="nearest") / 20)

    def renderizar(self) -> np.ndarray:
        """Sintetiza, equilibra os naipes, aplica reverb e fecha a mixagem."""
        self.escrever()
        n, canais = int(round(self.dur * SR)), self.estilo.canais
        faixas = {nome: np.zeros((n, 2), dtype=np.float32) for nome in canais}
        for canal, instrumento, nota, t, dur, vel, _ in self.eventos:
            rng = self._humano(canal)
            som = self._tocar_instrumento(instrumento, nota, dur, float(np.clip(vel * rng.normal(1, 0.06), 0.05, 1)), rng)
            somar(faixas[canal], self._abrir(som, canais[canal].pan), self._atraso(t, rng, 0.005))
        for canal, peca, t, vel in self.golpes:
            rng = self._humano(canal)
            som = self._bater_peca(peca, float(np.clip(vel * rng.normal(1, 0.07), 0.05, 1)), rng)
            somar(faixas[canal], self._abrir(som, canais[canal].pan), self._atraso(t, rng, 0.003))
        self._viradas(faixas, n)

        porta = self._cortes(n)
        bomba = self._bomba(n)
        seco, molhado, eco = (np.zeros((n, 2), dtype=np.float32) for _ in range(3))
        for nome, faixa in faixas.items():
            cfg = canais[nome]
            if not np.any(faixa):
                continue
            faixa = filtrar(faixa, "highpass", cfg.corta) if cfg.corta else faixa
            medido = loudness(faixa)
            faixa *= db(cfg.nivel - medido) if medido > -100 else 0
            if cfg.corta < 60:                      # graves sempre no centro
                faixa = np.repeat(faixa.mean(axis=1, keepdims=True), 2, axis=1)
            if cfg.bomba:
                faixa = faixa * bomba[:, None]
            faixa *= porta[:, None]
            seco += faixa
            molhado += faixa * cfg.reverb
            if cfg.eco:
                eco += faixa * cfg.eco
        if np.any(eco):
            seco += self._ecoar(eco)
        dur_sala, brilho = self.estilo.sala
        cauda = reverberar(filtrar(molhado, "highpass", 220), dur_sala, brilho, 11 + self.semente % 5)
        mix = (seco + cauda) * self._automacao(n)[:, None]
        if self.estilo.fundo:
            chiado = inst.vinil(self.dur, self.sorteio("vinil"))[:n]
            mix += chiado * db(self.estilo.fundo - loudness(chiado)) * porta[:, None]
        return self._masterizar(mix.astype(np.float32))

    def _humano(self, canal: str):
        """Sorteio contínuo por canal, para a execução nunca ser mecânica."""
        chave = ("humano", canal)
        if chave not in self._cache:
            self._cache[chave] = self.sorteio(f"execucao/{canal}")
        return self._cache[chave]

    @staticmethod
    def _abrir(som, pan):
        return som if som.ndim == 2 and not pan else estereo(som if som.ndim == 1 else som.mean(axis=1), pan)

    @staticmethod
    def _atraso(t: float, rng, desvio: float) -> int:
        return max(int((t + float(np.clip(rng.normal(0, desvio), -2 * desvio, 2 * desvio))) * SR), 0)

    def _viradas(self, faixas: dict, n: int) -> None:
        """Sopro que prepara a subida de energia e prato macio na chegada."""
        canais = self.estilo.canais
        if "virada" not in canais:
            return
        for c in self.compassos:
            antes = self.compassos[c.indice - 1] if c.indice else None
            if c.ultimo_da_secao and not c.corte and c.proxima_energia - c.energia >= 0.15:
                dur = min(c.fim - c.inicio, 8 * c.passo_s)
                somar(faixas["virada"], inst.subida_ar(dur, self.sorteio(f"sopro{c.indice}")), int((c.fim - dur) * SR), 0.5)
            if c.abre_secao and antes and not c.corte and c.energia - antes.energia >= 0.15 and c.energia >= 0.6:
                somar(faixas["virada"], inst.prato_suave(0.5 * c.energia, self.sorteio(f"prato{c.indice}")), int(c.inicio * SR))

    def _bomba(self, n: int) -> np.ndarray:
        """O 'respiro' da house: os naipes marcados abaixam a cada bumbo."""
        ganho = np.ones(n, dtype=np.float32)
        curva = 1 - 0.55 * np.exp(-np.arange(int(0.32 * SR)) / SR / 0.09).astype(np.float32)
        for canal, peca, t, _ in self.golpes:
            if canal == "bumbo":
                a = int(t * SR)
                b = min(a + len(curva), n)
                if b > a:
                    ganho[a:b] = np.minimum(ganho[a:b], curva[: b - a])
        return ganho

    def _ecoar(self, x: np.ndarray) -> np.ndarray:
        """Eco pingue-pongue de colcheia pontuada, escurecendo a cada volta."""
        saida, volta = np.zeros_like(x), x
        atraso = int(60 / self.bpm * 0.75 * SR)
        for k in range(1, 5):
            volta = filtrar(np.roll(volta, atraso, axis=0)[:, ::-1], "lowpass", 3600) * 0.55
            volta[: atraso * k] = 0
            saida += volta
        return saida

    def _masterizar(self, x: np.ndarray) -> np.ndarray:
        x = filtrar(x, "highpass", 32)
        x = equalizar(x, ("graves", 90, self.estilo.cor[0], 0.7), ("sino", 300, -1.5, 0.8),
                       ("agudos", 3200, self.estilo.cor[1], 0.6))
        x = x * db(LUFS_TRILHA - loudness(x))
        x = comprimir(x, -20, 1.7, 8, 0.05)
        x = np.tanh(x * 1.15) / 1.15
        # O acorde final soa e se apaga: metade da cauda em fusão de cosseno.
        n = int((self.dur - self.inicio_final) * 0.6 * SR)
        x[-n:] *= (0.5 + 0.5 * np.cos(np.linspace(0, np.pi, n)))[:, None]
        x[: int(0.004 * SR)] *= np.linspace(0, 1, int(0.004 * SR))[:, None]
        return limitar(x * db(LUFS_TRILHA - loudness(x)), -1.5)

    # ---- saída e conferência

    def informacoes(self) -> dict:
        """Tudo o que a edição de vídeo precisa para cortar no ritmo."""
        arred = lambda v: round(float(v), 3)
        return {
            "estilo": self.estilo.nome, "bpm": round(self.bpm, 2), "tom": self.tom, "semente": self.semente, "dur": self.dur,
            "batidas": [arred(b) for b in self.batidas],
            "compassos": [arred(c.inicio) for c in self.compassos] + [arred(self.inicio_final)],
            "secoes": [{"de": arred(s["de"]), "ate": arred(s["ate"]), "energia": s["energia"], "corte": s["corte"],
                        "bpm": s.get("bpm")} for s in self.secoes],
            "acordes": [{"t": arred(c.inicio), "acorde": " ".join(a.simbolo for a in c.acordes)}
                        for c in self.compassos if not c.corte],
            "acorde_final": arred(self.inicio_final),
        }

    def conferir_notas(self) -> list:
        """Notas fora da escala e do acorde, ou a um semitom de um grau do acorde."""
        problemas = []
        for canal, _, nota, t, dur, _, acorde in self.eventos:
            classe = nota % 12
            if classe in acorde.notas or classe == acorde.baixo:
                continue
            choca = any((classe - a) % 12 == 1 for a in acorde.notas) and dur > 0.3
            if classe not in self.escala or choca:
                problemas.append(f"{t:.2f}s {canal}: nota {nota} sobre {acorde.simbolo}")
        return problemas


def gerar(estilo: str, dur: float, bpm=None, semente: int = 1, tom=None, secoes=None) -> tuple:
    """Devolve (áudio estéreo 48 kHz, informações com as batidas)."""
    from estilos import ESTILOS
    if estilo not in ESTILOS:
        raise ValueError(f"estilo desconhecido: {estilo}. Opções: {', '.join(ESTILOS)}")
    if dur < 4:
        raise ValueError("a trilha precisa de pelo menos 4 segundos")
    musica = Musica(ESTILOS[estilo], dur, bpm, semente, tom, secoes)
    audio = musica.renderizar()
    return audio, {**musica.informacoes(), "avisos": musica.conferir_notas()}


def main() -> None:
    p = argparse.ArgumentParser(description="Gera uma trilha original da Matiz.")
    p.add_argument("--listar", action="store_true", help="mostra os estilos")
    p.add_argument("--estilo")
    p.add_argument("--dur", type=float, default=30)
    p.add_argument("--bpm", type=float)
    p.add_argument("--semente", type=int, default=1)
    p.add_argument("--tom", help="C, Db, D, Eb, E, F, Gb, G, Ab, A, Bb, B")
    p.add_argument("--secoes", help="JSON ou caminho de um arquivo JSON")
    p.add_argument("--saida", default="trilha.wav")
    p.add_argument("--batidas", help="JSON de saída com as batidas")
    a = p.parse_args()
    if a.listar or not a.estilo:
        from estilos import ESTILOS
        for e in ESTILOS.values():
            print(f"{e.nome:20} {e.bpm:>4} bpm ({e.faixa[0]}-{e.faixa[1]})  {e.clima} | {e.uso}")
        return
    secoes = None
    if a.secoes:
        secoes = json.loads(a.secoes if a.secoes.lstrip().startswith("[") else open(a.secoes, encoding="utf-8").read())
    audio, info = gerar(a.estilo, a.dur, a.bpm, a.semente, a.tom, secoes)
    gravar_wav(a.saida, audio)
    if a.batidas:
        with open(a.batidas, "w", encoding="utf-8") as f:
            json.dump(info, f, ensure_ascii=False, indent=1)
    for aviso in info["avisos"]:
        print("aviso:", aviso, file=sys.stderr)
    print(f"{a.saida}: {a.estilo}, {a.dur:g} s, {info['bpm']:g} bpm, tom {info['tom']}")


if __name__ == "__main__":
    main()
