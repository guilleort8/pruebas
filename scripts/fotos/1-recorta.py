"""Paso 1: quita el fondo. Fotos en originales/, resultado en corte/. Modelo: modelo/birefnet-general-lite.onnx
(https://github.com/danielgatis/rembg, versión v0.0.0). Uso: python 1-recorta.py birefnet-general-lite 0 1"""
import sys,glob,os,numpy as np,onnxruntime as ort
from PIL import Image,ImageOps
m=sys.argv[1]; k,n=int(sys.argv[2]),int(sys.argv[3])
o=ort.SessionOptions(); o.intra_op_num_threads=4; o.enable_cpu_mem_arena=False
s=ort.InferenceSession(f'modelo/{m}.onnx',o,providers=['CPUExecutionProvider']); nm=s.get_inputs()[0].name
isn=m.startswith('isnet'); mean,std=((.5,.5,.5),(1,1,1)) if isn else ((.485,.456,.406),(.229,.224,.225))
fs=sorted(glob.glob('originales/*'))
for f in fs[k::n]:
  out=f'corte/{m[:4]}-{os.path.splitext(os.path.basename(f))[0]}.png'
  if os.path.exists(out): continue
  im=ImageOps.exif_transpose(Image.open(f)).convert('RGB')
  a=(np.asarray(im.resize((1024,1024),Image.LANCZOS),np.float32)/255-mean)/std
  p=s.run(None,{nm:a.transpose(2,0,1)[None].astype(np.float32)})[0][0,0]
  if not isn: p=1/(1+np.exp(-p))
  else: p=(p-p.min())/(p.max()-p.min())
  im.putalpha(Image.fromarray((p*255).astype('uint8')).resize(im.size,Image.LANCZOS)); im.save(out)
