# at-pendlerpauschale 專案知識庫

> 最後壓縮日期：2027-01-01
> 本檔為 `at-pendlerpauschale` 專案專屬知識（壓縮後 ≤ 150 行）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 讓奧地利通勤族不需帳號或連網即可在 1 秒內試算小／大通勤免稅額（Pendlerpauschale）、部分工時比例與 Pendlereuro，並直接對照法定級距與印出 A4 備查單。

### 🏛️ 不可動憲法原則
- **(A) 類地區限定標示與免責三要素（R130）**：`index.html` 標註 `data-region="AT"`，`calc.js` 導出 `LAW_META`，結果區旁與「？」說明皆須揭露「僅供試算參考／非稅務或法律意見／BMF Österreich EStG 1988 年度來源」，並明示正式申報須以 BMF 官方 Pendlerrechner（`pendlerrechner.bmf.gv.at`）為準。
- **跨年度逾期維持開放試算（R130）**：超過 `LAW_META.reviewDue`（`2027-01-01`）時以低調黃條提示核對官方公告，不鎖死試算功能。
- **純個人安靜工具流向（R053 / R110 / R127）**：雙語 `[de, en]` `#language` 與 `#share` 均收進「？」彈窗頂端，主頁頂列手機保持 ≤ 56px；`#moreApps` 僅置於「？」底部。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-27`：「真人比評審團更貴。減少真人的介入」——出廠前必完成硬防線全綠 ⇄ 獨立評審團 2.1 雙端實圖達 90+ 閉環。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- **2026-12-28｜Pendlereuro 2025 vs 2026 費率切換**：奧地利 EStG § 33 Abs. 5 Z 4 自 2026 年起將 Pendlereuro 由每年每公里 `2 €` 調升為 `6 €`。為同時支援 2025 年補報（2 €/km）與 2026 年現行年度（6 €/km），介面直接提供雙年度切換鍵，並在 `LAW_META.taxYear` 標記 `'2025-2026'`。
- **2026-12-28｜20 km 邊界的 Kleines vs Großes 規則差異**：`Kleines` 自 **20 km 起**（20–40 km = 58 €/mo），而 `Großes` 則分為 **2–20 km**（31 €/mo）與 **> 20–40 km**（123 €/mo）。因此正好輸入 `20 km` 時，兩者在級距表會落在不同金額列，介面改以 `ab 20* / > 20–40 km` 與腳註消除誤解。
- **2026-12-28｜`offline.html` 外連白名單限制**：`tools/verify.mjs` 靜態掃描會攔截 `offline.html` 中除 `#moreApps` 與 `#feedback` 以外的所有 `<a href>` 外連。因此官方 `bmf.gv.at` / `pendlerrechner.bmf.gv.at` 網址在頁面與「？」中以純文字顯示供參照，並完整保留於 `calc.js` 的 `LAW_META.officialUrl` 供腳本盤點。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策
- **2027-01-01｜A 軌同位取代保留既有精品 UI**：依 `fr-quotient-familial` 模式保留既有 94 分介面與 `at-pendlerpauschale.state.v1` 鍵名，新增 `calc-kit.js` / `calc-descriptor.js` / `tools/calculator-kit/` / `tools/oracles/index.json` / `tools/batch-profile.json` / `tools/batch-probes.mjs`，`calc.js` 改為委託 `CalculatorKit.createCalculatorEngine` 的薄轉接層，零浮點運算。
- **2027-01-01｜雇主 Öffi-Ticket 不影響 Pendlereuro**：經查證 BMF / USP 官方規範，雇主提供或補助之 Öffi-Ticket 僅折抵 Pendlerpauschale（最低至 0），Pendlereuro 只要原符合資格即維持完整計算（`offsetFull` 狀態下仍保留 Pendlereuro）。
- **2027-01-01｜`reviewDue` 維持較嚴格的 `2027-01-01`**：`docs/LAW-SPEC.md` 原載 `2027-01-15`，換代嚴守「不自動順延覆核日」原則，以 `2027-01-01` 寫入 `descriptor.json`；同時修正 `LAW-SPEC.md` § 3.3 虛擬碼 `>= 60` / `>= 40` 筆誤為 `> 60` / `> 40` 與 BMF 原文一致。
- **2026-12-28｜純邏輯抽離為 `calc.js`**：採 UMD 導出 `window.PendlerCalc` 與 CommonJS `module.exports`，同時納入 `sw.js` 快取清單與 `offline.mjs` 內聯打包。
- **2026-12-28｜手機雙分頁 + `#mobileLiveBar`**：手機 `390×844` 拆為「Eingabe / Ergebnis & Tabelle」兩頁籤，並在輸入頁頂端放置可點擊的 `#mobileLiveBar` 即時顯示年減免額，避免編輯時盲試。

### 踩坑與解法
- **2027-01-01｜`style.css` `[hidden]` 限縮在 `@media screen` 會觸發 R202 warn**：須將 `[hidden] { display: none !important; }` 移至頂層，確保列印時隱藏警示／錯誤列不外洩。
- **2027-01-01｜EN 語系下 `distanceKm` 與 `resultVerdict` 小數點誤用逗號**：輸入顯示與結果進位文字須隨 `currentLang()` 切換 `.` / `,`（底層 `parseDecimalStrict` 則同時寬容解析兩種格式並嚴格拒絕非法字元與超位數）。
- **2026-12-28｜`<details>` 摘要列設 `display: flex` 會吃掉展開三角**：`.inline-details summary` 應使用 `display: list-item`（與 `#versions summary` 一致）才能保留原生 `▸/▾` 展開提示並維持 44px 觸控高度。
- **2026-12-28｜`research` 唯讀子代理僅能讀取 `c:\projects` 範圍檔案**：請獨立評審團 2.1 看圖時，暫存截圖若放在 Appdata scratch 會讀不到，應暫置專案內 `.tmp-review-shots/` 供實圖檢核，並於 `git commit` 前刪除。

### 🚫 故意不做／已否決方案
- **不做個人身分資料儲存與線上路線規劃 API**：嚴守零上傳隱私底線，距離與 Zumutbarkeit 判定交由使用者輸入或參照官方 Pendlerrechner，不串接外部地圖 API。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無未壓縮條目）
