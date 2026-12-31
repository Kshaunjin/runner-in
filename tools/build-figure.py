# Runner Tip｜產生 js/figure-data.js（動作示範的光滑人形）
# 用法：python3 tools/build-figure.py <human-atlas/public/models 資料夾>
#   需要 numpy、scipy、scikit-image、fast-simplification
#   來源：BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International
# 做法：皮膚 → 實心立體格 → 磨平細節、換成沒有五官的頭 → 重新取表面並減面
#       → 算出每個頂點跟著哪些關節動（權重）、靠近哪條肌群（染色用）→ 壓縮。
import sys,json,re,zlib,base64
import numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix,diags
from skimage.measure import marching_cubes,label
import fast_simplification as fs
SRC=sys.argv[1].rstrip('/')+'/';A=json.load(open(SRC+'atlas.json'));BIN={}
def part(p):
    b=BIN.setdefault(p['chunk'],open(SRC+f"body-{p['chunk']}.bin",'rb').read())
    v=np.frombuffer(b[p['positions']:p['positions']+p['vertexCount']*12],'<f4').reshape(-1,3).astype(float)
    return v,np.frombuffer(b[p['indices']:p['indices']+p['indexCount']*4],'<u4').reshape(-1,3)
def dense(v,f,step):  # 在三角形上均勻取點
    a,b,c=v[f[:,0]],v[f[:,1]],v[f[:,2]];n=np.ceil(np.max([np.linalg.norm(a-b,axis=1),np.linalg.norm(b-c,axis=1),np.linalg.norm(c-a,axis=1)],axis=0)/step).astype(int).clip(1,60);out=[]
    for k in np.unique(n):
        s=n==k;i,j=np.meshgrid(np.arange(k+1),np.arange(k+1));m=i+j<=k;u,w=i[m]/k,j[m]/k
        out.append((a[s][:,None]*(1-u-w)[None,:,None]+b[s][:,None]*u[None,:,None]+c[s][:,None]*w[None,:,None]).reshape(-1,3))
    return np.concatenate(out)
sm=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# ---------- 1. 立體格 ----------
H=.003;lo=np.array([-.36,-.03,-.18]);N=((np.array([.36,1.76,.18])-lo)/H).astype(int)
v,f=part(next(p for p in A['parts'] if p['name']=='Skin'))
I=((dense(v,f,H*.6)-lo)/H).round().astype(int);sh=np.zeros(N,bool);sh[tuple(I.T)]=1;sh=ndi.binary_dilation(sh)
out=label(~sh,connectivity=1);solid=ndi.binary_erosion(out!=out[0,0,0])
X,Y,Z=[lo[k]+H*np.arange(N[k]) for k in range(3)];X=X[:,None,None];Y=Y[None,:,None];Z=Z[None,None,:]
# 沒有五官的頭：[高度, 半寬, 前緣 z, 後緣 z]
HD=np.array([[1.44,.058,.012,-.072],[1.465,.053,.016,-.068],[1.485,.052,.022,-.067],[1.5,.053,.038,-.068],[1.512,.056,.058,-.071],[1.53,.061,.073,-.077],[1.56,.069,.081,-.087],[1.6,.0755,.085,-.097],[1.64,.078,.084,-.1],[1.67,.074,.077,-.094],[1.695,.061,.058,-.076],[1.711,.041,.033,-.051],[1.72,.002,-.006,-.012]])
w,fr,bk=[np.interp(Y,HD[:,0],HD[:,c]) for c in(1,2,3)];hd=((X/w)**2+((Z-(fr+bk)/2)/((fr-bk)/2))**2<1)&(Y>1.45)&(Y<1.72)
solid=np.where(Y>1.485,hd,solid|hd)
solid&=~((np.abs(X)<.055)&(Y>.74)&(Y<.93)&(Z>.052+np.clip((Y-.87)*.45,0,1)))  # 胯下前側收平
# 上臂貼著身體的地方原本黏成一片，抬手時會被拉成膜：沿最薄處切開到腋下（高度 1.315）
APEX=1.315;cutx=lambda y:np.interp(y,[1.1,1.15,1.18,1.22,1.26,1.3,1.32],[.143,.151,.1555,.163,.1675,.169,.169])
CX=cutx(Y);solid&=~((np.abs(np.abs(X)-CX)<np.interp(Y,[1.28,APEX],[.0065,.004]))&(Y>1.1)&(Y<APEX))
# 跑鞋（左腳）：腳撐大 5 公釐、補平腳趾，再加一圈鞋底
fx,fy,fz=X[:,0,0]>.015,Y[0,:,0]<.13,slice(None);ft=solid[fx][:,fy];yy=Y[0,fy,0][None,:,None]
ball=lambda r:(lambda g:(g**2).sum(0)<=(r/H)**2)(np.mgrid[[slice(-int(r/H),int(r/H)+1)]*3])
up=ndi.binary_dilation(ndi.binary_closing(np.pad(ft,8),ball(.012))[8:-8,8:-8,8:-8],ball(.0055))&(yy<.084)
pr=(ft&(yy<.035)).any(1);disk=ball(.02)[:,ball(.02).shape[1]//2,:];pr=ndi.binary_closing(np.pad(pr,10),disk)[10:-10,10:-10];pr=ndi.binary_dilation(pr,ball(.008)[:,2,:])
so=pr[:,None,:]&(yy>-.007)&(yy<.021);S0=up|so
ss=(ndi.distance_transform_edt(S0)-ndi.distance_transform_edt(~S0))*H;ss=ndi.gaussian_filter(ss,.0042/H)
SV,SF,_,_=marching_cubes(ss,0.0);SV=SV*H+[X[fx][0,0,0],lo[1],lo[2]];SF=SF[:,::-1]
SV,SF=fs.simplify(SV.astype('f4'),SF.astype('i4'),target_count=3600,agg=3)
if np.einsum('ij,ij->i',SV[SF].mean(1)-SV.mean(0),np.cross(SV[SF[:,1]]-SV[SF[:,0]],SV[SF[:,2]]-SV[SF[:,0]])).sum()<0:SF=SF[:,::-1]
sd=(ndi.distance_transform_edt(solid)-ndi.distance_transform_edt(~solid)).astype('f4')*H
g1,g2,g3=[ndi.gaussian_filter(sd,s/H) for s in(.0028,.007,.016)]
hand=sm(np.abs(X)+0*Y+0*Z,.19,.235)*(1-sm(Y,.88,.95));foot=1-sm(Y,.07,.11);slit=(1-sm(np.abs(np.abs(X)-CX),.012,.035))*sm(Y,1.08,1.12)*(1-sm(Y,APEX,APEX+.03));fine=np.maximum(np.maximum(hand,foot),slit);tor=sm(Y,.7,.8)*(1-sm(Y,1.38,1.46))*(1-sm(np.abs(X),.15,.2))
F=g1*fine+(1-fine)*(g2*(1-tor)+g3*tor)
v,f,_,_=marching_cubes(F,0.0);v=v*H+lo;f=f[:,::-1]
n=len(v);G=coo_matrix((np.ones(len(f)*3),(f.ravel(),np.roll(f,1,1).ravel())),(n,n)).tocsr();from scipy.sparse.csgraph import connected_components as CC
_,cl=CC(G,False);k=np.bincount(cl).argmax();f=f[cl[f[:,0]]==k]
# 切開處的階梯紋：只在切面附近反覆取鄰點平均
ww=((1-sm(np.abs(np.abs(v[:,0])-cutx(v[:,1])),.012,.03))*sm(v[:,1],1.09,1.13)*(1-sm(v[:,1],APEX+.005,APEX+.035)))[:,None]
e=np.r_[f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]];e=np.r_[e,e[:,::-1]];Q=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)).tocsr();Q=diags(1/np.maximum(np.asarray(Q.sum(1)).ravel(),1))@Q
for _ in range(45):v=v+ww*.6*(Q@v-v)
v,f=fs.simplify(v.astype('f4'),f.astype('i4'),target_count=20000,agg=3);u,inv=np.unique(f,return_inverse=True);v=v[u].astype(float);f=inv.reshape(-1,3);n=len(v)
fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
if (np.einsum('ij,ij->i',v[f].mean(1)-v[f].mean(1).mean(0),fn).sum()<0):f=f[:,::-1];fn=-fn
nr=np.zeros((n,3));[np.add.at(nr,f[:,c],fn) for c in range(3)];nr/=np.linalg.norm(nr,axis=1)[:,None]
# ---------- 2. 關節：皮膚姿勢的位置 → 示範人形骨架 ----------
# 每一項：綁在哪個關節物件、皮膚上的關節點、朝向（下一個關節點）、扭轉角度、長度比例
J=dict(sh=(.159,1.39,-.018),el=(.209,1.119,-.03),wr=(.251,.89,.012),hp=(.082,.888,-.022),kn=(.074,.466,-.022),an=(.071,.063,-.03),fg=(.272,.75,.08))
def Ry(a):a=np.radians(a);c,s=np.cos(a),np.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def align(a,b):  # 轉到朝下（-y）
    d=np.subtract(b,a);d=d/np.linalg.norm(d);t=np.array([0,-1.,0]);x=np.cross(d,t);c=d@t;K=np.array([[0,-x[2],x[1]],[x[2],0,-x[0]],[-x[1],x[0],0]]);return np.eye(3)+K+K@K/(1+c)
def M(R,sc,j,off=(0,0,0)):m=np.eye(4);m[:3,:3]=np.diag(sc)@R;m[:3,3]=np.array(off)-m[:3,:3]@np.array(j);return m
# 三個數字是左右、上下、前後的比例；調這裡就能改胖瘦
B=[];add=lambda name,obj,m:B.append((name,obj,m))
add('root','root',M(np.eye(3),(.9,1,.86),(0,.928,-.022)));add('spine','spine',M(np.eye(3),(.86,1,.84),(0,.978,-.02)))
add('chest','chest',M(np.eye(3),(.98,1.08,.86),(0,1.178,-.02)));add('neck','neck',M(np.eye(3),(.88,1,.88),(0,1.458,-.02)));add('head','head',M(np.eye(3),(.95,.97,.95),(0,1.528,-.015)))
L=lambda a,b:np.linalg.norm(np.subtract(J[a],J[b]))
hal=align(J['wr'],J['fg'])
for s,S in((1,'L'),(-1,'R')):
    m=lambda R,sc,j,mir=np.diag([s,1,1]):(lambda q:np.block([[mir@q[:3,:3]@mir,(mir@q[:3,3])[:,None]],[np.zeros((1,3)),np.ones((1,1))]]))(M(R,sc,J[j]))
    a=align(J['sh'],J['el']);add('hum'+S,'hum'+S,m(a,(.82,.28/L('sh','el'),.82),'sh'))
    a=align(J['el'],J['wr']);y=.25/L('el','wr')
    for k,t in enumerate((0,-45,-90)):add(f'el{k}'+S,'el'+S,m(Ry(t)@a,(.85,y,.85),'el'))
    add('wr'+S,'wr'+S,m(Ry(-90)@hal,(.92,.97,.92),'wr'))
    a=align(J['hp'],J['kn']);add('hp'+S,'hp'+S,m(a,(.84,.42/L('hp','kn'),.84),'hp'))
    a=align(J['kn'],J['an']);y=.41/L('kn','an')
    for k,t in enumerate((0,-20)):add(f'kn{k}'+S,'kn'+S,m(Ry(t)@a,(.87,y,.87),'kn'))
    add('an'+S,'an'+S,m(Ry(-20),(.95,.067/.063,1.0),'an'))
ID={b[0]:i for i,b in enumerate(B)}
# ---------- 3. 權重：先硬分區，再沿著表面擴散 ----------
W=np.zeros((n,len(B)));ax=np.abs(v[:,0]);y,z=v[:,1],v[:,2];sd_=np.where(v[:,0]>=0,'L','R');nx=nr[:,0]*np.sign(v[:,0])
def seg(a,b):
    a,b=np.array(J[a]),np.array(J[b]);p=np.c_[ax,y,z];t=((p-a)@(b-a))/((b-a)@(b-a));return t,np.linalg.norm(p-a-np.clip(t,0,1)[:,None]*(b-a),axis=1)
tu,du=seg('sh','el');tf,df=seg('el','wr');th_,dh=seg('wr','fg')
axis=np.interp(-y,[-1.39,-1.119,-.89,-.75],[.159,.209,.251,.272])
arm=((y<APEX)&(ax>np.where(y>1.1,cutx(y),axis-.075))&(np.minimum(np.minimum(du,df),dh)<.09)&(ax>.13))|((y>=APEX)&(ax>.158)&(y<1.46))
arm&=~((y<1.0)&(ax<.185))
legc=np.where(z<-.03,.825,.85)+.3*ax;lt=np.clip((.466-y)/(.466-.075),0,1)
for i in range(n):
    S=sd_[i]
    if arm[i]:
        if tu[i]<1 and y[i]>1.115:W[i,ID['hum'+S]]=1
        elif tf[i]<1:
            t=np.clip((tf[i]-.1)/.85,0,1)*2;k=min(1,int(t));W[i,ID[f'el{k}'+S]]=1-(t-k);W[i,ID[f'el{k+1}'+S]]=t-k
        else:W[i,ID['wr'+S]]=1
    elif y[i]<legc[i]:
        if y[i]>.466:W[i,ID['hp'+S]]=1
        elif y[i]<.078 or(z[i]>.02 and y[i]<.105):W[i,ID['an'+S]]=1
        else:W[i,ID['kn0'+S]]=1-lt[i];W[i,ID['kn1'+S]]=lt[i]
    elif y[i]>1.532-.2*z[i]:W[i,ID['head']]=1
    elif y[i]>1.452:W[i,ID['neck']]=1
    elif y[i]>1.13:W[i,ID['chest']]=1
    elif y[i]>.985:W[i,ID['spine']]=1
    else:W[i,ID['root']]=1
e=np.r_[f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]];e=np.r_[e,e[:,::-1]];ln=np.linalg.norm(v[e[:,0]]-v[e[:,1]],axis=1);G=coo_matrix((1/np.maximum(ln,.003),(e[:,0],e[:,1])),(n,n)).tocsr();P=diags(1/np.asarray(G.sum(1)).ravel())@G
rate=np.where((y<.13)|((ax>.2)&(y<.95)),.25,.6)[:,None]
for _ in range(26):W=W*(1-rate)+(P@W)*rate
# ---------- 4. 肌群染色 ----------
MUS=json.loads(re.sub(r'/\*.*?\*/','','''{"obliques":"external oblique$","erector":"(iliocostalis|longissimus|spinalis) (lumborum|thoracis)","glute-max":"gluteus maximus","glute-med":"gluteus (medius|minimus)","iliopsoas":"(psoas major|iliacus)$","quads":"rectus femoris|vastus","hamstrings":"biceps femoris|semitendinosus|semimembranosus","adductors":"adductor (brevis|longus|magnus|minimus)|gracilis|pectineus","it-band":"iliotibial tract|tensor fasciae latae","gastroc":"gastrocnemius","soleus":"soleus","achilles":"calcaneal tendon","tib-post":"tibialis posterior","tibialis":"tibialis anterior","peroneals":"fibularis (longus|brevis)","plantar":"flexor digitorum brevis|abductor hallucis|flexor hallucis brevis|flexor accessorius|digiti minimi.*foot|lumbrical of .* foot|plantar interosseous"}'''))
PT={k:[] for k in MUS};PT['abs']=[];OT=[]
for p in A['parts']:
    if p['system'] not in('muscular','skeletal','connective'):continue
    k=next((k for k,r in MUS.items() if re.search(r,p['name'])),None);pv,pf=part(p)
    if k=='obliques':q=dense(pv,pf,.006);c=(np.abs(q[:,0])<.068)&(q[:,2]>.02)&(q[:,1]>.9);PT['abs'].append(q[c]);PT[k].append(q[~c])
    elif k:PT[k].append(dense(pv,pf,.004))
    elif p['system']=='muscular' and re.search(r'deltoid|pectoralis|trapezius|serratus|sartorius|digitorum|brachi|carpi|teres|infraspin|hallucis',p['name']):OT.append(dense(pv,pf,.005))
D={k:cKDTree(np.concatenate(q)).query(v)[0] for k,q in PT.items()};D['_']=cKDTree(np.concatenate(OT)).query(v)[0]
D['ql']=np.min([np.linalg.norm((v-np.array([s*.07,1.05,-.06]))/np.array([1.2,.7,1]),axis=1) for s in(1,-1)],axis=0)
DEEP={'iliopsoas':.05,'tib-post':.026,'ql':.05,'soleus':.02,'erector':.03,'it-band':.016}
names=sorted(k for k in D if k!='_');near=np.min([D[k] for k in D if k!='ql'],axis=0);K=np.zeros((n,len(names)))
fr=nr[:,2]
for j,k in enumerate(names):
    d=D[k];m=(d<near+.0025)&(d<.035)
    if k in DEEP:m|=d<DEEP[k]
    if k=='iliopsoas':m&=(fr>.0)&(y<1.02)&(y>.83)
    if k in('erector','ql'):m&=fr<-.1
    if k=='erector':m&=(ax<.075)&(y>.96)
    if k=='tib-post':m&=(nx<.1)&(y>.08)&(z<.0)
    if k=='soleus':m&=(fr<.2)&(y>.13)&(y<.34)
    if k=='obliques':m&=(y>.985)|(ax>.1)
    if k=='adductors':m&=y<.815
    if k=='glute-med':m=(d<.03)&(y>.9)&(fr<.9)&(fr>-.8)&(ax>.08)
    if k=='ql':m=(d<.06)&(fr<-.1)
    if k=='plantar':m&=nr[:,1]<-.35
    if k!='plantar' and k not in('tibialis','peroneals','tib-post','achilles'):m&=y>.12
    K[:,j]=m
mi=cKDTree(v).query(v*[-1,1,1])[1];K=(K+K[mi])/2  # 左右對稱
for _ in range(9):K=K*.4+(P@K)*.6
K=(K+K[mi])/2
K/=np.maximum(np.percentile(K,99.7,axis=0),.3);K=K.clip(0,1)
# ---------- 5. 壓縮輸出 ----------
o=np.lexsort((v[:,0]//.05,v[:,1]//.02));rk=np.empty(n,int);rk[o]=np.arange(n);v,W,K=v[o],W[o],K[o];f=rk[f];f=np.stack([np.roll(t,-t.argmin()) for t in f]);f=f[np.lexsort((f[:,2],f[:,1],f[:,0]))]
top=np.argsort(-W,1)[:,:4];tw=np.take_along_axis(W,top,1);tw/=tw.sum(1)[:,None];tb=np.round(tw*255).astype(int);tb[:,0]+=255-tb.sum(1)
buf=bytearray()
def vi(a):
    for x in a:
        x=int(x);x=-2*x-1 if x<0 else 2*x
        while x>127:buf.append(x&127|128);x>>=7
        buf.append(x)
q=np.round(v*1e4).astype(int)
for c in range(3):vi(np.diff(q[:,c],prepend=0))
for c in range(3):vi(np.diff(f[:,c],prepend=0) if c==0 else f[:,c]-f[:,0])
for c in range(4):vi(top[:,c])
for c in range(4):vi(tb[:,c])
for j in range(len(names)):vi(np.round(K[:,j]*31).astype(int))
# 跑鞋直接存成腳踝關節的座標
am=next(m for a,_,m in B if a=='anL');SV=SV@am[:3,:3].T+am[:3,3];u,iv=np.unique(SF,return_inverse=True);SV=SV[u];SF=iv.reshape(-1,3)
o=np.lexsort((SV[:,2]//.008,SV[:,1]//.008));rk=np.empty(len(SV),int);rk[o]=np.arange(len(SV));SV=SV[o];SF=rk[SF];SF=np.stack([np.roll(t,-t.argmin()) for t in SF]);SF=SF[np.lexsort((SF[:,2],SF[:,1],SF[:,0]))]
q=np.round(SV*1e4).astype(int)
for c in range(3):vi(np.diff(q[:,c],prepend=0))
for c in range(3):vi(np.diff(SF[:,c],prepend=0) if c==0 else SF[:,c]-SF[:,0])
print('跑鞋',len(SV),len(SF),SV.min(0).round(3),SV.max(0).round(3))
co=zlib.compressobj(9,8,-15);zz=co.compress(bytes(buf))+co.flush()
meta=dict(n=n,t=len(f),sn=len(SV),st=len(SF),mus=names,bones=[[a,b,[round(float(t),5) for t in m[:3].ravel()]] for a,b,m in B])
open('js/figure-data.js','w').write('// 動作示範的人形，由 tools/build-figure.py 產生，請不要手動修改。\n// BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International\nwindow.FIG={meta:'+json.dumps(meta,separators=(',',':'))+',z:"'+base64.b64encode(zz).decode()+'"};\n')
print('頂點',n,'三角形',len(f),'KB',len(zz)*4//3//1024,{k:int((K[:,j]>.5).sum()) for j,k in enumerate(names)})
