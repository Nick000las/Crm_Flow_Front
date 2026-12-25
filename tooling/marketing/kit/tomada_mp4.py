"""Transforma uma tomada (quadros + cursor) em MP4 para os projetos HyperFrames.

Uso: python kit/tomada_mp4.py PASTA_DAS_TOMADAS PASTA_DE_SAIDA nome [nome...]
O cursor (ou o toque) entra desenhado no quadro; as marcas saem em `nome.json`.
"""
import json
import os
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw

FFMPEG = os.environ.get("MKT_FFMPEG", "ffmpeg")
ALTURA_MAXIMA = 2600
SETA = [(2, 1.5), (2, 19.7), (6.9, 15.4), (9.9, 22.4), (13.3, 20.9), (10.3, 14.1), (16.9, 14.1)]


def desenhar_cursor(quadro, x, y, apertado, toque, fator):
    camada = Image.new("RGBA", quadro.size, (0, 0, 0, 0))
    lapis = ImageDraw.Draw(camada)

    if toque:
        if not apertado:
            return quadro
        raio = 21 * fator
        lapis.ellipse(
            (x - raio, y - raio, x + raio, y + raio),
            fill=(45, 91, 255, 82), outline=(45, 91, 255, 190), width=round(1.6 * fator),
        )
    else:
        tamanho = fator * 1.55 * (0.86 if apertado else 1)
        pontos = [(x + (px - 2) * tamanho, y + (py - 1.5) * tamanho) for px, py in SETA]
        lapis.line([*pontos, pontos[0], pontos[1]], fill="white", width=round(3.6 * tamanho), joint="curve")
        lapis.polygon(pontos, fill=(15, 27, 51, 255))

    return Image.alpha_composite(quadro.convert("RGBA"), camada).convert("RGB")


def converter(origem, destino, nome):
    dados = json.loads((origem / nome / "tomada.json").read_text())
    primeiro = Image.open(origem / nome / f"{dados['quadros'][0]}.jpg")
    escala = min(1, ALTURA_MAXIMA / primeiro.height)
    largura = round(primeiro.width * escala / 2) * 2
    altura = round(primeiro.height * escala / 2) * 2
    fator = largura / dados["largura"]
    saida = subprocess.Popen(
        [FFMPEG, "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
         "-s", f"{largura}x{altura}", "-r", str(dados["fps"]), "-i", "-", "-an",
         "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
         "-c:v", "libx264", "-preset", "medium", "-crf", "15", "-g", "15", "-threads", "2",
         "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
         "-movflags", "+faststart", str(destino / f"{nome}.mp4")],
        stdin=subprocess.PIPE,
    )
    guardado = (None, None)
    # Meio segundo a mais do último quadro: o corte nunca cai no vazio.
    sequencia = dados["quadros"] + [dados["quadros"][-1]] * 15

    for i, chave in enumerate(sequencia):
        if guardado[0] != chave:
            with Image.open(origem / nome / f"{chave}.jpg") as foto:
                guardado = (chave, foto.convert("RGB").resize((largura, altura), Image.LANCZOS))
        x, y, apertado = dados["cursor"][min(i, len(dados["cursor"]) - 1)]
        pronto = desenhar_cursor(guardado[1], x * fator, y * fator, apertado, dados["toque"], fator)
        saida.stdin.write(pronto.tobytes())

    saida.stdin.close()

    if saida.wait():
        raise SystemExit(f"{nome}: o ffmpeg falhou")

    resumo = {c: dados[c] for c in ("nome", "largura", "altura", "toque", "cliques", "teclas", "marcas")}
    resumo["dur"] = round(len(dados["quadros"]) / dados["fps"], 3)
    (destino / f"{nome}.json").write_text(json.dumps(resumo, ensure_ascii=False))
    print(nome, resumo["dur"], f"{largura}x{altura}", round((destino / f"{nome}.mp4").stat().st_size / 1e6, 1), "MB")


if __name__ == "__main__":
    for um in sys.argv[3:]:
        converter(Path(sys.argv[1]), Path(sys.argv[2]), um)
