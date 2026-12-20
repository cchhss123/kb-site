#!/usr/bin/env node
/**
 * sync_content.mjs — 從 sources.json 白名單單向複製並轉換筆記至 content/
 *
 * 特色：
 * - 絕不修改 obs-chat / obs-and 原始檔案，只處理 kb-site/content/ 內的複本
 * - 同時支援「整個資料夾」與「單一 .md 檔案」
 * - 自動將 obsidian:// 與 file:///D:/_obs/... 跨庫連結改寫為電子書站內 [[雙向連結]]
 * - 自動淨化未納入白名單的內部連結（如 _raw/、_context/），避免網頁出現死鏈
 * - 自動修復雙重 YAML Frontmatter 並產出首頁 content/index.md
 */

import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, "..")
const CONTENT_DIR = path.join(ROOT, "content")

function resolveConfigFile() {
  const idx = process.argv.indexOf("--config")
  if (idx !== -1 && process.argv[idx + 1]) {
    return path.resolve(ROOT, process.argv[idx + 1])
  }
  const pub = path.join(ROOT, "sources.public.json")
  return fs.existsSync(pub) ? pub : path.join(ROOT, "sources.json")
}

const SOURCES_FILE = resolveConfigFile()

function normalizePosix(p) {
  return path.resolve(p).replace(/\\/g, "/").replace(/\/+$/, "")
}

function stripExt(p) {
  return p.replace(/\.md$/i, "")
}

function matchExclude(relPath, fileName, excludeList = []) {
  for (const rule of excludeList) {
    if (fileName === rule || relPath === rule) return true
    if (rule.startsWith("*.") && fileName.endsWith(rule.slice(1))) return true
  }
  return false
}

function collectFiles(srcPath, destRel, exclude = []) {
  const results = []
  const absSrc = path.resolve(srcPath)
  if (!fs.existsSync(absSrc)) {
    console.warn(`[WARN] 來源不存在，略過：${absSrc}`)
    return results
  }

  const stat = fs.statSync(absSrc)
  if (stat.isFile()) {
    const fileName = path.basename(absSrc)
    if (matchExclude(fileName, fileName, exclude)) return results
    const targetRel = destRel.endsWith(".md") ? destRel : path.posix.join(destRel, fileName)
    results.push({ absSrc, targetRel })
    return results
  }

  function walk(curDir, relPrefix) {
    for (const entry of fs.readdirSync(curDir, { withFileTypes: true })) {
      if (entry.name.startsWith(".")) continue
      const full = path.join(curDir, entry.name)
      const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name
      if (matchExclude(rel, entry.name, exclude)) continue
      if (entry.isDirectory()) {
        if (matchExclude(rel, entry.name, exclude)) continue
        walk(full, rel)
      } else if (entry.isFile()) {
        results.push({
          absSrc: full,
          targetRel: path.posix.join(destRel, rel),
        })
      }
    }
  }

  walk(absSrc, "")
  return results
}

function fixDoubleFrontmatter(md) {
  // Handle files that accidentally have two consecutive --- ... --- YAML blocks at top
  const normalized = md.replace(/\r\n/g, "\n")
  const match = normalized.match(/^---\n[\s\S]*?\n---\n---\n([\s\S]*?\n---\n)/)
  if (match) {
    return "---\n" + match[1] + normalized.slice(match[0].length)
  }
  return normalized
}

function rewriteMarkdown(md, absSrc, srcToDestMap, vaultRoots) {
  let text = fixDoubleFrontmatter(md)
  const srcDir = path.dirname(absSrc)

  const lookupTarget = (candidateAbs) => {
    const norm = normalizePosix(candidateAbs)
    return srcToDestMap.get(norm) || srcToDestMap.get(stripExt(norm)) || null
  }

  // 1. Rewrite [label](obsidian://open?vault=...&file=...) line-by-line so table rows escape \|
  text = text
    .split("\n")
    .map((line) => {
      const inTable = line.trim().startsWith("|")
      const pipe = inTable ? "\\|" : "|"
      return line.replace(/\[([^\]]+)\]\((obsidian:\/\/[^)]+)\)/g, (full, label, rawUrl) => {
        try {
          const u = new URL(rawUrl)
          const vault = u.searchParams.get("vault")
          const fileParam = u.searchParams.get("file")
          if (vault && fileParam && vaultRoots[vault]) {
            const decodedFile = decodeURIComponent(fileParam)
            const absCandidate = path.join(vaultRoots[vault], decodedFile)
            const mapped = lookupTarget(absCandidate)
            if (mapped) {
              const cleanLabel = label.replace(/^obs-[a-z-]+[｜|]/i, "").trim()
              return `[[${stripExt(mapped)}${pipe}${cleanLabel}]]`
            }
          }
        } catch {
          // fall through
        }
        return `**${label}**`
      })
    })
    .join("\n")

  // 2. Rewrite [label](file:///D:/_obs/...)
  text = text
    .split("\n")
    .map((line) => {
      const inTable = line.trim().startsWith("|")
      const pipe = inTable ? "\\|" : "|"
      return line.replace(/\[([^\]]+)\]\((file:\/\/\/[^)]+)\)/g, (full, label, rawUrl) => {
        try {
          const decoded = decodeURIComponent(rawUrl.replace(/^file:\/\/\//i, ""))
          const mapped = lookupTarget(decoded)
          if (mapped) {
            return `[[${stripExt(mapped)}${pipe}${label}]]`
          }
        } catch {
          // fall through
        }
        return `**${label}**`
      })
    })
    .join("\n")

  // 3. Rewrite Obsidian wikilinks [[target|alias]] or [[target]]
  text = text.replace(/\[\[([^\]]+)\]\]/g, (full, inner) => {
    // Respect escaped pipes \| inside Markdown tables
    const hasEscapedPipe = inner.includes("\\|")
    const sep = hasEscapedPipe ? "\\|" : "|"
    let rawTarget = inner
    let alias = null
    if (inner.includes(sep)) {
      const idx = inner.indexOf(sep)
      rawTarget = inner.slice(0, idx).trim()
      alias = inner.slice(idx + sep.length).trim()
    } else {
      rawTarget = inner.trim()
    }

    // Already rewritten to a dest path?
    for (const destVal of srcToDestMap.values()) {
      if (stripExt(destVal) === rawTarget) return full
    }

    // Resolve relative path from source file directory
    const absCandidate = path.resolve(srcDir, rawTarget)
    const mapped = lookupTarget(absCandidate)
    if (mapped) {
      const display = alias || path.posix.basename(stripExt(mapped))
      return `[[${stripExt(mapped)}${sep}${display}]]`
    }

    // Check basename match across whitelisted files (Obsidian shortest-path resolution)
    const baseKey = path.posix.basename(stripExt(rawTarget))
    for (const destVal of srcToDestMap.values()) {
      if (path.posix.basename(stripExt(destVal)) === baseKey) {
        const display = alias || baseKey
        return `[[${stripExt(destVal)}${sep}${display}]]`
      }
    }

    // Target is outside whitelist (e.g., _raw/, _context/, README.md) -> clean text, no dead link
    return alias || baseKey
  })

  return text
}

function buildHomepage(groupedStats, cfg) {
  const now = new Date().toISOString().slice(0, 10)
  const siteTitle = cfg.siteTitle || "Andrew 個人知識電子書"
  const siteSubtitle = cfg.siteSubtitle || "白名單精選區"
  const lines = [
    "---",
    `title: "${siteTitle}"`,
    `date: ${now}`,
    "---",
    "",
    `> **${siteSubtitle}**｜由本機 Obsidian 透過 Quartz 4 自動建置。  `,
    `> **最後同步**：${now} ｜ **SSOT 源頭**：本機 Obsidian（修改一律回電腦編輯後再單向發佈）`,
    "",
    "---",
    "",
    "## 📚 收錄書架",
    "",
  ]

  for (const [group, entries] of Object.entries(groupedStats)) {
    lines.push(`### ${group}`)
    for (const item of entries) {
      if (item.count === 0) {
        lines.push(`- **${item.label}**（尚無筆記，待累積）`)
        continue
      }
      lines.push(`- **${item.label}**（${item.count} 篇）：`)
      for (const f of item.files.slice(0, 8)) {
        const noExt = stripExt(f.targetRel)
        const base = path.posix.basename(noExt)
        lines.push(`  - [[${noExt}|${base}]]`)
      }
      if (item.files.length > 8) {
        lines.push(`  - *（其餘 ${item.files.length - 8} 篇請由左側目錄或上方搜尋瀏覽）*`)
      }
    }
    lines.push("")
  }

  lines.push("---")
  lines.push("")
  lines.push("💡 **使用小技巧**：按 `Ctrl + K`（手機點右上角放大鏡）可全站即時全文搜尋；點選太陽／月亮圖示切換深淺色模式，點書本圖示進入專注閱讀模式。")
  lines.push("")

  return lines.join("\n")
}

function ensureGitExcludeContent() {
  // Keep content/ out of Git via .git/info/exclude (NOT .gitignore, because Quartz globby uses gitignore: true!)
  const excludeFile = path.join(ROOT, ".git", "info", "exclude")
  if (!fs.existsSync(excludeFile)) return
  const cur = fs.readFileSync(excludeFile, "utf-8")
  if (!cur.split(/\r?\n/).some((l) => l.trim() === "content/")) {
    const prefix = cur.endsWith("\n") || cur.length === 0 ? "" : "\n"
    fs.writeFileSync(excludeFile, `${cur}${prefix}# Generated by scripts/sync_content.mjs\ncontent/\n`, "utf-8")
  }
}

function main() {
  ensureGitExcludeContent()
  const cfg = JSON.parse(fs.readFileSync(SOURCES_FILE, "utf-8"))
  const vaultRoots = cfg.vaultRoots || {}

  // Clean content/
  fs.rmSync(CONTENT_DIR, { recursive: true, force: true })
  fs.mkdirSync(CONTENT_DIR, { recursive: true })

  // Pass 1: Collect all whitelisted files & build source -> dest lookup map
  const allItems = []
  const srcToDestMap = new Map()
  const groupedStats = {}

  for (const source of cfg.sources) {
    const files = collectFiles(source.src, source.dest, source.exclude || [])
    const mdFiles = files.filter((f) => f.targetRel.toLowerCase().endsWith(".md"))

    if (!groupedStats[source.group]) groupedStats[source.group] = []
    groupedStats[source.group].push({
      label: source.label,
      dest: source.dest,
      count: mdFiles.length,
      files: mdFiles,
    })

    for (const item of files) {
      allItems.push(item)
      const normSrc = normalizePosix(item.absSrc)
      srcToDestMap.set(normSrc, item.targetRel)
      srcToDestMap.set(stripExt(normSrc), item.targetRel)
    }
  }

  // Pass 2: Copy & rewrite Markdown files
  let copiedMd = 0
  let copiedAssets = 0

  for (const item of allItems) {
    const destAbs = path.join(CONTENT_DIR, item.targetRel)
    fs.mkdirSync(path.dirname(destAbs), { recursive: true })

    if (item.targetRel.toLowerCase().endsWith(".md")) {
      const raw = fs.readFileSync(item.absSrc, "utf-8")
      const transformed = rewriteMarkdown(raw, item.absSrc, srcToDestMap, vaultRoots)
      fs.writeFileSync(destAbs, transformed, "utf-8")
      copiedMd++
    } else {
      fs.copyFileSync(item.absSrc, destAbs)
      copiedAssets++
    }
  }

  // Pass 3: Generate homepage content/index.md
  const indexMd = buildHomepage(groupedStats, cfg)
  fs.writeFileSync(path.join(CONTENT_DIR, "index.md"), indexMd, "utf-8")

  console.log(
    `[sync_content] ✅ (${path.basename(SOURCES_FILE)}) 同步完成：${copiedMd} 篇 Markdown、${copiedAssets} 個附件，已產出 content/index.md`,
  )
}

main()
