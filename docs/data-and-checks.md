# 資料與檢查

[← 文件目錄](README.md)

## 資料放在哪裡

| 檔案 | 內容 |
| --- | --- |
| `js/runner.js` | 動作與重訓的清單 `RUN` |
| `js/runs.js` | 跑法 `RUNS`、排課原則 `RUNS_RULES` |
| `js/fuel.js` | 補給 `FUEL`、依時間的建議 `FUEL_TIME`、安全提醒 `FUEL_SAFE`、補給原則 `FUEL_RULES` |
| `js/injuries.js` | 傷痛 `INJ`、痛點座標 `SPOT` |
| `js/muscles.js` | 肌群 `M` |
| `js/exercises.js`、`recovery.js`、`massage.js`、`machines.js` | 示範動作 |

## 跑法的欄位

| 欄位 | 說明 |
| --- | --- |
| `id` | 小寫英文、數字與連字號，也用在網址 `#run-id` |
| `group` | `easy` 輕鬆、`mid` 中等、`hard` 高強度 |
| `zh`、`en`、`sum` | 中文名、英文名、一句話簡介 |
| `rpe` | 用力程度 `[低, 高]`，0–10 |
| `talk` | 說話測試 |
| `hr` | 最大心率百分比 `[低, 高]`，可省略；省略時不顯示紅字 |
| `ben`、`fit` | 訓練效益、適合誰 |
| `how`、`wrong` | 怎麼跑、要避免的錯誤 |
| `plan` | `easy` 入門課表、`adv` 進階課表 |
| `wu` | `true` 時提醒課表前後加輕鬆跑 |
| `shape` | 強度圖，每段是 `[分鐘, 用力程度, 段落名稱, 時間寫法]`，時間寫法可省略 |
| `inj` | 相關傷痛的 id |
| `src`、`rev` | 參考來源、審稿人與日期 |

`shape` 要和 `plan.adv` 一致，檢查腳本不會比對這一點，改課表時要一起改。

## 補給的欄位

| 欄位 | 說明 |
| --- | --- |
| `id` | 小寫英文、數字與連字號，也用在網址 `#fuel-id` |
| `zh`、`main` | 名稱、主要補什麼 |
| `ev` | 證據等級：`strong` 充足、`limited` 有限、`custom` 慣例 |
| `at` | 各時段的內容：`pre` 跑前、`mid` 跑中、`post` 跑後，沒有的時段不寫 |
| `at.*.eff`、`t`、`s`、`how` | 效果、什麼時候吃、手機時間軸上的短寫法、怎麼吃 |
| `at.*.bar` | 時間軸位置。`pre` 是起跑前的分鐘 `[240, 60]`；`post` 是跑完後的分鐘 `[0, 120]`；`mid` 是 `[0, 1]` 之間的範圍，或寫次數 |
| `warn` | 注意事項 |
| `src`、`rev` | 參考來源、審稿人與日期 |

跑法與傷痛可以加 `fuel` 連到補給：`'time'` 是「跑多久，補多少」，其餘寫 `'類別id:時段'`，例如 `'gel:mid'`。傷痛要再寫 `fuelNote`，說明為什麼連過去。

傷痛的 `back` 每個階段是 `[名稱, 條件, 跑法id]`，跑法 id 可省略；有寫時會顯示「怎麼跑」的連結。

## 檢查腳本

```bash
node tools/check.js
```

有錯誤時會列出並以非 0 結束。會檢查：

- 動作：引用的示範與肌群是否存在
- 跑法：必填欄位、類別、用力程度範圍、強度圖格式、傷痛 id、來源網址
- 補給：必填欄位、證據等級、時段、時間軸位置、來源網址，以及跑法與傷痛連過來的類別和時段
- 比賽補給計畫：各種距離、時間、碳水組合都不超過每小時目標，時間與公里正確
- 傷痛：必填欄位、部位、燈號、肌群與示範 id、痛點座標、來源網址；只提供就醫資訊的傷痛必須是紅燈，且不能有恢復動作

## 重新產生 3D 人體

`js/body-data.js` 由 `tools/build-body.mjs` 產生，請不要手動修改。要換構造或調整精細度時：

```bash
npm i meshoptimizer
git clone --depth 1 https://github.com/ashemag/human-atlas ../human-atlas
node tools/build-body.mjs ../human-atlas/public/models
```

動作示範的人形由另一個工具產生：

```bash
pip install numpy scipy scikit-image fast-simplification
python3 tools/build-figure.py ../human-atlas/public/models
```

- 胖瘦由工具裡各部位的比例決定。
- 原始站姿的上臂貼著身體，工具會沿貼合處把兩者切開到腋下（`cutx` 是切開的位置，`APEX` 是腋下高度）。改了胖瘦後，要用側棒式和舉手的動作確認手臂與身體之間沒有黏住。
- 背心、跑褲、袖套、襪子的範圍與顏色，以及跑鞋和帽子，都寫在 `js/figure.js`，改這些不用重新產生資料。

傷痛頁模型的形狀改變後，要重新確認 `js/injuries.js` 裡 `SPOT` 的痛點位置。

## 修改後上線

1. 修改資料並執行檢查腳本。
2. 用瀏覽器打開 `index.html`，看過電腦與手機寬度。
3. 更新對應的功能文件與 [CHANGELOG](../CHANGELOG.md)。
4. 推到 `main`，GitHub Pages 會自動更新，通常要等一兩分鐘。

## 最近的改動

| 日期 | 改動 |
| --- | --- |
| 12-28 | 檢查腳本加入 3D 痛點座標與鏡頭方向 |
| 12-29 | 新增 `js/runs.js`，檢查腳本加入跑法 |
| 12-29 | 新增 `js/course.js`；`shape` 每段加上段落名稱 |
| 12-30 | 新增 `js/body.js`、`js/body-data.js` 與產生工具 `tools/build-body.mjs` |
| 12-30 | 新增 `js/figure.js`、`js/figure-data.js` 與產生工具 `tools/build-figure.py` |
| 12-30 | 跑法的 `goal` 改為 `ben` 與 `fit` |
| 12-31 | `js/figure.js` 加入跑步穿著；`tools/build-figure.py` 把上臂與軀幹切開 |
| 12-31 | 新增 `js/fuel.js`、`js/fuelline.js`，檢查腳本加入補給 |
| 01-02 | `back` 可以加跑法 id；3D 程式改由 `js/main.js` 依需要載入 |
