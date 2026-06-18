# TODO — MVP v0.1

最終更新: 2026-06-18（P1-A修正後）  
詳細は `docs/p1-review.md` / `docs/p1-a-fix-summary.md` を参照。

---

## P0: DBと接続するために必須

- [x] **セッション作成が id=1 固定になっている問題を解消** ✅ 完了  
  `app/sessions/new/page.tsx` が `createSession()` を呼び出し、実 ID にリダイレクト済み。

- [x] **schema.sql の gyms テーブルに `allows_individual` / `allows_group` を追加** ✅ 完了

- [x] **RLS を anon ロールで動くよう修正** ✅ 完了

---

## P0: 個人利用できる画面の完成

- [x] **体育館 → セッション追加 UI** ✅ 完了  
  `AddToSessionButton.tsx` 実装済み。sessionId URL パラメータ伝搬・重複防止・追加済み表示すべて動作。

- [x] **`/sessions/[id]/result` ページ実装** ✅ 完了  
  確定体育館・参加者・候補体育館一覧を表示。

- [x] **`/gyms/new` ページ実装** ✅ 完了

---

## P1-A: 機能が壊れている（最優先）

- [x] **候補駅の Supabase 永続化** ✅ 完了  
  `actions/candidates.ts` を新規実装。`addCandidateStation` / `removeCandidateStation` を Server Action として実装し `CandidatesClient` に差し替え済み。リロード後も永続化される。

- [x] **`availability_confirmed` の切り替え UI** ✅ 完了  
  `updateSessionGym` を `actions/gyms.ts` に追加。体育館タブの各カードに「空き未確認 / ✓ 空き確認済」トグルボタンを追加。インラインメモ編集も実装済み。

- [x] **確定体育館のセット UI** ✅ 完了  
  `confirmSessionGym` を `actions/sessions.ts` に追加。体育館タブの各カードに「この体育館に決定」ボタンを追加。決定後は「✓ 決定済」バッジ表示。result ページで確定体育館として表示される。

---

## P1-B: UX が崩れる

- [ ] **`has_parking` を GymForm に追加**  
  `GymInput` 型・`GymForm.tsx`・`createGym` / `updateGym` の insert/update に `has_parking` フィールドを追加。  
  現在: 常に `false` で登録される（DB default があるため作成自体は成功するが機能欠落）。

- [ ] **体育館削除時の cascade 警告を追加**  
  `GymDeleteButton` の confirm テキストに「この体育館を候補に含む企画からも削除されます」を追記。  
  `session_gyms.gym_id` に ON DELETE CASCADE が設定されているため。

- [x] **CandidatesClient の体育館カードに sessionId を付与** ✅ 完了  
  `GymCard` に `href={/gyms/${sg.gym.id}?sessionId=${sessionId}}` を渡すよう修正済み。

---

## P1-C: コード品質

- [x] **`STATUS_LABELS` 未使用 import を削除** ✅ 完了  
  `app/sessions/[id]/page.tsx` から削除済み。

- [x] **result ページの join エイリアスを統一** ✅ 完了  
  `.select('*, gym:gyms(*)')` に変更し `sg.gym` アクセスに統一済み。

---

## P1: 実装済み（参照用）

- [x] **`actions/gyms.ts` 実装** — getGyms / getGym / createGym / updateGym / deleteGym / addGymToSession / removeGymFromSession
- [x] **`actions/sessions.ts` 実装** — createSession
- [x] **`actions/participants.ts` 実装** — addParticipant / removeParticipant
- [x] **参加者追加・削除を Server Action に移行** — `ParticipantsClient` が永続化済み
- [x] **`/gyms/[id]/edit` ページ実装** — `GymForm` の edit モードで動作
- [x] **体育館詳細を Server Component 化** — searchParams で sessionId 受け取り

---

## P2: UX 改善

- [ ] **BottomNav のアクティブ判定を修正**  
  `/sessions/*` にいるときもホームタブをアクティブにする。  
  `pathname === '/' || pathname.startsWith('/sessions')` で判定。

- [ ] **Google Maps リンクの条件を修正**  
  `app/gyms/[id]/page.tsx` の条件を `nearest_station` から `address || (lat && lng)` に変更。

- [ ] **pages の Supabase 直クエリを Server Action 経由に統一**  
  `app/gyms/page.tsx` と `app/gyms/[id]/page.tsx` が `getGyms()` / `getGym()` を使わず直接 Supabase を呼んでいる（機能上の問題はないがメンテナンス性の問題）。

- [ ] **`ConfirmedBadge` コンポーネントを削除**  
  `components/ui/Badge.tsx` の未使用コンポーネントを削除。

---

## P3: ドキュメント整備

- [ ] **既存 Supabase DB への ALTER TABLE 適用手順を記録**  
  schema.sql の変更を既存 DB に適用する手順を `docs/migration-notes.md` などに記録する。

---

## 凡例

| 記号 | 意味 |
|---|---|
| P0 | やらないと動かない / DBにつないだら壊れる |
| P1-A | 機能が壊れている（データ消失・UI 操作不能） |
| P1-B | 動くが UX が崩れる |
| P1-C | コード品質・整合性 |
| P2 | 動くが品質が低い |
| P3 | ドキュメントのみ |
