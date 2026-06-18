# P1 統合レビュー — 2026-06-18

## サマリー

ビルドは通る。コアフロー（体育館一覧→詳細→企画追加→候補表示）は機能する。  
ただし **機能的に壊れているもの2件**・**データ消失バグ1件**・**TODO.md との乖離多数**を確認した。

---

## 1. TypeScript エラー

| 場所 | 内容 | 重大度 |
|---|---|---|
| `app/sessions/[id]/page.tsx:4` | `STATUS_LABELS` をインポートしているが JSX 内で使用していない（`StatusBadge` が内部で処理）。ビルドは通るが lint エラー。 | 低 |
| `app/sessions/[id]/result/page.tsx` | `sg: any` キャストで型安全性ゼロ。ランタイムで `sg.gyms` を参照するが、型定義なし。 | 低 |

---

## 2. npm run build 成功可否

**通る。** 致命的なコンパイルエラーなし。  
ただし以下のランタイムリスクがある（ビルド時には検出されない）。

---

## 3. 体育館 CRUD が実 DB で動くか

### 正常動作
- 一覧・検索・フィルター ✓  
- 詳細表示 ✓  
- 新規作成（`createGym`）✓  
- 編集（`updateGym`）✓  
- 削除（`deleteGym`）✓  

### 問題点

**`has_parking` フィールドがフォームに存在しない**

- DB: `has_parking boolean NOT NULL DEFAULT false`
- `GymInput` 型・`GymForm.tsx`・Server Action のどれにも `has_parking` フィールドがない
- 結果: 新規登録した体育館は常に `has_parking = false`。`true` にする手段がない
- ビルドは通るが機能欠落。P1 の gym マスタ整備を想定するなら修正が必要

**削除時の cascade 警告なし**

- `session_gyms.gym_id` に `ON DELETE CASCADE` が設定されているため、体育館を削除すると関連する `session_gyms` 行も消える
- `GymDeleteButton` の confirm ダイアログに候補体育館も削除される旨の警告がない

---

## 4. 体育館一覧 → 詳細 → 企画へ追加 → 候補表示 の導線

```
/sessions/[id]  →  "体育館一覧から探す"
  ↓
/gyms?sessionId=[id]  （青バナー表示、+ 追加ボタン非表示）
  ↓
/gyms/[gymId]?sessionId=[id]  （AddToSessionButton 表示、編集/削除非表示）
  ↓
addGymToSession() → redirect → /sessions/[id]/candidates（体育館タブ）
```

**導線は完成している。** sessionId は URL パラメータで正しく伝搬している。

### 小問題

**候補ページの体育館カードに sessionId が付与されていない**

- `CandidatesClient.tsx:229` で `<GymCard gym={sg.gym} ...>` を使用
- `GymCard` のデフォルト href は `/gyms/${gym.id}` （sessionId なし）
- 候補ページから体育館詳細に遷移すると「追加済みバッジ」ではなく「編集/削除ボタン」が表示される
- 操作上の問題はないが、文脈の断絶がある

---

## 5. result ページで必要情報が出るか

| 項目 | 状態 |
|---|---|
| 企画タイトル・日程 | ✓ 表示される |
| 決定体育館（confirmed_gym_id）| ✓ session_gyms 未存在の場合の direct fallback も実装済み |
| メモ（description）| ✓ |
| 参加者一覧 | ✓ |
| 候補体育館一覧（availability_confirmed バッジ付き）| ✓ |

### 問題点

**`result/page.tsx` の join エイリアスが `candidates/page.tsx` と不一致**

- `result/page.tsx:32`: `.select('*, gyms(*)')` → `sg.gyms` でアクセス
- `candidates/page.tsx:21`: `.select('*, gym:gyms(*)')` → `sg.gym` でアクセス

どちらも動作するが、同じテーブルを異なるエイリアスで参照しており、将来の型付け時に混乱の原因になる。

---

## 6. Agent1 と Agent2 の競合・重複

`actions/gyms.ts` は CRUD（Agent1）と session-gym リンク（Agent2）が 1 ファイルに共存しており、**重複・競合なし**。

各ファイルの責任範囲は明確に分離されている。

---

## 7. sessionId の引き回し漏れ

| ステップ | sessionId | 状態 |
|---|---|---|
| `/sessions/[id]` → `/gyms?sessionId=` | ✓ | OK |
| `GymsClient` → GymCard href | ✓ `/gyms/[id]?sessionId=` | OK |
| `GymDetailPage` searchParams | ✓ | OK |
| `AddToSessionButton` props | ✓ | OK |
| `addGymToSession` 引数 | ✓ | OK |
| redirect 先 `/sessions/[id]/candidates` | ✓ | OK |
| `CandidatesClient` → GymCard href | **✗** sessionId なし | 漏れ |

**1 箇所漏れあり**（上記 5 の小問題と同一）。

---

## 8. 削除処理・重複追加防止

### 削除
- `deleteGym`: 動作する。cascade により `session_gyms` も削除される（UI での警告なし）
- `removeGymFromSession`: 動作する。オプティミスティック更新 + `router.refresh()` で同期

### 重複追加防止
- **二重防御**: DB 側 UNIQUE 制約 `(session_id, gym_id)` + エラーコード `23505` を無視する処理
- **UI 側**: `maybeSingle()` で追加済みチェック →「追加済みです」バッジ表示

重複防止は適切に実装されている。

---

## 9. ⚠️ 致命的バグ: 候補駅がリフレッシュで消える

**場所**: `app/sessions/[id]/candidates/CandidatesClient.tsx`

`handleAddStation`（L37-58）と `handleRemoveStation`（L60-62）は **ローカル state のみ** を操作する。

- 追加した候補駅は Supabase に保存されない
- ページリフレッシュ・別タブで開くと消える
- Supabase から initial data を取得しているため、永続化されたデータのみ残る

`actions/candidates.ts` は未実装。`action/participants.ts` が実装済みなのと対照的。

---

## 10. TODO.md の更新漏れ

TODO.md に記載のある以下タスクは **既に完了** しているが、チェックされていない：

| TODO 項目 | 実際の状態 |
|---|---|
| セッション作成が id=1 固定 | ✓ 修正済み（`createSession()` 呼び出し＋実 ID リダイレクト）|
| 体育館 → セッション追加 UI | ✓ `AddToSessionButton.tsx` 実装済み |
| `/sessions/[id]/result` ページ実装 | ✓ 実装済み |
| `/gyms/new` ページ実装 | ✓ 実装済み |
| `/gyms/[id]/edit` ページ実装 | ✓ 実装済み |
| `actions/` 実装 | ✓ `sessions.ts` / `participants.ts` / `gyms.ts` 実装済み |
| 参加者追加・削除を Server Action に移行 | ✓ `actions/participants.ts` 実装済み |

---

## 11. 次に直すべき P1 残タスク（優先順）

### P1-A（機能が壊れている）

1. **候補駅の Supabase 永続化**  
   `actions/candidates.ts` を実装し、`CandidatesClient` の `handleAddStation` / `handleRemoveStation` を Server Action に差し替え。  
   現在: ローカル state → リフレッシュで消える（データ消失バグ）

2. **`availability_confirmed` の切り替え UI**  
   `CandidatesClient` の体育館タブに「空き確認済」トグルを追加。  
   現在: フィールドは存在するが変更する手段がない

3. **確定体育館のセット UI**  
   `candidates` または `sessions/[id]` に「この体育館に決定する」ボタンを追加。  
   `sessions.confirmed_gym_id` を更新する Server Action（`confirmSessionGym`）も未実装

### P1-B（ UX が崩れる）

4. **`has_parking` を GymForm に追加**  
   `GymInput` 型・`GymForm.tsx`・Server Action の insert/update に `has_parking` フィールドを追加。  
   現在: 常に `false` で登録される

5. **削除時の cascade 警告**  
   `GymDeleteButton` の confirm テキストに「この体育館を候補に含む企画からも削除されます」を追記

6. **CandidatesClient → GymCard に sessionId を渡す**  
   `CandidatesClient.tsx:229` の GymCard に `href={`/gyms/${sg.gym.id}?sessionId=${sessionId}`}` を追加

### P1-C（コード品質）

7. **`STATUS_LABELS` 未使用 import を削除**  
   `app/sessions/[id]/page.tsx:4`

8. **pages の Supabase 直クエリを Server Action 経由に統一**  
   `app/gyms/page.tsx` と `app/gyms/[id]/page.tsx` が `getGyms()` / `getGym()` を使わず直接 Supabase を呼んでいる

9. **result ページの join エイリアスを統一**  
   `result/page.tsx` の `.select('*, gyms(*)')` を `.select('*, gym:gyms(*)')` に変更し、`sg.gym` アクセスに揃える
