#!/usr/bin/env node
/**
 * 候補体育館 CSV マージスクリプト
 *
 * 使い方:
 *   npx tsx scripts/merge-gym-candidates.ts
 *
 * 入力:
 *   data/gym_candidates_claude40.csv   (Claude Code 作成分)
 *   data/gym_candidates_research40.csv (調査報告書分)
 *
 * 出力:
 *   data/gym_candidates_master.csv        (統合マスター)
 *   data/gym_candidates_merge_review.csv  (要確認リスト)
 */

import * as fs from 'fs'
import * as path from 'path'

// ─── CSV パーサー ─────────────────────────────────────────────────────────────

function parseLine(line: string): string[] {
  const fields: string[] = []
  let current = ''
  let inQuote = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuote && line[i + 1] === '"') { current += '"'; i++ }
      else inQuote = !inQuote
    } else if (ch === ',' && !inQuote) {
      fields.push(current); current = ''
    } else {
      current += ch
    }
  }
  fields.push(current)
  return fields
}

function parseCSV(content: string): Record<string, string>[] {
  const lines = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter(l => l.trim() !== '')
  if (lines.length < 2) return []
  const headers = parseLine(lines[0]).map(h => h.trim())
  return lines.slice(1).map(line => {
    const values = parseLine(line)
    const row: Record<string, string> = {}
    headers.forEach((h, i) => { row[h] = (values[i] ?? '').trim() })
    return row
  })
}

function serializeCSV(headers: string[], rows: Record<string, string>[]): string {
  const escape = (v: string) => {
    const s = v ?? ''
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"` : s
  }
  return [
    headers.join(','),
    ...rows.map(r => headers.map(h => escape(r[h] ?? '')).join(','))
  ].join('\n') + '\n'
}

// ─── 名称正規化・類似度 ───────────────────────────────────────────────────────

function normalizeKey(s: string): string {
  return s.trim()
}

function normalizeFacilityName(name: string): string {
  return name
    .replace(/[区市都道府県町村]立/g, '')
    .replace(/総合/g, '')
    .replace(/文化/g, '')
    .replace(/体育館/g, '')
    .replace(/スポーツセンター/g, '')
    .replace(/体育センター/g, '')
    .replace(/スポーツ施設/g, '')
    .replace(/\s+/g, '')
    .trim()
}

function jaccardSim(a: string, b: string): number {
  if (!a && !b) return 1
  if (!a || !b) return 0
  const sa = new Set(a.split(''))
  const sb = new Set(b.split(''))
  let inter = 0
  sa.forEach(c => { if (sb.has(c)) inter++ })
  return inter / new Set([...sa, ...sb]).size
}

function areSimilarNames(a: string, b: string): boolean {
  const na = normalizeFacilityName(a)
  const nb = normalizeFacilityName(b)
  if (!na || !nb) return false
  if (na === nb) return true
  // 包含チェック
  if (na.includes(nb) || nb.includes(na)) return true
  // 共通前方一致（3文字以上かつ長い方の50%以上）
  let prefixLen = 0
  const minLen = Math.min(na.length, nb.length)
  for (let i = 0; i < minLen; i++) {
    if (na[i] === nb[i]) prefixLen++
    else break
  }
  if (prefixLen >= 3 && prefixLen / Math.max(na.length, nb.length) >= 0.5) return true
  // Jaccard
  return jaccardSim(na, nb) >= 0.6
}

function cityOverlaps(city1: string, city2: string): boolean {
  const c1 = normalizeKey(city1)
  const c2 = normalizeKey(city2)
  return c1 === c2 || c1.includes(c2) || c2.includes(c1)
}

function addressCompatible(addr1: string, addr2: string): boolean {
  if (!addr1 || addr1 === '未確認' || !addr2 || addr2 === '未確認') return true
  return normalizeKey(addr1) === normalizeKey(addr2)
}

// ─── 値マージ ────────────────────────────────────────────────────────────────

const CONF_ORDER = ['高', '中', '低', 'high', 'medium', 'low']

function higherConfidence(c1: string, c2: string): string {
  const i1 = CONF_ORDER.indexOf(c1)
  const i2 = CONF_ORDER.indexOf(c2)
  if (i1 === -1 && i2 === -1) return c1 || c2
  if (i1 === -1) return c2
  if (i2 === -1) return c1
  return i1 <= i2 ? c1 : c2
}

function selectValue(v1: string, v2: string): string {
  if (!v1 || v1 === '未確認') return v2 ?? ''
  if (!v2 || v2 === '未確認') return v1
  return v1  // 両方あれば claude40 (v1) 優先
}

function mergeNotes(n1: string, n2: string, srcLabel1: string, srcLabel2: string): string {
  const parts: string[] = []
  if (n1) parts.push(`[${srcLabel1}] ${n1}`)
  if (n2 && n2 !== n1) parts.push(`[${srcLabel2}] ${n2}`)
  return parts.join(' / ')
}

function mergeUrls(url1: string, url2: string): string {
  const urls = [url1, url2].filter(u => u && u !== '未確認')
  return [...new Set(urls)].join(' | ')
}

function calcConfidenceScore(confidence: string, sourceCount: number): string {
  const base = (confidence === '高' || confidence === 'high') ? 3
    : (confidence === '中' || confidence === 'medium') ? 2 : 1
  return String(Math.min(4, base + (sourceCount > 1 ? 1 : 0)))
}

// ─── マスター行生成 ───────────────────────────────────────────────────────────

const MASTER_HEADERS = [
  'prefecture', 'city', 'facility_name', 'address', 'nearest_station',
  'badminton', 'courts_badminton_equiv', 'individual_use', 'group_reservation',
  'reservation_url', 'fee_estimate', 'hours', 'closed_days', 'parking',
  'source_url', 'last_checked', 'confidence', 'notes',
  'source_set', 'source_urls', 'aliases', 'merge_status', 'needs_review', 'confidence_score'
]

const REVIEW_HEADERS = [
  'review_type', 'r40_facility_name', 'r40_prefecture', 'r40_city', 'r40_address',
  'r40_confidence', 'r40_notes',
  'match1_facility_name', 'match1_city', 'match1_address', 'match1_source',
  'match2_facility_name', 'match2_city', 'match2_address',
  'reason'
]

const today = new Date().toISOString().split('T')[0]

function toMasterRow(
  row: Record<string, string>,
  sourceSet: string,
  mergeStatus: string,
  opts: {
    aliases?: string
    needsReview?: boolean
    sourceUrls?: string
    otherRow?: Record<string, string>
    otherSource?: string
  } = {}
): Record<string, string> {
  const isDouble = sourceSet.includes(',')
  const r2 = opts.otherRow
  const conf = r2
    ? higherConfidence(row.confidence, r2.confidence)
    : row.confidence

  return {
    prefecture: row.prefecture,
    city: selectValue(row.city, r2?.city ?? ''),
    facility_name: row.facility_name,
    address: selectValue(row.address, r2?.address ?? ''),
    nearest_station: selectValue(row.nearest_station, r2?.nearest_station ?? ''),
    badminton: '○',
    courts_badminton_equiv: selectValue(row.courts_badminton_equiv, r2?.courts_badminton_equiv ?? ''),
    individual_use: selectValue(row.individual_use, r2?.individual_use ?? ''),
    group_reservation: selectValue(row.group_reservation, r2?.group_reservation ?? ''),
    reservation_url: selectValue(row.reservation_url, r2?.reservation_url ?? ''),
    fee_estimate: selectValue(row.fee_estimate, r2?.fee_estimate ?? ''),
    hours: selectValue(row.hours, r2?.hours ?? ''),
    closed_days: selectValue(row.closed_days, r2?.closed_days ?? ''),
    parking: selectValue(row.parking, r2?.parking ?? ''),
    source_url: r2
      ? selectValue(row.source_url, r2.source_url)
      : row.source_url,
    last_checked: today,
    confidence: conf,
    notes: r2
      ? mergeNotes(row.notes, r2.notes, sourceSet.split(',')[0], opts.otherSource ?? 'r2')
      : row.notes,
    source_set: sourceSet,
    source_urls: opts.sourceUrls ?? mergeUrls(row.source_url, r2?.source_url ?? ''),
    aliases: opts.aliases ?? '',
    merge_status: mergeStatus,
    needs_review: opts.needsReview ? 'true' : 'false',
    confidence_score: calcConfidenceScore(conf, isDouble ? 2 : 1),
  }
}

// ─── メイン ──────────────────────────────────────────────────────────────────

function main() {
  const dataDir = path.resolve(process.cwd(), 'data')
  const c40Path = path.join(dataDir, 'gym_candidates_claude40.csv')
  const r40Path = path.join(dataDir, 'gym_candidates_research40.csv')
  const masterPath = path.join(dataDir, 'gym_candidates_master.csv')
  const reviewPath = path.join(dataDir, 'gym_candidates_merge_review.csv')

  if (!fs.existsSync(c40Path) || !fs.existsSync(r40Path)) {
    console.error('入力CSVが見つかりません。claude40 / research40 を確認してください。')
    process.exit(1)
  }

  const claude40 = parseCSV(fs.readFileSync(c40Path, 'utf-8'))
  const research40 = parseCSV(fs.readFileSync(r40Path, 'utf-8'))

  console.log(`\n=== 候補体育館 CSV マージ ===`)
  console.log(`claude40:   ${claude40.length} 件`)
  console.log(`research40: ${research40.length} 件\n`)

  const masterRows: Record<string, string>[] = []
  const reviewRows: Record<string, string>[] = []
  const matchedC40Indices = new Set<number>()

  // 統計
  let exactCount = 0
  let fuzzyCount = 0
  let ambiguousCount = 0
  let newFromR40 = 0

  for (const r40 of research40) {
    const rPref = normalizeKey(r40.prefecture)
    const rCity = normalizeKey(r40.city)
    const rName = normalizeKey(r40.facility_name)

    // ── A: 完全一致 (prefecture + city + facility_name + address 互換) ───────
    const exactMatches: { row: Record<string, string>; idx: number }[] = []
    claude40.forEach((c, idx) => {
      if (matchedC40Indices.has(idx)) return
      if (
        normalizeKey(c.prefecture) === rPref &&
        normalizeKey(c.city) === rCity &&
        normalizeKey(c.facility_name) === rName &&
        addressCompatible(c.address, r40.address)
      ) {
        exactMatches.push({ row: c, idx })
      }
    })

    if (exactMatches.length >= 1) {
      const { row: c, idx } = exactMatches[0]
      matchedC40Indices.add(idx)
      masterRows.push(toMasterRow(c, 'claude40,research40', 'exact', {
        otherRow: r40,
        otherSource: 'research40',
        sourceUrls: mergeUrls(c.source_url, r40.source_url),
      }))
      exactCount++
      continue
    }

    // ── B / C: ファジー一致 (prefecture 一致 + city 重複 + 名称類似) ─────────
    const fuzzyMatches: { row: Record<string, string>; idx: number }[] = []
    claude40.forEach((c, idx) => {
      if (matchedC40Indices.has(idx)) return
      if (
        normalizeKey(c.prefecture) === rPref &&
        cityOverlaps(c.city, r40.city) &&
        areSimilarNames(c.facility_name, r40.facility_name)
      ) {
        fuzzyMatches.push({ row: c, idx })
      }
    })

    if (fuzzyMatches.length === 1) {
      // B: 1件のみ → マージ (needs_review=true で master へ)
      const { row: c, idx } = fuzzyMatches[0]
      matchedC40Indices.add(idx)
      // 名称が違う場合は aliases に残す
      const aliases = normalizeKey(c.facility_name) !== rName ? r40.facility_name : ''
      masterRows.push(toMasterRow(c, 'claude40,research40', 'fuzzy', {
        otherRow: r40,
        otherSource: 'research40',
        aliases,
        needsReview: true,
        sourceUrls: mergeUrls(c.source_url, r40.source_url),
      }))
      fuzzyCount++
      continue
    }

    if (fuzzyMatches.length > 1) {
      // C: 複数候補 → review へ
      const matches = fuzzyMatches.map(m => m.row)
      reviewRows.push({
        review_type: 'C-multi-match',
        r40_facility_name: r40.facility_name,
        r40_prefecture: r40.prefecture,
        r40_city: r40.city,
        r40_address: r40.address,
        r40_confidence: r40.confidence,
        r40_notes: r40.notes,
        match1_facility_name: matches[0]?.facility_name ?? '',
        match1_city: matches[0]?.city ?? '',
        match1_address: matches[0]?.address ?? '',
        match1_source: 'claude40',
        match2_facility_name: matches[1]?.facility_name ?? '',
        match2_city: matches[1]?.city ?? '',
        match2_address: matches[1]?.address ?? '',
        reason: `同一施設か不明。claude40に${fuzzyMatches.length}件の類似候補あり。名称・住所を公式確認して再投入してください。`,
      })
      ambiguousCount++
      continue
    }

    // prefecture 一致・名称類似だが city が重複しない場合もレビューへ
    const crossMatches: { row: Record<string, string>; idx: number }[] = []
    claude40.forEach((c, idx) => {
      if (matchedC40Indices.has(idx)) return
      if (
        normalizeKey(c.prefecture) === rPref &&
        !cityOverlaps(c.city, r40.city) &&
        areSimilarNames(c.facility_name, r40.facility_name)
      ) {
        crossMatches.push({ row: c, idx })
      }
    })

    if (crossMatches.length > 0) {
      const matches = crossMatches.map(m => m.row)
      reviewRows.push({
        review_type: 'C-location-differ',
        r40_facility_name: r40.facility_name,
        r40_prefecture: r40.prefecture,
        r40_city: r40.city,
        r40_address: r40.address,
        r40_confidence: r40.confidence,
        r40_notes: r40.notes,
        match1_facility_name: matches[0]?.facility_name ?? '',
        match1_city: matches[0]?.city ?? '',
        match1_address: matches[0]?.address ?? '',
        match1_source: 'claude40',
        match2_facility_name: matches[1]?.facility_name ?? '',
        match2_city: matches[1]?.city ?? '',
        match2_address: matches[1]?.address ?? '',
        reason: `名称は類似しているが所在地(city)が異なる。別施設の可能性あり。要公式確認。`,
      })
      ambiguousCount++
      continue
    }

    // ── 新規 (research40 のみ) ────────────────────────────────────────────────
    masterRows.push(toMasterRow(r40, 'research40', 'new'))
    newFromR40++
  }

  // claude40 の未マッチ分を master へ追加
  let newFromC40 = 0
  claude40.forEach((c, idx) => {
    if (!matchedC40Indices.has(idx)) {
      masterRows.push(toMasterRow(c, 'claude40', 'new'))
      newFromC40++
    }
  })

  // ─── 出力 ─────────────────────────────────────────────────────────────────

  fs.writeFileSync(masterPath, serializeCSV(MASTER_HEADERS, masterRows), 'utf-8')
  fs.writeFileSync(reviewPath, serializeCSV(REVIEW_HEADERS, reviewRows), 'utf-8')

  // ─── 統計レポート ──────────────────────────────────────────────────────────

  const bySourceSet: Record<string, number> = {}
  masterRows.forEach(r => {
    bySourceSet[r.source_set] = (bySourceSet[r.source_set] ?? 0) + 1
  })

  const needsReviewCount = masterRows.filter(r => r.needs_review === 'true').length

  const indivDist: Record<string, number> = {}
  const groupDist: Record<string, number> = {}
  masterRows.forEach(r => {
    const iv = r.individual_use || '(空欄)'
    const gv = r.group_reservation || '(空欄)'
    indivDist[iv] = (indivDist[iv] ?? 0) + 1
    groupDist[gv] = (groupDist[gv] ?? 0) + 1
  })

  console.log('─── マージ結果 ─────────────────────────────────────────────')
  console.log(`  A 完全一致統合:          ${exactCount} 件`)
  console.log(`  B ファジー統合(要確認):   ${fuzzyCount} 件`)
  console.log(`  C 要確認(review出力):    ${ambiguousCount} 件`)
  console.log(`  research40 新規追加:     ${newFromR40} 件`)
  console.log(`  claude40 新規追加:       ${newFromC40} 件`)
  console.log()
  console.log('─── master CSV 集計 ────────────────────────────────────────')
  console.log(`  合計:                   ${masterRows.length} 件`)
  console.log(`  claude40 のみ:          ${bySourceSet['claude40'] ?? 0} 件`)
  console.log(`  research40 のみ:        ${bySourceSet['research40'] ?? 0} 件`)
  console.log(`  両方に存在:             ${bySourceSet['claude40,research40'] ?? 0} 件`)
  console.log(`  needs_review=true:      ${needsReviewCount} 件`)
  console.log()
  console.log('─── merge_review CSV ───────────────────────────────────────')
  console.log(`  要確認件数:             ${reviewRows.length} 件`)
  console.log()

  console.log('─── individual_use 変換前分布 ──────────────────────────────')
  Object.entries(indivDist).forEach(([k, v]) => {
    console.log(`  "${k}": ${v} 件`)
  })
  console.log()
  console.log('─── group_reservation 変換前分布 ───────────────────────────')
  Object.entries(groupDist).forEach(([k, v]) => {
    console.log(`  "${k}": ${v} 件`)
  })
  console.log()

  console.log('─── 先頭10件プレビュー (master) ────────────────────────────')
  masterRows.slice(0, 10).forEach((r, i) => {
    console.log(`\n  [${i + 1}] ${r.facility_name}`)
    console.log(`       所在: ${r.prefecture} ${r.city}`)
    console.log(`       individual_use: ${r.individual_use || '(空欄)'}  group_reservation: ${r.group_reservation || '(空欄)'}`)
    console.log(`       confidence: ${r.confidence}  score: ${r.confidence_score}  source_set: ${r.source_set}`)
    console.log(`       merge_status: ${r.merge_status}  needs_review: ${r.needs_review}`)
    if (r.aliases) console.log(`       aliases: ${r.aliases}`)
  })

  console.log(`\n出力:\n  ${masterPath}\n  ${reviewPath}\n`)
}

main()
