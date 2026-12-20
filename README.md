# 📚 Andrew 雙站個人知識電子書（`obs.etet.uk` 公開站 ＋ `me.etet.uk` 私密全集站）

> **線上網址**：
> - **公開分享站**：https://obs.etet.uk（`obs-kb`，不含 `家人健康`、`產品策略`、`obs-product-lab`、`投資探索`）
> - **私密全集站**：https://me.etet.uk（`obs-kb-private`，全部 70 篇，**請務必於 Cloudflare Zero Trust 套用 Email 登入鎖**）
>
> **架構**：單倉雙站｜Quartz `v4.5.2` ＋ 雙白名單設定 (`sources.public.json` / `sources.private.json`) ＋ Cloudflare Workers Static Assets（`workers_dev: false`、\$0 免費）  
> **完整操作手冊**：[`obs-and/_docs/工作流/Guide_kb-site個人知識電子書操作與維運手冊.md`](file:///D:/_obs/obs-and/_docs/工作流/Guide_kb-site個人知識電子書操作與維運手冊.md)

---

## ⚡ 雙站常用指令

```bash
# 1. 一次更新並發佈雙站（公開站 obs.etet.uk ＋ 私密站 me.etet.uk）
npm run publish          # 等同 npm run publish:all

# 2. 只更新公開分享站（obs.etet.uk，讀 sources.public.json）
npm run publish:public

# 3. 只更新私密全集站（me.etet.uk，讀 sources.private.json）
npm run publish:private

# 4. 本機即時預覽（http://localhost:8080）
npm run preview:public
npm run preview:private
```

---

## ➕ 如何調整收錄資料夾或單一檔案？

- **公開分享站**：編輯 [`sources.public.json`](./sources.public.json) ➔ `npm run publish:public`
- **私密全集站**：編輯 [`sources.private.json`](./sources.private.json) ➔ `npm run publish:private`
- 兩份檔案皆支援「整個資料夾」或「單一 `.md` 檔案」，`exclude` 同時支援檔名、萬用字元（如 `*.js`）與子資料夾名（如 `_raw`、`local_only`）。

---

## 🔒 必做：為私密站 `me.etet.uk` 加上 Cloudflare Access Email 登入鎖

1. 登入 Cloudflare Dashboard ➔ **Zero Trust ➔ Access ➔ Applications ➔ Add an application ➔ Self-hosted**。
2. Application name：`Andrew 私密知識庫`；Domain：子網域 **`me`**、主網域 **`etet.uk`**。
3. **Session Duration**：建議設為 **`1 month`**（一個月只需驗證一次 Email）。
4. Policy：Action 選 **`Allow`** ➔ Include 選 **`Emails`** ➔ 填入你自己的 Email ➔ 儲存即生效！
