// Runner Tip｜共用 3D 工具：全像著色器、模型資料載入、鏡頭環繞動畫
// 主畫面 (scene.js) 與動作示範 (demo.js) 都會用到。

// 瀏覽器有 three.js 與 OrbitControls 才啟用 3D；否則只顯示右側清單
const HAS3D=!!(window.THREE&&THREE.OrbitControls);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- 全像（hologram）材質 ----------
// 邊緣發光 + 掃描線；傳入 back 時，物件背面會混入另一個顏色
const T={value:0};
const VS=`varying vec3 vN;varying vec3 vV;varying float vY;varying float vOz;
void main(){vOz=normal.z;vec4 wp=modelMatrix*vec4(position,1.0);vY=wp.y;vec4 mv=viewMatrix*wp;vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`;
const FS=`uniform vec3 c;uniform vec3 c2;uniform float fb;uniform float k;uniform float b;uniform float p;uniform float t;varying vec3 vN;varying vec3 vV;varying float vY;varying float vOz;
void main(){float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),p);float s=.86+.14*sin(vY*240.0-t*2.5);float w=mix(1.0,smoothstep(-.35,.35,vOz),fb);vec3 col=mix(c2,c,w);float a=(f*k+b)*s*mix(.8,1.0,w);gl_FragColor=vec4(col*a,a);}`;
function holo(col,k,b,p,back){return new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(col)},c2:{value:new THREE.Color(back||col)},fb:{value:back?1:0},k:{value:k},b:{value:b},p:{value:p},t:T},vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide})}

// 依「看到正面的程度 w（0 背面～1 正面）」改變皮膚顏色
const CY=HAS3D?new THREE.Color('#4fd2ff'):null,VIO=HAS3D?new THREE.Color('#8a6dff'):null;
function tintBy(w,sk,fm){sk.uniforms.c.value.lerpColors(VIO,CY,w);fm.uniforms.b.value=.9*w*w;fm.uniforms.k.value=.5*w}

// ---------- 模型資料：需要時才載入 js/<名稱>-data.js，解壓縮後逐一讀出整數 ----------
const loadData=name=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=document.querySelector('script[src*="js/holo.js"]').src.replace('holo.js',name+'-data.js');s.onload=ok;s.onerror=no;document.head.append(s)});
async function inflate(z){const raw=Uint8Array.from(atob(z),c=>c.charCodeAt(0)),a=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  let o=0;return()=>{let n=0,m=1,b;do{b=a[o++];n+=(b&127)*m;m*=128}while(b>127);return n%2?-(n+1)/2:n/2}}

// ---------- 鏡頭環繞動畫 ----------
// 以球座標內插，讓鏡頭繞著目標轉，不會直線穿過身體
function orbitTween(cam,tg,p,t){const s0=new THREE.Spherical().setFromVector3(cam.position.clone().sub(tg)),s1=new THREE.Spherical().setFromVector3(p.clone().sub(t));
  let d=s1.theta-s0.theta;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;if(Math.abs(Math.abs(d)-Math.PI)<.05)d=Math.PI;
  return{t0:tg.clone(),t1:t.clone(),s0,s1,d,dur:700+600*Math.abs(d)/Math.PI,s:performance.now()}}
function stepTween(w,cam,tg,now){const k=Math.min(1,(now-w.s)/w.dur),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
  tg.lerpVectors(w.t0,w.t1,e);const sp=new THREE.Spherical(w.s0.radius+(w.s1.radius-w.s0.radius)*e,w.s0.phi+(w.s1.phi-w.s0.phi)*e,w.s0.theta+w.d*e);
  cam.position.setFromSpherical(sp).add(tg);cam.lookAt(tg);return k===1}
