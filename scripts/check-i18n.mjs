#!/usr/bin/env node
// Locale consistency check for messages/en.json, ms.json and ms-kerajaan.json.
//
//   npm run i18n:check
//
// Fails (exit 1) when:
//   1. a key exists in one locale but not the others;
//   2. a message's {placeholders} differ between locales (a missing
//      placeholder throws at runtime in next-intl);
//   3. ms-kerajaan uses a generic-BM term that the government register
//      replaces (see DEVELOPER_NOTES "Third locale added: ms-kerajaan").
//
// ms-kerajaan is a clone of ms.json with terminology swaps, so every new key
// added to ms.json must be added to ms-kerajaan.json too, with these swaps:
//   Kakitangan / Staf / Pekerja / Ahli kakitangan -> Pegawai
//   Ketua (the rater role)                         -> Penyelia
//   IDP / Pelan Pembangunan Individu               -> PPK / Pelan Pembangunan Kompetensi
//   Diri (self-assessment)                         -> Kendiri

import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const messagesDir = join(dirname(fileURLToPath(import.meta.url)), "..", "messages")
const LOCALES = ["en", "ms", "ms-kerajaan"]

const KERAJAAN_FORBIDDEN = [
  { pattern: /\bkakitangan\b/i, use: "pegawai" },
  { pattern: /\bstaf\b/i, use: "pegawai" },
  { pattern: /\bpekerja\b/i, use: "pegawai" },
  { pattern: /\bahli pegawai\b/i, use: "pegawai" },
  { pattern: /\bketua\b/i, use: "penyelia" },
  { pattern: /\bIDP\b/, use: "PPK" },
  { pattern: /Pelan Pembangunan Individu/i, use: "Pelan Pembangunan Kompetensi" },
  { pattern: /^Diri$|Wajaran Diri|\(Diri\b/, use: "Kendiri" },
]

function flatten(node, prefix = "", out = {}) {
  for (const [key, value] of Object.entries(node)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (value && typeof value === "object") flatten(value, path, out)
    else out[path] = value
  }
  return out
}

// Top-level ICU argument names, e.g. "{count, plural, one {# x}}" -> count.
// Quoted text ('{{...}}') is skipped, as ICU does.
function placeholders(message) {
  if (typeof message !== "string") return []
  const names = new Set()
  let depth = 0
  let quoted = false
  for (let i = 0; i < message.length; i++) {
    const ch = message[i]
    if (ch === "'") {
      if (message[i + 1] === "'") { i++; continue }
      if (quoted || message[i + 1] === "{" || message[i + 1] === "}") { quoted = !quoted; continue }
    }
    if (quoted) continue
    if (ch === "{") {
      if (depth === 0) {
        const match = /^\{\s*([A-Za-z0-9_]+)/.exec(message.slice(i))
        if (match) names.add(match[1])
      }
      depth++
    } else if (ch === "}") {
      depth = Math.max(0, depth - 1)
    }
  }
  return [...names].sort()
}

const bundles = Object.fromEntries(
  LOCALES.map((locale) => [
    locale,
    flatten(JSON.parse(readFileSync(join(messagesDir, `${locale}.json`), "utf8"))),
  ])
)

const problems = []
const allKeys = new Set(LOCALES.flatMap((locale) => Object.keys(bundles[locale])))

for (const key of [...allKeys].sort()) {
  const missing = LOCALES.filter((locale) => !(key in bundles[locale]))
  if (missing.length > 0) {
    problems.push(`missing key  ${key}  (in: ${missing.join(", ")})`)
    continue
  }
  const reference = placeholders(bundles.en[key]).join(",")
  for (const locale of LOCALES.slice(1)) {
    const actual = placeholders(bundles[locale][key]).join(",")
    if (actual !== reference) {
      problems.push(`placeholders ${key}  en={${reference}} ${locale}={${actual}}`)
    }
  }
}

for (const [key, value] of Object.entries(bundles["ms-kerajaan"])) {
  if (typeof value !== "string") continue
  for (const { pattern, use } of KERAJAAN_FORBIDDEN) {
    if (pattern.test(value)) {
      problems.push(`ms-kerajaan  ${key}  uses ${pattern} (use "${use}"): ${value.slice(0, 90)}`)
    }
  }
}

if (problems.length > 0) {
  console.error(`i18n check failed (${problems.length}):`)
  for (const problem of problems) console.error(`  - ${problem}`)
  process.exit(1)
}
console.log(`i18n check passed: ${allKeys.size} keys x ${LOCALES.length} locales.`)
