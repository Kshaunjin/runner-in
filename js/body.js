// Runner Tip｜傷痛頁的真實 3D 人體：解開 body-data.js、鏡射右側、建立可上色的肌群
// 資料來源：BodyParts3D, © The Database Center for Life Science（CC BY 4.0）
// loadBody() 失敗（舊瀏覽器、檔案沒載到）時會丟出錯誤，主畫面就繼續用簡化人體。
async function loadBody(){
  if(!window.BODY)await new Promise((ok,no)=>{const s=document.createElement('script');s.src=document.querySelector('script[src*="js/body.js"]').src.replace('body.js','body-data.js');s.onload=ok;s.onerror=no;document.head.append(s)});
  const raw=Uint8Array.from(atob(BODY.z),c=>c.charCodeAt(0)),a=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  let o=0;const rd=()=>{let n=0,m=1,b;do{b=a[o++];n+=(b&127)*m;m*=128}while(b>127);return n%2?-(n+1)/2:n/2};
  const geo={};
  for(const[g,mir,vc,ic]of BODY.meta){const v=new Float32Array(vc*3),ix=new Uint32Array(ic);
    for(let c=0;c<3;c++){let l=0;for(let k=0;k<vc;k++){l+=rd();v[k*3+c]=l/1e4}}
    let l=0;for(let k=0;k<ic;k++){l+=rd();ix[k]=l}
    const mk=(v,ix)=>{const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(v,3));q.setIndex(new THREE.BufferAttribute(ix,1));q.computeVertexNormals();q.computeBoundingSphere();q.computeBoundingBox();return q};
    geo[g]=[mk(v,ix)];
    if(mir){const w=v.slice(),r=ix.slice();for(let k=0;k<w.length;k+=3)w[k]=-w[k];for(let k=0;k<r.length;k+=3){const t=r[k];r[k]=r[k+1];r[k+1]=t}geo[g].push(mk(w,r))}}
  BODY.z='';
  const root=new THREE.Group(),mus={},pick=[];
  const solid=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.58,metalness:.08,side:THREE.DoubleSide,...o});
  const put=(g,mat,order=0)=>geo[g].map(q=>{const m=new THREE.Mesh(q,mat);m.renderOrder=order;root.add(m);return m});
  const other=solid('#41699b'),bone=solid('#c3d6ea',{roughness:.7}),face=solid('#7fa9d2',{roughness:.65}),lip=solid('#6b93bd'),hair=solid('#2b4a75',{roughness:.8});
  put('head',face);put('lip',lip);put('hair',hair);pick.push(...put('other',other),...put('boneL',bone),...put('boneC',bone));
  for(const m of M){const mat=solid('#5b8fc4'),xr=new THREE.MeshBasicMaterial({color:'#ff6a3d',transparent:true,opacity:0,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending});let ms;
    if(geo[m.id]){ms=put(m.id,mat);ms.forEach(x=>{const y=new THREE.Mesh(x.geometry,xr);y.renderOrder=3;y.visible=false;x.userData.xr=y;root.add(y)});m.ctr=geo[m.id][0].boundingBox.getCenter(new THREE.Vector3())}
    else ms=[1,-1].flatMap(s=>m.p.map(p=>{const x=new THREE.Mesh(new THREE.SphereGeometry(1,24,18),mat);x.position.set(s*(p[0]-.006),p[1],p[2]+.012);x.scale.set(p[3]*.85,p[4],p[5]*.5);root.add(x);
      const y=new THREE.Mesh(x.geometry,xr);y.position.copy(x.position);y.scale.copy(x.scale);y.renderOrder=3;y.visible=false;x.userData.xr=y;root.add(y);return x}));  // 資料沒有的肌群（腰方肌）用簡化形狀
    ms.forEach(x=>x.userData.id=m.id);pick.push(...ms);mus[m.id]={mat,xr,ms,c:new THREE.Color('#5b8fc4'),x:0}}
  // 皮膚：只留一圈發光的輪廓
  const skin=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:.55}},
    vertexShader:'varying vec3 n,v;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
    fragmentShader:'uniform float k;varying vec3 n,v;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.6)*k;gl_FragColor=vec4(vec3(.31,.82,1.)*f,f);}'});
  put('skin',skin,2);
  return{root,mus,pick,shade:{other,bone,face,lip,hair}}}
