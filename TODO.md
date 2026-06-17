# TODO — MVP v0.1

最終更新: 2026-06-18  
詳細は `docs/review.md` を参照。

---

## P0: DBと接続するために必須

- [ ] **セッション作成が id=1 固定になっている問題を解消** ★最優先★  
  `app/sessions/new/page.tsx` L20 の `setTimeout(() => router.push('/sessions/1'), 500)` を  
  `createSession()` Server Action 呼び出しに置き換え、作成された実際のセッション ID にリダイレクトする。  
  これが解消されるまで「セッション作成」画面は実質ダミー。

- [ ] **schema.sql の gyms テーブルに `allows_individual` / `allows_group` を追加** ✅ 完了  
  `supabase/schema.sql` と `docs/db-design.md` を更新済み。  
  Supabase ダッシュボードで schema.sql を再適用すること（既存DBには `ALTER TABLE` が必要）。

- [ ] **RLS を anon ロールで動くよう修正** ✅ 完了  
  `supabase/schema.sql` のポリシーを `TO authenticated` → `TO anon` に変更済み。  
  Supabase ダッシュボードで既存ポリシーを削除し、新ポリシーを適用すること。

---

## P0: 個人利用できる画面の完成

- [ ] **セッション確定 UI**  
  `app/sessions/[id]/candidates/page.tsx` の体育館タブ、または  
  `app/sessions/[id]/page.tsx` に「この体育館に決定する」ボタンを追加。  
  → `sessions.confirmed_gym_id` を更新する Server Action が必要。

- [ ] **体育館 → セッション追加 UI**  
  `app/gyms/[id]/page.tsx` に「企画に追加する」ボタンを追加。  
  セッション選択（ドロップダウン or モーダル）→ `session_gyms` に INSERT。

- [ ] **`/sessions/[id]/result` ページ実装**（未実装・技術設計書には定義あり）  
  確定体育館・参加者リスト・開催日を表示する最終確認画面。  
  `sessions.status === 'confirmed'` かつ `confirmed_gym_id` がセットされた後に遷移。

- [ ] **`/gyms/new` ページ実装**（未実装・技術設計書には定義あり）  
  フォームから体育館を新規登録する唯一の手段。これがないとマスタが育てられない。  
  カラム: 名前・住所・最寄り駅・路線・徒歩分数・コート数・料金・駐車場・個人/団体利用可否・メモ。

---

## P1: データ永続化（Supabase 接続）

- [ ] **`actions/` ディレクトリ作成と Server Actions 実装**  
  技術設計書 §4 の4ファイルを実装。  
  優先順位: `sessions.ts` → `gyms.ts` → `participants.ts` → `candidates.ts`

- [ ] **参加者追加・削除を Server Action に移行**  
  `app/sessions/[id]/participants/page.tsx` の `useState` 管理を Supabase 永続化に変更。  
  ページリロードで消えなくする。

- [ ] **候補駅の追加・削除を Server Action に移行**  
  `app/sessions/[id]/candidates/page.tsx` 同様。

- [ ] **体育館詳細のメモ保存を Server Action に移行**  
  `app/gyms/[id]/page.tsx` の `handleSaveMemo` を実際に DB に書く処理に変更。

---

## P2: UX 改善

- [ ] **`/gyms/[id]` を Server Component に分割**  
  メモ部分だけ Client Component に切り出し、本体を Server Component にする。  
  `notFound()` の扱いが正しくなる。

- [ ] **BottomNav のアクティブ判定を修正**  
  `/sessions/*` にいるときもホームタブをアクティブにする。  
  `pathname === '/' || pathname.startsWith('/sessions')` で判定。

- [ ] **Google Maps リンクの条件を修正**  
  `app/gyms/[id]/page.tsx` の条件を `nearest_station` から `address || (lat && lng)` に変更。

- [ ] **`ConfirmedBadge` コンポーネントを削除**  
  `components/ui/Badge.tsx` の未使用コンポーネントを削除。

- [ ] **`/gyms/[id]/edit` ページ実装**  
  体育館情報を更新できるフォームページ。

---

## P3: ドキュメント整備

- [ ] **既存 Supabase DB への ALTER TABLE 適用手順を記録**  
  schema.sql の変更（allows_individual/allows_group, RLS）を既存 DB に適用する手順を  
  `docs/migration-notes.md` などに記録する。

---

## 凡例

| 記号 | 意味 |
|---|---|
| P0 | やらないと動かない / DBにつないだら壊れる |
| P1 | やらないと個人利用できない（データが消える）|
| P2 | 動くが品質が低い |
| P3 | ドキュメントのみ |
