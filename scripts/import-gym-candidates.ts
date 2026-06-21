#!/usr/bin/env node
/**
 * 候補体育館 CSV インポートスクリプト
 *
 * 使い方:
 *   npx tsx scripts/import-gym-candidates.ts --dry-run          # 内容確認のみ（DBへの書き込みなし）
 *   npx tsx scripts/import-gym-candidates.ts                    # 実際に投入
 *   npx tsx scripts/import-gym-candidates.ts --file path/to/file.csv  # ファイル指定
 *
 * 環境変数: .env.local から自動読み込み
 *   NEXT_PUBLIC_SUPABASE_URL
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY
 */

import * as fs from 'fs'
import * as path from 'path'
import { createClient } from '@supabase/supabase-js'

// ─── .env.local 読み込み ──────────────────────────────────────────────────────

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local')
  if (!fs.existsSync(envPath)) return
  const lines = fs.readFileSync(envPath, 'utf-8').split('\n')
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const idx = trimmed.indexOf('=')
    if (idx === -1) continue
    const key = trimmed.slice(0, idx).trim()
    const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, '')
    if (!process.env[key]) process.env[key] = val
  }
}

// ─── CSV パーサー（クォート対応）────────────────────────────────────────────

function parseLine(line: string): string[] {
  const fields: string[] = []
  let current = ''
  let inQuote = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuote && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuote = !inQuote
      }
    } else if (ch === ',' && !inQuote) {
      fields.push(current)
      current = ''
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

// ─── boolean 変換 ─────────────────────────────────────────────────────────────

function parseBoolField(
  raw: string,
  fieldLabel: string,
  extraNotes: string[],
): boolean | null {
  const v = raw.trim()
  if (!v || v === '未確認') return null
  if (v === '否') return false

  // 「一部可」「要登録」「要団体登録」系は true だが注記を残す
  if (v.includes('一部可') || v.includes('要登録') || v.includes('要団体登録')) {
    extraNotes.push(`${fieldLabel}: ${v}`)
    return true
  }
  if (v.includes('可')) return true

  // 判断できない値は null + 警告
  extraNotes.push(`${fieldLabel}: "${v}" → null（判断不能）`)
  return null
}

// ─── CSV行 → DB行 変換 ────────────────────────────────────────────────────────

interface GymRow {
  name: string
  prefecture: string | null
  city: string | null
  address: string | null
  nearest_station: string | null
  source_url: string | null
  reservation_url: string | null
  courts_badminton: number | null
  allows_individual: boolean | null
  allows_group: boolean | null
  fee_note: string | null
  hours_note: string | null
  closed_days_note: string | null
  parking_note: string | null
  confidence: string | null
  notes: string | null
  verification_status: 'candidate'
  created_source: 'ai_research'
  is_active: true
  last_checked: string
}

function mapRow(
  raw: Record<string, string>,
  today: string,
): { row: GymRow; extraNotes: string[]; warnings: string[] } {
  const extraNotes: string[] = []
  const warnings: string[] = []

  const individual = parseBoolField(raw.individual_use ?? '', '個人利用', extraNotes)
  const group = parseBoolField(raw.group_reservation ?? '', '団体予約', extraNotes)

  // CSV の notes と変換時の補足を結合
  let notes = raw.notes?.trim() ?? ''
  if (extraNotes.length > 0) {
    const supplement = extraNotes.join('、')
    notes = notes ? `${notes}（${supplement}）` : supplement
  }

  // courts_badminton_equiv → int
  let courts: number | null = null
  const courtsRaw = raw.courts_badminton_equiv?.trim()
  if (courtsRaw) {
    const n = parseInt(courtsRaw, 10)
    if (isNaN(n)) warnings.push(`courts_badminton_equiv "${courtsRaw}" を数値変換できませんでした`)
    else courts = n
  }

  if (!raw.facility_name?.trim()) {
    warnings.push('facility_name が空です。この行はスキップされます。')
  }

  const row: GymRow = {
    name: raw.facility_name?.trim() ?? '',
    prefecture: raw.prefecture?.trim() || null,
    city: raw.city?.trim() || null,
    address: raw.address?.trim() || null,
    nearest_station: raw.nearest_station?.trim() || null,
    source_url: raw.source_url?.trim() || null,
    reservation_url: raw.reservation_url?.trim() || null,
    courts_badminton: courts,
    allows_individual: individual,
    allows_group: group,
    fee_note: raw.fee_estimate?.trim() || null,
    hours_note: raw.hours?.trim() || null,
    closed_days_note: raw.closed_days?.trim() || null,
    parking_note: raw.parking?.trim() || null,
    confidence: raw.confidence?.trim() || null,
    notes: notes || null,
    verification_status: 'candidate',
    created_source: 'ai_research',
    is_active: true,
    last_checked: today,
  }

  return { row, extraNotes, warnings }
}

// ─── 重複チェック ─────────────────────────────────────────────────────────────

interface ExistingGym {
  id: string
  name: string
  prefecture: string | null
  city: string | null
  address: string | null
}

function isExactMatch(existing: ExistingGym, row: GymRow): boolean {
  return (
    existing.name === row.name &&
    (existing.prefecture ?? null) === (row.prefecture ?? null) &&
    (existing.city ?? null) === (row.city ?? null) &&
    (existing.address ?? null) === (row.address ?? null)
  )
}

// ─── メイン ──────────────────────────────────────────────────────────────────

async function main() {
  loadEnvLocal()

  const args = process.argv.slice(2)
  const isDryRun = args.includes('--dry-run')
  const fileIdx = args.indexOf('--file')
  const csvPath =
    fileIdx !== -1
      ? path.resolve(process.cwd(), args[fileIdx + 1])
      : path.resolve(process.cwd(), 'data/gym_candidates.csv')

  console.log('\n=== 候補体育館 CSV インポート ===')
  console.log(`モード: ${isDryRun ? '【DRY RUN】書き込みなし' : '【LIVE】実際に投入'}`)
  console.log(`CSV: ${csvPath}`)
  console.log()

  if (!fs.existsSync(csvPath)) {
    console.error(`エラー: CSVファイルが見つかりません → ${csvPath}`)
    process.exit(1)
  }

  const content = fs.readFileSync(csvPath, 'utf-8')
  const rawRows = parseCSV(content)
  console.log(`CSVから ${rawRows.length} 行を読み込みました`)

  const today = new Date().toISOString().split('T')[0]

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!supabaseUrl || !supabaseKey) {
    console.error(
      'エラー: 環境変数 NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY が未設定です\n.env.local を確認してください',
    )
    process.exit(1)
  }

  const supabase = createClient(supabaseUrl, supabaseKey)

  // 既存データ取得（重複判定用）
  // マイグレーション001適用前は prefecture/city が存在しないためフォールバック
  let existingGyms: ExistingGym[] = []
  {
    const { data, error } = await supabase
      .from('gyms')
      .select('id, name, prefecture, city, address')
    if (error) {
      if (error.message.includes('does not exist')) {
        console.warn(
          '警告: gyms テーブルに prefecture/city カラムが存在しません。\n' +
          '  migrations/001_add_gym_candidate_columns.sql を Supabase に適用してから再実行してください。\n' +
          '  DRY RUN のCSV変換結果は引き続き確認できます（重複チェックはスキップ）。\n',
        )
        // フォールバック: name と address だけで重複チェック
        const { data: fallbackData, error: fallbackErr } = await supabase
          .from('gyms')
          .select('id, name, address')
        if (fallbackErr) {
          console.error('エラー: 既存データの取得に失敗しました:', fallbackErr.message)
          process.exit(1)
        }
        existingGyms = ((fallbackData ?? []) as { id: string; name: string; address: string | null }[]).map(
          (e) => ({ ...e, prefecture: null, city: null }),
        )
      } else {
        console.error('エラー: 既存データの取得に失敗しました:', error.message)
        process.exit(1)
      }
    } else {
      existingGyms = (data ?? []) as ExistingGym[]
    }
  }
  console.log(`既存DB: ${existingGyms.length} 件\n`)

  // 変換 & 分類
  const toInsert: GymRow[] = []
  const toUpdate: { id: string; row: GymRow }[] = []
  const ambiguous: { raw: Record<string, string>; row: GymRow; matches: ExistingGym[] }[] = []
  const allWarnings: string[] = []
  const skipped: string[] = []

  for (const raw of rawRows) {
    const { row, warnings } = mapRow(raw, today)

    if (!row.name) {
      skipped.push(`行スキップ: facility_name が空 (行データ: ${JSON.stringify(raw)})`)
      continue
    }
    if (warnings.length > 0) {
      allWarnings.push(...warnings.map(w => `  「${row.name}」: ${w}`))
    }

    const exactMatches = existingGyms.filter(e => isExactMatch(e, row))

    if (exactMatches.length === 1) {
      // 完全一致 → update
      toUpdate.push({ id: exactMatches[0].id, row })
    } else if (exactMatches.length > 1) {
      // 複数一致（異常） → 要確認
      ambiguous.push({ raw, row, matches: exactMatches })
    } else {
      // 同名だが住所違いのチェック
      const nameMatches = existingGyms.filter(e => e.name === row.name)
      if (nameMatches.length > 0) {
        ambiguous.push({ raw, row, matches: nameMatches })
      } else {
        toInsert.push(row)
      }
    }
  }

  // ─── 処理概要レポート ──────────────────────────────────────────────────────

  console.log('─── 処理概要 ───────────────────────────────────────')
  console.log(`  新規投入予定:             ${toInsert.length} 件`)
  console.log(`  更新予定 (完全一致):       ${toUpdate.length} 件`)
  console.log(`  要確認 (同名・住所違い等): ${ambiguous.length} 件`)
  console.log(`  スキップ:                 ${skipped.length} 件`)

  if (allWarnings.length > 0) {
    console.log('\n─── 変換警告 ───────────────────────────────────────')
    allWarnings.forEach(w => console.log(w))
  }

  if (skipped.length > 0) {
    console.log('\n─── スキップ ───────────────────────────────────────')
    skipped.forEach(s => console.log(`  ${s}`))
  }

  if (ambiguous.length > 0) {
    console.log('\n─── 要確認リスト（自動統合せず手動対応が必要）───────')
    for (const { row, matches } of ambiguous) {
      console.log(`  CSV: "${row.name}" / ${row.prefecture ?? '-'} ${row.city ?? '-'} / ${row.address ?? '-'}`)
      for (const m of matches) {
        console.log(
          `  DB:  "${m.name}" id=${m.id} / ${m.prefecture ?? '-'} ${m.city ?? '-'} / ${m.address ?? '-'}`,
        )
      }
      console.log()
    }
  }

  // 新規投入サンプルプレビュー
  if (toInsert.length > 0) {
    console.log('\n─── 新規投入サンプル (先頭3件) ─────────────────────')
    toInsert.slice(0, 3).forEach((r, i) => {
      console.log(`\n  [${i + 1}] ${r.name}`)
      console.log(`       所在: ${r.prefecture ?? '-'} ${r.city ?? '-'}`)
      console.log(`       住所: ${r.address ?? '-'}`)
      console.log(`       最寄り駅: ${r.nearest_station ?? '-'}`)
      console.log(`       バドコート数: ${r.courts_badminton ?? '-'}`)
      console.log(
        `       個人利用: ${r.allows_individual === null ? '未確認(null)' : r.allows_individual ? '可(true)' : '否(false)'}`,
      )
      console.log(
        `       団体予約: ${r.allows_group === null ? '未確認(null)' : r.allows_group ? '可(true)' : '否(false)'}`,
      )
      console.log(`       信頼度: ${r.confidence ?? '-'}`)
      console.log(`       notes: ${r.notes ?? '-'}`)
      console.log(`       verification_status: ${r.verification_status}`)
      console.log(`       created_source: ${r.created_source}`)
    })
  }

  if (isDryRun) {
    console.log(
      '\n[DRY RUN 完了] DBへの書き込みは行いませんでした。\n--dry-run を外して再実行すると実際に投入されます。\n',
    )
    return
  }

  // ─── 実際の投入 ────────────────────────────────────────────────────────────

  console.log('\n─── 投入実行 ───────────────────────────────────────')

  let insertCount = 0
  let updateCount = 0
  const errors: string[] = []

  for (const row of toInsert) {
    const { error } = await supabase.from('gyms').insert(row)
    if (error) {
      errors.push(`INSERT "${row.name}": ${error.message}`)
    } else {
      insertCount++
      console.log(`  INSERT: ${row.name}`)
    }
  }

  for (const { id, row } of toUpdate) {
    const { error } = await supabase.from('gyms').update(row).eq('id', id)
    if (error) {
      errors.push(`UPDATE id=${id} "${row.name}": ${error.message}`)
    } else {
      updateCount++
      console.log(`  UPDATE: ${row.name} (id=${id})`)
    }
  }

  console.log('\n─── 実行結果 ───────────────────────────────────────')
  console.log(`  INSERT 成功: ${insertCount} 件`)
  console.log(`  UPDATE 成功: ${updateCount} 件`)
  if (errors.length > 0) {
    console.log(`  エラー (${errors.length} 件):`)
    errors.forEach(e => console.log(`    ${e}`))
  } else {
    console.log('  エラー: なし')
  }
  console.log()
}

main().catch(err => {
  console.error('予期しないエラー:', err)
  process.exit(1)
})
