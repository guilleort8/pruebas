"""Tarta de queso (postre principal del menú del día): se queda en su plato y con su ángulo, sin la mesa.
Recortes del paso 1: la tarta con birefnet (corte/bire-tarta.png) y el plato con isnet (corte/isne-tarta.png).
El plato solo se blanquea y pierde los reflejos de alrededor; la tarta solo se aclara un poco. Uso: python tarta.py [salida]"""
import sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
O=sys.argv[1] if len(sys.argv)>1 else 'src/assets/fotos/postre-tarta-de-queso.webp'
im=np.asarray(Image.open('originales/tarta.jpg').convert('RGB'),float)/255
al=lambda n:np.clip((np.asarray(Image.open(f'corte/{n}-tarta.png').getchannel('A'),float)/255-.12)/.8,0,1)
t,p=al('bire'),al('isne'); p=np.maximum(p,t)
lab,n=nd.label(p>.35); p=p*nd.binary_dilation(lab==1+np.argmax(nd.sum(p,lab,range(1,n+1))),iterations=3)
L=im@[.299,.587,.114]
# Plato: gris neutro, reflejos suavizados (sin tocar el borde) y blanco luminoso
m=((p>.9)&(t<.05)).astype(float); bl=nd.gaussian_filter(L*m,16)/np.maximum(nd.gaussian_filter(m,16),1e-3)
inn=np.clip((nd.distance_transform_edt(p>.5)-26)/30,0,1)*np.clip((nd.distance_transform_edt(t<.05)-6)/30,0,1)
P=L*(1-inn*.8)+bl*inn*.8
w=np.percentile(P[m>0],70); P=np.clip(P/w,0,1.03); P=1-(1-P)*np.where(P<1,.55,1); P=np.clip(P*.972,0,1)
plato=np.dstack([P*.998,P,P*.985])
# Tarta: algo más de luz y sin el gris de la foto
C=im[t>.8]; hi=np.percentile(C@[.299,.587,.114],99); T=np.clip(im/hi*.97,0,1)**.92; g=(T@[.299,.587,.114])[...,None]; T=np.clip(g+(T-g)*1.06,0,1)
c=plato*(1-t[...,None])+T*t[...,None]
o=Image.fromarray((np.dstack([c,p]).clip(0,1)*255).astype('uint8'),'RGBA')
o=o.crop(o.getchannel('A').point(lambda v:255*(v>60)).getbbox()); o=o.resize((900,round(o.height*900/o.width)),Image.LANCZOS); o.save(O,quality=84,method=6); print(o.size)
