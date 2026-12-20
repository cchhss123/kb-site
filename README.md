# 📚 Andrew 個人知識電子書（`obs.etet.uk`）

> **線上網址**：https://obs.etet.uk  
> **架構**：Quartz `v4.5.2` ＋ 白名單同步腳本 (`sources.json`) ＋ Cloudflare Workers Static Assets（`workers_dev: false`、\$0 免費無限靜態流量）  
> **核心原則**：本倉庫為**唯讀展示建置器**（不含任何筆記原文，`content/` 與 `public/` 皆列於 `.gitignore`）；所有筆記的唯一修改源頭（SSOT）仍在電腦本機 Obsidian（`obs-chat`、`obs-and` 等）。  
> **完整操作與維運手冊**：[`obs-and/_docs/工作流/Guide_kb-site個人知識電子書操作與維運手冊.md`](file:///D:/_obs/obs-and/_docs/工作流/Guide_kb-site個人知識電子書操作與維運手冊.md)

---

## ⚡ 常用指令

```bash
# 1. 只同步白名單檔案到 content/（檢查轉換與跨庫連結改寫結果）
npm run sync

# 2. 本機同步＋啟動即時預覽（http://localhost:8080）
npm run preview

# 3. 同步＋編譯完整靜態網站到 public/（含 robots.txt 與 noindex _headers）
npm run build

# 4. 僅部署已編譯之 public/ 到 Cloudflare（obs.etet.uk）
npm run deploy

# 5. 一鍵同步＋編譯＋部署上線（日常最常用，約 15 秒）
npm run publish
```

---

## ➕ 如何新增其他資料夾或單一檔案？

直接編輯根目錄的 **[sources.json](./sources.json)**，在 `"sources"` 陣列中加一筆設定，再跑 `npm run publish` 即可：

### 1. 新增整個資料夾（例：納入其他 `obs-*` 專案）
```json
{
  "group": "產品研究",
  "label": "產品策略與規格精華",
  "src": "D:/_obs/obs-product-lab/_docs/context",
  "dest": "產品研究/規格精華",
  "exclude": [".gitkeep", "不想公開的單篇.md"]
}
```

### 2. 只新增單一 `.md` 檔案
```json
{
  "group": "精選單篇",
  "label": "重要方法論單篇",
  "src": "D:/_obs/obs-and/好用可實戰的第一性原理思考框架.md",
  "dest": "精選單篇/第一性原理思考框架.md"
}
```

### 3. 新增跨庫連結自動改寫支援
在 `sources.json` 的 `"vaultRoots"` 多加一行（例：`"obs-product-lab": "D:/_obs/obs-product-lab"`），筆記中的 `obsidian://open?vault=obs-product-lab&file=...` 連結就會自動改寫為電子書站內可點擊雙向連結！

### 4. 資安與防爬蟲提醒
- **絕不將敏感個資目錄加入 `sources.json`**（如 `obs-chat/topics/家人健康`、`土地-斗南新安段`、`工作104`、`local_only/`、`_raw/`）。
- 建置後會由 `scripts/postbuild.mjs` 自動寫入 `public/robots.txt`（`Disallow: /`）與 `public/_headers`（`X-Robots-Tag: noindex, nofollow`），防止搜尋引擎收錄。
- 日後想整站上鎖時，至 Cloudflare Zero Trust ➔ **Access ➔ Applications** 對 `obs.etet.uk` 套用 Email OTP / Google Allow 規則即可，無需更動程式碼。
