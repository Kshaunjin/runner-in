// Runner Tip｜動作示範的光滑人形：解開 figure-data.js，綁到 demo.js 的關節上
// 資料來源：BodyParts3D, © The Database Center for Life Science（CC BY 4.0）
// loadFigure() 失敗時會丟出錯誤，示範就繼續用幾何人形。
let figP=null;
const loadFigure=()=>figP??=(async()=>{
  await loadData('figure');const M=FIG.meta,rd=await inflate(FIG.z),n=M.n,t=M.t;FIG.z='';
  const pos=new Float32Array(n*3),ix=new Uint32Array(t*3),si=new Uint16Array(n*4),sw=new Float32Array(n*4),mask={};
  for(let c=0;c<3;c++){let l=0;for(let k=0;k<n;k++){l+=rd();pos[k*3+c]=l/1e4}}
  for(let c=0;c<3;c++){let l=0;for(let k=0;k<t;k++)ix[k*3+c]=c?ix[k*3]+rd():(l+=rd())}
  for(let c=0;c<4;c++)for(let k=0;k<n;k++)si[k*4+c]=rd();
  for(let c=0;c<4;c++)for(let k=0;k<n;k++)sw[k*4+c]=rd()/255;
  for(const m of M.mus){const a=mask[m]=new Float32Array(n);for(let k=0;k<n;k++)a[k]=rd()/31}
  const sp=new Float32Array(M.sn*3),sx=new Uint32Array(M.st*3);  // 跑鞋（左腳，腳踝關節的座標）
  for(let c=0;c<3;c++){let l=0;for(let k=0;k<M.sn;k++){l+=rd();sp[k*3+c]=l/1e4}}
  for(let c=0;c<3;c++){let l=0;for(let k=0;k<M.st;k++)sx[k*3+c]=c?sx[k*3]+rd():(l+=rd())}
  const inv=M.bones.map(([,,m])=>new THREE.Matrix4().set(...m,0,0,0,1)),id=Object.fromEntries(M.bones.map((b,i)=>[b[0],i]));
  // 彎曲大的關節加一個「半角」關節，避免大幅彎曲時塌陷：[名稱, 父, 子, 子關節在父座標的位置]
  const half=[];for(const S of['L','R']){const s=S==='L'?1:-1;half.push(['hipH'+S,'root','hp'+S,[s*.09,-.04,0]],['knH'+S,'hp'+S,'kn0'+S,[0,-.42,0]],['elH'+S,'hum'+S,'el0'+S,[0,-.28,0]],['shH'+S,'chest','hum'+S,[s*.168,.24,0]])}
  const names=M.bones.map(b=>b[1]),HI=half.map(([nm,p,c,o])=>{const a=new THREE.Matrix4().makeTranslation(-o[0],-o[1],-o[2]).multiply(inv[id[p]]),b=inv[id[c]],m=new THREE.Matrix4();for(let k=0;k<16;k++)m.elements[k]=(a.elements[k]+b.elements[k])/2;inv.push(m);names.push(nm);return[id[p],id[c],names.length-1]});
  const w=new Float32Array(names.length),arm=new Float32Array(n),isArm=names.map(k=>/^(hum|el|wr)/.test(k)?1:/^shH/.test(k)?.5:0);
  for(let k=0;k<n;k++){w.fill(0);for(let c=0;c<4;c++)w[si[k*4+c]]+=sw[k*4+c];
    for(const[a,b,h]of HI){const q=Math.min(w[a],w[b]);if(q>.004){w[a]-=q;w[b]-=q;w[h]+=2*q}}
    const o=[...w.keys()].sort((a,b)=>w[b]-w[a]).slice(0,4);let s=0;for(const i of o)s+=w[i];o.forEach((i,c)=>{si[k*4+c]=i;sw[k*4+c]=w[i]/s;arm[k]+=isArm[i]*w[i]/s})}
  return{sp,sx,arm,pos,ix,si,sw,mask,inv,names,half,n}})();
// 跑鞋：白色鞋底、亮綠鞋面、鞋帶與深色鞋口，用位置上色
const shoeMat=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.6,metalness:.02});
shoeMat.onBeforeCompile=s=>{s.vertexShader='varying vec3 vS;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvS=position;');
  s.fragmentShader='varying vec3 vS;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
vec3 c=vec3(.62,.86,.2);float top=smoothstep(-.012,.002,vS.y)*step(vS.z,.085)*step(.005,vS.z)*step(abs(vS.x),.017);
c=mix(c,vec3(.12,.2,.36),top);c=mix(c,vec3(.95),top*step(.45,fract(vS.z*62.)));   // 鞋舌與鞋帶
c=mix(c,vec3(.12,.2,.36),smoothstep(.0095,.0115,vS.y)*step(vS.z,.03));                 // 鞋口
float w=smoothstep(.0,.004,.0035-abs((vS.y+.034)-(vS.z-.02)*.55))*step(.02,abs(vS.x))*step(-.02,vS.z)*step(vS.z,.06);c=mix(c,vec3(.95),w);  // 側面斜線
c=mix(vec3(.95),c,smoothstep(-.0485,-.0465,vS.y));diffuseColor.rgb=c;`)};
// 跑步帽（頭部關節的座標）：帽身沿著頭型往外 6 公釐，前方加上微彎的帽簷
const capMat=new THREE.MeshStandardMaterial({color:'#e3ebf6',roughness:.7,side:THREE.DoubleSide}),brimMat=new THREE.MeshStandardMaterial({color:'#9fdc33',roughness:.65,side:THREE.DoubleSide}),trimMat=new THREE.MeshStandardMaterial({color:'#1d3563',roughness:.7,side:THREE.DoubleSide});
function makeCap(){const g=new THREE.Group(),P=[[.080,.0800,.0980,-.0880],[.108,.0815,.0970,-.0890],[.136,.0790,.0905,-.0840],[.160,.0685,.0750,-.0690],[.178,.0515,.0540,-.0500],[.190,.0300,.0310,-.0290],[.1955,.0004,.0014,.0006]],S=48,R=24;
  const at=u=>{const n=P.length-1,k=Math.min(n-1,Math.floor(u*n)),t=u*n-k,q=o=>P[Math.max(0,Math.min(n,k+o))];return[0,1,2,3].map(c=>{const a=q(-1)[c],b=q(0)[c],d=q(1)[c],e=q(2)[c];return b+.5*t*(d-a+t*(2*a-5*b+4*d-e+t*(3*(b-d)+e-a)))})};
  const pt=(u,a,o=0)=>{const[y,w,f,b]=at(u),m=(f+b)/2,d=(f-b)/2,z=m+Math.cos(a)*(d+o);return[Math.sin(a)*(w+o),y+(1-u)*z*.16,z]};
  const grid=(nu,nv,f,mat)=>{const v=[],x=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++)v.push(...f(i/nu,j/nv));for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+1,c=a+nv+1,d=c+1;x.push(a,b,c,b,d,c)}
    const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(v,3));q.setIndex(x);q.computeVertexNormals();g.add(new THREE.Mesh(q,mat))};
  grid(R,S,(u,v)=>pt(u,v*2*Math.PI),capMat);
  grid(1,S,(u,v)=>{const p=pt(0,v*2*Math.PI,.0012);p[1]+=u*.014;return p},trimMat);
  grid(10,30,(u,v)=>{const a=(v-.5)*2.15,p=pt(0,a,-.001),e=Math.cos(a/2.15*Math.PI)**.4,r=u*.07*e;return[p[0]*(1+u*.04),p[1]+.004-u*.012*e-p[0]*p[0]*(1.6+u*1.2)+.0,p[2]+r]},brimMat);
  const b=new THREE.Mesh(new THREE.SphereGeometry(.006,12,8),brimMat);b.position.set(0,.196,.001);g.add(b);return g}
// 把人形綁到 makeBody() 做出來的關節 B；回傳 paint（染肌群）與 pose（每格更新半角關節）
function bindFigure(F,B,scene,color){
  const g=new THREE.BufferGeometry(),hot=new THREE.BufferAttribute(new Float32Array(F.n),1);
  g.setAttribute('position',new THREE.BufferAttribute(F.pos,3));g.setIndex(new THREE.BufferAttribute(F.ix,1));g.computeVertexNormals();
  g.setAttribute('skinIndex',new THREE.BufferAttribute(F.si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(F.sw,4));g.setAttribute('hot',hot);g.setAttribute('arm',new THREE.BufferAttribute(F.arm,1));
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),6);
  const obj={root:B.root,spine:B.spine,chest:B.chest,neck:B.neck,head:B.head};
  for(const S of['L','R']){const s=S==='L'?1:-1;Object.assign(obj,{['hum'+S]:B.hum[s],['el'+S]:B.el[s],['wr'+S]:B.wr[s],['hp'+S]:B.hp[s],['kn'+S]:B.kn[s],['an'+S]:B.an[s]})}
  const H=F.half.map(([nm,p,c,o])=>{const x=new THREE.Object3D(),ch=obj[c.replace('0','')];x.position.set(...o);obj[p].add(x);obj[nm]=x;return{x,ch,sh:nm.startsWith('shH')?ch.parent:null}});
  const uni={bare:{value:0},pulse:{value:0},hotC:{value:new THREE.Color('#ff6a3d')}};
  const mat=new THREE.MeshStandardMaterial({color,roughness:.62,metalness:.04});
  mat.extensions={derivatives:true};mat.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);
    s.vertexShader='attribute float hot,arm;varying float vHot,vArm;varying vec3 vB;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvHot=hot;vArm=arm;vB=position;transformed+=normal*.005*smoothstep(.93,.96,position.y)*(1.-smoothstep(1.22,1.34,position.y))*(1.-smoothstep(.2,.5,arm));');
    s.fragmentShader='uniform float pulse,bare;uniform vec3 hotC;varying float vHot,vArm;varying vec3 vB;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
float hk=smoothstep(.4,.56,vHot);
float ed=max(fwidth(vB.y),.0015),leg=.635+.01*sin(atan(vB.z+.02,abs(vB.x)-.08)),sh=smoothstep(leg-ed,leg+ed,vB.y)*(1.-smoothstep(.985-ed,.985+ed,vB.y))*(1.-step(.19,abs(vB.x)));  // 跑褲：依站姿的高度上色
// 袖套：上臂中段到手腕，沿著手臂方向切齊；襪子：小腿下段以下
vec3 aB=vec3(abs(vB.x),vB.yz);float au=dot(aB-vec3(.159,1.39,-.018),vec3(.1815,-.9833,-.0435)),af=dot(aB-vec3(.209,1.119,-.03),vec3(.1779,-.9698,.1779));
float sl=smoothstep(.115-ed,.115+ed,au)*(1.-smoothstep(.205-ed,.205+ed,af))*smoothstep(.45,.55,vArm),so=(1.-smoothstep(.185-ed,.185+ed,vB.y))*(1.-bare);
vec3 navy=diffuseColor.rgb*vec3(.3,.36,.5);diffuseColor.rgb=mix(diffuseColor.rgb,navy,max(sh,sl));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.91,.97)*(1.-.16*step(.172,vB.y)*step(vB.y,.18)),so);
// 跑步背心：前低後高的圓領、挖袖、深色滾邊與亮綠側條
float ax=abs(vB.x),back=smoothstep(.0,-.05,vB.z),neckY=mix(1.372,1.412,back)+13.*ax*ax,armX=.112+9.*pow(max(0.,1.36-vB.y),2.2)+.02*back;
float dN=neckY-vB.y,dA=armX-ax,dv=min(min(dN,dA),(vB.y-.945)*1.);float vest=smoothstep(-ed,ed,dv)*max(step(vB.y,1.13)*(1.-step(.5,vArm)),step(ax,clamp(.151+(vB.y-1.15)*.2,.147,.168)))*step(vB.y,1.5);
vec3 vc=mix(vec3(.88,.92,.97),vec3(.62,.86,.2),smoothstep(.0,.004,ax-.118+.25*max(0.,1.15-vB.y)*.3)*step(vB.y,1.27));
vc=mix(vc,navy,1.-smoothstep(.007-ed,.007+ed,min(dN,dA)));diffuseColor.rgb=mix(diffuseColor.rgb,vc,vest);
diffuseColor.rgb=mix(diffuseColor.rgb,hotC,hk);`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=hotC*hk*pulse;')};
  const mesh=new THREE.SkinnedMesh(g,mat);mesh.frustumCulled=false;mesh.bindMode='detached';mesh.bind(new THREE.Skeleton(F.names.map(k=>obj[k]),F.inv),new THREE.Matrix4());scene.add(mesh);
  const shoes=[1,-1].map(s=>{const v=F.sp.slice(),x=F.sx.slice(),q=new THREE.BufferGeometry();if(s<0){for(let k=0;k<v.length;k+=3)v[k]=-v[k];for(let k=0;k<x.length;k+=3){const t=x[k];x[k]=x[k+1];x[k+1]=t}}
    q.setAttribute('position',new THREE.BufferAttribute(v,3));q.setIndex(new THREE.BufferAttribute(x,1));q.computeVertexNormals();const o=new THREE.Mesh(q,shoeMat);B.an[s].add(o);return o});
  const cap=makeCap();B.head.add(cap);
  const I=new THREE.Quaternion(),q=new THREE.Quaternion();
  return{mesh,uni,
    show(v){mesh.visible=cap.visible=v;for(const o of shoes)o.visible=v&&!uni.bare.value},
    barefoot(v){uni.bare.value=v?1:0;for(const o of shoes)o.visible=mesh.visible&&!v},  // 足底動作與徒手按摩：脫鞋襪
    pose(){for(const h of H){q.copy(h.ch.quaternion);if(h.sh){q.premultiply(h.sh.quaternion);h.x.position.copy(h.sh.position)}h.x.quaternion.slerpQuaternions(I,q,.5);h.x.updateMatrixWorld(true)}},
    paint(id){const m=F.mask[id];if(m)hot.array.set(m);else hot.array.fill(0);hot.needsUpdate=true}}}
