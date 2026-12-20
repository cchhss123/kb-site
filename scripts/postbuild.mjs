#!/usr/bin/env node
/**
 * postbuild.mjs — 將 robots.txt 與 Cloudflare Pages _headers 放到 public/ 根目錄
 */
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, "..")
const PUBLIC_DIR = path.join(ROOT, "public")

fs.writeFileSync(path.join(PUBLIC_DIR, "robots.txt"), "User-agent: *\nDisallow: /\n", "utf-8")
fs.writeFileSync(
  path.join(PUBLIC_DIR, "_headers"),
  "/*\n  X-Robots-Tag: noindex, nofollow\n",
  "utf-8",
)
console.log("[postbuild] ✅ 已寫入 public/robots.txt 與 public/_headers (noindex, nofollow)")
