"""Os estilos das trilhas da Matiz: harmonia, naipes e arranjo de cada um.

Acordes em graus do tom maior de referência ('6m9' = sexto grau menor com nona;
'b7' = sétimo abaixado); dois acordes separados por espaço dividem o compasso.
Nos arranjos, passo = semicolcheia (0 a 15) e cada naipe entra conforme a
energia do compasso, para a música crescer com a narrativa.
"""

from trilha import Canal, Estilo

VIRADA = Canal(-35, reverb=0.25, corta=300)

CELULAS_CALMAS = (((0, 4), (6, 2), (8, 6)), ((2, 2), (4, 4), (10, 5)), ((0, 6), (8, 2), (10, 6)), ((4, 3), (7, 5), (12, 4)))
CELULAS_LEVES = (((0, 2), (3, 3), (6, 2), (10, 4)), ((2, 2), (4, 2), (7, 3), (12, 3)), ((0, 3), (3, 3), (8, 2), (11, 4)),
                 ((0, 2), (2, 2), (6, 4), (12, 2), (14, 2)))
CELULAS_SAMBA = (((0, 2), (3, 2), (5, 3), (10, 3)), ((2, 2), (5, 2), (7, 4), (13, 3)), ((0, 3), (3, 2), (6, 2), (9, 4)),
                 ((1, 2), (4, 2), (7, 2), (9, 2), (12, 3)))


def _acorde(m, c, canal, instrumento, passo, dur, vel, n=4, baixo=52, alto=74, espalha=0.0, desce=False):
    """Toca o acorde do momento com as vozes conduzidas e, se pedido, arpejadas."""
    if len(c.acordes) > 1 and passo < 8 < passo + dur - 0.5:
        # Dois acordes no compasso: a nota longa troca de harmonia no meio.
        _acorde(m, c, canal, instrumento, 8, passo + dur - 8, vel, n, baixo, alto, espalha, desce)
        dur = 8 - passo
    vozes = m.vozes(c.acorde(passo), n, baixo, alto, canal)
    for i, nota in enumerate(reversed(vozes) if desce else vozes):
        m.toca(canal, instrumento, nota, c, passo, dur, vel * (1 - 0.05 * i), atraso=i * espalha)


def _baixo(m, c, instrumento, passo, dur, vel, intervalo=0, piso=31):
    """Toca raiz, quinta (7) ou oitava (12) do acorde do momento."""
    a = c.acorde(passo)
    if intervalo == 7 and (a.raiz + 7) % 12 not in a.notas:
        intervalo = 0
    m.toca("baixo", instrumento, m.grave(a.baixo if not intervalo else a.raiz, piso) + intervalo, c, passo, dur, vel)


def _proximo(m, c):
    """Raiz do acorde seguinte, para o baixo se aproximar dele."""
    i = c.indice + 1
    return m.compassos[i].acordes[0].baixo if i < len(m.compassos) else m.acorde_final.baixo


def _fecha_frase(c):
    """Verdadeiro no compasso em que cabe uma virada de bateria."""
    return c.na_secao % 4 == 3 or (c.ultimo_da_secao and c.na_secao >= 1)


# ------------------------------------------------------------------ arranjos

def lofi_manha(m, c):
    e, par = c.energia, c.na_secao % 2
    _acorde(m, c, "teclas", "rhodes", 0, 6.5, 0.62, espalha=0.012)
    _acorde(m, c, "teclas", "rhodes", 10 if par else 7, 5, 0.42, espalha=0.008)
    if e >= 0.3:
        _baixo(m, c, "baixo_dedo", 0, 5, 0.8)
        _baixo(m, c, "baixo_dedo", 7, 2, 0.5, 7)
        _baixo(m, c, "baixo_dedo", 10, 4, 0.7, 12 if par else 0)
        m.padrao("bumbo", "bumbo_macio", c, ("8.....5...7.....", "8......4..7..3..")[par])
        m.padrao("pratos", "chimbal", c, ("5.3.6.3.5.3.6.32", "5.3.6.325.3.6.3.")[par])
    if e >= 0.45:
        m.padrao("caixa", "aro" if e < 0.7 else "escova", c, "....8.......8..2" if not _fecha_frase(c) else "....8..3....8.45")
    if e >= 0.7:
        _acorde(m, c, "colchao", "colchao", 0, 15, 0.5, 3, 55, 72)
    m.melodia(c, vel=0.62, minimo=0.5)


def pop_solar(m, c):
    e, notas = c.energia, m.vozes(c.acorde(), 3, 60, 79, "plucks")
    desenho = (0, 1, 2, 1, 0, 2, 1, 2) if c.na_secao % 2 else (2, 1, 0, 1, 2, 0, 1, 0)
    for i, qual in enumerate(desenho):
        if e >= 0.4 or i % 2 == 0:
            m.toca("plucks", "dedilhado", notas[qual] + (12 if i == 6 and e > 0.75 else 0), c, i * 2, 2, 0.75 if i % 2 == 0 else 0.55)
    if e >= 0.3:
        for passo, vel in ((0, 0.85), (3, 0.6), (6, 0.7), (8, 0.75), (11, 0.6), (14, 0.6)) if e >= 0.6 else ((0, 0.8), (8, 0.65)):
            _baixo(m, c, "baixo_sub", passo, 2.6 if e >= 0.6 else 7, vel)
    if e >= 0.45:
        m.padrao("palmas", "palma", c, "....8.......8..." if not _fecha_frase(c) else "....8.......8.67")
        m.padrao("pratos", "shaker", c, "5373537353735373", 0.8)
    if e >= 0.6:
        m.padrao("bumbo", "bumbo", c, "9...8...9...8...")
    if e >= 0.7:
        _acorde(m, c, "colchao", "colchao", 0, 15, 0.6, 3, 55, 74)
    m.melodia(c, vel=0.7, minimo=0.6)


def bossa_eletronica(m, c):
    e, par = c.energia, c.na_secao % 2
    batida = ((0, 2), (3, 2.5), (6, 3), (10, 2.5), (13, 2.5)) if par else ((0, 2.5), (4, 2), (7, 3), (11, 2), (14, 2))
    for passo, dur in batida:
        _acorde(m, c, "violao", "violao", passo, dur, 0.68 if passo in (0, 7, 10) else 0.52, 4, 52, 71, 0.004)
    for i, passo in enumerate((0, 3, 4, 7, 8, 11, 12, 15) if e >= 0.55 else (0, 4, 8, 12)):
        if e >= 0.3 and (e < 0.55 or i % 2 == 0 or passo in (3, 11)):
            _baixo(m, c, "baixo_acustico", passo, 3, 0.8 if passo % 8 == 0 else 0.6, 7 if passo in (4, 12, 3, 11) and i % 4 else 0)
    if e >= 0.35:
        m.padrao("shaker", "shaker", c, "7354735473547354", 0.8)
    if e >= 0.5:
        m.padrao("aro", "aro", c, "8..7..8...7..7.." if not _fecha_frase(c) else "8..7..8...7..756")
    if e >= 0.65:
        m.padrao("bumbo", "bumbo_macio", c, "7..47..47..47..4")
        _acorde(m, c, "nevoa", "nevoa", 0, 15, 0.5, 3, 57, 74)
    m.melodia(c, vel=0.6, minimo=0.5)


def house_leve(m, c):
    e, par = c.energia, c.na_secao % 2
    for passo, dur in ((2, 1.6), (5, 1.4), (10, 1.6), (13, 2)) if par else ((2, 1.6), (7, 1.4), (10, 2.4)):
        _acorde(m, c, "orgao", "orgao", passo, dur, 0.68 if passo in (2, 10) else 0.52, 4, 55, 74)
    if e >= 0.3:
        _acorde(m, c, "cordas", "cordas", 0, 15.5, 0.55, 3, 60, 79)
        m.padrao("bumbo", "bumbo" if e >= 0.5 else "bumbo_macio", c, "9...9...9...9..." if e >= 0.45 else "8.......8.......")
    if e >= 0.45:
        m.padrao("pratos", "chimbal", c, "3.3.3.3.3.3.3.34" if e < 0.7 else "3234323432343234", 0.9)
        m.padrao("pratos", "chimbal_aberto", c, "..6...6...6...6.", 0.8)
        for passo, salto, vel in ((0, 0, 0.8), (3, 12, 0.55), (6, 0, 0.7), (10, 0, 0.75), (12, 7, 0.55), (14, 12, 0.6)):
            _baixo(m, c, "baixo_serra", passo, 1.6, vel, salto)
    if e >= 0.6:
        m.padrao("palmas", "palma", c, "....8.......8..." if not _fecha_frase(c) else "....8.......8..5")
    m.melodia(c, vel=0.6, minimo=0.7)


def piano_intimo(m, c):
    e = c.energia
    vozes = m.vozes(c.acorde(), 3, 57, 74, "piano")
    baixo = m.grave(c.acorde().baixo, 36)
    m.toca("piano", "piano", baixo, c, 0, 14, 0.6)
    m.toca("piano", "piano", baixo + (7 if (c.acorde().raiz + 7) % 12 in c.acorde().notas and baixo % 12 == c.acorde().raiz else 12),
           c, 4 if e >= 0.45 else 8, 10, 0.4)
    if e >= 0.45:
        for i, passo in enumerate((2, 6, 8, 10, 12, 14) if e >= 0.65 else (6, 8, 12)):
            m.toca("piano", "piano", vozes[(0, 1, 2, 1, 2, 1)[i]], c, passo, 5, 0.42 + 0.05 * (i % 2))
    else:
        for i, nota in enumerate(vozes):
            m.toca("piano", "piano", nota, c, 2 + i * 2, 11, 0.42)
    if e >= 0.6:
        _acorde(m, c, "cordas", "cordas", 0, 15.5, 0.5, 3, 55, 74)
    if e >= 0.8:
        m.toca("cordas", "cordas", m.grave(c.acorde().raiz, 43), c, 0, 15.5, 0.5)
    m.melodia(c, vel=0.68, minimo=0.35, oitava=0)


def percussao_corporal(m, c):
    e, par = c.energia, c.na_secao % 2
    m.padrao("estalos", "estalo", c, "....7.......7..." if e < 0.5 else ("....7.......7.4.", "..4.7.......7..3")[par])
    m.padrao("pes", "pisada", c, "8.......8......." if e < 0.4 else ("8.....6.8.......", "8..5....8.6.....")[par])
    if e >= 0.45:
        m.padrao("peito", "peito", c, ("...5..5....5..5.", "..5..5...5.5....")[par])
        for passo, dur in ((0, 3), (6, 2), (8, 5)) if par else ((0, 5), (10, 3)):
            _baixo(m, c, "baixo_acustico", passo, dur, 0.7)
    if e >= 0.6:
        m.padrao("palmas", "palma", c, "....8.......8..." if not _fecha_frase(c) else "....8..5..6.8.88")
        m.padrao("mao", "shaker", c, "4.6.4.6.4.6.4.6.")
    if e >= 0.35:
        _acorde(m, c, "coro", "coro", 0, 5 if par else 14, 0.6, 3, 52, 69)
        if par:
            _acorde(m, c, "coro", "coro", 8, 6, 0.5, 3, 52, 69)
    m.melodia(c, vel=0.7, minimo=0.65)


def tensao_leve(m, c):
    e, a = c.energia, c.acorde()
    m.padrao("relogio", "tique", c, "7.......7.......")
    m.padrao("relogio", "taque", c, "....6.......6...")
    _acorde(m, c, "nevoa", "nevoa", 0, 15.5, 0.55, 3, 52, 69)
    if e >= 0.3:
        raiz = m.grave(a.baixo, 33)
        for passo in range(0, 16, 2 if e >= 0.5 else 4):
            m.toca("baixo", "baixo_serra", raiz, c, passo, 1.3, 0.75 if passo % 8 == 0 else 0.5)
    if e >= 0.45:
        notas = m.vozes(a, 3, 62, 79, "pulso")
        for passo in range(0, 16, 2):
            m.toca("pulso", "guitarra_abafada", notas[(0, 1, 2, 1)[passo // 2 % 4]], c, passo, 1.5, 0.6 if passo % 6 == 0 else 0.42)
    if e >= 0.6:
        m.padrao("bumbo", "bumbo_macio", c, "8..5....8..5....")
        m.padrao("pratos", "chimbal", c, "3232323232323232")
    if e >= 0.75:
        m.padrao("caixa", "aro", c, "......5.....6..4" if not _fecha_frase(c) else "......5...5.6.67")
        _acorde(m, c, "cordas", "cordas", 0, 15.5, 0.5, 3, 60, 77)


def funk_minimal(m, c):
    e, par = c.energia, c.na_secao % 2
    levada = (((0, 2.4, 0), (3, 0.8, 0), (6, 1.4, 12), (8, 1.6, 0), (11, 1.2, 7), (14, 1.4, 12)),
              ((0, 2.4, 0), (4, 0.8, 7), (7, 1.6, 12), (10, 1.6, 0), (13, 0.8, 7)))[(par + m.semente) % 2]
    for passo, dur, salto in levada:
        _baixo(m, c, "baixo_dedo", passo, dur, 0.92 if passo == 0 else 0.7, salto)
    if e >= 0.3:
        m.padrao("bumbo", "bumbo", c, ("9.....6.8.......", "9.....5..67.....")[par])
        m.padrao("pratos", "chimbal", c, "6.4.6.4.6.4.6.4." if e < 0.6 else "6345634563456345")
    if e >= 0.4:
        m.padrao("caixa", "caixa" if e >= 0.65 else "estalo", c, "....8.......8..." if not _fecha_frase(c) else "....8..3..3.8.56")
    if e >= 0.5:
        for passo in ((2, 5, 10, 13) if par else (2, 7, 10, 15)):
            _acorde(m, c, "guitarra", "guitarra_abafada", passo, 1, 0.7 if passo in (2, 10) else 0.5, 3, 60, 76, 0.003)
    if e >= 0.65:
        _acorde(m, c, "teclas", "rhodes", 0, 10, 0.5, 4, 53, 72)
        m.padrao("conga", "conga", c, "..5...5...55..5.")
        m.padrao("conga", "conga_grave", c, ".......6......6.")
    m.melodia(c, vel=0.65, minimo=0.7)


def ambiente_calmo(m, c):
    e = c.energia
    _acorde(m, c, "nevoa", "nevoa", 0, 15.8, 0.6, 4, 52, 72)
    m.toca("fundo", "colchao", m.grave(c.acorde().baixo, 40), c, 0, 15.8, 0.5)
    rng = m.sorteio(f"gotas{c.indice}")
    seguras = [n for n in m.vozes(c.acorde(), 4, 69, 88, "gotas")]
    for passo in sorted(rng.choice([0, 3, 4, 6, 8, 10, 11, 14], 2 + round(3 * e), replace=False)):
        m.toca("gotas", "kalimba", seguras[int(rng.integers(4))], c, int(passo), 6, float(rng.uniform(0.35, 0.65)))
    if e >= 0.6:
        _baixo(m, c, "baixo_sub", 0, 13, 0.5)
    m.melodia(c, vel=0.5, minimo=0.6)


def marimba_curiosa(m, c):
    e, par = c.energia, c.na_secao % 2
    notas = m.vozes(c.acorde(), 3, 60, 77, "marimba")
    for passo, qual in ((0, 0), (3, 1), (6, 2), (8, 0), (10, 1), (13, 2)) if par else ((0, 2), (2, 1), (5, 0), (8, 2), (11, 1), (14, 0)):
        m.toca("marimba", "marimba", notas[qual], c, passo, 2, 0.75 if passo % 8 == 0 else 0.55)
    if e >= 0.3:
        for passo, salto in ((0, 0), (6, 7), (8, 0), (14, 7)) if e >= 0.5 else ((0, 0), (8, 7)):
            _baixo(m, c, "baixo_acustico", passo, 1.8, 0.8 if passo % 8 == 0 else 0.6, salto)
    if e >= 0.4:
        m.padrao("estalos", "estalo", c, "....7.......7...")
        m.padrao("madeira", "bloco", c, ("..5...4...5..4..", "..5...4..45.....")[par])
    if e >= 0.6:
        m.padrao("shaker", "shaker", c, "5.6.5.6.5.6.5.6.")
        m.padrao("bumbo", "bumbo_macio", c, "8.......8.....4." if not _fecha_frase(c) else "8.......8...5.6.")
    if e >= 0.75:
        for passo in (4, 12):
            _acorde(m, c, "cordas", "violao", passo, 1, 0.6, 3, 62, 78, 0.003)
    m.melodia(c, vel=0.72, minimo=0.5)


def synth_noturno(m, c):
    e = c.energia
    notas = m.vozes(c.acorde(), 4, 57, 74, "arpejo")
    ciclo = (0, 2, 1, 3, 2, 1) if c.na_secao % 4 < 2 else (3, 1, 2, 0, 1, 2)
    for i in range(0, 16, 1 if e >= 0.7 else 2):
        m.toca("arpejo", "arpejo_serra", notas[ciclo[(i if e >= 0.7 else i // 2) % 6]], c, i, 1.2, 0.72 if i % 4 == 0 else 0.45)
    _acorde(m, c, "colchao", "colchao", 0, 15.5, 0.55, 3, 52, 69)
    if e >= 0.35:
        for passo in range(0, 16, 2):
            _baixo(m, c, "baixo_serra", passo, 1.5, 0.8 if passo % 4 == 0 else 0.6, 12 if passo in (6, 14) and e >= 0.6 else 0)
    if e >= 0.5:
        m.padrao("bumbo", "bumbo", c, "9.......9.5.....")
        m.padrao("pratos", "chimbal", c, "4.6.4.6.4.6.4.6.")
        m.padrao("caixa", "caixa", c, "....8.......8..." if not _fecha_frase(c) else "....8.......8.67")
    m.melodia(c, vel=0.62, minimo=0.6)


def samba_leve(m, c):
    e, par = c.energia, c.na_secao % 2
    batida = ((0, 2), (3, 1.5), (5, 2), (8, 1.5), (10, 2), (13, 2)) if par else ((1, 1.5), (3, 2), (6, 1.5), (8, 2), (11, 1.5), (14, 1.5))
    for passo, dur in batida:
        _acorde(m, c, "violao", "violao", passo, dur, 0.66 if passo in (3, 8, 10) else 0.52, 4, 52, 71, 0.003)
    if e >= 0.3:
        for passo, salto, dur in ((0, 0, 3), (3, 0, 1), (4, 7, 3), (8, 0, 3), (11, 0, 1), (12, 7, 3)):
            if e >= 0.55 or passo % 4 == 0:
                _baixo(m, c, "baixo_acustico", passo, dur, 0.78 if passo % 8 == 4 else 0.6, salto)
        m.padrao("pandeiro", "pandeiro", c, "5264526452645264", 0.9)
        m.padrao("pele", "pandeiro_pele", c, "6...3..46...3..4")
    if e >= 0.45:
        m.padrao("surdo", "surdo", c, "4...8...4...8..." if not _fecha_frase(c) else "4...8...4..58.5.")
    if e >= 0.55:
        m.padrao("tamborim", "tamborim", c, "7.5.76.5.7.57.5.")
    if e >= 0.7:
        for passo in (0, 2, 3, 5, 7, 8, 10, 11, 13, 15):
            _acorde(m, c, "cavaco", "cavaquinho", passo, 0.9, 0.7 if passo in (0, 3, 7, 10, 13) else 0.45, 3, 67, 83, 0.002, passo % 2 == 1)
    m.melodia(c, vel=0.66, minimo=0.5)


def baiao_digital(m, c):
    e, par = c.energia, c.na_secao % 2
    m.padrao("triangulo", "triangulo", c, "6.446.446.446.44" if e >= 0.4 else "5...5...5...5...")
    m.padrao("triangulo", "triangulo_aberto", c, "..6...6...6...6." if e >= 0.4 else "..5.......5.....")
    m.padrao("zabumba", "zabumba", c, "8..8....8..8...." if not _fecha_frase(c) else "8..8....8..8..6.")
    if e >= 0.4:
        m.padrao("bacalhau", "bacalhau", c, "......6...4...6.")
        for passo, salto, dur in ((0, 0, 2.6), (3, 0, 3), (8, 0, 2.6), (11, 7, 3)):
            _baixo(m, c, "baixo_sub", passo, dur, 0.8 if passo in (0, 8) else 0.65, salto)
    for passo in (2, 6, 10, 14):
        _acorde(m, c, "sanfona", "sanfona", passo, 1.3, 0.6 if passo in (6, 14) else 0.5, 3, 57, 74)
    if e >= 0.6:
        notas = m.vozes(c.acorde(), 3, 64, 81, "plucks")
        for i, passo in enumerate((0, 3, 6, 8, 11, 14)):
            m.toca("plucks", "dedilhado", notas[(0, 1, 2, 1, 2, 0)[i] if par else (2, 1, 0, 1, 0, 1)[i]], c, passo, 2, 0.6)
    if e >= 0.75:
        m.padrao("palmas", "palma", c, "....7.......7...")
    m.melodia(c, vel=0.68, minimo=0.5)


def folk_aberto(m, c):
    e, par = c.energia, c.na_secao % 2
    if e < 0.45:
        notas = m.vozes(c.acorde(), 4, 52, 72, "cordas")
        for i, passo in enumerate((0, 2, 4, 6, 8, 10, 12, 14)):
            m.toca("cordas", "aco", notas[(0, 2, 1, 3, 2, 1, 3, 2)[i]], c, passo, 6, 0.62 if passo % 8 == 0 else 0.45)
    else:
        for passo, vel in ((0, 0.75), (4, 0.6), (6, 0.45), (10, 0.5), (12, 0.6), (14, 0.42)) if par else ((0, 0.75), (4, 0.6), (6, 0.45), (8, 0.55), (11, 0.5), (14, 0.42)):
            _acorde(m, c, "cordas", "aco", passo, 3.6, vel, 4, 52, 74, 0.009, passo % 4 != 0)
    if e >= 0.3:
        for passo, dur in ((0, 7), (8, 6)) if e < 0.6 else ((0, 5), (6, 2), (8, 6)):
            _baixo(m, c, "baixo_acustico", passo, dur, 0.75)
    if e >= 0.45:
        m.padrao("pes", "pisada", c, "8.......8......." if e < 0.65 else "8.......8.6.....")
        m.padrao("palmas", "palma", c, "....7.......7..." if not _fecha_frase(c) else "....7.......7.56")
    if e >= 0.65:
        m.padrao("shaker", "pandeiro", c, "4.6.4.6.4.6.4.6.")
        _acorde(m, c, "coro", "coro", 0, 15, 0.45, 3, 55, 72)
    m.melodia(c, vel=0.6, minimo=0.55)


# --------------------------------------------------------------------- fichas

_LISTA = (
    Estilo("lofi_manha", "café, foco, sem pressa", "rotina, dicas, bastidor", 78, (70, 88), "F", "maior",
           ("2m9", "513", "1M9", "6m9"), ("4M9", "3m7 6m7", "2m9", "59sus"), "59sus", "169",
           {"teclas": Canal(-20, reverb=0.16), "baixo": Canal(-23, corta=35), "bumbo": Canal(-24, reverb=0.02, corta=35),
            "caixa": Canal(-28, pan=0.1, reverb=0.15), "pratos": Canal(-31, pan=0.25, reverb=0.05),
            "colchao": Canal(-31, reverb=0.3), "melodia": Canal(-24, pan=-0.15, reverb=0.25, eco=0.2, corta=250), "virada": VIRADA},
           lofi_manha, ("teclas", "rhodes", 0.03),
           {"instrumento": "vibrafone", "baixo": 65, "alto": 84, "celulas": CELULAS_CALMAS}, (1.3, 0.5), 0.26, 3.0, fundo=-46, cor=(-1.5, -1.0)),
    Estilo("pop_solar", "otimista, aberto, claro", "anúncio de novidade, antes e depois", 112, (104, 122), "D", "maior",
           ("1add9", "5", "6m7", "4add9"), ("4M7", "1/3", "2m7", "5sus"), "5sus", "1add9",
           {"plucks": Canal(-20, pan=-0.1, reverb=0.2, eco=0.22), "baixo": Canal(-22, corta=35), "bumbo": Canal(-23, reverb=0.02, corta=35),
            "palmas": Canal(-26, reverb=0.25, corta=400), "pratos": Canal(-31, pan=0.3), "colchao": Canal(-28, reverb=0.3, bomba=True),
            "melodia": Canal(-23, pan=0.12, reverb=0.25, eco=0.15, corta=250), "virada": VIRADA},
           pop_solar, ("plucks", "dedilhado", 0.045),
           {"instrumento": "kalimba", "baixo": 69, "alto": 88, "celulas": CELULAS_LEVES}, (1.5, 0.9), 0.0, 2.6, cor=(-3.0, 5.5)),
    Estilo("bossa_eletronica", "brasileiro, elegante, ensolarado", "institucional leve, produto em uso", 72, (66, 78), "D", "maior",
           ("1M9", "67b9", "2m9", "513"), ("4M7", "b79", "3m7 67b9", "2m9 513"), "513", "169",
           {"violao": Canal(-20, pan=-0.12, reverb=0.14), "baixo": Canal(-23, corta=38), "shaker": Canal(-30, pan=0.35),
            "aro": Canal(-30, pan=0.2, reverb=0.2), "bumbo": Canal(-28, reverb=0.02, corta=38), "nevoa": Canal(-30, reverb=0.35),
            "melodia": Canal(-23, pan=0.1, reverb=0.3, eco=0.12, corta=250), "virada": VIRADA},
           bossa_eletronica, ("violao", "violao", 0.05),
           {"instrumento": "vibrafone", "baixo": 66, "alto": 83, "celulas": CELULAS_SAMBA}, (1.4, 0.7), 0.06, 3.0, cor=(-2.5, 3.5)),
    Estilo("house_leve", "movimento, confiança", "ritmo de vendas, cortes rápidos", 120, (116, 124), "A", "maior",
           ("6m9", "4M9", "1M9", "57sus"), ("2m9", "4M7", "6m9", "59sus"), "59sus", "1add9",
           {"orgao": Canal(-21, reverb=0.18, eco=0.15), "cordas": Canal(-26, reverb=0.3, bomba=True), "baixo": Canal(-22, corta=35, bomba=True),
            "bumbo": Canal(-21, reverb=0.01, corta=35), "pratos": Canal(-29, pan=0.15), "palmas": Canal(-26, reverb=0.2, corta=400),
            "melodia": Canal(-25, pan=-0.15, reverb=0.3, eco=0.25, corta=250), "virada": VIRADA},
           house_leve, ("orgao", "rhodes", 0.02),
           {"instrumento": "dedilhado", "baixo": 69, "alto": 86, "celulas": CELULAS_LEVES}, (1.5, 0.9), 0.08, 2.4, piso_baixo=0.45, cor=(-2.0, 5.0)),
    Estilo("piano_intimo", "próximo, sincero, humano", "história de cliente, manifesto, fala da marca", 70, (62, 80), "G", "maior",
           ("1add9", "5/7", "6m7", "4M7"), ("4add9", "1/3", "2m7", "5sus"), "5", "1add9",
           {"piano": Canal(-19, reverb=0.28, corta=45), "cordas": Canal(-27, reverb=0.4), "melodia": Canal(-22, pan=0.08, reverb=0.32, corta=200),
            "virada": Canal(-42, reverb=0.3)},
           piano_intimo, ("piano", "piano", 0.07),
           {"instrumento": "piano", "baixo": 71, "alto": 86, "celulas": CELULAS_CALMAS}, (2.2, 0.6), 0.0, 3.6, cor=(-2.0, 3.0)),
    Estilo("percussao_corporal", "gente, equipe, mão na massa", "equipe, lista de passos, cortes no ritmo", 100, (92, 112), "E", "mixolidio",
           ("1", "b7", "4", "1"), ("4", "1", "b7", "4"), "b7", "1",
           {"estalos": Canal(-24, pan=0.25, reverb=0.2, corta=500), "pes": Canal(-22, reverb=0.06, corta=40), "peito": Canal(-27, pan=-0.2, reverb=0.08, corta=80),
            "palmas": Canal(-24, reverb=0.22, corta=400), "mao": Canal(-32, pan=-0.3), "baixo": Canal(-25, corta=38),
            "coro": Canal(-24, reverb=0.3), "melodia": Canal(-25, pan=0.1, reverb=0.3, corta=250), "virada": VIRADA},
           percussao_corporal, ("coro", "coro", 0.0),
           {"instrumento": "assobio", "baixo": 71, "alto": 86, "celulas": CELULAS_LEVES}, (0.9, 0.8), 0.1, 2.2, piso_baixo=0.45, cor=(-3.0, 2.5)),
    Estilo("tensao_leve", "inquieto, algo escapando", "cena de problema, dado perdido, prazo", 92, (84, 104), "D", "menor",
           ("1madd9", "b6M7", "4m6", "1madd9"), ("b6M7", "b7", "4m7", "5m7"), "5m7", "1sus2",
           {"relogio": Canal(-29, pan=0.2, reverb=0.15, corta=300), "nevoa": Canal(-23, reverb=0.35), "baixo": Canal(-22, corta=38),
            "pulso": Canal(-25, pan=-0.25, reverb=0.15, eco=0.25), "bumbo": Canal(-25, reverb=0.03, corta=38), "pratos": Canal(-33, pan=0.3),
            "caixa": Canal(-31, pan=-0.15, reverb=0.25), "cordas": Canal(-26, reverb=0.35), "virada": VIRADA},
           tensao_leve, ("nevoa", "nevoa", 0.0), {}, (1.8, 0.5), 0.0, 2.8, cor=(-1.5, 1.0)),
    Estilo("funk_minimal", "malandro, direto, seguro", "comparação, dica rápida, humor", 102, (94, 110), "E", "dorico",
           ("1m9", "1m9", "49", "1m9"), ("b7M7", "49", "1m9", "5m7"), "5m7", "1m9",
           {"baixo": Canal(-19, corta=38), "bumbo": Canal(-23, reverb=0.01, corta=38), "caixa": Canal(-26, reverb=0.12), "pratos": Canal(-30, pan=0.25),
            "guitarra": Canal(-26, pan=-0.35, reverb=0.08), "teclas": Canal(-27, pan=0.15, reverb=0.15), "conga": Canal(-31, pan=0.35, reverb=0.1, corta=100),
            "melodia": Canal(-26, pan=0.1, reverb=0.15, eco=0.15, corta=250), "virada": VIRADA},
           funk_minimal, ("teclas", "rhodes", 0.02),
           {"instrumento": "solo_macio", "baixo": 66, "alto": 81, "celulas": CELULAS_LEVES}, (0.7, 0.7), 0.14, 2.2, piso_baixo=0.0, cor=(-2.5, 4.0)),
    Estilo("ambiente_calmo", "respiro, espaço, clareza", "texto na tela, segurança, narração longa", 66, (56, 74), "C", "lidio",
           ("1M9", "2/1", "6m9", "1M7"), ("6m9", "3m7", "#4m7b5", "1M9"), "2/1", "1M9",
           {"nevoa": Canal(-20, reverb=0.45), "fundo": Canal(-27, reverb=0.2, corta=50), "gotas": Canal(-27, pan=0.15, reverb=0.45, eco=0.3, corta=300),
            "baixo": Canal(-28, corta=38), "melodia": Canal(-28, pan=-0.2, reverb=0.4, eco=0.2, corta=250)},
           ambiente_calmo, ("nevoa", "nevoa", 0.0),
           {"instrumento": "vibrafone", "baixo": 67, "alto": 84, "celulas": CELULAS_CALMAS}, (3.2, 0.6), 0.0, 4.0, piso_baixo=0.6, cor=(-3.0, 5.0)),
    Estilo("marimba_curiosa", "curioso, esperto, brincalhão", "pergunta, mito ou verdade, passo a passo", 106, (98, 118), "Bb", "maior",
           ("16", "2m7", "16", "57"), ("4M7", "1/3", "2m7", "57sus"), "57", "16",
           {"marimba": Canal(-20, pan=-0.12, reverb=0.16), "baixo": Canal(-23, corta=38), "estalos": Canal(-28, pan=0.25, reverb=0.18, corta=500),
            "madeira": Canal(-28, pan=-0.35, reverb=0.15, corta=400), "shaker": Canal(-32, pan=0.35), "bumbo": Canal(-26, reverb=0.02, corta=38),
            "cordas": Canal(-29, pan=0.2, reverb=0.15), "melodia": Canal(-23, pan=0.12, reverb=0.2, corta=250), "virada": VIRADA},
           marimba_curiosa, ("marimba", "marimba", 0.06),
           {"instrumento": "kalimba", "baixo": 70, "alto": 87, "celulas": CELULAS_LEVES}, (0.9, 0.7), 0.1, 2.0, cor=(-3.0, 5.0)),
    Estilo("synth_noturno", "noite, painel aceso, foco", "tecnologia, relatórios, integrações", 96, (88, 108), "A", "menor",
           ("1m7", "b6M7", "b3", "b7"), ("4m7", "b6M7", "1m7", "b7sus"), "b7", "1madd9",
           {"arpejo": Canal(-21, pan=0.12, reverb=0.2, eco=0.28), "colchao": Canal(-23, reverb=0.3, bomba=True), "baixo": Canal(-21, corta=35, bomba=True),
            "bumbo": Canal(-23, reverb=0.02, corta=35), "caixa": Canal(-25, reverb=0.4), "pratos": Canal(-31, pan=0.25),
            "melodia": Canal(-24, pan=-0.12, reverb=0.3, eco=0.25, corta=250), "virada": VIRADA},
           synth_noturno, ("colchao", "colchao", 0.0),
           {"instrumento": "solo_macio", "baixo": 67, "alto": 84, "celulas": CELULAS_CALMAS}, (2.0, 0.8), 0.0, 3.0, cor=(-1.0, 3.5)),
    Estilo("samba_leve", "alegre, de casa, roda pequena", "comemoração, venda fechada, sexta-feira", 94, (86, 102), "G", "maior",
           ("169", "67b9", "2m7", "513"), ("4M7", "4m6", "3m7 67b9", "2m7 513"), "513", "169",
           {"violao": Canal(-21, pan=-0.2, reverb=0.12), "baixo": Canal(-24, corta=38), "pandeiro": Canal(-28, pan=0.25, reverb=0.08, corta=2000),
            "pele": Canal(-30, pan=0.25, corta=70), "surdo": Canal(-24, reverb=0.05, corta=38), "tamborim": Canal(-28, pan=-0.35, reverb=0.12, corta=400),
            "cavaco": Canal(-27, pan=0.35, reverb=0.12, corta=300), "melodia": Canal(-23, pan=0.05, reverb=0.25, corta=250), "virada": VIRADA},
           samba_leve, ("violao", "violao", 0.04),
           {"instrumento": "assobio", "baixo": 69, "alto": 86, "celulas": CELULAS_SAMBA}, (0.9, 0.8), 0.07, 2.4, cor=(-3.0, 4.0)),
    Estilo("baiao_digital", "arretado, caminhante, regional sem fantasia", "estrada, vendedor na rua, crescimento", 104, (96, 114), "C", "mixolidio",
           ("1", "b7", "4", "1"), ("4", "1/3", "b7", "57sus"), "57sus", "1add9",
           {"triangulo": Canal(-32, pan=0.35, reverb=0.08, corta=2500), "zabumba": Canal(-22, reverb=0.04, corta=40), "bacalhau": Canal(-31, pan=-0.1, reverb=0.08, corta=400),
            "baixo": Canal(-23, corta=38), "sanfona": Canal(-23, pan=-0.15, reverb=0.14), "plucks": Canal(-26, pan=0.25, reverb=0.2, eco=0.2),
            "palmas": Canal(-29, reverb=0.2, corta=400), "melodia": Canal(-22, pan=0.05, reverb=0.2, eco=0.1, corta=250), "virada": VIRADA},
           baiao_digital, ("sanfona", "sanfona", 0.0),
           {"instrumento": "sanfona", "baixo": 67, "alto": 82, "celulas": CELULAS_LEVES}, (1.0, 0.7), 0.06, 2.4, piso_baixo=0.4, cor=(-3.0, 3.0)),
    Estilo("folk_aberto", "caloroso, honesto, estrada", "depoimento, propósito, convite final", 90, (82, 104), "C", "maior",
           ("1add9", "4M7", "6m7", "5sus"), ("6m7", "4add9", "1/3", "5"), "5sus", "1add9",
           {"cordas": Canal(-19, pan=-0.12, reverb=0.14), "baixo": Canal(-24, corta=38), "pes": Canal(-23, reverb=0.06, corta=38),
            "palmas": Canal(-26, reverb=0.25, corta=400), "shaker": Canal(-32, pan=0.3), "coro": Canal(-28, reverb=0.35),
            "melodia": Canal(-24, pan=0.15, reverb=0.3, corta=250), "virada": VIRADA},
           folk_aberto, ("cordas", "aco", 0.05),
           {"instrumento": "assobio", "baixo": 69, "alto": 84, "celulas": CELULAS_CALMAS}, (1.3, 0.8), 0.0, 3.0, cor=(-2.0, 4.0)),
)

ESTILOS = {e.nome: e for e in _LISTA}
