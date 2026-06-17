# P0 実装サマリー

実装日: 2026-06-18

## 解決した問題

### 1. セッション作成が id=1 固定 → 実際の UUID に遷移

**変更ファイル:** `app/sessions/new/page.tsx`

`setTimeout(() => router.push('/sessions/1'), 500)` を削除し、
`actions/sessions.ts` の `createSession()` Server Action を呼び出すよう変更。
作成後は Supabase が返す実際の UUID で `/sessions/{uuid}` に遷移する。

### 2. Supabase 接続でセッション・参加者を新規作成

**新規ファイル:**
- `lib/supabase.ts` — `createClient()` ファクトリ（anon key 利用）
- `actions/sessions.ts` — `createSession()` Server Action
- `actions/participants.ts` — `addParticipant()` / `removeParticipant()` Server Actions

### 3. セッション詳細ページを Supabase から取得

**変更ファイル:** `app/sessions/[id]/page.tsx`

`lib/mock-data` のヘルパー関数を廃止し、Supabase から直接フェッチ。
参加者数・候補駅数・体育館数も Supabase の `count` クエリで取得。

### 4. 参加者がリロードで消える問題を修正

**変更ファイル:**
- `app/sessions/[id]/participants/page.tsx` → Server Component に変更
- `app/sessions/[id]/participants/ParticipantsClient.tsx` → 新規作成（UI 担当）

ページ表示時に Supabase から参加者を取得して初期値として渡す。
追加・削除は Server Action 経由で DB に永続化し、ローカル state も楽観的に更新。

### 5. ホームページのセッション一覧を Supabase から取得

**変更ファイル:** `app/page.tsx`

`MOCK_SESSIONS` を廃止し、Supabase の `sessions` テーブルから全セッションを取得。

---

## セットアップ手順

### 1. `.env.local` を更新

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

Supabase ダッシュボード → Project Settings → API から取得。

### 2. Supabase にスキーマを適用

`supabase/schema.sql` を Supabase ダッシュボードの SQL Editor で実行。

既存 DB に適用する場合は `ALTER TABLE` が必要（TODO.md 参照）。

### 3. 動作確認

```bash
npm run dev
```

---

## 動作確認手順

1. **セッション作成フロー**
   - トップページ「新しい企画を作成」をタップ
   - 企画名を入力して「企画を作成する」
   - UUID の URL `/sessions/{uuid}` に遷移することを確認
   - Supabase ダッシュボードの `sessions` テーブルにレコードが追加されていること

2. **参加者の永続化**
   - セッション詳細ページ → 「参加者管理」
   - 参加者を追加
   - ページをリロード → 参加者が消えず表示されること
   - Supabase ダッシュボードの `participants` テーブルにレコードがあること

3. **ホームページの一覧**
   - トップページに作成したセッションが表示されること

---

## 既知の制限（今後の P1 対応項目）

- 候補駅・候補体育館ページはまだ mock-data を使用
- 体育館詳細のメモ保存は未実装
- エラー時のロールバックは参加者削除のみ（追加失敗時は何もしない）
