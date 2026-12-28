// Runner Tip｜器械訓練示範資料（槓鈴、腿推機、坐姿機台）
// 格式同 exercises.js。器械動作多用 fix:true：身體高度固定在座椅上（up = 骨盆中心離地高度），
// 不做自動貼地；機台外觀用 vbox:[x,y,z,寬,高,深,繞x軸傾斜角度]。
// 道具：bar 槓鈴（跟著雙手）、plate 腿推機踏板（貼在腳底）、hdl 握把、att 綁在身體部位上的護墊。
const MSEAT={up:.52,hf:90,kn:90,sha:15,el:20};
const SEATBOX=[[0,.39,-.02,.46,.06,.42],[0,.2,-.02,.1,.36,.1]];
const BACKPAD=[0,.84,-.17,.46,.64,.06,-6];
Object.assign(EX,{
legExt:{n:'腿伸展機',cam:'side',fix:true,pr:{vbox:[...SEATBOX,BACKPAD],att:[{b:'shinL',p:[-.09,-.34,.075],cyl:[.045,.38]}]},k:[{...MSEAT},{...MSEAT,kn:8}],c:['坐好，膝蓋對準機器轉軸，護墊在腳踝前方','把小腿往上踢到膝蓋接近伸直','頂點停 1 秒，花 2–3 秒慢慢放下']}
});
