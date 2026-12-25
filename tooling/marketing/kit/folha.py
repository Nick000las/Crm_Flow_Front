import sys,subprocess,io,os
from PIL import Image,ImageDraw,ImageFont
# Folha de contato: vários quadros do vídeo em uma imagem, para revisar de uma vez.
# Uso: python -I kit/folha.py VIDEO SAIDA.jpg fps|t1,t2,... [largura] [colunas]
v,s,q=sys.argv[1:4];L=int(sys.argv[4]) if len(sys.argv)>4 else 260;C=int(sys.argv[5]) if len(sys.argv)>5 else 9
FF=os.environ.get('MKT_FFMPEG','ffmpeg');FP=os.environ.get('MKT_FFPROBE','ffprobe')
def um(t):
    r=subprocess.run([FF,'-loglevel','error','-ss',f'{t:.3f}','-i',v,'-frames:v','1','-vf',f'scale={L}:-2','-f','image2pipe','-c:v','png','-'],capture_output=True).stdout
    return Image.open(io.BytesIO(r)) if r else None
d=float(subprocess.run([FP,'-v','error','-show_entries','format=duration','-of','csv=p=0',v],capture_output=True,text=True).stdout)
ts=[float(x) for x in q.split(',')] if ',' in q or '.' in q and float(q)>10 else [i/float(q) for i in range(int(d*float(q)))]
from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(6) as e: ims=[(t,i) for t,i in zip(ts,e.map(um,ts)) if i]
A=ims[0][1].height;n=len(ims);f=Image.new('RGB',(C*(L+6),((n+C-1)//C)*(A+26)),'#777');d=ImageDraw.Draw(f)
for k,(t,i) in enumerate(ims):
    x,y=(k%C)*(L+6),(k//C)*(A+26);f.paste(i,(x,y+22));d.text((x+4,y+3),f'{t:.2f}s',fill='white',font=ImageFont.load_default(15))
f.save(s,quality=88);print(f.size)
