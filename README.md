# Runner Tip

給跑者的訓練與傷痛查詢網頁：跑前跑後怎麼練，痛了怎麼辦。動作都有 3D 人形示範。

線上版：https://kshaunjin.github.io/runner-tip/

> 內容為一般運動保健與衛教資訊，不能取代醫師或物理治療師的評估。傷痛、跑步與補給內容目前仍在審稿中。

## 功能

- **動作**：暖身、馬克操、收操；可以「跟著做」，整套計時、換邊、自動換下一個，暖身另有 5 分鐘短版。
- **跑步**：13 種跑法（輕鬆跑、恢復跑、長跑、節奏跑、間歇跑、法特雷克等），左邊大畫面是強度圖，光點沿著課表前進；說明分成效益、怎麼跑、課表、注意四個分頁。
- **補給**：14 類補給品（鹽糖、鹽錠、能量膠、能量果凍、胺基酸粉等），依跑前、跑中、跑後說明效果與吃的時機；左邊大畫面是補給時間軸。
- **比賽補給計畫**：在「補給」裡輸入距離與預計完賽時間，排出第幾分鐘、第幾公里吃什麼，以及要帶幾包；可以複製或分享。
- **重訓**：跑者重訓。
- **動作示範**：動作和重訓共 40 個。點選後左邊大畫面播放示範，可切換視角，清單會展開動作重點。
- **傷痛**：29 種常見跑步傷痛（含腳背痛），有中英文名稱、症狀、原因、自我檢查、就醫警訊與參考來源；分頁列出可以跑嗎、恢復方法、徒手按摩、重訓加強、回跑進程。3 種疲勞性骨折與半月板損傷只提供就醫相關內容。
- **找傷痛的方式**：依部位、搜尋（中文、英文、別名、縮寫），直接點 3D 人體上的紅色痛點，或點肌群列出相關傷痛。
- **離線使用**：可以加到手機桌面，打開過一次後沒有網路也能看。
- **可分享的網址**：`#傷痛id` 直接打開該傷痛，例如 `#itbs`；`#move-動作id` 打開該動作，例如 `#move-aSkip`；`#run-跑法id` 打開該跑法，例如 `#run-tempo`；`#fuel-類別id` 打開該類補給品，例如 `#fuel-gel`；`#injuries` 打開傷痛清單。

各功能的詳細說明見 [docs](docs/README.md)，更新紀錄見 [CHANGELOG](CHANGELOG.md)，審稿方式與自己修改網站的步驟見 [審稿](docs/review.md)。

全身肌群的痠痛查詢在另一個專案：[酸痛地圖](https://github.com/Kshaunjin/sore-map)。

## 專案結構

```
runner-tip/
├── index.html
├── manifest.webmanifest 加到手機桌面的設定
├── sw.js               離線使用
├── css/style.css
├── js/
│   ├── muscles.js      跑者會用到的 18 個肌群：3D 位置、鏡頭、相關動作的組數
│   ├── exercises.js    重訓動作示範
│   ├── recovery.js     恢復動作示範（伸展、滾筒、按摩球）
│   ├── massage.js      徒手按摩示範
│   ├── injuries.js     傷痛資料
│   ├── machines.js     器械動作示範
│   ├── runner.js       動作與重訓清單，以及暖身、馬克操的示範
│   ├── runs.js         跑步：13 種跑法的資料
│   ├── fuel.js         補給：14 類補給品的資料
│   ├── flow.js         動作的跟著做
│   ├── ui.js           模式切換、清單、搜尋、詳情
│   ├── course.js       跑步的強度圖
│   ├── fuelline.js     補給的時間軸
│   ├── race.js         比賽補給計畫
│   ├── holo.js         共用 3D 工具
│   ├── body.js         真實 3D 人體：載入與上色
│   ├── body-data.js    3D 人體資料（由工具產生）
│   ├── figure.js       示範人形：載入、綁關節、染肌群、跑步穿著
│   ├── figure-data.js  示範人形資料（由工具產生）
│   ├── scene.js        主畫面 3D 人體
│   ├── demo.js         動作示範引擎
│   └── main.js         啟動，需要時才載入 3D
├── img/                網站圖示與分享預覽圖
├── docs/               依功能分類的說明文件
├── CHANGELOG.md        更新紀錄
├── review/             給專業人員批改的審稿文件（Word）
├── tools/check.js      資料檢查
├── tools/build-review.js 產生審稿文件
├── tools/build-body.mjs 產生傷痛頁 3D 人體資料
└── tools/build-figure.py 產生示範人形資料
```

`index.html` 裡 script 的順序有相依關係，調整前要注意；3D 相關的程式（`holo`、`body`、`figure`、`scene`、`demo`）由 `main.js` 在需要時才載入。純前端、不需建置，用瀏覽器打開 `index.html` 即可；[three.js](https://threejs.org/) r147 從 CDN 載入。

## 修改內容

改完資料後先執行檢查，會核對必填欄位，以及引用的肌群、示範和傷痛是否存在：

```bash
node tools/check.js
```

- **動作與重訓清單**（`js/runner.js` 的 `RUN`）：`['名稱', '建議量', '示範id', '主要肌群id']`
- **跑法**（`js/runs.js` 的 `RUNS`）：`shape` 是強度圖，`[分鐘, 用力程度, 段落名稱]` 依序排列，要和進階課表一致；`inj` 填傷痛 id。
- **傷痛**（`js/injuries.js` 的 `INJ`）：`muscles` 填肌群 id，`rec`／`ms`／`tr` 填示範 id 或純文字，`run.light` 填 `green`／`yellow`／`red`；`med: true` 只顯示就醫相關內容。審稿後填 `rev`，頁面上的「內容審稿中」就會消失。3D 痛點座標在同一個檔案的 `SPOT`，每種傷痛都要有。
- **示範動作**：關節代號、道具與座標的完整說明見[酸痛地圖的 README](https://github.com/Kshaunjin/sore-map#readme)，兩個專案格式相同。

## 3D 人體的來源與授權

傷痛頁的 3D 人體與動作示範的人形取自 BodyParts3D, © The Database Center for Life Science licensed under [CC Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/)。本專案經過挑選構造、減面、磨平、鏡射與重新上色；網頁用的簡化檔取自 [human-atlas](https://github.com/ashemag/human-atlas)。使用或修改 `js/body-data.js`、`js/figure-data.js` 時，請保留這段出處。

## 部署到 GitHub Pages

**Settings → Pages**，Source 選 **Deploy from a branch**，Branch 選 **main**、資料夾 **/ (root)**。
