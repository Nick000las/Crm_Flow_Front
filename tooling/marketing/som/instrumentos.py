"""Timbres sintetizados da Matiz: nenhum sample, tudo nasce de fórmula.

Instrumentos afinados recebem (freq, dur, vel, rng); percussões, (vel, rng).
`dur` é o tempo de nota presa, em segundos; `vel` vai de 0 a 1 e muda também o
brilho, não só o volume. A saída é mono ou estéreo em float32; o nível final é
acertado por canal em trilha.py.
"""

import numpy as np
from scipy import signal

from comum import SR, filtrar, suavizar_pontas

TAU = 2 * np.pi


def _tempo(dur: float) -> np.ndarray:
    return np.arange(max(int(dur * SR), 64), dtype=np.float32) / SR


def _solta(t: np.ndarray, dur: float, taxa: float) -> np.ndarray:
    """Envoltória de soltura: 1 enquanto a nota está presa, depois decai."""
    return np.exp(-np.maximum(t - dur, 0) * taxa)


def _parciais(t, freq, razoes, amplitudes, quedas, rng=None) -> np.ndarray:
    """Síntese aditiva: cada parcial com a própria amplitude e o próprio decaimento.

    Senoide amortecida é potência de um complexo: z^(i*B + j) = z^(i*B) * z^j,
    um produto externo, várias vezes mais rápido que exp() e sin() por amostra.
    """
    bloco = 512
    linhas = -(-len(t) // bloco)
    y = np.zeros((linhas, bloco), dtype=np.float32)
    for r, a, q in zip(razoes, amplitudes, quedas):
        if freq * r < 15_000:
            fase = rng.uniform(0, 0.6) if rng is not None else 0.0
            passo = complex(-q, TAU * freq * r) / SR
            grosso = (a * np.exp(passo * bloco * np.arange(linhas) + 1j * fase)).astype(np.complex64)
            fino = np.exp(passo * np.arange(bloco)).astype(np.complex64)
            y += np.outer(grosso.real, fino.imag) + np.outer(grosso.imag, fino.real)
    return y.ravel()[: len(t)]


def _tabela(freq: float, harmonicos) -> np.ndarray:
    """Um ciclo de onda com os harmônicos dados, sem passar de 15 kHz."""
    fase = np.arange(2048) / 2048 * TAU
    onda = sum((a * np.sin(k * fase) for k, a in enumerate(harmonicos, 1) if a and k * freq < 15_000), np.zeros(2048))
    return onda / max(np.abs(onda).max(), 1e-9)


def _ler_tabela(tabela, freq, t, fase=0.0, vibrato=None) -> np.ndarray:
    """Percorre a tabela na frequência pedida; `vibrato` em semitons por amostra."""
    volta = freq * t.astype(np.float64) if vibrato is None else np.cumsum(freq * 2 ** (vibrato / 12)) / SR
    return np.interp((volta + fase) % 1.0, np.arange(2049) / 2048, np.append(tabela, tabela[0])).astype(np.float32)


def _ruido(n, rng, faixa, ordem=2) -> np.ndarray:
    return filtrar(rng.standard_normal(n).astype(np.float32), "bandpass", faixa, ordem)


# ------------------------------------------------------------------- teclas

def rhodes(freq, dur, vel, rng):
    """Piano elétrico FM: corpo redondo e um 'tine' que só aparece no toque forte."""
    t = _tempo(dur + 0.5)
    indice = (0.35 + 1.5 * vel) * np.exp(-t * 3.2) + 0.18
    corpo = np.sin(TAU * freq * t + indice * np.sin(TAU * freq * t))
    metal = 0.16 * vel * np.exp(-t * 16) * np.sin(TAU * min(freq * 14, 9000) * t)
    y = (corpo + metal) * np.exp(-t * 0.9 * (freq / 260) ** 0.4) * _solta(t, dur, 11)
    return suavizar_pontas(np.tanh(1.2 * y) * vel, 0.003, 0.02)


def piano(freq, dur, vel, rng):
    """Piano de feltro: inarmonicidade leve, duas cordas e o ruído do martelo."""
    t = _tempo(dur + 0.7)
    k = np.arange(1, int(min(14, 9000 / freq)) + 1)
    razoes = k * np.sqrt(1 + 0.0003 * (freq / 260) * k**2)
    amps = k**-1.25 * np.exp(-k * (0.42 - 0.3 * vel)) * (np.abs(np.sin(np.pi * k / 7.3)) + 0.1)
    quedas = 0.55 * (freq / 260) ** 0.55 * (1 + 0.32 * k)
    y = sum(_parciais(t, freq * 2 ** (c / 1200), razoes, amps, quedas * q, rng) * g
            for c, q, g in ((-0.5, 2.4, 0.62), (0.6, 0.6, 0.38)))
    martelo = filtrar(rng.standard_normal(len(t)).astype(np.float32), "lowpass", 900) * np.exp(-t * 90) * 0.05
    return suavizar_pontas((y / amps.sum() * 1.6 + martelo) * _solta(t, dur, 7) * vel, 0.004, 0.03)


def orgao(freq, dur, vel, rng):
    """Órgão de house: registros simples e ataque percussivo."""
    t = _tempo(dur + 0.12)
    y = _ler_tabela(_tabela(freq, [1, 0.7, 0.42, 0.25, 0, 0.12, 0, 0.1]), freq, t)
    y += 0.35 * np.exp(-t * 18) * np.sin(TAU * freq * 3 * t)
    return suavizar_pontas(filtrar(y * _solta(t, dur, 40), "lowpass", 2200 + 2600 * vel) * vel, 0.004, 0.02)


def sanfona(freq, dur, vel, rng):
    """Palhetas em par levemente desafinado, com fole que respira."""
    t = _tempo(dur + 0.15)
    tab = _tabela(freq, [1, 0.75, 0.6, 0.5, 0.36, 0.28, 0.2, 0.15, 0.1, 0.07])
    esq, dire = (_ler_tabela(tab, freq * 2 ** (c / 1200), t, rng.uniform()) + 0.6 * _ler_tabela(tab, freq, t, rng.uniform())
                 for c in (-5, 5))
    fole = np.minimum(t / 0.045, 1) * (1 - 0.12 * np.exp(-t * 5)) * _solta(t, dur, 30) * vel
    return suavizar_pontas(filtrar(np.stack([esq, dire], 1) * fole[:, None], "lowpass", 2600 + 1800 * vel), 0.003, 0.02)


# ------------------------------------------------------------- lâminas e sinos

def marimba(freq, dur, vel, rng):
    """Lâmina de madeira: fundamental redonda e o clique da baqueta."""
    t = _tempo(1.1)
    y = _parciais(t, freq, (1, 3.93, 9.6), (1, 0.32 * vel, 0.1 * vel), (4.6 * (freq / 300) ** 0.6, 17, 42))
    y += 0.05 * vel * rng.standard_normal(len(t)) * np.exp(-t * 700)
    return suavizar_pontas(y * vel, 0.001, 0.05)


def kalimba(freq, dur, vel, rng):
    """Lingueta de metal sobre caixa de madeira."""
    t = _tempo(1.7)
    y = _parciais(t, freq, (1, 2, 5.95, 9.1), (1, 0.12, 0.2 * vel, 0.06 * vel), (2.6 * (freq / 400) ** 0.5, 6, 22, 40))
    y += 0.12 * vel * np.sin(TAU * 185 * t) * np.exp(-t * 45)
    return suavizar_pontas(y * vel, 0.0015, 0.1)


def vibrafone(freq, dur, vel, rng):
    """Vibrafone macio, com o trêmulo do motor girando no estéreo."""
    t = _tempo(max(dur, 0.4) + 1.1)
    y = _parciais(t, freq, (1, 4, 10), (1, 0.16 * vel, 0.04 * vel), (1.5 * (freq / 440) ** 0.4, 6, 20)) * _solta(t, dur + 0.3, 4)
    giro = 0.16 * np.sin(TAU * 4.6 * t + rng.uniform(0, TAU))
    return suavizar_pontas(np.stack([y * (1 + giro), y * (1 - giro)], 1) * vel, 0.002, 0.08)


# ------------------------------------------------------------------- cordas

def _corda(freq, dur, vel, rng, brilho, sustento, palheta=0.18):
    """Karplus-Strong: ruído circulando em uma linha de atraso filtrada."""
    total = int(dur * SR)
    perda = 0.5 - 0.42 * brilho
    atraso = SR / freq - perda
    n = int(atraso)
    fracao = atraso - n
    # Laço = amortecimento de 2 pontos * interpolação linear do atraso fracionário.
    laco = np.convolve([1 - perda, perda], [1 - fracao, fracao]) * 10 ** (-3 / (freq * sustento))
    # Fase livre, mas magnitude controlada: toda nota tem fundamental firme.
    k = np.arange(1, n // 2 + 1)
    inclinacao = 1.25 - 0.75 * vel * (0.4 + brilho)
    espectro = np.concatenate([[0], k**-inclinacao * rng.uniform(0.75, 1.25, len(k)) * np.exp(1j * rng.uniform(0, TAU, len(k)))])
    pulso = np.fft.irfft(espectro, n)
    pulso -= np.roll(pulso, max(int(n * palheta), 1))
    pulso -= pulso.mean()
    entrada = np.zeros(total)
    entrada[:min(n, total)] = pulso[:total]
    a = np.zeros(n + 3)
    a[0], a[n:n + 3] = 1, -laco
    y = signal.lfilter([1], a, entrada)
    return (y / max(np.abs(y).max(), 1e-9)).astype(np.float32)


def violao(freq, dur, vel, rng):
    """Violão de náilon, com o corpo ressoando em 105 e 215 Hz."""
    y = _corda(freq, dur + 0.25, vel, rng, 0.35, 2.6)
    corpo = 0.5 * _ressoar(y, 105, 6) + 0.35 * _ressoar(y, 215, 8)
    t = _tempo(dur + 0.25)[: len(y)]
    return suavizar_pontas(filtrar(y + corpo, "lowpass", 3800 + 2500 * vel) * _solta(t, dur, 16) * vel, 0.001, 0.02)


def aco(freq, dur, vel, rng):
    """Violão de aço: mais claro e longo que o náilon."""
    y = _corda(freq, dur + 0.3, vel, rng, 0.72, 3.2, 0.13)
    t = _tempo(dur + 0.3)[: len(y)]
    return suavizar_pontas((y + 0.3 * _ressoar(y, 190, 6)) * _solta(t, dur, 14) * vel, 0.001, 0.02)


def cavaquinho(freq, dur, vel, rng):
    """Cordas duplas, curtas e claras."""
    y = _corda(freq, dur + 0.12, vel, rng, 0.8, 0.9, 0.1) + 0.7 * _corda(freq * 1.0012, dur + 0.12, vel, rng, 0.8, 0.8, 0.16)
    t = _tempo(dur + 0.12)[: len(y)]
    return suavizar_pontas(filtrar(y, "bandpass", (320, 6500)) * _solta(t, dur, 30) * vel, 0.001, 0.02)


def guitarra_abafada(freq, dur, vel, rng):
    """Guitarra limpa abafada com a palma da mão."""
    y = _corda(freq, min(dur, 0.22) + 0.1, vel, rng, 0.62, 0.32, 0.12)
    return suavizar_pontas(filtrar(np.tanh(1.8 * y), "bandpass", (240, 4200)) * vel, 0.001, 0.03)


def _ressoar(x, freq, q):
    b, a = signal.iirpeak(freq, q, fs=SR)
    return signal.lfilter(b, a, x).astype(np.float32)


# ------------------------------------------------------------ sintetizadores

def dedilhado(freq, dur, vel, rng):
    """Pluck solar: serra aditiva em que o agudo fecha antes do grave."""
    t = _tempo(0.9)
    k = np.arange(1, int(min(18, 11_000 / freq)) + 1)
    y = _parciais(t, freq, k, 1 / k, 4.2 + (3.4 - 1.8 * vel) * k)
    y += 0.4 * _parciais(t, freq * 1.004, k, 1 / k, 4.6 + 3.2 * k)
    return suavizar_pontas(y * vel, 0.002, 0.05)


def arpejo_serra(freq, dur, vel, rng):
    """Serra com filtro fechado, para o arpejo noturno."""
    t = _tempo(dur + 0.3)
    k = np.arange(1, int(min(16, 6500 / freq)) + 1)
    y = sum(_parciais(t, freq * 2 ** (c / 1200), k, 1 / k, 2.4 + (2.6 - 1.4 * vel) * k, rng) for c in (-6, 6))
    return suavizar_pontas(y * _solta(t, dur, 14) * vel * 0.5, 0.003, 0.03)


def solo_macio(freq, dur, vel, rng):
    """Solo de onda quadrada filtrada, com vibrato que chega devagar."""
    t = _tempo(dur + 0.25)
    vibrato = 0.12 * np.clip((t - 0.25) / 0.4, 0, 1) * np.sin(TAU * 5.1 * t) - 0.35 * np.exp(-t * 55)
    y = _ler_tabela(_tabela(freq, [1, 0.12, 0.33, 0.05, 0.18, 0.02, 0.09]), freq, t, 0, vibrato)
    env = np.minimum(t / 0.02, 1) * (0.75 + 0.25 * np.exp(-t * 4)) * _solta(t, dur, 12)
    return suavizar_pontas(filtrar(y, "lowpass", 1500 + 1500 * vel) * env * vel, 0.002, 0.03)


def assobio(freq, dur, vel, rng):
    """Assobio humano: quase senoide, um pouco de ar e afinação viva."""
    t = _tempo(dur + 0.16)
    deriva = 0.10 * np.clip((t - 0.15) / 0.3, 0, 1) * np.sin(TAU * 5.4 * t + rng.uniform(0, 3)) - 0.7 * np.exp(-t * 38)
    y = _ler_tabela(_tabela(freq, [1, 0.05, 0.02]), freq, t, 0, deriva)
    ar = _ruido(len(t), rng, (freq * 0.85, freq * 1.2)) * 0.10
    env = np.minimum(t / 0.035, 1) * _solta(t, dur, 22)
    return suavizar_pontas((y + ar) * env * vel, 0.003, 0.03)


def _massa(freq, dur, harmonicos, corte, ataque, soltura, rng, abertura=7.0, vibrato=0.0):
    """Camada sustentada: três vozes por canal, desafinadas e com fases livres."""
    t = _tempo(dur + soltura * 1.6)
    k = np.arange(1, len(harmonicos) + 1)
    tab = _tabela(freq, np.array(harmonicos) / (1 + (k * freq / corte) ** 3))
    lados = []
    for _ in range(2):
        y = np.zeros(len(t), dtype=np.float32)
        for cents in (-abertura, 0.0, abertura):
            v = vibrato * np.sin(TAU * rng.uniform(4.6, 5.6) * t + rng.uniform(0, TAU)) if vibrato else None
            y += _ler_tabela(tab, freq * 2 ** ((cents + rng.uniform(-1, 1)) / 1200), t, rng.uniform(), v)
        lados.append(y / 3)
    sobe = 0.5 - 0.5 * np.cos(np.pi * np.clip(t / ataque, 0, 1))
    return np.stack(lados, 1) * (sobe * _solta(t, dur, 4.5 / soltura))[:, None]


def colchao(freq, dur, vel, rng):
    """Pad quente de serra filtrada."""
    k = np.arange(1, 25)
    return suavizar_pontas(_massa(freq, dur, k**-1.1, 900 + 900 * vel, 0.45, 0.8, rng) * vel, 0.01, 0.1)


def nevoa(freq, dur, vel, rng):
    """Pad etéreo: poucos harmônicos e entrada bem lenta."""
    return suavizar_pontas(_massa(freq, dur, [1, 0.35, 0.22, 0.05, 0.08], 2400, 1.1, 1.6, rng, 9) * vel, 0.01, 0.15)


def cordas(freq, dur, vel, rng):
    """Naipe de cordas discreto."""
    k = np.arange(1, 21)
    return suavizar_pontas(_massa(freq, dur, k**-0.9, 1500 + 1200 * vel, 0.28, 0.45, rng, 10, 0.08) * vel, 0.01, 0.08)


def coro(freq, dur, vel, rng):
    """Vozes em 'hum': harmônicos moldados por formantes de boca fechada."""
    f = np.arange(1, 25) * freq
    formantes = sum(g * np.exp(-((f - c) / w) ** 2) for c, w, g in ((330, 170, 1.0), (820, 260, 0.28), (2500, 500, 0.05)))
    return suavizar_pontas(_massa(freq, dur, formantes + 0.01, 4000, 0.12, 0.3, rng, 11, 0.12) * vel, 0.01, 0.06)


# ------------------------------------------------------------------- baixos

def baixo_dedo(freq, dur, vel, rng):
    """Baixo elétrico tocado com o dedo; os harmônicos o fazem existir no celular."""
    t = _tempo(dur + 0.1)
    k = np.arange(1, 13)
    amps = np.array([1, 0.62, 0.42, 0.26, 0.18, 0.12, 0.08, 0.06, 0.04, 0.03, 0.02, 0.015]) * np.where(k > 2, 0.4 + 0.8 * vel, 1)
    y = _parciais(t, freq, k, amps, 0.8 + 1.1 * k, rng)
    y += 0.12 * vel * filtrar(rng.standard_normal(len(t)).astype(np.float32), "lowpass", 700) * np.exp(-t * 110)
    return suavizar_pontas(np.tanh(1.3 * y) * _solta(t, dur, 38) * vel, 0.004, 0.02)


def baixo_acustico(freq, dur, vel, rng):
    """Contrabaixo em pizzicato: redondo e curto."""
    t = _tempo(min(dur, 0.9) + 0.18)
    desliza = 0.25 * np.exp(-t * 40)
    y = sum(a * np.exp(-q * t) * _ler_tabela(_tabela(freq * k, [1]), freq * k, t, 0, desliza)
            for k, a, q in ((1, 1, 2.6), (2, 0.55, 4.5), (3, 0.3, 7), (4, 0.16, 10), (5, 0.08, 14)))
    y += 0.1 * filtrar(rng.standard_normal(len(t)).astype(np.float32), "bandpass", (300, 1400)) * np.exp(-t * 130)
    return suavizar_pontas(y * _solta(t, dur, 24) * vel, 0.004, 0.03)


def baixo_sub(freq, dur, vel, rng):
    """Grave de senoide com segundo e terceiro harmônicos audíveis."""
    t = _tempo(dur + 0.12)
    y = _parciais(t, freq, (1, 2, 3, 4), (1, 0.4, 0.18, 0.07), (0.3, 0.8, 1.6, 2.4))
    return suavizar_pontas(np.tanh(1.2 * y) * _solta(t, dur, 28) * vel, 0.01, 0.02)


def baixo_serra(freq, dur, vel, rng):
    """Baixo analógico com filtro que fecha a cada nota."""
    t = _tempo(dur + 0.08)
    k = np.arange(1, int(1800 / freq) + 1)
    y = _parciais(t, freq, k, 1 / k, 0.5 + (1.5 - 0.7 * vel) * k)
    return suavizar_pontas(np.tanh(1.2 * y) * _solta(t, dur, 45) * vel, 0.004, 0.02)


# ---------------------------------------------------------------- percussões

def _tambor(dur, f0, f1, queda_f, queda, vel, clique=0.0, rng=None):
    """Pele: senoide que cai de f0 para f1."""
    t = _tempo(dur)
    fase = TAU * (f1 * t + (f0 - f1) * (1 - np.exp(-t * queda_f)) / queda_f)
    y = np.sin(fase) * np.exp(-t * queda)
    if clique:
        y += clique * filtrar(rng.standard_normal(len(t)).astype(np.float32), "bandpass", (900, 5000)) * np.exp(-t * 220)
    return suavizar_pontas(y * vel, 0.001, 0.03)


def bumbo(vel, rng):
    return np.tanh(1.7 * _tambor(0.42, 150, 50, 32, 8.5, vel, 0.35, rng))


def bumbo_macio(vel, rng):
    return _tambor(0.4, 105, 48, 26, 9, vel, 0.06, rng)


def surdo(vel, rng):
    return _tambor(0.6, 92, 64, 18, 5.5, vel, 0.08, rng)


def zabumba(vel, rng):
    return _tambor(0.5, 120, 68, 24, 7, vel, 0.15, rng)


def bacalhau(vel, rng):
    """A vareta na pele de baixo da zabumba."""
    t = _tempo(0.1)
    return suavizar_pontas((_ruido(len(t), rng, (900, 4200)) * 1.3 + 0.4 * np.sin(TAU * 310 * t)) * np.exp(-t * 60) * vel)


def conga(vel, rng):
    return _tambor(0.35, 250, 205, 30, 12, vel, 0.25, rng)


def conga_grave(vel, rng):
    return _tambor(0.42, 180, 150, 28, 9.5, vel, 0.18, rng)


def pisada(vel, rng):
    """Pé no assoalho de madeira."""
    t = _tempo(0.35)
    madeira = _ruido(len(t), rng, (120, 520)) * np.exp(-t * 32) * 1.6
    return suavizar_pontas((_tambor(0.35, 110, 62, 40, 13, 1.0) + madeira) * vel)


def peito(vel, rng):
    """Mão aberta no peito."""
    t = _tempo(0.22)
    return suavizar_pontas((np.sin(TAU * 128 * t) * np.exp(-t * 24) + 1.5 * _ruido(len(t), rng, (300, 1500)) * np.exp(-t * 65)) * vel)


def caixa(vel, rng):
    t = _tempo(0.26)
    pele = 0.5 * np.sin(TAU * 188 * t + 1.5 * np.exp(-t * 60)) * np.exp(-t * 26)
    return suavizar_pontas((pele + 1.1 * _ruido(len(t), rng, (1100, 7800)) * np.exp(-t * 21)) * vel)


def escova(vel, rng):
    """Caixa com vassourinha."""
    t = _tempo(0.24)
    return suavizar_pontas(_ruido(len(t), rng, (1500, 6500)) * np.minimum(t / 0.012, 1) * np.exp(-t * 20) * vel)


def aro(vel, rng):
    t = _tempo(0.09)
    y = np.sin(TAU * 1650 * t) * np.exp(-t * 75) + 0.6 * np.sin(TAU * 820 * t) * np.exp(-t * 60)
    return suavizar_pontas((y + 0.4 * _ruido(len(t), rng, (1500, 6000)) * np.exp(-t * 170)) * vel, 0.0005)


def palma(vel, rng):
    """Três pessoas batendo palma quase juntas."""
    t = _tempo(0.3)
    y = np.zeros((len(t), 2), dtype=np.float32)
    for atraso in (0, rng.uniform(0.007, 0.012), rng.uniform(0.016, 0.026)):
        s = np.maximum(t - atraso, 0)
        c = rng.uniform(1000, 1500)
        golpe = _ruido(len(t), rng, (c * 0.7, c * 2.3)) * np.exp(-s * 55) * (t >= atraso)
        p = rng.uniform(0.3, 0.7)
        y += np.stack([golpe * p, golpe * (1 - p)], 1)
    y += np.stack([_ruido(len(t), rng, (900, 3500)) * np.exp(-t * 20) * 0.12 for _ in range(2)], 1)
    return suavizar_pontas(y * 1.6 * vel)


def estalo(vel, rng):
    """Estalo de dedos."""
    t = _tempo(0.14)
    f = rng.uniform(1900, 2300)
    y = 1.4 * _ruido(len(t), rng, (f * 0.75, f * 1.6)) * np.exp(-t * 70) + 0.35 * np.sin(TAU * f * t) * np.exp(-t * 95)
    return suavizar_pontas(y * vel, 0.0015)


def chimbal(vel, rng):
    t = _tempo(0.09)
    return suavizar_pontas(filtrar(rng.standard_normal(len(t)).astype(np.float32), "highpass", 7000, 3) * np.exp(-t * (95 - 35 * vel)) * vel)


def chimbal_aberto(vel, rng):
    t = _tempo(0.34)
    return suavizar_pontas(filtrar(rng.standard_normal(len(t)).astype(np.float32), "highpass", 6500, 3) * np.exp(-t * 13) * vel)


def shaker(vel, rng):
    t = _tempo(0.12)
    env = np.minimum(t / 0.022, 1) * np.exp(-np.maximum(t - 0.022, 0) * 48)
    return suavizar_pontas(_ruido(len(t), rng, (4200, 11_000)) * env * vel)


def pandeiro(vel, rng):
    """Platinelas do pandeiro."""
    t = _tempo(0.16)
    metal = sum(np.sin(TAU * f * t + rng.uniform(0, TAU)) for f in rng.uniform(5200, 9800, 6)) / 6
    y = (metal + 0.9 * _ruido(len(t), rng, (4500, 11_500))) * np.exp(-t * 34)
    return suavizar_pontas(y * vel)


def pandeiro_pele(vel, rng):
    return _tambor(0.28, 135, 98, 30, 14, vel, 0.2, rng)


def tamborim(vel, rng):
    t = _tempo(0.11)
    y = np.sin(TAU * 640 * t + 0.8 * np.exp(-t * 90)) * np.exp(-t * 46) + 0.7 * _ruido(len(t), rng, (1200, 5500)) * np.exp(-t * 90)
    return suavizar_pontas(y * vel, 0.0008)


def triangulo(vel, rng):
    """Triângulo preso na mão."""
    return _triangulo(0.07, 60, vel)


def triangulo_aberto(vel, rng):
    return _triangulo(0.32, 11, vel)


def _triangulo(dur, queda, vel):
    t = _tempo(dur)
    y = _parciais(t, 1, (3950, 6230, 8870, 11_400), (0.6, 0.8, 0.5, 0.3), (queda, queda * 1.1, queda * 1.4, queda * 1.8))
    return suavizar_pontas(y * vel, 0.001)


def bloco(vel, rng):
    """Bloco de madeira."""
    t = _tempo(0.1)
    y = _parciais(t, 1, (1050, 1720), (1, 0.4), (55, 80))
    return suavizar_pontas(y * vel, 0.0008)


def tique(vel, rng):
    """Relógio de parede: metade 'tique'."""
    return _escapo(2350, vel, rng)


def taque(vel, rng):
    return _escapo(1780, vel, rng)


def _escapo(freq, vel, rng):
    t = _tempo(0.07)
    y = np.sin(TAU * freq * t) * np.exp(-t * 130) + 0.8 * _ruido(len(t), rng, (freq * 0.8, freq * 3)) * np.exp(-t * 260)
    return suavizar_pontas((y + 0.3 * np.sin(TAU * 420 * t) * np.exp(-t * 90)) * vel, 0.0005)


def prato_suave(vel, rng):
    """Prato tocado com baqueta de feltro."""
    t = _tempo(1.8)
    y = np.stack([_ruido(len(t), rng, (3200, 11_000)) for _ in range(2)], 1)
    return suavizar_pontas(y * (np.minimum(t / 0.015, 1) * np.exp(-t * 2.6))[:, None] * vel, 0.002, 0.2)


def vinil(dur, rng):
    """Chiado baixo e estalinhos esparsos de disco."""
    n = int(dur * SR)
    y = _ruido(n, rng, (500, 6000), 1) * 0.05
    pos = rng.integers(0, n, int(dur * 7))
    pulso = np.zeros(n, dtype=np.float32)
    pulso[pos] = rng.choice([-1, 1], len(pos)) * rng.pareto(2.5, len(pos)).clip(0, 4)
    return estereo_largo(y + filtrar(pulso, "bandpass", (1000, 5500)) * 0.9, rng)


def estereo_largo(x, rng):
    """Abre um sinal mono de fundo no estéreo com pequeno atraso."""
    return np.stack([x, np.roll(x, int(0.011 * SR))], 1)


def subida_ar(dur, rng):
    """Ar que cresce até a virada de seção."""
    n = int(dur * SR)
    t = np.linspace(0, 1, n, dtype=np.float32)
    grave, agudo = (np.stack([_ruido(n, rng, f) for _ in range(2)], 1) for f in ((500, 2200), (2200, 8000)))
    y = grave * ((1 - t) * t)[:, None] * 2 + agudo * (t**2.5)[:, None]
    return suavizar_pontas(y, 0.05, 0.02)
