-- ============================================================
-- Migration 001: 候補体育館マスタ対応カラム追加
-- 既存DBに適用する場合はこのファイルを Supabase SQL Editor 等で実行してください。
-- 新規構築の場合は schema.sql のみで完結します。
-- ============================================================

-- allows_individual / allows_group を nullable に変更
-- （「未確認」状態を null で表現するため NOT NULL 制約を外す）
ALTER TABLE gyms ALTER COLUMN allows_individual DROP NOT NULL;
ALTER TABLE gyms ALTER COLUMN allows_group DROP NOT NULL;

-- 所在地カラム
ALTER TABLE gyms ADD COLUMN IF NOT EXISTS prefecture text;
ALTER TABLE gyms ADD COLUMN IF NOT EXISTS city text;

-- バドミントンコート数（court_count は汎用コート数として既存のまま保持）
ALTER TABLE gyms ADD COLUMN IF NOT EXISTS courts_badminton int;

-- データソース・予約リンク
ALTER TABLE gyms ADD COLUMN IF NOT EXISTS source_url text;
ALTER TABLE gyms ADD COLUMN IF NOT EXISTS reservation_url text;

-- データ品質・検証状態
-- confidence: 信頼度ラベル ('high' | 'medium' | 'low' など、自由文字列)
-- verification_status: 'candidate'=AI調査候補, 'verified'=公式確認済, 'rejected'=除外
ALTER TABLE gyms ADD COLUMN IF NOT EXISTS confidence text;
ALTER TABLE gyms ADD COLUMN IF NOT EXISTS verification_status text DEFAULT 'candidate';
ALTER TABLE gyms ADD COLUMN IF NOT EXISTS last_checked date;

-- 補足情報ノート（構造化せず自由テキストで保持）
ALTER TABLE gyms ADD COLUMN IF NOT EXISTS fee_note text;
ALTER TABLE gyms ADD COLUMN IF NOT EXISTS hours_note text;
ALTER TABLE gyms ADD COLUMN IF NOT EXISTS closed_days_note text;
ALTER TABLE gyms ADD COLUMN IF NOT EXISTS parking_note text;

-- 投入メタデータ
-- created_source: 'manual'=手動登録, 'ai_research'=AI調査インポート
ALTER TABLE gyms ADD COLUMN IF NOT EXISTS created_source text DEFAULT 'ai_research';

-- アクティブフラグ（論理削除・除外管理用）
ALTER TABLE gyms ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true;
