# DB設計書 — バドミントン集合場所・体育館探しアプリ

## 1. テーブル一覧

| テーブル名 | 概要 |
|---|---|
| `sessions` | バドミントン集まり企画 |
| `participants` | 参加者（最寄り駅を保持） |
| `gyms` | 体育館マスタ（自前で育てる） |
| `candidate_stations` | セッションごとの候補駅 |
| `session_gyms` | セッション × 体育館（候補体育館の中間テーブル） |

---

## 2. テーブル詳細

### 2.1 sessions（集まり企画）

| カラム名 | 型 | 制約 | 説明 |
|---|---|---|---|
| `id` | uuid | PK, DEFAULT gen_random_uuid() | セッションID |
| `title` | text | NOT NULL | 企画名（例: 6月バドミントン）|
| `description` | text | | 備考・詳細 |
| `scheduled_date` | date | | 開催予定日 |
| `status` | text | NOT NULL, DEFAULT 'draft' | `draft` / `active` / `confirmed` / `archived` |
| `confirmed_gym_id` | uuid | FK → gyms.id, NULL | 確定体育館（決定後にセット）|
| `created_at` | timestamptz | NOT NULL, DEFAULT now() | |
| `updated_at` | timestamptz | NOT NULL, DEFAULT now() | |

**Index:**
- `(status)` — ステータスフィルター用
- `(scheduled_date)` — 日程ソート用

---

### 2.2 participants（参加者）

| カラム名 | 型 | 制約 | 説明 |
|---|---|---|---|
| `id` | uuid | PK, DEFAULT gen_random_uuid() | 参加者ID |
| `session_id` | uuid | NOT NULL, FK → sessions.id ON DELETE CASCADE | 所属セッション |
| `name` | text | NOT NULL | 参加者名 |
| `nearest_station` | text | NOT NULL | 最寄り駅名（フリーテキスト）|
| `nearest_station_line` | text | | 路線名（例: 中央線）|
| `note` | text | | メモ（遅刻予定など）|
| `created_at` | timestamptz | NOT NULL, DEFAULT now() | |

**Index:**
- `(session_id)` — セッション別参加者取得

**将来拡張カラム（追加予定）:**
- `station_code` text — 駅名マスタ連携用コード
- `lat` numeric — 自宅付近緯度（Maps API連携時）
- `lng` numeric — 経度

---

### 2.3 gyms（体育館マスタ）

| カラム名 | 型 | 制約 | 説明 |
|---|---|---|---|
| `id` | uuid | PK, DEFAULT gen_random_uuid() | 体育館ID |
| `name` | text | NOT NULL | 体育館名 |
| `address` | text | | 住所 |
| `nearest_station` | text | | 最寄り駅名 |
| `nearest_station_line` | text | | 路線名 |
| `walk_minutes` | int | | 駅から徒歩分数 |
| `court_count` | int | | バドミントンコート数 |
| `hourly_rate` | int | | 1時間あたり料金（円）|
| `has_parking` | boolean | DEFAULT false | 駐車場有無 |
| `allows_individual` | boolean | NOT NULL, DEFAULT true | 個人利用可否 |
| `allows_group` | boolean | NOT NULL, DEFAULT true | 団体予約可否 |
| `website_url` | text | | 公式サイト・予約ページURL |
| `phone` | text | | 電話番号 |
| `notes` | text | | 自由メモ（注意点・設備など）|
| `lat` | numeric(10,7) | | 緯度（Google Maps連携用、NULL許容）|
| `lng` | numeric(10,7) | | 経度（同上）|
| `created_at` | timestamptz | NOT NULL, DEFAULT now() | |
| `updated_at` | timestamptz | NOT NULL, DEFAULT now() | |

**Index:**
- `(nearest_station)` — 駅名での絞り込み
- `(nearest_station_line)` — 路線での絞り込み
- `(walk_minutes)` — 徒歩分数フィルター

**設計メモ:**
- `lat` / `lng` はすでに用意しておくが、Google Maps API 連携前は NULL のまま
- `hourly_rate` は施設の一般料金を目安として記録（実際はコート数・時間帯で変動）

---

### 2.4 candidate_stations（候補駅）

| カラム名 | 型 | 制約 | 説明 |
|---|---|---|---|
| `id` | uuid | PK, DEFAULT gen_random_uuid() | 候補駅ID |
| `session_id` | uuid | NOT NULL, FK → sessions.id ON DELETE CASCADE | 所属セッション |
| `station_name` | text | NOT NULL | 候補駅名 |
| `line_name` | text | | 路線名 |
| `memo` | text | | 選定理由・メモ |
| `is_selected` | boolean | DEFAULT false | 最終候補として選定済みフラグ |
| `created_at` | timestamptz | NOT NULL, DEFAULT now() | |

**Index:**
- `(session_id)` — セッション別取得

**注:** `avg_travel_minutes` / `max_travel_minutes` はすでに schema.sql に含まれているが、v0.1 では手入力値を格納する（将来は経路 API の結果をキャッシュ）。

---

### 2.5 session_gyms（セッション × 体育館：候補体育館）

| カラム名 | 型 | 制約 | 説明 |
|---|---|---|---|
| `id` | uuid | PK, DEFAULT gen_random_uuid() | |
| `session_id` | uuid | NOT NULL, FK → sessions.id ON DELETE CASCADE | |
| `gym_id` | uuid | NOT NULL, FK → gyms.id ON DELETE CASCADE | |
| `memo` | text | | 検討メモ（空き確認済みなど）|
| `availability_confirmed` | boolean | DEFAULT false | 空き確認済みフラグ |
| `created_at` | timestamptz | NOT NULL, DEFAULT now() | |

**Unique制約:**
- `UNIQUE (session_id, gym_id)` — 同一セッションに同じ体育館を重複追加しない

**Index:**
- `(session_id)` — セッション別体育館一覧

---

## 3. ER図（テキスト表現）

```
sessions
  │
  ├── participants (session_id FK)
  │
  ├── candidate_stations (session_id FK)
  │
  ├── session_gyms (session_id FK)
  │       └── gyms (gym_id FK)
  │
  └── confirmed_gym_id → gyms.id
```

---

## 4. RLS 設計（個人利用向け簡易版）

**v0.1 方針: anon ロールで全操作を許可する（ログインなし・個人利用）**

Supabase の anon key を使ってアクセスするため、全テーブルに `TO anon` ポリシーを適用します。認証（ログイン）は不要です。

```sql
-- 個人利用 MVP: anon ロールに全権限
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_anon" ON sessions
  FOR ALL TO anon USING (true) WITH CHECK (true);
```

**将来のマルチユーザー化時の変更点:**
```sql
-- authenticated ロール + owner_id 条件に切り替える
CREATE POLICY "owner_only" ON sessions
  FOR ALL TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());
```

---

## 5. updated_at 自動更新トリガー

```sql
-- 共通関数（schema.sql に含む）
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- sessions テーブル
CREATE TRIGGER sessions_updated_at
  BEFORE UPDATE ON sessions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- gyms テーブル
CREATE TRIGGER gyms_updated_at
  BEFORE UPDATE ON gyms
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
```

---

## 6. カラム型選定の理由

| 型 | 採用箇所 | 理由 |
|---|---|---|
| `uuid` | 全テーブルの PK / FK | Supabase デフォルト、URLに漏れてもリスク低い |
| `text` | 駅名・住所・メモ | 長さ制限の予測が難しいため VARCHAR より TEXT |
| `numeric(10,7)` | lat / lng | 小数7桁で約11mmの精度（Maps APIで十分）|
| `int` | 分数・料金・コート数 | 少数不要の数値 |
| `boolean` | フラグ類 | シンプルな二値 |
| `date` | scheduled_date | 時刻不要、タイムゾーン問題を回避 |
| `timestamptz` | created_at / updated_at | タイムゾーン付きで保存、JST表示はアプリ層で変換 |

---

## 7. 将来追加予定テーブル

| テーブル名 | 追加タイミング | 目的 |
|---|---|---|
| `stations` | 駅名API連携時 | 駅マスタ（正規化・緯度経度付き）|
| `travel_times` | 経路API連携時 | 参加者×候補駅の所要時間キャッシュ |
| `session_invite_tokens` | 多人数対応時 | 参加者自己登録用招待トークン |
| `gym_images` | 体育館情報充実時 | 写真URL管理 |
