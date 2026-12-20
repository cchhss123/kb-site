#!/usr/bin/env node
/**
 * postbuild.mjs — 驗證 Quartz 建置產物非空，並將 robots.txt 與 Cloudflare _headers 寫入 public/ 根目錄
 */
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, "..")
const PUBLIC_DIR = path.join(ROOT, "public")

function countHtml(dir) {
  let count = 0
  if (!fs.existsSync(dir)) return 0
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) count += countHtml(full)
    else if (entry.name.endsWith(".html")) count++
  }
  return count
}

const htmlCount = countHtml(PUBLIC_DIR)
if (!fs.existsSync(path.join(PUBLIC_DIR, "index.html")) || htmlCount < 5) {
  console.error(
    `[postbuild] ❌ 防呆攔截：public/index.html 缺失或 HTML 頁數異常（僅 ${htmlCount} 頁），中止部署！請確認 .gitignore 未誤將 content/ 排除。`,
  )
  process.exit(1)
}

fs.writeFileSync(path.join(PUBLIC_DIR, "robots.txt"), "User-agent: *\nDisallow: /\n", "utf-8")
fs.writeFileSync(
  path.join(PUBLIC_DIR, "_headers"),
  "/*\n  X-Robots-Tag: noindex, nofollow\n",
  "utf-8",
)
console.log(`[postbuild] ✅ 驗證通過（共 ${htmlCount} 個 HTML 頁面），已寫入 public/robots.txt 與 public/_headers`)
