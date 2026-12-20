#!/usr/bin/env node
/**
 * run_site.mjs — 跨平台（Windows/Mac/Linux）雙站建置與部署調度器
 *
 * 用法：
 *   node scripts/run_site.mjs public  <sync|build|preview|deploy|publish>
 *   node scripts/run_site.mjs private <sync|build|preview|deploy|publish>
 */
import { spawnSync } from "node:child_process"
import path from "node:path"
import { fileURLToPath } from "node:url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, "..")

const mode = process.argv[2]
const action = process.argv[3]

if (!["public", "private"].includes(mode) || !["sync", "build", "preview", "deploy", "publish"].includes(action)) {
  console.error("Usage: node scripts/run_site.mjs <public|private> <sync|build|preview|deploy|publish>")
  process.exit(1)
}

const isPrivate = mode === "private"
const sourcesFile = isPrivate ? "sources.private.json" : "sources.public.json"
const wranglerConfig = isPrivate ? "wrangler.private.jsonc" : "wrangler.jsonc"
const env = { ...process.env, KB_SITE_MODE: mode }

function run(cmd, args) {
  const res = spawnSync(cmd, args, {
    cwd: ROOT,
    env,
    stdio: "inherit",
    shell: process.platform === "win32",
  })
  if (res.status !== 0) {
    process.exit(res.status ?? 1)
  }
}

console.log(`\n========== [kb-site] 模式: ${mode.toUpperCase()} (${isPrivate ? "me.etet.uk" : "obs.etet.uk"}) | 動作: ${action} ==========\n`)

if (action === "sync") {
  run("node", ["scripts/sync_content.mjs", "--config", sourcesFile])
} else if (action === "build") {
  run("node", ["scripts/sync_content.mjs", "--config", sourcesFile])
  run("node", ["./quartz/bootstrap-cli.mjs", "build"])
  run("node", ["scripts/postbuild.mjs"])
} else if (action === "preview") {
  run("node", ["scripts/sync_content.mjs", "--config", sourcesFile])
  run("node", ["./quartz/bootstrap-cli.mjs", "build", "--serve"])
} else if (action === "deploy") {
  run("npx", ["wrangler", "deploy", "--config", wranglerConfig])
} else if (action === "publish") {
  run("node", ["scripts/sync_content.mjs", "--config", sourcesFile])
  run("node", ["./quartz/bootstrap-cli.mjs", "build"])
  run("node", ["scripts/postbuild.mjs"])
  run("npx", ["wrangler", "deploy", "--config", wranglerConfig])
}
