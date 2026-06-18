# P1 実装サマリー：体育館→企画リンク機能

## 概要

既存の `session_gyms` テーブルを活用し、体育館を企画へ追加できるエンドツーエンドのフローを実装した。

---

## ユーザーフロー

```
企画詳細ページ (/sessions/[id])
  └─「体育館一覧から探す」→ /gyms?sessionId=[id]
      └─ 体育館一覧 (青バナー表示、追加モード)
          └─ 体育館詳細 (/gyms/[gymId]?sessionId=[id])
              └─「この企画へ追加」ボタン → memo入力 → addGymToSession()
                  └─ redirect → /sessions/[id]/candidates (体育館候補タブ)
```

---

## 変更・追加ファイル一覧

### 新規作成

| ファイル | 内容 |
|---|---|
| `app/gyms/[id]/AddToSessionButton.tsx` | 「この企画へ追加」Client Component。memo入力フォーム＋追加済み表示 |
| `app/sessions/[id]/candidates/CandidatesClient.tsx` | 候補ページの Client Component。体育館タブは Supabase データを使用 |

### 修正

| ファイル | 変更内容 |
|---|---|
| `actions/gyms.ts` | `addGymToSession`・`removeGymFromSession` を追記 |
| `app/gyms/page.tsx` | `searchParams` を追加して `sessionId` を `GymsClient` に渡す。追加モード時は「体育館一覧」ヘッダー＋「+ 追加」ボタンを非表示に |
| `components/gyms/GymsClient.tsx` | `sessionId` prop を追加。追加モード時に青バナー表示＋GymCard の href に `?sessionId` を付与 |
| `app/gyms/[id]/page.tsx` | `searchParams` を追加。`sessionId` がある場合は `AddToSessionButton` 表示・バックリンク変更・削除ボタン非表示 |
| `app/sessions/[id]/candidates/page.tsx` | Server Component に変換。`session_gyms`・`candidate_stations` を Supabase から取得して `CandidatesClient` に渡す |
| `app/sessions/[id]/page.tsx` | 「体育館一覧から探す」リンクを `/gyms` → `/gyms?sessionId=${id}` に変更 |

---

## 実装詳細

### Server Action: `addGymToSession`

```typescript
// actions/gyms.ts
export async function addGymToSession({ gymId, sessionId, memo }) {
  // session_gyms に INSERT
  // 重複 (UNIQUE 違反 code=23505) は成功として扱う
  // revalidatePath → redirect
}
```

- `session_gyms(session_id, gym_id)` の UNIQUE 制約により二重登録は無害に処理される
- 追加成功後は `/sessions/[id]/candidates` にリダイレクト

### Server Action: `removeGymFromSession`

```typescript
export async function removeGymFromSession(sessionGymId, sessionId) {
  // session_gyms を DELETE
  // revalidatePath のみ（リダイレクトなし）
}
```

### 重複確認（体育館詳細ページ）

```typescript
// app/gyms/[id]/page.tsx (Server Component)
const { data: existing } = await supabase
  .from('session_gyms')
  .select('id')
  .eq('session_id', sessionId)
  .eq('gym_id', id)
  .maybeSingle()
alreadyAdded = !!existing
```

追加済みの場合は「この企画に追加済みです」バッジを表示。

### 候補ページの体育館タブ

```typescript
// Supabase join で gym 情報を一括取得
await supabase
  .from('session_gyms')
  .select('*, gym:gyms(*)')
  .eq('session_id', id)
  .order('created_at')
```

削除操作はオプティミスティック更新（即時 UI 反映）＋ `router.refresh()` でサーバー同期。

---

## 設計上の注意点

- `sessionId` は URL クエリパラメータで伝搬する。Cookie やグローバル状態は使わない。
- 「追加モード」時は体育館管理系 UI（編集・削除ボタン）を非表示にして操作を明確に分離。
- 候補駅タブ（stations）は P1 スコープ外のため引き続きローカル状態のみ（Supabase 未接続）。

---

## 未実装（P2 以降）

- 候補駅の Supabase 永続化
- `availability_confirmed` の切り替え UI
- 候補体育館からの「確定」操作
