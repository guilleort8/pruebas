"""Completa las asas de la sartén de huevos rotos: la foto original las corta por el borde.
Lo que se ve es de la foto; lo que falta sigue el mismo trazo con la textura del trozo visible. La comida no se toca.
Medidas en píxeles de la foto a 1050×1400. Forma comprobada con otra foto de la misma sartén."""
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
P=130 # margen que se añade a cada lado
# Cada asa: recorrido (x, y, medio grosor) de una punta a otra
ASAS=[
 dict(w=1050,pts=[(900,396,7.4),(940,343,7.6),(968,310,7.8),(985,294,8.6),(1002,288,9.2),(1018,296,9.3),(1050,335,9.6),(1078,367,9.6),(1094,386,9.6),(1099,401,9.6),(1094,417,9.6),(1077,437,9.6),(1050,465,9.6),(1020,495,9),(1002,510,8.6),(986,518,8.6)]),
 dict(w=0,pts=[(112,578,8.4),(92,575,8.6),(70,566,9.2),(40,551,10),(0,531,10.6),(-14,525,10.8),(-28,524,11),(-39,532,11),(-44,548,11.1),(-46,610,11.3),(-42,666,11.5),(-37,681,11.6),(-24,692,11.7),(0,702,11.8),(50,720,11.8),(100,737,11),(126,742,10),(146,744,10)])]
BORDE_D=[(880,371),(911,395),(943,437),(971,475),(989,502),(998,525),(1004,550),(1012,600)]
BORDE_I=[(126,500),(116,535),(107,577),(108,627),(116,672),(137,727),(158,770)]
def curva(p):
  p=np.array(p,float); t=np.r_[0,np.cumsum(np.hypot(*np.diff(p[:,:2],axis=0).T)**.5)]
  # Catmull-Rom centrípeta
  from scipy.interpolate import PchipInterpolator,CubicSpline
  u=np.linspace(0,t[-1],1500); xy=np.column_stack([CubicSpline(t,p[:,i])(u) for i in (0,1)]); r=PchipInterpolator(t,p[:,2])(u)
  s=np.r_[0,np.cumsum(np.hypot(*np.diff(xy,axis=0).T))]
  return xy,r,s
def completa(g,a):
  h,w=a.shape; Z=4
  m=Image.new('L',(w*Z,h*Z),255); q=ImageDraw.Draw(m)
  q.polygon([(x*Z,y*Z) for x,y in BORDE_D]+[(w*Z,600*Z),(w*Z,200*Z),(880*Z,200*Z)],fill=0)
  q.polygon([(x*Z,y*Z) for x,y in BORDE_I]+[(0,770*Z),(0,500*Z)],fill=0)
  a=a*np.asarray(m.resize((w,h),Image.LANCZOS),float)/255
  G=np.pad(g,((0,0),(P,P),(0,0)),'edge'); A=np.pad(a,((0,0),(P,P))); Y,X=np.mgrid[0:h,0:w+2*P]; X=X-P
  for asa in ASAS:
    xy,r,s=curva(asa['pts']); der=asa['w']>0
    x0,y0=xy.min(0)-20; x1,y1=xy.max(0)+20; sel=(X>x0)&(X<x1)&(Y>y0)&(Y<y1); px=np.column_stack([X[sel],Y[sel]]).astype(float)
    D=np.hypot(px[:,None,0]-xy[None,:,0],px[:,None,1]-xy[None,:,1]); i=D.argmin(1); d=D.min(1)
    tg=np.gradient(xy,axis=0); tg/=np.hypot(*tg.T)[:,None]; nx=np.column_stack([-tg[:,1],tg[:,0]]); n=((px-xy[i])*nx[i]).sum(1)
    fuera=(xy[:,0]>asa['w']-5) if der else (xy[:,0]<5); k=np.flatnonzero(fuera); sa,sb=s[k[0]],s[k[-1]]; si=s[i]; falta=(si>sa)&(si<sb)
    def toma(sq):
      j=np.clip(np.searchsorted(s,sq),0,len(s)-1); esc=(r[j]-1.6)/r[i]; q=xy[j]+nx[j]*(n*esc)[:,None]
      return np.column_stack([nd.map_coordinates(g[...,c],[q[:,1],q[:,0]],order=1,mode='nearest') for c in range(3)])
    # reflejo del trozo visible, del lado de cada punta
    refl=lambda u,L:np.abs((u+L)%(2*L)-L)
    c1=toma(sa-refl(si-sa,.62*sa)); L2=s[-1]-sb; c2=toma(sb+refl(sb-si,.62*L2)); f=np.clip((si-sa)/(sb-sa)*3-1,0,1)[:,None]
    col=np.where(falta[:,None],c1*(1-f)+c2*f,toma(si)); al=np.clip(r[i]-.3-d+.5,0,1)
    old=A[sel]; na=np.maximum(old,al); mez=(al*(1-old))[:,None]/np.maximum(na,1e-3)[:,None]; mez=np.where((al>0)[:,None],np.maximum(mez,0),0)
    G[sel]=G[sel]*(1-mez)+col*mez; A[sel]=na
  return G,A
