"""Paso 2: iguala luz y color y sirve la comida en el plato blanco común. T = foto original, plato de la carta y ajustes.
Uso: python 2-emplata.py [parte del nombre]. Los originales salieron de la web antigua (barracu.es); los de patatas alioli y boquerones fritos los pasó el usuario."""
import numpy as np,glob,sys
from PIL import Image,ImageOps,ImageFilter
from scipy import ndimage as nd
N=900; R=436; O='src/assets/fotos/'
yy,xx=np.mgrid[0:N,0:N]; d=np.hypot(xx-N/2,yy-N/2)
def vajilla():
  # luz desde arriba a la izquierda
  l=((xx-N/2)+(yy-N/2))/(2*R)
  b=np.full((N,N),252.)
  b-=np.clip((d-R*.72)/(R*.28),0,1)*5*(1+l*1.4)
  b-=11*np.exp(-((d-R*.735)/9)**2)*(.6-l*.9)
  b+=6*np.exp(-((d-R*.77)/8)**2)
  b-=20*np.exp(-((d-R)/6)**2)*(.75+l*.6)
  rgb=np.dstack([b-1.0,b,b-4]).clip(0,255)
  return rgb,np.clip(R-d+.5,0,1)
V,VA=vajilla()
def comp(a,minf):
  lab,n=nd.label(a>.35)
  if n<2: return a
  sz=nd.sum(np.ones_like(a),lab,range(1,n+1)); keep=[i+1 for i,s in enumerate(sz) if s>minf*sz.sum()]
  return a*nd.binary_dilation(np.isin(lab,keep),iterations=3)
def haz(src,out,m='bire',rot=0,k=.92,um=.34,mas=None,oscuro=False,quita=None,elipse=None,color=False,minf=.012,sat=1,gam=1,dx=0,dy=0,clip=False,asas=False,tono=(1.055,.995,.93)):
  z0=Image.open(f'corte/{m}-{src}.png'); im=ImageOps.exif_transpose(Image.open(glob.glob(f'originales/{src}.*')[0])).convert('RGB'); am=z0.getchannel('A')
  if max(im.size)>1400: im.thumbnail((1400,1400),Image.LANCZOS)
  am=am.resize(im.size,Image.LANCZOS); rgb=np.asarray(im,float)/255; a=np.asarray(am,float)/255; h,w=a.shape; Y,X=np.mgrid[0:h,0:w]; Y=Y/h; X=X/w
  if elipse: cx,cy,rx,ry=elipse; e=np.hypot((X-cx)/rx,(Y-cy)/ry); a=np.clip((1-e)*60,0,1)
  if quita: a[eval(quita,{'X':X,'Y':Y,'V':rgb.max(2),'CURVA':lambda x:np.interp(x,[110,170,260,420,600,740,900,1040,1130],[318,368,390,406,407,401,387,363,318])})]=0
  mx,mn=rgb.max(2),rgb.min(2); s=(mx-mn)/np.maximum(mx,.01)
  if oscuro:
    o=nd.binary_opening(mx<.25,iterations=4); o=nd.binary_dilation(o,iterations=5)&(mx<um); a[o]=0; a=nd.gaussian_filter(a,.7)
  if color:
    c=nd.binary_closing(nd.binary_opening((s>.33)&(a>.5),iterations=2),iterations=int(w*.03)); a=a*nd.gaussian_filter(nd.binary_fill_holes(c).astype(float),1.2)
  if mas: cx,cy,rx,ry=mas; a=np.maximum(a,np.clip((1-np.hypot((X-cx)/rx,(Y-cy)/ry))*30,0,1))
  a=np.clip((a-.12)/.8,0,1); a=comp(a,minf)
  # luz y color igualados
  M=a>.8; L=rgb@[.299,.587,.114]; lo,hi=np.percentile(L[M],[1.5,98.5])
  t=.7; g=(rgb-lo*t)/(1-lo*t); g=g/(1-t+t*max((hi-lo*t)/(1-lo*t),.55)/.95); g=g.clip(0,1)
  med=np.median((g@[.299,.587,.114])[M]); ga=np.clip(np.log(.57)/np.log(med),.6,1.12); g=g**(1+(ga-1)*.75*gam)
  Lg=(g@[.299,.587,.114])[...,None]; sm=((g.max(2)-g.min(2))/np.maximum(g.max(2),.01))[M].mean(); f=np.clip(.66/sm,.74,1.3)*sat; g=((Lg+(g-Lg)*f)*np.array(tono)).clip(0,1); bl=g[...,2]>g[...,0]; g[...,0]=np.where(bl,g.max(2),g[...,0]); g[...,2]=np.minimum(g[...,2],g[...,0]*.94)
  if asas: from asas import completa; g,a=completa(g,a)
  p=Image.fromarray((np.dstack([g,a])*255).astype('uint8'),'RGBA')
  if rot: p=p.rotate(rot,Image.BICUBIC,expand=True)
  p=p.crop(p.getchannel('A').point(lambda v:255*(v>60)).getbbox()); w,h=p.size
  z=2*R*k/np.hypot(w,h)*(1.13 if min(w,h)/max(w,h)>.6 else 1); p=p.resize((int(w*z),int(h*z)),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2,45,2))
  lay=Image.new('RGBA',(N,N)); lay.paste(p,((N-p.width)//2+dx,(N-p.height)//2+dy)); F=np.asarray(lay,float); fa=F[...,3]/255
  if clip: fa=fa*np.clip((R*.985-d)/2,0,1)
  sh=np.clip(nd.gaussian_filter(np.roll(fa,(12,5),(0,1)),13)*.42+nd.gaussian_filter(np.roll(fa,(4,2),(0,1)),4)*.3,0,.62)*VA
  base=V*(1-sh[...,None])+np.array([52,48,34])*sh[...,None]
  c=base*(1-fa[...,None])+F[...,:3]*fa[...,None]; al=np.maximum(VA,fa)
  Image.fromarray(np.dstack([c,al*255]).clip(0,255).astype('uint8'),'RGBA').resize((640,640),Image.LANCZOS).save(O+out+'.webp',quality=80,method=6)
B='bocadillos--bocadillo-'
T=[('combo-de-laca3n','combos--lacon-bravas-y-oreja-a-la-plancha',dict(k=.98,quita='((X-.5)/.5)**4+((Y-.5)/.42)**4>1')),('combo-de-calamares','combos--calamares-alioli-y-croquetas',dict(k=.98)),('combo-de-chopitos','combos--chopitos-alioli-y-cazon',dict(k=1)),
('fritura-de-pescado','productos-del-mar--fritura-de-pescado',dict(k=1)),('racia3n-de-chopitos','productos-del-mar--chopitos',{}),('racia3n-de-rabas','productos-del-mar--rabas-de-calamar',dict(oscuro=1,color=1,mas=(.765,.482,.165,.122))),('boquerones-en-vinagre','productos-del-mar--boquerones-en-vinagre',{}),('boquerones-fritos','productos-del-mar--boquerones-fritos',{}),('calamares','productos-del-mar--calamares',dict(oscuro=1,k=.95)),('caza3n','productos-del-mar--cazon-adobado',dict(quita='(X<.155)&(Y<.45)')),
('ensalada-barracu','ensaladas--ensalada-barracu',{}),('ensalada-mixta','ensaladas--ensalada-mixta',{}),('huevos-rotos-con-jama3n','huevos-rotos--huevos-rotos',dict(m='isne',k=1.07,asas=True)),('salchipapas','salchipapas--salchipapas',dict(gam=1.5,k=.95)),
('oreja-a-la-plancha','raciones--oreja-a-la-plancha',dict(color=1,oscuro=1)),('cachopo-recortado','raciones--cachopo-de-ternera-trinchado',dict(k=1,quita='((X-.5)/.5)**4+((Y-.5)/.5)**4>1')),('bravioli','raciones--patatas-bravioli',{}),('bravas','raciones--patatas-bravas',{}),('alioli','raciones--patatas-alioli',dict(gam=-1.5,tono=(1,1,.99),quita='((X>.385)&(X<.5)&(Y<.092+(X-.39)*.43))|((X>.6)&(X<.638)&(Y<.202))|((X>.5)&(X<.56)&(Y<.145))')),('chorizos-al-infierno','raciones--chorizos-al-infierno',dict(quita='Y<.12')),('laca3n-a-la-gallega','raciones--lacon-a-la-gallega',dict(elipse=(.5,.475,.465,.415))),('croquetas-de-jama3n','raciones--croquetas-de-jamon',{}),('fingers-de-pollo','raciones--fingers-de-pollo',dict(oscuro=1)),
('bocadillo-de-pechuga-de-pollo',B+'de-pollo-crujiente',dict(rot=14,k=1)),('bocadillo-barracu',B+'barracu',dict(rot=14,k=1.02)),('montado-de-jama3n-serrano',B+'de-jamon-serrano',dict(rot=8,k=.86)),('bocadillo-de-calamares',B+'de-calamares',dict(rot=14,k=1,quita='(Y*600-180)*2>CURVA((X*800-80)*2)')),('montado-de-lomo-a-la-plancha',B+'de-lomo-a-la-plancha',dict(rot=12,k=.86)),('montado-de-panceta',B+'de-panceta',dict(rot=24,k=.84)),('bocadillo-de-chorizo-frito',B+'de-chorizo-frito',dict(rot=16,k=1)),('montado-de-salchichas-frescas',B+'de-salchichas-frescas',dict(rot=28,k=.84)),('bocadillo-de-morcilla',B+'de-morcilla-de-burgos',dict(rot=16,k=1)),('bocadillo-de-tortilla',B+'de-tortilla-de-patatas',dict(rot=16,k=1)),('montado-de-tortilla-francesa',B+'de-tortilla-francesa',dict(rot=16,k=.86)),('bocadillo-de-oreja',B+'de-oreja',dict(rot=14,k=1)),('montado-de-laca3nn',B+'de-lacon',dict(k=.84)),
('tostajo-de-carne','tostajos--tostajo-de-carne',dict(rot=8,k=.92)),('tostajo-de-salma3n','tostajos--tostajo-ahumado',dict(rot=8,k=.92)),('tostajo-de-jama3n','tostajos--tostajo-de-jamon',{}),('tostajo-de-ataon','tostajos--tostajo-de-atun',dict(rot=22,k=.92)),
('hamburguesa-caramelizada','hamburguesas--hamburguesa-caramelizada',dict(oscuro=1,quita='(X>.5)&(Y>.5)&(V<.62)')),('hamburguesa-barracu','hamburguesas--hamburguesa-barracu',{}),('hamburguesa-de-pollo-crujiente','hamburguesas--hamburguesa-de-pollo-crujiente',dict(k=.98,quita='((X<.165)&(((X-.165)/.165)**2+((Y-.25)/.185)**2>1))|((X>.8)&(((X-.8)/.2)**2+((Y-.3)/.32)**2>1))')),
('sa-ndwich-barracu','sandwiches--sandwich-especial-barracu',dict(k=1.12)),('sa-ndwich-vegetal','sandwiches--sandwich-vegetal',{}),('sa-ndwich-mixto','sandwiches--sandwich-mixto',{}),
('paella','encargos--paella-mixta',dict(k=1.25,elipse=(.49,.568,.5,.385))),('tortilla-de-patata','encargos--tortilla-de-patatas',dict(k=.88)),('flan','postre',dict(color=1,gam=1.5))]
import concurrent.futures as cf
def go(t):
  haz(t[0],t[1],**t[2]); return t[1]
if __name__=='__main__':
  sel=[t for t in T if len(sys.argv)<2 or any(w in t[1] for w in sys.argv[1:])]
  with cf.ProcessPoolExecutor(4) as e: list(e.map(go,sel))
  W=9; c=Image.new('RGB',(W*210,((len(T)+W-1)//W)*210),'#eef3e6')
  for i,t in enumerate(T): p=Image.open(O+t[1]+'.webp').convert('RGBA').resize((204,204)); c.paste(p,(i%W*210+3,i//W*210+3),p)
  c.save('platos.png')
