// Runner Tip｜啟動：先顯示清單，需要 3D 的分頁（動作、重訓、傷痛）才下載 three.js 與 3D 程式
{
const base=document.querySelector('script[src*="js/main.js"]').src,hint=document.getElementById('load3d');
const CDN='https://cdn.jsdelivr.net/npm/three@0.147.0/';
let state=0;  // 0 未載入、1 載入中、2 完成
// 依序執行；其中一個載入失敗時，holo.js 會判斷成沒有 3D，清單仍可使用
window.__need3d=()=>{if(state)return;state=1;hint.hidden=false;
  const list=[CDN+'build/three.min.js',CDN+'examples/js/controls/OrbitControls.js',...['holo','body','figure','scene','demo'].map(n=>base.replace('main.js',n+'.js'))];
  Promise.all(list.map(u=>new Promise(ok=>{const s=document.createElement('script');s.async=false;s.src=u;s.onload=s.onerror=ok;document.body.append(s)}))).then(()=>{state=2;hint.hidden=true;sync3d()})};
}
addEventListener('hashchange',fromHash);fromHash();
// 字型最後才載入，不擋住畫面
{const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400..900&display=swap';document.head.append(l)}
// 離線使用：只在公開網站（和本機測試）啟用；畫面載入後才在背景存檔，開啟省流量模式時不存
if('serviceWorker'in navigator&&/(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname)){
  document.getElementById('a2hs').hidden=matchMedia('(display-mode: standalone)').matches||!!navigator.standalone;
  const go=()=>setTimeout(()=>{if(!(navigator.connection&&navigator.connection.saveData))navigator.serviceWorker.register('sw.js').catch(()=>{})},3000);
  if(document.readyState==='complete')go();else addEventListener('load',go)}
