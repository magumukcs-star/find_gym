# 技術設計書 — バドミントン集合場所・体育館探しアプリ

## 1. スタック概要

| 層 | 技術 |
|---|---|
| フロントエンド | Next.js 15 (App Router) + TypeScript |
| スタイリング | Tailwind CSS + shadcn/ui |
| バックエンド | Next.js Server Actions |
| DB / Auth | Supabase (PostgreSQL) |
| デプロイ | Vercel (フロント) + Supabase Cloud |

---

## 2. 推奨ディレクトリ構成

```
find_gym/
├── app/
│   ├── layout.tsx
│   ├── page.tsx                        # ダッシュボード（セッション一覧）
│   ├── sessions/
│   │   ├── page.tsx                    # セッション一覧
│   │   ├── new/
│   │   │   └── page.tsx               # セッション新規作成
│   │   └── [id]/
│   │       ├── page.tsx               # セッション詳細
│   │       ├── participants/
│   │       │   └── page.tsx           # 参加者管理
│   │       ├── candidates/
│   │       │   └── page.tsx           # 候補駅・体育館比較
│   │       └── result/
│   │           └── page.tsx           # 確定結果
│   └── gyms/
│       ├── page.tsx                    # 体育館一覧
│       ├── new/
│       │   └── page.tsx               # 体育館登録
│       └── [id]/
│           ├── page.tsx               # 体育館詳細
│           └── edit/
│               └── page.tsx           # 体育館編集
│
├── components/
│   ├── ui/                            # shadcn/ui 生成コンポーネント
│   ├── sessions/
│   │   ├── SessionCard.tsx
│   │   ├── SessionForm.tsx
│   │   └── StatusBadge.tsx
│   ├── participants/
│   │   ├── ParticipantList.tsx
│   │   └── ParticipantForm.tsx
│   ├── gyms/
│   │   ├── GymCard.tsx
│   │   ├── GymForm.tsx
│   │   └── GymTable.tsx
│   └── candidates/
│       ├── CandidateStationList.tsx
│       └── GymCandidateComparison.tsx
│
├── lib/
│   ├── supabase/
│   │   ├── client.ts                  # ブラウザ用クライアント
│   │   ├── server.ts                  # サーバー用クライアント
│   │   └── types.ts                   # DB型定義（生成 or 手書き）
│   └── utils/
│       ├── formatters.ts              # 日付・金額フォーマット
│       └── station.ts                 # 駅名ユーティリティ（将来拡張）
│
├── actions/                           # Server Actions
│   ├── sessions.ts
│   ├── participants.ts
│   ├── gyms.ts
│   └── candidates.ts
│
├── docs/
│   ├── technical-design.md
│   └── db-design.md
│
└── supabase/
    ├── schema.sql
    └── seed.sql
```

---

## 3. 画面ルーティング

### 3.1 画面一覧

| パス | 画面名 | 主な操作 |
|---|---|---|
| `/` | ダッシュボード | セッション一覧・クイックアクセス |
| `/sessions` | セッション一覧 | 一覧・ステータスフィルター |
| `/sessions/new` | セッション作成 | タイトル・日程入力 |
| `/sessions/[id]` | セッション詳細 | 概要確認・各機能へのナビ |
| `/sessions/[id]/participants` | 参加者管理 | 参加者追加・最寄り駅登録 |
| `/sessions/[id]/candidates` | 候補比較 | 候補駅登録・体育館候補追加・比較表 |
| `/sessions/[id]/result` | 確定結果 | 確定体育館表示・参加者共有用 |
| `/gyms` | 体育館一覧 | 検索・フィルター・一覧 |
| `/gyms/new` | 体育館登録 | フォーム入力 |
| `/gyms/[id]` | 体育館詳細 | 情報確認・セッション追加ボタン |
| `/gyms/[id]/edit` | 体育館編集 | 情報更新 |

### 3.2 ユーザーフロー

```
セッション作成
    └─ 参加者登録（最寄り駅を入力）
        └─ 候補駅を登録（中間点など手動入力）
            └─ 候補体育館を追加（gymマスタから選択）
                └─ 比較・確定
                    └─ 結果ページ（共有用URL）
```

---

## 4. Server Actions 設計

### 4.1 sessions.ts

```typescript
// セッション一覧取得
export async function getSessions(): Promise<Session[]>

// セッション取得（詳細）
export async function getSession(id: string): Promise<Session>

// セッション作成
export async function createSession(data: {
  title: string
  description?: string
  scheduled_date?: string
}): Promise<Session>

// セッション更新
export async function updateSession(id: string, data: Partial<Session>): Promise<Session>

// セッション削除
export async function deleteSession(id: string): Promise<void>

// 確定体育館をセット
export async function confirmSessionGym(sessionId: string, gymId: string): Promise<void>
```

### 4.2 participants.ts

```typescript
// 参加者一覧（セッション別）
export async function getParticipants(sessionId: string): Promise<Participant[]>

// 参加者追加
export async function addParticipant(data: {
  session_id: string
  name: string
  nearest_station: string
  nearest_station_line?: string
  note?: string
}): Promise<Participant>

// 参加者更新
export async function updateParticipant(id: string, data: Partial<Participant>): Promise<Participant>

// 参加者削除
export async function deleteParticipant(id: string): Promise<void>
```

### 4.3 gyms.ts

```typescript
// 体育館一覧（検索・フィルター付き）
export async function getGyms(params?: {
  keyword?: string
  station?: string
  max_walk_minutes?: number
}): Promise<Gym[]>

// 体育館取得
export async function getGym(id: string): Promise<Gym>

// 体育館作成
export async function createGym(data: GymInput): Promise<Gym>

// 体育館更新
export async function updateGym(id: string, data: Partial<GymInput>): Promise<Gym>

// 体育館削除
export async function deleteGym(id: string): Promise<void>
```

### 4.4 candidates.ts

```typescript
// 候補駅一覧（セッション別）
export async function getCandidateStations(sessionId: string): Promise<CandidateStation[]>

// 候補駅追加
export async function addCandidateStation(data: {
  session_id: string
  station_name: string
  line_name?: string
  memo?: string
}): Promise<CandidateStation>

// 候補駅削除
export async function deleteCandidateStation(id: string): Promise<void>

// セッションの候補体育館一覧
export async function getSessionGyms(sessionId: string): Promise<SessionGym[]>

// 候補体育館追加
export async function addSessionGym(sessionId: string, gymId: string, memo?: string): Promise<void>

// 候補体育館削除
export async function removeSessionGym(sessionId: string, gymId: string): Promise<void>
```

---

## 5. Supabase クライアント設定

### lib/supabase/server.ts（Server Actions / RSC 用）

```typescript
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export function createClient() {
  const cookieStore = cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll(), setAll: ... } }
  )
}
```

### lib/supabase/client.ts（Client Component 用）

```typescript
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

---

## 6. 環境変数

```env
# .env.local
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJh...

# 将来追加
GOOGLE_MAPS_API_KEY=
NAVITIME_API_KEY=
```

---

## 7. 将来拡張ポイント

### 7.1 Google Maps API 連携

- `gyms.lat` / `gyms.lng` カラムはすでにスキーマに含めておく（NULL許容）
- 体育館詳細ページにマップ埋め込みを追加するだけで対応可能
- 候補駅の中間点自動計算も追加可能

### 7.2 経路検索 API 連携（NAVITIME / 乗換案内等）

- 参加者最寄り駅 → 候補体育館の所要時間を自動取得
- `lib/utils/station.ts` に API クライアントを追加
- `candidate_stations` テーブルに `avg_travel_minutes` カラムを追加して結果キャッシュ

### 7.3 駅名マスタ API 連携

- 現在: フリーテキスト入力
- 将来: 駅名補完 API でバリデーション & 正規化
- `nearest_station` カラムはそのまま使用、`station_code` カラムを追加するだけで移行可能

### 7.4 多人数・マルチユーザー化

- Supabase Auth の有効化（現在は個人利用のため簡易設定）
- RLS ポリシーに `auth.uid()` ベースの行制限を追加
- `sessions` テーブルに `owner_id` (uuid) カラムを追加

### 7.5 参加者自己登録リンク

- セッションごとの招待トークン発行
- 参加者が自分でフォームから最寄り駅を登録
- `session_invite_tokens` テーブルを追加

### 7.6 体育館予約状況チェック

- 施設の予約サイトへのリンク管理（現在の `website_url` を活用）
- 将来: スクレイピング or 公式 API で空き状況を取得
