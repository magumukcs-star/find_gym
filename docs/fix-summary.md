# MVP統合修正サマリー

修正日: 2026-06-18  
対象: docs/review.md で見つかった不整合の解消

---

## 修正一覧

### 1. supabase/schema.sql

**変更内容:**

1. `gyms` テーブルに `allows_individual` / `allows_group` カラムを追加
   ```sql
   allows_individual  boolean  NOT NULL DEFAULT true,
   allows_group       boolean  NOT NULL DEFAULT true,
   ```
   - `has_parking` の直後に挿入
   - mock-data.ts・GymCard.tsx・gyms/page.tsx はすでにこれらを参照していたため、DBに接続するとクラッシュしていた

2. RLS ポリシーを `TO authenticated` → `TO anon` に変更
   - 変更前: `CREATE POLICY "allow_all_authenticated" ON gyms FOR ALL TO authenticated USING (true) ...`
   - 変更後: `CREATE POLICY "allow_anon" ON gyms FOR ALL TO anon USING (true) ...`
   - 理由: v0.1 は Supabase の anon key を使ってログインなしでアクセスするため。`authenticated` ロールのみだと全操作がブロックされる。

3. サンプルデータの INSERT に `allows_individual` / `allows_group` の値を追加

---

### 2. docs/db-design.md

**変更内容:**

1. セクション 2.3（gyms テーブル）に `allows_individual` / `allows_group` の行を追加

2. セクション 2.4（candidate_stations）の「将来拡張カラム」注記を更新  
   → `avg_travel_minutes` / `max_travel_minutes` はすでに schema.sql に含まれているため「将来予定」から実態に合わせた記述に変更

3. セクション 4（RLS設計）を `TO anon` ベースの設計に更新  
   → v0.1 でログインなし（anon key）を使う方針を明記

---

### 3. docs/requirements.md

**変更内容: 全面書き直し**

旧バージョンは「駅入力 → 重心計算 → Places API検索」の4画面フロー（v0.2以降の設計）が記述されており、実装・DB設計と根本的に乖離していた。

- セッション管理ベースの6ステップフローに書き直し
- Google Maps API / Places API / 経路検索APIを「v0.2以降」として明記
- gyms テーブル定義を db-design.md と統一（`allows_individual` / `allows_group` 含む）
- 旧定義（`rating`, `has_badminton`, `cached_at`, TEXT型PK）を削除

---

### 4. TODO.md

**変更内容:**

1. **「セッション作成が id=1 固定」を P0 の最上位に昇格**  
   `sessions/new/page.tsx` が常に `/sessions/1` にリダイレクトする問題。Server Action 未実装のため。

2. `allows_individual` / `allows_group` 追加と RLS 修正を「✅ 完了」として記録

3. `/sessions/[id]/result` と `/gyms/new` の必要性を明記  
   - `result`: 確定後の最終確認画面。`confirmed_gym_id` がセットされた後に遷移。
   - `/gyms/new`: 体育館マスタへの唯一の登録手段。これがないとマスタが育てられない。

4. 優先順位の整理（P0/P1/P2/P3）

---

## 未対応事項（今回の修正スコープ外）

以下は今回の修正に含まない。TODO.md の P0〜P2 として記録済み。

- Server Actions の実装（`actions/` ディレクトリ）
- `/sessions/[id]/result` ページの実装
- `/gyms/new` ページの実装
- 参加者・候補駅の useState → Supabase 永続化
- `/gyms/[id]` の Server Component 分割
- BottomNav のアクティブ判定修正

---

## Supabase への適用手順

schema.sql を変更したが、**既存の Supabase DB には手動での適用が必要**。

### 新規 DB の場合
Supabase ダッシュボードの SQL Editor で `supabase/schema.sql` を全文実行する。

### 既存 DB に差分適用する場合
```sql
-- 1. gyms テーブルにカラムを追加
ALTER TABLE gyms ADD COLUMN IF NOT EXISTS allows_individual boolean NOT NULL DEFAULT true;
ALTER TABLE gyms ADD COLUMN IF NOT EXISTS allows_group      boolean NOT NULL DEFAULT true;

-- 2. 旧 RLS ポリシーを削除（テーブルごとに実行）
DROP POLICY IF EXISTS "allow_all_authenticated" ON gyms;
DROP POLICY IF EXISTS "allow_all_authenticated" ON sessions;
DROP POLICY IF EXISTS "allow_all_authenticated" ON participants;
DROP POLICY IF EXISTS "allow_all_authenticated" ON candidate_stations;
DROP POLICY IF EXISTS "allow_all_authenticated" ON session_gyms;

-- 3. anon ポリシーを追加
CREATE POLICY "allow_anon" ON gyms               FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "allow_anon" ON sessions           FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "allow_anon" ON participants       FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "allow_anon" ON candidate_stations FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "allow_anon" ON session_gyms       FOR ALL TO anon USING (true) WITH CHECK (true);
```
