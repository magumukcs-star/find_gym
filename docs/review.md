# MVP v0.1 統合レビュー

レビュー日: 2026-06-18  
対象コミット: master (初期実装)

---

## 1. 要件と技術設計のズレ

### 1-1. フロー設計の根本的な乖離（最大の矛盾）

| | requirements.md | technical-design.md |
|---|---|---|
| コンセプト | 駅入力 → 重心計算 → Gym検索の4画面フロー | Session管理ベースの多画面CRUD |
| 自動化 | 中心駅を座標の重心で自動算出 | 候補駅は手動入力 |
| セッション概念 | なし（ログインなし、状態なし） | あり（sessions/participants/candidates） |
| 画面数 | 4画面 | 10+ ルート |

これは矛盾ではなくアーキテクチャの転換と解釈できる。技術設計の方がv0.1（外部APIなし）に適しており、実装もそちらに沿っている。ただし **要件書が古いまま放置** されており、新規参入者が混乱する原因になる。

**対応:** 要件書をセッション管理フローに更新するか、「v0.2設計」と明示して残す。

### 1-2. 要件書の開発優先順位P1にGoogle Places APIが含まれる

`requirements.md` 開発優先順位表:
```
P1 | Google Places API 連携（体育館検索） | 体育館リスト表示
```

前提方針「v0.1は外部APIなし」と直接矛盾している。

### 1-3. gymsテーブルの定義が2種類存在する

| カラム | requirements.md | db-design.md / schema.sql |
|---|---|---|
| PK型 | TEXT（Google Place ID） | uuid |
| `rating` | ✅ | ❌ |
| `has_badminton` | ✅ | ❌ |
| `cached_at` | ✅ | ❌ |
| `nearest_station` | ❌ | ✅ |
| `walk_minutes` | ❌ | ✅ |
| `court_count` | ❌ | ✅ |
| `hourly_rate` | ❌ | ✅ |

要件書はGoogle Placesキャッシュ想定、DB設計書は手動マスタ想定。**正はDB設計書の方**だが、整合していないドキュメントが残っている。

---

## 2. DB設計とUI項目のズレ

### 2-1. `allows_individual` / `allows_group` — スキーマ未定義（ブロッカー）

| 場所 | allows_individual | allows_group |
|---|---|---|
| `lib/mock-data.ts` | ✅ | ✅ |
| `docs/db-design.md` | ❌ なし | ❌ なし |
| `supabase/schema.sql` | ❌ なし | ❌ なし |
| `components/gyms/GymCard.tsx` | ✅ 使用中 | ✅ 使用中 |
| `app/gyms/page.tsx` フィルター | ✅ 使用中 | ✅ 使用中 |
| `app/gyms/[id]/page.tsx` バッジ | ✅ 使用中 | ✅ 使用中 |

実DBに接続すると、gymsテーブルにこの2カラムが存在しないため **体育館一覧・詳細画面がクラッシュする**。mock段階で動いているだけ。

### 2-2. DB設計書にない実装済みカラム

`avg_travel_minutes` / `max_travel_minutes` はdb-design.mdで「将来追加予定」と書かれているが、schema.sqlには既に含まれており、mock-dataにも存在する。整合は取れているがドキュメントが古い。

### 2-3. participants.note（単数形）

db-design.mdとschema.sqlは `note` だが、mock-data.tsの型定義も `note` で一致している。問題なし。ただしgymsは `notes`（複数形）であり命名が不統一。

---

## 3. RLS設定の問題（接続ブロッカー）

`schema.sql` のRLSポリシー:

```sql
CREATE POLICY "allow_all_authenticated" ON gyms
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
```

全テーブルが `authenticated` ロールのみ許可。**anon keyで接続する個人利用MVPでは全操作がブロックされる。**

選択肢:
- `anon` ロールにも `USING (true)` を追加する（個人利用向け最短手）
- Supabase Auth（Anonymousサインインまたはメール認証）を設定する
- RLSを無効化する（開発中のみ）

---

## 4. 画面導線の不足

### 4-1. 未実装ページ

| パス | 技術設計書 | 実装状況 |
|---|---|---|
| `/sessions/[id]/result` | ✅ 定義あり | ❌ 未実装 |
| `/gyms/new` | ✅ 定義あり | ❌ 未実装 |
| `/gyms/[id]/edit` | ✅ 定義あり | ❌ 未実装 |
| `/sessions` | ✅ 定義あり | ❌ 未実装（`/`がダッシュボード兼任） |

### 4-2. 操作導線の欠落

| 操作 | 問題 |
|---|---|
| セッション確定 | `candidates`画面と`session`詳細に「確定する」ボタンがない。`confirmed_gym_id`をセットするUIが存在しない。 |
| 体育館→セッション追加 | `/gyms/[id]`から特定セッションの候補体育館に追加するボタンがない。`session_gyms`テーブルへの追加導線がない。 |
| セッション削除 | セッション詳細にステータス変更・削除機能がない。 |
| 体育館編集 | `/gyms/[id]`に編集リンクがない（ページ自体も未実装）。 |

### 4-3. セッション作成がモック

`app/sessions/new/page.tsx` L20:
```typescript
setTimeout(() => router.push('/sessions/1'), 500);
```
フォームを送信しても常に固定のモックセッション（id=1）にリダイレクトする。実際には何も作成されない。

---

## 5. 状態管理の問題

参加者追加（`participants/page.tsx`）と候補駅追加（`candidates/page.tsx`）はReact `useState` のみで管理されており、**ページリロードで全データが消える**。Server Actions（`actions/`ディレクトリ）は設計書に記述があるが未実装。

---

## 6. MVPとして過剰な実装

| 項目 | 判定 | 理由 |
|---|---|---|
| `status`の4段階 (draft/active/confirmed/archived) | 過剰 | 個人利用ではdraft/confirmedの2段階で十分。activeとarchivedの操作UIがそもそもない。 |
| `ConfirmedBadge` コンポーネント | 不要 | `AvailabilityBadge`と重複、どこからも使われていない。 |
| 候補駅への平均・最大移動時間の手入力 | 疑問 | APIなしで手入力させても精度が低く入力コストが高い。v0.1では「メモ」欄のみで十分。 |
| `sessions`テーブルの`description`と`candidate_stations`の`memo`の二重管理 | 許容 | 規模が小さいので問題なし。 |

---

## 7. 軽微な技術的問題

### 7-1. Client ComponentでのnotFound()

`app/gyms/[id]/page.tsx` はClient Component（`'use client'`）だが `notFound()` を呼んでいる。Next.js 14+では動作はするが、Server Componentに移動するのが正しい（メモエリアだけClientに分割すればよい）。

### 7-2. BottomNavのアクティブ判定

`/` のアクティブ判定が `pathname === '/'` のみ。セッション詳細（`/sessions/1`）に居る時もHomeタブが非アクティブになり、どこにいるか分かりにくい。

### 7-3. gyms/[id] の Google Maps リンク条件

```typescript
{gym.nearest_station && (  // ← nearest_stationが条件になっている
  <a href={`https://www.google.com/maps/search/...`}>
```

Googleマップを開く条件が `nearest_station` の有無になっているのは意図が不明確。`gym.address` または `gym.lat && gym.lng` を条件にするのが自然。

---

## 8. 整合が取れている点（良い実装）

- `lib/mock-data.ts` の型定義はschema.sqlの構造とほぼ一致（`allows_*` 2カラムを除く）
- `candidate_stations.avg_travel_minutes` / `max_travel_minutes` がschema、mock、UIで一貫している
- `sessions.status` のCHECK制約がschema.sqlで正しく定義されている
- `session_gyms` の UNIQUE(session_id, gym_id) がschema.sqlに存在する
- `updated_at` トリガーがschema.sqlで実装されている
- BottomNavの2項目（ホーム・体育館）は現在実装されているページ数に適切

---

## 9. まとめ

### 今すぐ対応が必要（DBにつないだら壊れる）

1. `allows_individual` / `allows_group` をschema.sqlとdb-design.mdに追加
2. RLS設定にanonロールを追加（または一時的に無効化）

### 個人利用できる状態にするために必要

3. セッション確定UI（「この体育館に決定」ボタン）
4. 体育館→セッション追加UI
5. `/sessions/[id]/result` ページ
6. `/gyms/new` ページ（UIから体育館を登録できるように）
7. Server Actions実装とSupabase接続（永続化）

### ドキュメント更新

8. 要件書を技術設計ベースのフローに書き直す
9. db-design.md に `allows_individual` / `allows_group` を追記
10. `avg_travel_minutes` / `max_travel_minutes` を「将来予定」から「実装済み」に変更
