"""Junta a trilha ao filme exportado e entrega no volume do Instagram.

Uso: python -I kit/finalizar.py FILME.mp4 SAIDA.mp4 PASTA_DO_FILME PASTA_DAS_TRILHAS

O som.json do filme diz a trilha e o "momento" (segundo em que ela deve virar).
O compasso forte da trilha cai nesse momento. Com narração, a trilha abaixa sozinha.
"""
import json
import math
import os
import re
import subprocess
import sys

FFMPEG = os.environ.get("MKT_FFMPEG", "ffmpeg")
filme, saida, pasta, trilhas = sys.argv[1:5]


def ffmpeg(*args):
    r = subprocess.run([FFMPEG, "-hide_banner", "-nostdin", "-y", *args], capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stderr[-1500:])
    return r.stderr


def medir(entrada):
    e = ffmpeg("-i", entrada, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-vn", "-f", "null", "-")
    return json.loads(e[e.rindex("{") : e.rindex("}") + 1])


som = json.load(open(os.path.join(pasta, "som.json")))
nome = som["trilha"]
lista = json.load(open(os.path.join(trilhas, "trilhas.json")))["trilhas"]
faixa = next((t for t in lista if t["arquivo"] == f"musica/{nome}.m4a"), None)
if not faixa:
    sys.exit(f"trilha fora da lista: {nome}")
h, m, s = re.search(r"Duration: (\d+):(\d+):([\d.]+)", ffmpeg("-i", filme, "-t", "0.1", "-f", "null", "-")).groups()
dura = int(h) * 3600 + int(m) * 60 + float(s)
compasso = 240 / faixa["bpm"]
trecho = faixa["melhores_trechos"][som.get("trecho", 0)]["inicio"]
folga = trecho - som["momento"]
inicio = folga if folga >= 0 else folga + math.ceil(-folga / compasso) * compasso
inicio = som.get("inicio", inicio)
if inicio + dura > faixa["duracao"]:
    sys.exit(f"a trilha acaba antes do filme ({nome})")

voz = som.get("narrado", False)
ganho = som.get("ganho_db", -13 if voz else -3)
some = som.get("some", 1.1)
filtro = (
    f"[1:a]atrim={inicio:.3f}:{inicio + dura:.3f},asetpts=PTS-STARTPTS,aresample=48000,volume={ganho}dB,"
    f"afade=t=in:d={som.get('entra', 0.25)},afade=t=out:st={dura - some:.3f}:d={some}[m];"
    "[0:a]aresample=48000,aformat=channel_layouts=stereo[f]"
)
filtro += (
    ";[f]asplit[f1][f2];[m][f2]sidechaincompress=threshold=0.02:ratio=4:attack=25:release=350[md];[f1][md]"
    if voz
    else ";[f][m]"
) + "amix=inputs=2:normalize=0:duration=first[a]"
meio = saida + ".mix.wav"
ffmpeg("-i", filme, "-i", os.path.join(trilhas, faixa["arquivo"]), "-filter_complex", filtro, "-map", "[a]", "-c:a", "pcm_f32le", meio)
a = medir(meio)
# Ganho reto até -14 LUFS; o limitador só segura os picos, sem achatar a música.
reto, teto = -14 - float(a["input_i"]), -2.0
for _ in range(6):
    corrige = f"volume={reto:.2f}dB,aresample=192000,alimiter=limit={10 ** (teto / 20):.4f}:attack=3:release=60:level=disabled,aresample=48000"
    ffmpeg(
        "-i", filme, "-i", meio, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k",
        "-af", corrige, "-shortest", "-movflags", "+faststart", "-map_metadata", "-1", saida,
    )  # fmt: skip
    b = medir(saida)
    nivel, pico = float(b["input_i"]), float(b["input_tp"])
    if pico <= -1 and abs(nivel + 14) <= 0.5:
        break
    # A compressão do AAC devolve picos: desce o teto o que passou e repõe o volume.
    teto -= max(0, pico + 1.1)
    reto += -14 - nivel
else:
    sys.exit(f"não chegou ao volume: {nivel} LUFS, pico {pico} dB")
os.remove(meio)
print(f"{os.path.basename(saida)} {dura:.1f}s {nome}@{inicio:.2f} {b['input_i']} LUFS pico {b['input_tp']} dB")
