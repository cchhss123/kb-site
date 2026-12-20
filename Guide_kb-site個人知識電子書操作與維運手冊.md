---
type: 操作手冊
domain: 知識管理與AI協作
project: kb-site
live_url: "https://obs.etet.uk"
repo: "https://github.com/cchhss123/kb-site"
status: active
created: 2026-12-20
updated: 2026-12-20
tags:
  - 工作流
  - Quartz
  - Cloudflare
  - 電子書
  - 操作手冊
---

# 📘 `kb-site` 個人知識電子書操作與維運手冊（`https://obs.etet.uk`）

> **線上網址**：https://obs.etet.uk  
> **本機專案**：[`D:\_giti3\kb-site`](file:///D:/_giti3/kb-site) ｜ **GitHub 倉庫**：https://github.com/cchhss123/kb-site  
> **所屬總架構**：[[AI知識沉澱工作流_Antigravity與obs-chat協作模式|AI 知識沉澱工作流（Phase 3 主力跨裝置閱讀端）]]  
> **費用與規模**：Cloudflare Workers Static Assets（免費無限靜態請求與流量，**\$0**；首波 27 篇筆記編譯後僅 3.48 MB）

---

## 一、系統架構與核心鐵則

```text
[唯一修改源頭 SSOT] 電腦端 Obsidian（obs-chat / obs-and / 未來 obs-*）
        │
        │  ① 讀取白名單 sources.json（絕不改動原檔）
        ▼
  scripts/sync_content.mjs
  • 複製白名單 Markdown 至暫存 content/（已 .gitignore，不進 kb-site Git）
  • 自動將 obsidian:// 與 file:///D:/_obs/... 跨庫連結改寫為電子書站內 [[雙向連結]]
  • 自動淨化未納入白名單的內部連結（如 _raw/、_context/），避免死鏈
  • 自動生成首頁書架 content/index.md
        │
        │  ② Quartz v4.5.2 靜態編譯 ＋ scripts/postbuild.mjs（寫入 robots.txt 與 noindex _headers）
        ▼
  public/（靜態 HTML / CSS / JS / 搜尋索引）
        │
        │  ③ wrangler deploy（Cloudflare Workers Static Assets，workers_dev: false）
        ▼
  https://obs.etet.uk（手機／平板／任何瀏覽器即開即讀）
```

### 必須守住的三條鐵則
1. **SSOT 單向流**：所有修改一律回到電腦本機 Obsidian（`obs-chat` / `obs-and`），**絕不直接編輯 `D:\_giti3\kb-site\content\`**（每次建置都會自動清空重建）。
2. **白名單資安隔離**：高度私密資料（`obs-chat/topics/家人健康`、`土地-斗南新安段`、`工作104`、`**/local_only/`、`.env`）**絕不列入 `sources.json`**。
3. **不重複存檔**：`kb-site/.gitignore` 已排除 `content/` 與 `public/`，所以 `cchhss123/kb-site` 倉庫只保存建置工具與設定檔，不重複備份筆記原文。

---

## 二、專案關鍵檔案地圖

| 檔案路徑 | 職責說明 | 平常需不需要改？ |
| :--- | :--- | :---: |
| [`sources.json`](file:///D:/_giti3/kb-site/sources.json) | **白名單總表**（設定要收錄哪些資料夾／單檔／排除檔、跨庫根路徑） | ✅ **最常編輯** |
| [`scripts/sync_content.mjs`](file:///D:/_giti3/kb-site/scripts/sync_content.mjs) | 白名單複製、跨庫連結自動改寫（含表格 `\|` 轉義）、雙重 YAML 修復與首頁生成 | 幾乎不需改 |
| [`scripts/postbuild.mjs`](file:///D:/_giti3/kb-site/scripts/postbuild.mjs) | 編譯後寫入 `public/robots.txt`（`Disallow: /`）與 `public/_headers`（`noindex`） | 幾乎不需改 |
| [`quartz.config.ts`](file:///D:/_giti3/kb-site/quartz.config.ts) | 網站標題（`Andrew 知識庫`）、繁中語系（`zh-TW`）、`Noto Sans TC` 字體與配色 | 換外觀時才改 |
| [`quartz.layout.ts`](file:///D:/_giti3/kb-site/quartz.layout.ts) | 左側目錄樹／搜尋／深淺色鈕、右側圖譜／大綱／反向連結與頁尾配置 | 調版面時才改 |
| [`wrangler.jsonc`](file:///D:/_giti3/kb-site/wrangler.jsonc) | Cloudflare Workers Static Assets 設定（`obs-kb`、`obs.etet.uk`、`workers_dev: false`） | 幾乎不需改 |

---

## 三、日常使用與更新 SOP

### 方式 A：交給 Antigravity 一句話發佈（最省力）
每週在 `obs-chat` 完成晨興聖言歸檔（或 `obs-and` 新增筆記）後，直接在對話裡說：
> **「幫我更新發佈 `obs.etet.uk`」**

Antigravity 會到 `D:\_giti3\kb-site` 執行 `npm run publish`，約 15 秒完成同步、編譯並推上線上。

### 方式 B：自行在終端機執行指令
打開 PowerShell 進入 `D:\_giti3\kb-site`：

```powershell
cd D:\_giti3\kb-site

# 【最常用】一鍵同步白名單 ＋ 編譯 ＋ 發佈上線 obs.etet.uk（約 15 秒）
npm run publish

# 只做本機預覽（改完排版或新加資料夾想先看效果，開 http://localhost:8080）
npm run preview

# 只同步白名單到 content/ 檢查改寫結果（不編譯、不部署）
npm run sync

# 只編譯到 public/（不部署）
npm run build
```

---

## 四、如何新增／移除收錄的資料夾與單一檔案

全部只要修改 **[`D:\_giti3\kb-site\sources.json`](file:///D:/_giti3/kb-site/sources.json)**，存檔後執行 `npm run publish` 立即生效！

### 1. 目前首波白名單配置（6 個來源）
- **召會**：`obs-chat/topics/召會/notes` ➔ `召會/筆記`；`obs-chat/topics/召會/outputs` ➔ `召會/聚會提綱`
- **聖經**：`obs-chat/topics/聖經/notes` ➔ `聖經/筆記`；`obs-chat/topics/聖經/outputs` ➔ `聖經/分享`；`obs-and/doc/soul聖經` ➔ `聖經/soul聖經`
- **工作流**：`obs-and/_docs/工作流` ➔ `工作流方法論`

### 2. 新增整個資料夾（例如未來要納入 `obs-product-lab` 或 `obs-line-church`）
在 `sources` 陣列裡新增一筆物件：
```json
{
  "group": "產品研究",
  "label": "產品規格與商業分析",
  "src": "D:/_obs/obs-product-lab/_docs/context",
  "dest": "產品研究/規格",
  "exclude": [".gitkeep", "內部報價單.md"]
}
```
- `group`：首頁大分類標題。
- `label`：該書架區塊名稱。
- `src`：電腦本機來源路徑（請用正斜線 `/`）。
- `dest`：電子書網站內的虛擬資料夾路徑（也會出現在左側目錄樹）。
- `exclude`（選填）：可填檔名或 `*.副檔名`，用來排除同資料夾內的少數敏感檔。

### 3. 只收錄「單一 `.md` 檔案」
`src` 直接指到 `.md` 檔，`dest` 指定目標檔名即可：
```json
{
  "group": "精選單篇",
  "label": "第一性原理思考框架",
  "src": "D:/_obs/obs-and/好用可實戰的第一性原理思考框架.md",
  "dest": "精選單篇/第一性原理思考框架.md"
}
```

### 4. 讓新納入的 `obs-*` 支援跨庫連結自動改寫
如果你在筆記中使用了 `obsidian://open?vault=obs-product-lab&file=...`，只要在 `sources.json` 的 `"vaultRoots"` 多登記一行：
```json
"vaultRoots": {
  "obs-chat": "D:/_obs/obs-chat",
  "obs-and": "D:/_obs/obs-and",
  "obs-product-lab": "D:/_obs/obs-product-lab"
}
```
只要目標檔案也在 `sources` 白名單內，電子書就會自動把它轉成站內可點擊跳轉連結！

---

## 五、手機與瀏覽器最佳閱讀技巧

1. **手機桌面快捷 App 化**：用 Android Chrome 打開 `https://obs.etet.uk` ➔ 點右上角 `⋮` ➔ **加到主畫面（Add to Home screen）**，即可像原生 App 一鍵開啟。
2. **全站全文搜尋**：電腦按 `Ctrl + K`、手機點右上角放大鏡圖示，可即時搜尋所有 27+ 篇（含跨庫 `obs-chat` ＋ `obs-and`）內文與標籤。
3. **專注閱讀與深色模式**：
   - 點擊**月亮／太陽圖示**切換深淺色護眼模式。
   - 點擊**書本圖示（Reader Mode）**可隱藏左右側欄，享受純淨電子書排版。
4. **雙向連結與反向連結**：每篇底部（電腦在右側）自動顯示 **Backlinks（反向連結）** 與 **Graph（知識圖譜）**，可順著關聯脈絡跳著讀。

---

## 六、資安設定與日後 2 分鐘上鎖（Cloudflare Access）

### 目前基礎防護（已啟用）
- **白名單物理隔離**：敏感個資主題完全不存在於建置產物中。
- **防搜尋引擎收錄**：已配置 `robots.txt` (`Disallow: /`) 與 HTTP Header `X-Robots-Tag: noindex, nofollow`。
- **關閉公開預設網址**：`wrangler.jsonc` 已設 `workers_dev: false`，僅能由 `obs.etet.uk` 存取。

### 日後隨時開啟「整站登入鎖」（Zero Trust Access，免費 50 人）
若日後想收錄較私密的筆記、或希望只有本人登入才打得開，**完全不用改任何程式碼**：
1. 登入 Cloudflare Dashboard ➔ 左側進入 **Zero Trust** ➔ **Access** ➔ **Applications** ➔ **Add an application** ➔ 選 **Self-hosted**。
2. **Application name**：`Andrew 個人知識庫`；**Domain**：子網域填 `obs`、主網域選 `etet.uk`。
3. 建立 **Policy**：Action 選 **`Allow`** ➔ Include 選 **`Emails`** ➔ 填入你自己的 Email（`cchhss123@hotmail.com` 等）。
4. 按下儲存即刻生效！以後打開 `https://obs.etet.uk` 會先驗證 Email 一次性驗證碼（或 Google 登入）才放行。

---

## 七、常見問題排錯速查

| 現象 | 原因與處理方式 |
| :--- | :--- |
| 某個跨庫連結在網頁上變成粗體字、無法點擊 | 代表該連結指向的目標檔案**目前不在 `sources.json` 白名單內**（例如 `_raw/`、`_context/` 或尚未收錄的檔案），這是防死鏈設計；若想讓它可點，把目標檔案加進 `sources.json` 再跑 `npm run publish` 即可。 |
| `npm run publish` 顯示 Wrangler 認證過期 | 在 `D:\_giti3\kb-site` 執行一次 `npx wrangler login` 重新授權 Cloudflare OAuth 即可。 |
| 改完 `sources.json` 覺得舊檔沒清掉 | `sync_content.mjs` 每次開頭都會自動清空重建 `content/`，`quartz build` 也會清空重建 `public/`，只要再跑一次 `npm run publish` 就會完全同步。 |
| 想拉取 Quartz 官方新版更新 | 本倉庫保留了 `upstream` 遠端（`jackyzha0/quartz.git`），未來需要時可執行 `git fetch upstream v4` 評估合併。 |
