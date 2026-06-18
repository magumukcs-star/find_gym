# 体育館 CRUD 実装サマリー

## 実装済みルート

| パス | 種別 | 説明 |
|---|---|---|
| `/gyms` | 一覧 | 検索・フィルター付き体育館一覧 |
| `/gyms/new` | 作成 | 体育館新規登録フォーム |
| `/gyms/[id]` | 詳細 | 体育館詳細・削除 |
| `/gyms/[id]/edit` | 編集 | 体育館情報編集フォーム |

---

## フォーム項目

| フィールド | DB カラム | 型 | 必須 |
|---|---|---|---|
| 体育館名 | `name` | text | ◎ |
| 最寄駅 | `nearest_station` | text | — |
| 徒歩（分） | `walk_minutes` | int | — |
| コート数 | `court_count` | int | — |
| 個人利用可 | `allows_individual` | boolean | ◎ (デフォルト: true) |
| 団体予約可 | `allows_group` | boolean | ◎ (デフォルト: true) |
| 予約サイト URL | `website_url` | text | — |
| メモ | `notes` | text | — |

---

## ファイル構成

```
actions/
  gyms.ts               # Server Actions (getGym, createGym, updateGym, deleteGym, addGymToSession, removeGymFromSession)

components/gyms/
  GymCard.tsx           # 一覧カード（href prop 追加済み）
  GymForm.tsx           # 作成・編集共通フォーム（gym prop で切替）
  GymDeleteButton.tsx   # 削除ボタン（confirm ダイアログ付き）
  GymsClient.tsx        # 検索・フィルター UI（sessionId 対応）

app/gyms/
  page.tsx              # 一覧ページ（Server Component）
  new/page.tsx          # 作成ページ
  [id]/page.tsx         # 詳細ページ（Server Component）
  [id]/edit/page.tsx    # 編集ページ（Server Component）
  [id]/AddToSessionButton.tsx  # 企画への体育館追加ボタン
```

---

## データフロー

### 作成
1. `/gyms/new` → `GymForm`（`gym` prop なし）
2. submit → `createGym(input)` → 新 ID を返却
3. `router.push(/gyms/${id})`

### 編集
1. `/gyms/[id]/edit` → Supabase から gym 取得
2. `GymForm`（`gym` prop あり）で初期値セット
3. submit → `updateGym(id, input)`
4. `router.push(/gyms/${id})`

### 削除
1. 詳細ページの `GymDeleteButton` → `confirm()` ダイアログ
2. 承認後 → `deleteGym(id)`
3. `router.push('/gyms')`

---

## 企画連携（セッション候補体育館）

- `/gyms?sessionId=xxx` でアクセスすると「企画へ追加」モードになる
- 一覧ページで選択した体育館の詳細ページに `AddToSessionButton` が表示される
- `addGymToSession({ gymId, sessionId, memo })` → `session_gyms` テーブルに INSERT
- 既追加の場合は unique_violation (23505) を無視して成功扱い
