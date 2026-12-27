# at-pendlerpauschale 接手紀錄

## 專案定位與地區分類

- **分類**：**(A) 類硬法規地區限定 App**（`data-region="AT"`，Austria / 奧地利）
- **顯示名稱**：AT Pendlerpauschale Calc（中文：奧地利通勤免稅額試算）
- **現行版本**：`v001 · Beta`（`version.js` 為 `v001`）
- **法規依據**：`calc.js` 導出 `LAW_META = { region: 'AT', taxYear: '2025-2026', effectiveFrom: '2025-01-01', reviewDue: '2027-01-01', authority: 'BMF Österreich (§ 16 Abs. 1 Z 6 & § 33 Abs. 5 Z 4 EStG)', officialUrl: 'https://www.bmf.gv.at/themen/steuern/arbeitnehmerinnenveranlagung/pendlerpauschale-und-pendlereuro.html' }`
- **發布狀態**：已完成本機開發、硬防線與獨立評審團 2.1 驗收並乾淨提交於 `main`；**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 directory-queue**。

## 驗收與評審團 2.1 紀錄

- **獨立唯讀評審團 2.1 最終分數**：**94 / 100**（第 1 輪 85 分 → 修繕 P1/P2 後第 2 輪實圖複驗 94 分，零 P0 / 零 P1）
- **合規底線燈號**：R105 / R110 / R099 / R053 / R127 / R130 / R170 全 Pass
- **自動化檢查**：
  - `node tools/prepare-preview.mjs`：已重建 `v001` 與 `offline.html`
  - `node --test tools/verify.mjs`：19/19 Pass（含 `LAW_META`、`reviewDue` `Date.UTC()`、Kleines/Großes 級距邊界、PendlerVO 公里進位、1/3–3/3 按比例計、2025 €2/km vs 2026 €6/km Pendlereuro、雇主票證扣抵零尾差守恆、CSV UTF-8 BOM 與 R190 公式防注入、18 語 `directory-names.json`、雙語 `[de, en]` 回退）
  - `node ../webapp-kit/tools/stability-lint.mjs . --strict`：0 error / 0 warn
  - `node ../webapp-kit/tools/stability-smoke.mjs .`：8/8 gates Pass
- **雙端視口實測（隔離 Context）**：
  - Desktop `1280×800`：`shRatio 1.04`，`<header>` `44px`，無水平溢出
  - Mobile `390×844`：Input 分頁 `shRatio 1.23` / Result 分頁 `shRatio 1.45`，`<header>` `54px`（≤ 56px），無水平溢出
- **不適用／保留**：`v001` 首發空歷史索引（`history/index.json: []`）；Beta 期介面語系採 `[de, en]` 雙語豁免，轉正式版前補齊全 18 語 UI 與 `PERSONA-QA`。

## 公開清單 18 語系一句話自然簡介草稿（R040）

- `en`: Calculate Austrian Kleines & Großes Pendlerpauschale brackets, part-time pro-rating, and Pendlereuro (2025/2026) offline.
- `zh-TW`: 離線試算奧地利小／大通勤免稅額（Pendlerpauschale）、部分工時比例與 Pendlereuro（2025/2026，僅適用奧地利）。
- `zh-CN`: 离线计算奥地利大小通勤免税额（Pendlerpauschale）、兼职比例与 Pendlereuro（2025/2026，仅适用奥地利）。
- `ja`: オーストリアの通勤税額控除（Pendlerpauschale）とPendlereuroをオフライン試算（2025/2026年対応）。
- `ko`: 오스트리아 통근 세액공제(Pendlerpauschale) 구간과 Pendlereuro(2025/2026)를 오프라인으로 계산합니다.
- `es`: Calcula offline el Pendlerpauschale pequeño/grande, el prorrateo y el Pendlereuro de Austria (2025/2026).
- `pt`: Calcule offline o Pendlerpauschale (pequeno e grande), proporcionalidade e Pendlereuro na Áustria (2025/2026).
- `fr`: Calculez hors ligne le forfait Pendlerpauschale (petit/grand), le prorata et le Pendlereuro en Autriche (2025/2026).
- `de`: Berechne Kleines & Großes Pendlerpauschale, Teilzeit-Aliquotierung und Pendlereuro (2025/2026) für Österreich komplett offline.
- `it`: Calcola offline il Pendlerpauschale (piccolo/grande), il riproporzionamento e il Pendlereuro in Austria (2025/2026).
- `ru`: Офлайн-расчёт австрийского вычета Pendlerpauschale, пропорции неполного дня и Pendlereuro (2025/2026).
- `tr`: Avusturya Kleines/Großes Pendlerpauschale dilimlerini, kısmi çalışma oranını ve Pendlereuro'yu (2025/2026) çevrimdışı hesaplayın.
- `ar`: احسب بدل التنقل الضريبي النمساوي Pendlerpauschale (الصغير والكبير) والنسبة والـ Pendlereuro (2025/2026) دون إنترنت.
- `hi`: ऑस्ट्रिया के Kleines व Großes Pendlerpauschale स्लैब, अंशकालिक अनुपात और Pendlereuro (2025/2026) की ऑफ़लाइन गणना करें।
- `bn`: অস্ট্রিয়ার Kleines ও Großes Pendlerpauschale ধাপ, আংশিক সময় অনুপাত এবং Pendlereuro (2025/2026) অফলাইনে হিসাব করুন।
- `id`: Hitung tarif Pendlerpauschale Austria (kecil/besar), proporsi paruh waktu, dan Pendlereuro (2025/2026) secara luring.
- `vi`: Tính ngoại tuyến mức miễn thuế đi làm Áo (Kleines/Großes Pendlerpauschale), tỷ lệ bán thời gian và Pendlereuro (2025/2026).
- `th`: คำนวณค่าลดหย่อนเดินทางออสเตรีย (Pendlerpauschale เล็ก/ใหญ่) สัดส่วนวันทำงาน และ Pendlereuro (2025/2026) แบบออฟไลน์

## 預覽編號與歷史版本說明

- 使用 `node tools/prepare-preview.mjs` 預先編號（`v001`）並重建 `offline.html`；首發空 `history/index.json`。
- 統計與目錄連結依循 `R110`（`#moreApps` 僅置於「？」底部）與 GoatCounter `/at-pendlerpauschale/` 隔離規則。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T17:38:28.038Z
- **GitHub 儲存庫**：https://github.com/peterkuo/at-pendlerpauschale（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/at-pendlerpauschale/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs at-pendlerpauschale --sync --queue` 投遞至 `webApps` 待合批收錄。
