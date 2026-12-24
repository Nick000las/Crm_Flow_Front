"""Efeitos sonoros curtos da Matiz, todos sintetizados e originais.

Cada efeito é uma função registrada que recebe um gerador aleatório e devolve
mono ou estéreo. `gerar(nome, semente)` entrega o som pronto: sem DC, com
pontas suaves e nível equilibrado entre todos, para `vol` 1.0 soar natural.
Sementes diferentes dão variações do mesmo gesto (bom para sons repetidos).

Uso:
  python efeitos.py --listar
  python efeitos.py --nome clique --saida clique.wav [--semente 2]
  python efeitos.py --tudo pasta/
"""

import argparse
from pathlib import Path

import numpy as np

from comum import SR, db, envoltoria, estereo, filtrar, gravar_wav, reverberar, somar, suavizar_pontas

TAU = 2 * np.pi
NIVEL = 0.16            # RMS do trecho mais forte (50 ms)
CATALOGO = {}


def efeito(uso: str, ganho_db: float = 0.0, sala: float = 0.08):
    """Registra a função no catálogo, com o uso e o ajuste fino de nível."""
    def registrar(funcao):
        CATALOGO[funcao.__name__] = (funcao, uso, ganho_db, sala)
        return funcao
    return registrar


# ------------------------------------------------------------------ peças

def _t(dur):
    return np.arange(int(dur * SR), dtype=np.float32) / SR


def _ruido(rng, dur, faixa):
    return filtrar(rng.standard_normal(int(dur * SR)).astype(np.float32), "bandpass", faixa)


def _nota(freq, dur, queda, parciais=((1, 1.0), (2, 0.18), (3, 0.06)), ataque=0.003):
    """Nota redonda, de timbre próximo ao da marimba e do vidro."""
    t = _t(dur)
    y = sum(a * np.sin(TAU * freq * r * t) * np.exp(-queda * (0.6 + 0.4 * r) * t) for r, a in parciais)
    return y * np.minimum(t / ataque, 1)


def _varrer(rng, dur, f0, f1, largura=0.5, forma=None):
    """Ruído cujo centro desliza de f0 a f1, em grãos com janela sobreposta."""
    n, grao = int(dur * SR), 1024
    y = np.zeros(n + grao, dtype=np.float32)
    janela = np.hanning(grao).astype(np.float32)
    freqs = np.fft.rfftfreq(grao, 1 / SR)
    for i in range(0, n, grao // 4):
        centro = f0 * (f1 / f0) ** (i / n)
        curva = np.exp(-0.5 * (np.log2(np.maximum(freqs, 1) / centro) / largura) ** 2)
        y[i:i + grao] += np.fft.irfft(np.fft.rfft(rng.standard_normal(grao)) * curva).astype(np.float32) * janela * (centro / 1000) ** -0.35
    y = y[:n]
    return y * (forma(np.linspace(0, 1, n)) if forma else 1)


def _montar(dur, *partes):
    """Junta (segundos, som, ganho, pan) em um quadro estéreo."""
    y = np.zeros((int(dur * SR), 2), dtype=np.float32)
    for t, som, ganho, pan in partes:
        somar(y, estereo(som, pan) if som.ndim == 1 else som, int(t * SR), ganho)
    return y


def _sopro(rng, dur, f0, f1, pico, de=-0.7, para=0.7):
    """Passagem de ar com o pico em `pico` (0 a 1), atravessando o estéreo."""
    forma = lambda x: np.where(x < pico, (x / pico) ** 2.2, np.exp(-(x - pico) / (1 - pico) * 4.5))
    meio = _varrer(rng, dur * pico, f0, f1, 0.55)
    resto = _varrer(rng, dur - len(meio) / SR, f1, f0 * 1.3, 0.6)
    y = np.concatenate([meio, resto])
    y *= forma(np.linspace(0, 1, len(y)))
    ang = (np.linspace(de, para, len(y)) + 1) * np.pi / 4
    return np.stack([y * np.cos(ang), y * np.sin(ang)], 1)


def _crepitar(rng, dur, taxa, faixa, forma):
    """Estalinhos de fibra: pulsos aleatórios filtrados."""
    n = int(dur * SR)
    densidade = forma(np.linspace(0, 1, n)) * taxa / SR
    pulsos = (rng.uniform(size=n) < densidade) * rng.normal(0, 1, n) * rng.pareto(2, n).clip(0, 5)
    return filtrar(pulsos.astype(np.float32), "bandpass", faixa)


# ------------------------------------------------------- transições e gestos

@efeito("transição rápida entre cenas", -2)
def sopro_curto(rng):
    return _sopro(rng, 0.38, 500, 2600, 0.42)


@efeito("transição ampla, troca de assunto", -2, 0.15)
def sopro_longo(rng):
    return _sopro(rng, 0.95, 260, 1900, 0.5, -0.9, 0.9)


@efeito("cresce até a revelação; o pico é no fim", -3, 0.12)
def subida(rng):
    dur = 1.4
    t = _t(dur)
    ar = _varrer(rng, dur, 350, 5200, 0.6, lambda x: x**2.4)
    tom = np.sin(TAU * np.cumsum(180 * 2 ** (1.5 * t / dur)) / SR) * (t / dur) ** 2 * 0.25
    return suavizar_pontas(ar + tom, 0.01, 0.03)


@efeito("chegada de título ou número, sem susto", 1, 0.2)
def impacto_macio(rng):
    t = _t(0.9)
    corpo = np.sin(TAU * (54 * t + 46 * (1 - np.exp(-t * 26)) / 26)) * np.exp(-t * 6.5)
    meio = np.sin(TAU * 162 * t) * np.exp(-t * 11) * 0.9
    return corpo + meio + _ruido(rng, 0.9, (150, 1100)) * np.exp(-t * 24) * 1.3


@efeito("marca de tempo, ênfase seca", 0, 0.12)
def batida_madeira(rng):
    t = _t(0.25)
    return np.sin(TAU * 210 * t) * np.exp(-t * 32) + 0.5 * np.sin(TAU * 540 * t) * np.exp(-t * 55) + _ruido(rng, 0.25, (300, 2500)) * np.exp(-t * 90)


@efeito("cartão ou janela que desliza", -4)
def arrastar(rng):
    y = _varrer(rng, 0.42, 700, 1300, 0.7, lambda x: np.sin(np.pi * x) ** 0.8 * (1 + 0.25 * np.sin(TAU * 14 * x)))
    return _montar(0.42, (0, y, 1, -0.2))


@efeito("cartão encaixando na coluna", 0)
def soltar(rng):
    t = _t(0.2)
    baque = np.sin(TAU * (130 * t + 70 * (1 - np.exp(-t * 50)) / 50)) * np.exp(-t * 30)
    return baque + _ruido(rng, 0.2, (500, 3000)) * np.exp(-t * 120) * 0.6


# --------------------------------------------------------- interface e teclas

@efeito("clique do cursor", -3)
def clique(rng):
    def golpe(f):
        t = _t(0.03)
        return _ruido(rng, 0.03, (f * 0.6, f * 1.8)) * np.exp(-t * 330) + 0.5 * np.sin(TAU * f * t) * np.exp(-t * 300)
    return _montar(0.14, (0, golpe(2300), 1, 0), (rng.uniform(0.06, 0.075), golpe(3000), 0.55, 0))


@efeito("dedo na tela do celular", -2)
def toque(rng):
    t = _t(0.09)
    return np.sin(TAU * (330 * t + 150 * (1 - np.exp(-t * 90)) / 90)) * np.exp(-t * 60) + _ruido(rng, 0.09, (900, 3500)) * np.exp(-t * 210) * 0.4


def _tecla(rng):
    t = _t(0.09)
    f = rng.uniform(280, 420)
    fundo = np.sin(TAU * f * t) * np.exp(-t * 75) * 0.6
    y = fundo + _ruido(rng, 0.09, (1400, 6000)) * np.exp(-t * 190)
    somar(y, _ruido(rng, 0.03, (2500, 7000)) * np.exp(-_t(0.03) * 260), int(rng.uniform(0.045, 0.06) * SR), 0.35)
    return y


@efeito("uma tecla", -3)
def tecla(rng):
    return _tecla(rng)


@efeito("frase sendo digitada, 1,6 s", -3)
def digitacao(rng):
    partes, t = [], 0.0
    while t < 1.45:
        partes.append((t, _tecla(rng), rng.uniform(0.55, 1), rng.uniform(-0.3, 0.3)))
        t += rng.choice([0.085, 0.11, 0.14, 0.23], p=[0.35, 0.35, 0.2, 0.1]) * rng.uniform(0.9, 1.15)
    return _montar(1.6, *partes)


@efeito("chave que liga e desliga", -2)
def interruptor(rng):
    t = _t(0.05)
    golpe = lambda f: np.sin(TAU * f * t) * np.exp(-t * 130) + _ruido(rng, 0.05, (1200, 5000)) * np.exp(-t * 230)
    return _montar(0.16, (0, golpe(520), 0.7, 0), (0.055, golpe(780), 1, 0))


@efeito("item que aparece na tela", -1)
def pop(rng):
    t = _t(0.12)
    f = rng.uniform(0.95, 1.05)
    return np.sin(TAU * f * (300 * t + 9000 * t**2 / 2)) * np.exp(-t * 38)


@efeito("item leve que surge, mais líquido que o pop", -1)
def bolha(rng):
    t = _t(0.16)
    f = 420 + 900 * (t / 0.16) ** 1.7
    return np.sin(TAU * np.cumsum(f) / SR) * np.sin(np.pi * np.minimum(t / 0.16, 1)) ** 0.7 * np.exp(-t * 9)


# ------------------------------------------------------------- avisos musicais

@efeito("brilho em um detalhe, ideia", -3, 0.25)
def plim(rng):
    f = 1318.5
    return _nota(f, 0.9, 6, ((1, 1), (2.76, 0.12), (4.07, 0.05))) + 0.35 * _nota(f * 1.5, 0.9, 8)


@efeito("lembrete ou notificação do sistema", -2, 0.18)
def aviso(rng):
    return _montar(0.85, (0, _nota(587.3, 0.5, 9), 0.8, -0.1), (0.13, _nota(784.0, 0.7, 7), 1, 0.1), (0.13, _nota(1174.7, 0.5, 11), 0.2, 0.1))


@efeito("tarefa concluída, venda ganha", -2, 0.22)
def sucesso(rng):
    notas = (523.3, 659.3, 784.0, 1174.7)
    return _montar(1.25, *((i * 0.085, _nota(f, 1.0 - i * 0.05, 5.5), 0.75 + 0.08 * i, -0.3 + 0.2 * i) for i, f in enumerate(notas)))


@efeito("algo não deu certo, sem alarme", -1, 0.12)
def erro_suave(rng):
    par = ((1, 1.0), (2, 0.35), (3, 0.12))
    return _montar(0.65, (0, _nota(311.1, 0.3, 11, par, 0.008), 0.9, 0), (0.15, _nota(233.1, 0.5, 9, par, 0.008), 1, 0))


@efeito("mensagem que sai", -2, 0.1)
def mensagem_enviada(rng):
    ar = _varrer(rng, 0.2, 900, 3200, 0.45, lambda x: np.sin(np.pi * x))
    return _montar(0.42, (0, ar, 0.5, 0.1), (0.05, _nota(698.5, 0.2, 24), 0.7, 0), (0.12, _nota(1046.5, 0.28, 18), 0.8, 0.25))


@efeito("mensagem que chega", -2, 0.12)
def mensagem_recebida(rng):
    par = ((1, 1.0), (2, 0.25), (3.9, 0.1))
    return _montar(0.55, (0, _nota(880.0, 0.25, 20, par), 0.8, -0.2), (0.10, _nota(659.3, 0.42, 12, par), 1, -0.1))


@efeito("telefone vibrando na mesa", -3)
def vibracao(rng):
    t = _t(0.32)
    motor = np.tanh(2 * np.sin(TAU * 172 * t)) + 0.4 * filtrar(np.sign(np.sin(TAU * 172 * t)).astype(np.float32), "bandpass", (700, 2600))
    pulso = suavizar_pontas(motor, 0.02, 0.05)
    return _montar(0.9, (0, pulso, 1, 0), (0.48, pulso, 0.95, 0))


# ------------------------------------------------------------- papel e mundo

@efeito("folha que se move", -3)
def papel(rng):
    forma = lambda x: np.sin(np.pi * x) ** 1.5
    return _varrer(rng, 0.45, 2200, 4200, 0.6, forma) * 0.6 + _crepitar(rng, 0.45, 260, (1500, 9000), forma) * 1.2


@efeito("papel amassado, jeito antigo descartado", -3)
def papel_amassado(rng):
    forma = lambda x: np.clip(np.sin(np.pi * x) * (0.5 + 0.5 * np.abs(np.sin(9.5 * x + 1))), 0, 1)
    lados = [_crepitar(rng, 0.95, 620, (900, 8500), forma) + 0.12 * _varrer(rng, 0.95, 1400, 2600, 0.8, forma) for _ in range(2)]
    return np.stack(lados, 1)


@efeito("página virada, próximo item", -3)
def virada_pagina(rng):
    y = _varrer(rng, 0.5, 1100, 5200, 0.55, lambda x: np.where(x < 0.7, (x / 0.7) ** 1.6, np.exp(-(x - 0.7) * 16)))
    t = _t(0.1)
    baque = _ruido(rng, 0.1, (250, 1800)) * np.exp(-t * 60)
    return _montar(0.6, (0, y, 1, 0.3), (0.36, baque, 0.7, -0.2), (0.05, _crepitar(rng, 0.4, 160, (2000, 9000), np.ones_like), 0.6, 0))


@efeito("marca-texto passando sobre a palavra", -4)
def marcador(rng):
    y = _varrer(rng, 0.4, 1500, 2300, 0.4, lambda x: np.minimum(x / 0.08, 1) * (1 - x) ** 0.4)
    t = _t(0.4)
    return y * (1 + 0.3 * np.sin(TAU * 46 * t)) + 0.05 * np.sin(TAU * (900 + 260 * t / 0.4) * t) * np.minimum(t / 0.03, 1) * (1 - t / 0.4)


@efeito("lápis que risca ou sublinha", -4)
def risco(rng):
    n = int(0.32 * SR)
    aspero = 0.55 + 0.45 * filtrar(rng.standard_normal(n).astype(np.float32), "lowpass", 90) * 8
    return _varrer(rng, 0.32, 2600, 4200, 0.45, lambda x: np.minimum(x / 0.06, 1) * (1 - x) ** 0.5) * np.clip(aspero, 0.1, 1.6)


@efeito("carimbo de aprovado", 0, 0.1)
def carimbo(rng):
    t = _t(0.3)
    return np.sin(TAU * (82 * t + 60 * (1 - np.exp(-t * 45)) / 45)) * np.exp(-t * 19) + _ruido(rng, 0.3, (200, 2200)) * np.exp(-t * 60) * 1.2


@efeito("dois segundos de relógio (tique, taque)", -3, 0.12)
def relogio(rng):
    def golpe(f):
        t = _t(0.08)
        return np.sin(TAU * f * t) * np.exp(-t * 120) + _ruido(rng, 0.08, (f, f * 3)) * np.exp(-t * 260) + 0.3 * np.sin(TAU * 430 * t) * np.exp(-t * 80)
    return _montar(2.0, *((i * 0.5, golpe((2300, 1750)[i % 2]), 1, 0.1) for i in range(4)))


@efeito("foto, captura de tela", -2)
def camera(rng):
    t = _t(0.05)
    lamina = lambda f, q: _ruido(rng, 0.05, (f, f * 3.5)) * np.exp(-t * q)
    return _montar(0.24, (0, lamina(1500, 150), 1, 0), (0.018, lamina(700, 120), 0.6, 0), (0.085, lamina(1900, 170), 0.85, 0), (0.1, lamina(900, 110), 0.5, 0))


# --------------------------------------------------------------------- saída

def gerar(nome: str, semente: int = 1) -> np.ndarray:
    """O efeito pronto, estéreo a 48 kHz, com nível equilibrado e pico até -3 dBFS."""
    if nome not in CATALOGO:
        raise ValueError(f"efeito desconhecido: {nome}. Opções: {', '.join(CATALOGO)}")
    funcao, _, ganho, sala = CATALOGO[nome]
    y = np.asarray(funcao(np.random.default_rng([semente, len(nome), sum(map(ord, nome))])), dtype=np.float32)
    y = estereo(y) if y.ndim == 1 else y
    y = filtrar(y, "highpass", 35)
    if sala:
        y = np.pad(y, ((0, int((0.12 + sala) * SR)), (0, 0)))
        y = y + reverberar(y, 0.35 + 2 * sala, 0.8) * sala * 2.2
    y = suavizar_pontas(y, 0.0008, 0.03)
    y *= NIVEL * db(ganho) / envoltoria(y, 0.05).max()
    return y * min(1.0, db(-3) / np.abs(y).max())


def pico(y: np.ndarray) -> float:
    """Instante (s) em que o efeito soa mais forte."""
    return float(np.argmax(envoltoria(y, 0.02))) / SR


def main() -> None:
    p = argparse.ArgumentParser(description="Gera os efeitos sonoros da Matiz.")
    p.add_argument("--listar", action="store_true")
    p.add_argument("--nome")
    p.add_argument("--semente", type=int, default=1)
    p.add_argument("--saida")
    p.add_argument("--tudo", metavar="PASTA", help="grava todos em uma pasta")
    a = p.parse_args()
    if a.tudo:
        for nome in CATALOGO:
            gravar_wav(Path(a.tudo) / f"{nome}.wav", gerar(nome, a.semente))
    elif a.nome:
        gravar_wav(a.saida or f"{a.nome}.wav", gerar(a.nome, a.semente))
    else:
        for nome, (_, uso, _, _) in CATALOGO.items():
            y = gerar(nome, a.semente)
            print(f"{nome:18} {len(y) / SR:4.2f} s  pico em {pico(y):4.2f} s  {uso}")


if __name__ == "__main__":
    main()
