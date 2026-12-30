// Runner Tip｜主畫面 3D 人體：身體、肌肉、選取、鏡頭與視角提示

const stage=document.getElementById('stage'),err=document.getElementById('err');
if(!HAS3D){err.style.display='grid';err.textContent='3D 模型無法載入，右側清單仍可使用。';}
else{
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
stage.prepend(renderer.domElement);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(35,1,.01,50);
const HOME={p:new THREE.Vector3(0,1.05,3.75),t:new THREE.Vector3(0,.9,0)};
const LEGS={p:new THREE.Vector3(0,.62,2.3),t:new THREE.Vector3(0,.52,0)};  // 平常看下半身
camera.position.copy(HOME.p);
const controls=new THREE.OrbitControls(camera,renderer.domElement);
controls.target.copy(HOME.t);controls.enableDamping=true;controls.minDistance=.35;controls.maxDistance=6;
controls.autoRotate=!reduce;controls.autoRotateSpeed=.7;


const body=new THREE.Group();scene.add(body);


const skin=holo('#4fd2ff',.6,.012,2.4,'#7d6bff'),bone=holo('#d8ecff',.35,.05,1.6);
const V2=a=>a.map(p=>new THREE.Vector2(p[0],p[1]));
function lathe(pts,mat,x=0,sz=1,seg=48){const m=new THREE.Mesh(new THREE.LatheGeometry(V2(pts),seg),mat);m.position.x=x;m.scale.z=sz;body.add(m);return m}
function blob(mat,x,y,z,sx,sy,sz,rz=0,rx=0){const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,24),mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,0,rz);body.add(m);return m}
function rod(mat,a,b,r){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A);const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r*.85,d.length(),10),mat);m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());body.add(m);return m}

// body silhouette
const leg=[[.026,.06],[.03,.09],[.034,.14],[.045,.22],[.055,.3],[.057,.36],[.052,.42],[.045,.48],[.046,.52],[.058,.58],[.068,.66],[.074,.76],[.08,.86],[.085,.94],[.07,.99]];
for(const s of[1,-1]){
  lathe(leg,skin,s*.1,.92);
  blob(skin,s*.1,.035,.04,.045,.035,.12);
  rod(skin,[s*.2,1.42,0],[s*.25,1.13,0],.042);rod(skin,[s*.25,1.13,0],[s*.27,.86,.03],.034);
  blob(skin,s*.275,.8,.035,.03,.06,.018);
  blob(skin,s*.2,1.41,0,.055,.05,.055);
  rod(bone,[s*.02,1.455,.05],[s*.19,1.45,.02],.006);
  // bones
  rod(bone,[s*.085,.93,0],[s*.1,.5,0],.008);rod(bone,[s*.095,.48,.01],[s*.098,.08,.0],.007);rod(bone,[s*.128,.46,-.012],[s*.125,.08,-.01],.0045);
  blob(bone,s*.1,.5,.052,.02,.024,.01);
}
lathe([[.0,.9],[.17,.93],[.175,.98],[.15,1.06],[.135,1.15],[.15,1.25],[.175,1.34],[.19,1.41],[.12,1.47],[.0,1.48]],skin,0,.62);
blob(skin,0,.94,-.01,.19,.11,.125);
rod(skin,[0,1.46,0],[0,1.54,0],.045);
blob(skin,0,1.64,.005,.095,.115,.105);
const faceM=holo('#eafcff',.5,.9,1.4);const MCY=new THREE.Color('#7fd8ff'),MVIO=new THREE.Color('#a48dff');
const face=makeFace(body,0,1.64,.005,faceM);let faceNext=performance.now()+6000;
blob(faceM,0,1.115,.088,.009,.009,.005);
function floorText(txt,z,flip){const cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d');x.fillStyle='#fff';x.font='900 92px "Noto Sans TC",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,64,70);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(.2,.2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),color:flip?'#a99cff':'#7fe3ff',transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending}));
  m.rotation.set(-Math.PI/2,0,flip?Math.PI:0);m.position.set(0,.003,z);scene.add(m)}
floorText('前',.78,false);floorText('後',-.78,true);
{const sh=new THREE.Shape();sh.moveTo(0,.06);sh.lineTo(-.05,-.02);sh.lineTo(.05,-.02);sh.closePath();
 const ar=new THREE.Mesh(new THREE.ShapeGeometry(sh),new THREE.MeshBasicMaterial({color:'#7fe3ff',transparent:true,opacity:.7,depthWrite:false,blending:THREE.AdditiveBlending}));
 ar.rotation.x=-Math.PI/2;ar.position.set(0,.003,.56);scene.add(ar)}
rod(bone,[0,.98,-.04],[0,1.56,-.04],.009);
const pel=new THREE.Mesh(new THREE.TorusGeometry(.11,.012,10,40),bone);pel.position.set(0,.98,0);pel.rotation.x=Math.PI/2;pel.scale.set(1,.7,1);body.add(pel);

// muscles
const meshes=[],mst={};
for(const m of M){
  const mat=holo('#7fd8ff',.9,.05,1.8);mst[m.id]={mat,k:.9,b:.05,c:new THREE.Color('#7fd8ff')};
  const ctr=new THREE.Vector3();
  for(const s of[1,-1])for(const p of m.p){const o=blob(mat,s*p[0],p[1],p[2],p[3],p[4],p[5],s*p[6]);o.userData.id=m.id;meshes.push(o);if(s===1)ctr.add(o.position)}
  m.ctr=ctr.multiplyScalar(1/m.p.length);
}

// 痛點標記：清單顯示所有（或符合篩選的）痛點，打開傷痛後只亮那一種
const spots=[],spG=new THREE.SphereGeometry(1,16,12),rgG=new THREE.RingGeometry(.82,1,36);
for(const x of INJ){const c=new THREE.Vector3();
  for(const p of x.spot){c.add(new THREE.Vector3(...p));
    for(const s of[1,-1]){const g=new THREE.Group();g.position.set(s*p[0],p[1],p[2]);
      const mk=(geo,o)=>{const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:'#ff2d46',transparent:true,opacity:o,depthTest:false,depthWrite:false,side:THREE.DoubleSide}));m.renderOrder=5;g.add(m);return m};
      // 朝外的方向：足部以腳掌中心、軀幹以身體中線、腿以腿的中線為準，用來判斷痛點是不是在看得到的這一面
      const ax=x.region==='foot'?[s*.095,.03,.02]:x.region==='trunk'?[0,p[1],-.01]:p[1]<.13?[s*.07,p[1],-.03]:[s*(p[1]>.8?.05:.078),p[1],-.025];
      const out=g.position.clone().sub(new THREE.Vector3(...ax)).normalize();
      scene.add(g);spots.push({x,g,out,core:mk(spG,.95),halo:mk(spG,.3),ring:mk(rgG,.8),vis:0})}}
  x.ctr=x.spot.length?c.multiplyScalar(1/x.spot.length):null}
const DIST={foot:.55,ankle:.55,shin:.8,knee:.7,hip:.9,trunk:1,whole:1.35};
const V3=new THREE.Vector3();
const shown=x=>injSel?x.id===injSel:listed(x);
const facing=o=>o.out.dot(V3.copy(camera.position).sub(o.g.position).normalize());
// 指標附近最近、而且朝向鏡頭的痛點
function hitSpot(e,px){const r=renderer.domElement.getBoundingClientRect();let best=null,bd=px;
  for(const o of spots){if(!shown(o.x)||facing(o)<-.1)continue;V3.copy(o.g.position).project(camera);
    const d=Math.hypot((V3.x+1)/2*r.width-(e.clientX-r.left),(1-V3.y)/2*r.height-(e.clientY-r.top));if(d<bd){bd=d;best=o.x}}return best}

// 真實人體：背景載入，完成後換掉上面的簡化人體；載入失敗就繼續用簡化人體
let real=null,bodyState=0;scene.add(camera);  // bodyState：0 未載入、1 載入中、2 完成或失敗
{const key=new THREE.DirectionalLight('#ffffff',.62);key.position.set(-1.2,1.6,1.4);const rim=new THREE.DirectionalLight('#4fd2ff',.4);rim.position.set(1.6,.4,-1.2);
 for(const l of[key,rim]){camera.add(l);camera.add(l.target);l.target.position.set(0,0,-3)}scene.add(new THREE.HemisphereLight('#d5ecff','#1a2c55',.34))}
function startBody(){bodyState=1;loadBody().then(b=>{real=b;bodyState=2;scene.add(b.root);body.visible=false;meshes.length=0;meshes.push(...b.pick);window.__body=b;
  const x=INJ_BY[injSel];if(x)window.__focusInj(x);else if(injMus)focus(byId[injMus])}).catch(e=>{bodyState=2;console.warn('改用簡化人體',e)})}
const RC={idle:new THREE.Color('#5b8fc4'),back:new THREE.Color('#6f86cc'),dim:new THREE.Color('#38587f'),rel:new THREE.Color('#ffc35c'),sel:new THREE.Color('#ff6a3d'),t:new THREE.Color()};

// floor rings + particles
for(const r of[.35,.6,.9,1.25]){const g=new THREE.BufferGeometry().setFromPoints(new THREE.Path().absarc(0,0,r,0,Math.PI*2).getPoints(96));const l=new THREE.LineLoop(g,new THREE.LineBasicMaterial({color:'#4fd2ff',transparent:true,opacity:.28-r*.12,blending:THREE.AdditiveBlending,depthWrite:false}));l.rotation.x=Math.PI/2;scene.add(l)}
const N=260,pp=new Float32Array(N*3);for(let i=0;i<N;i++){const a=Math.random()*6.283,r=.25+Math.random()*1.1;pp[i*3]=Math.cos(a)*r;pp[i*3+1]=Math.random()*2;pp[i*3+2]=Math.sin(a)*r}
const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));
const pts=new THREE.Points(pg,new THREE.PointsMaterial({color:'#7fdcff',size:.008,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false}));scene.add(pts);

// camera flight
let tw=null,faceState='';const faceEl=document.getElementById('face');
function fly(p,t){if(reduce){camera.position.copy(p);controls.target.copy(t);return}tw=orbitTween(camera,controls.target,p,t)}
controls.addEventListener('start',()=>{tw=null});
function focus(m){const d=new THREE.Vector3(...VIEW[m.v]).normalize().multiplyScalar(m.d*1.7);fly(m.ctr.clone().add(d),m.ctr.clone())}
function orbitView(v){const x=INJ_BY[injSel],m=byId[injMus],t=(x?x.ctr:m?m.ctr:LEGS.t).clone(),dist=x?DIST[x.region]*1.7:m?m.d*1.7:LEGS.p.distanceTo(LEGS.t);fly(t.clone().add(new THREE.Vector3(...VIEW[v]).normalize().multiplyScalar(dist)),t)}
document.querySelectorAll('[data-v]').forEach(b=>b.addEventListener('click',()=>{controls.autoRotate=false;orbitView(b.dataset.v)}));
document.getElementById('reset').addEventListener('click',()=>{clearInj();fly(HOME.p.clone(),HOME.t.clone());controls.autoRotate=!reduce});
window.__home=()=>{fly(LEGS.p.clone(),LEGS.t.clone())};

// 打開傷痛：鏡頭飛到痛點
window.__focusInj=x=>{fly(x.ctr.clone().add(new THREE.Vector3(...VIEW[x.view]).normalize().multiplyScalar(DIST[x.region]*1.7)),x.ctr.clone());controls.autoRotate=false};
// 選部位：鏡頭移到該部位所有痛點的中間
window.__focusRegion=r=>{const a=INJ.filter(x=>x.region===r&&x.ctr);if(!a.length)return;const c=new THREE.Vector3();a.forEach(x=>c.add(x.ctr));c.multiplyScalar(1/a.length);c.x=0;
  fly(c.clone().add(new THREE.Vector3(...VIEW.front3q).normalize().multiplyScalar(r==='whole'?2.4:r==='trunk'||r==='hip'?1.7:1.35)),c);controls.autoRotate=!reduce};
window.__focus=(id,stay)=>{if(id)focus(byId[id]);else if(!stay)fly(LEGS.p.clone(),LEGS.t.clone());controls.autoRotate=!id&&!reduce};

// picking
const ray=new THREE.Raycaster(),ptr=new THREE.Vector2(),tip=document.getElementById('tip');let down=null,hot=null;
function hit(e){const r=renderer.domElement.getBoundingClientRect();ptr.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ptr,camera);const h=ray.intersectObjects(meshes)[0];return h&&h.object.userData.id}
renderer.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
renderer.domElement.addEventListener('pointerup',e=>{if(!down)return;const mv=Math.hypot(e.clientX-down[0],e.clientY-down[1]);down=null;if(mv>6)return;const sp=hitSpot(e,e.pointerType==='mouse'?14:24);if(sp){if(sp.id!==injSel)pickSpot(sp.id);return}const id=hit(e);if(id)pickMuscle(id)});
renderer.domElement.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const sp=hitSpot(e,14),id=sp?sp.id:hit(e);hot=sp?sp.id:null;renderer.domElement.style.cursor=id?'pointer':'grab';if(id&&id!==injMus){const r=stage.getBoundingClientRect();tip.style.display='block';tip.textContent=sp?'痛點：'+sp.zh:byId[id].zh;tip.style.left=(e.clientX-r.left+12)+'px';tip.style.top=(e.clientY-r.top+12)+'px'}else tip.style.display='none'});
renderer.domElement.addEventListener('pointerleave',()=>{tip.style.display='none';hot=null});

// render loop
const tag=document.getElementById('tag'),tb=tag.querySelector('b'),ts=tag.querySelector('span');
const C={idle:new THREE.Color('#7fd8ff'),rel:new THREE.Color('#ffc35c'),sel:new THREE.Color('#ff6a3d')};
function size(){const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
const ro=new ResizeObserver(size);ro.observe(stage);size();
const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
function loop(now){
  if(window.__demoOpen&&window.__demoOpen()){requestAnimationFrame(loop);return}
  if(!bodyState&&mode==='inj')startBody();  // 第一次進傷痛頁才下載
  T.value=now/1000;
  if(tw&&stepTween(tw,camera,controls.target,now))tw=null;
  if(now>faceNext){face.rand();faceNext=now+5000+Math.random()*4000}face.tick(now);
  let bw=1;{const v=camera.position.clone().sub(controls.target),a=Math.atan2(v.x,v.z)*180/Math.PI;const wF=THREE.MathUtils.smoothstep(v.z/v.length(),-.35,.35);tintBy(wF,skin,faceM);bw=wF;C.idle.lerpColors(MVIO,MCY,wF);const f=Math.abs(a)<40?'front':Math.abs(a)>140?'back':'side';
   if(f+(a>0)!==faceState){faceState=f+(a>0);faceEl.textContent=f==='front'?'正面':f==='back'?'背面':(a>0?'左側面':'右側面');faceEl.dataset.f=f;
     document.querySelectorAll('.tools [data-v]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===f)))}}
  controls.update();
  const rel=related(),any=injMus||rel.size;
  for(const m of M){const s=mst[m.id];let tk,tbv,tc;
    if(injMus===m.id){tk=1.9;tbv=.22+.1*Math.sin(now/260);tc=C.sel}
    else if(rel.has(m.id)){tk=1.2;tbv=.1;tc=C.rel}
    else if(any){tk=.35;tbv=.015;tc=C.idle}
    else{tk=.9;tbv=.05;tc=C.idle}
    s.k+=(tk-s.k)*.12;s.b+=(tbv-s.b)*.12;s.c.lerp(tc,.12);
    s.mat.uniforms.k.value=s.k;s.mat.uniforms.b.value=s.b;s.mat.uniforms.c.value.copy(s.c)}
  if(real)for(const id in real.mus){const s=real.mus[id],sel=injMus===id,r=rel.has(id),c=sel?RC.sel:r?RC.rel:any?RC.dim:RC.t.lerpColors(RC.back,RC.idle,bw);
    s.c.lerp(c,.14);s.mat.color.copy(s.c);s.mat.emissive.copy(s.c).multiplyScalar(sel?.28+.08*Math.sin(now/260):r?.1:.04);
    s.x+=((sel?.34:r?.16:0)-s.x)*.14;s.xr.opacity=s.x;s.xr.color.copy(s.c);const vis=s.x>.01;for(const m of s.ms)m.userData.xr.visible=vis}
  skin.uniforms.k.value+=((injMus?.4:.6)-skin.uniforms.k.value)*.08;
  if(!reduce){const a=pg.attributes.position.array;for(let i=1;i<a.length;i+=3){a[i]+=.0012;if(a[i]>2)a[i]=0}pg.attributes.position.needsUpdate=true}
  for(const o of spots){const on=bodyState===2&&shown(o.x),one=injSel===o.x.id||hot===o.x.id,f=THREE.MathUtils.smoothstep(facing(o),-.25,.15);o.vis+=((on?.12+.88*f:0)-o.vis)*.18;
    o.g.visible=o.vis>.01;if(!o.g.visible)continue;const d=camera.position.distanceTo(o.g.position),k=d*(one?.0085:.0046),t=reduce?.5:(now/1300+o.x.ctr.y)%1;
    o.core.scale.setScalar(k);o.halo.scale.setScalar(k*2);o.ring.scale.setScalar(k*(one?2+2.6*t:2));o.ring.quaternion.copy(camera.quaternion);
    o.core.material.opacity=.95*o.vis;o.halo.material.opacity=.28*o.vis;o.ring.material.opacity=one?(1-t)*.9*o.vis:.0}
  const ix=INJ_BY[injSel];
  if(ix){const v=ix.ctr.clone();if(ix.spot.length>1)v.set(...ix.spot[0]);v.project(camera);tag.style.display=v.z<1?'block':'none';tag.style.left=((v.x+1)/2*stage.clientWidth)+'px';tag.style.top=((1-v.y)/2*stage.clientHeight)+'px';tb.textContent='痛點';ts.textContent=REG_NAME[ix.region]+(ix.side?'・'+INJ_SIDE[ix.side]:'')}
  else if(injMus){const m=byId[injMus],v=m.ctr.clone().project(camera);if(v.z<1){tag.style.display='block';tag.style.left=((v.x+1)/2*stage.clientWidth)+'px';tag.style.top=((1-v.y)/2*stage.clientHeight)+'px'}else tag.style.display='none';tb.textContent=m.zh;ts.textContent=m.en}else tag.style.display='none';
  renderer.render(scene,camera);requestAnimationFrame(loop)}
requestAnimationFrame(loop);
}
