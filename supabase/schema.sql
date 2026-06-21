-- ============================================================
-- バドミントン集合場所・体育館探しアプリ
-- Supabase スキーマ定義
-- ============================================================

-- --------------------------------------------------------
-- 拡張機能
-- --------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- --------------------------------------------------------
-- updated_at 自動更新トリガー関数
-- --------------------------------------------------------
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- テーブル定義
-- ============================================================

-- --------------------------------------------------------
-- gyms: 体育館マスタ
-- --------------------------------------------------------
CREATE TABLE gyms (
  id                    uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  name                  text          NOT NULL,

  -- 所在地
  prefecture            text,
  city                  text,
  address               text,

  -- アクセス情報
  nearest_station       text,
  nearest_station_line  text,
  walk_minutes          int           CHECK (walk_minutes >= 0),

  -- 施設情報
  court_count           int           CHECK (court_count > 0),
  courts_badminton      int,                        -- バドミントン換算コート数
  hourly_rate           int           CHECK (hourly_rate >= 0),
  has_parking           boolean       NOT NULL DEFAULT false,

  -- 利用可否（null = 未確認、true = 可、false = 否）
  allows_individual     boolean       DEFAULT true,
  allows_group          boolean       DEFAULT true,

  -- リンク
  website_url           text,
  source_url            text,                       -- 情報ソースURL
  reservation_url       text,                       -- 予約ページURL
  phone                 text,

  -- 補足ノート（AI調査データを構造化せず保持）
  notes                 text,
  fee_note              text,
  hours_note            text,
  closed_days_note      text,
  parking_note          text,

  -- データ品質・検証状態
  -- verification_status: 'candidate'=AI調査候補, 'verified'=公式確認済, 'rejected'=除外
  confidence            text,
  verification_status   text          DEFAULT 'candidate',
  last_checked          date,

  -- 投入メタデータ
  -- created_source: 'manual'=手動登録, 'ai_research'=AI調査インポート
  created_source        text          DEFAULT 'ai_research',
  is_active             boolean       DEFAULT true,

  -- 将来の Google Maps API 連携用（NULL 許容）
  lat                   numeric(10,7),
  lng                   numeric(10,7),

  created_at            timestamptz   NOT NULL DEFAULT now(),
  updated_at            timestamptz   NOT NULL DEFAULT now()
);

CREATE INDEX idx_gyms_nearest_station      ON gyms (nearest_station);
CREATE INDEX idx_gyms_nearest_station_line ON gyms (nearest_station_line);
CREATE INDEX idx_gyms_walk_minutes         ON gyms (walk_minutes);

CREATE TRIGGER gyms_updated_at
  BEFORE UPDATE ON gyms
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- --------------------------------------------------------
-- sessions: 集まり企画
-- --------------------------------------------------------
CREATE TABLE sessions (
  id                uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  title             text          NOT NULL,
  description       text,
  scheduled_date    date,
  -- draft: 検討中, active: 参加者募集中, confirmed: 確定, archived: 終了
  status            text          NOT NULL DEFAULT 'draft'
                                  CHECK (status IN ('draft', 'active', 'confirmed', 'archived')),
  confirmed_gym_id  uuid          REFERENCES gyms (id) ON DELETE SET NULL,
  created_at        timestamptz   NOT NULL DEFAULT now(),
  updated_at        timestamptz   NOT NULL DEFAULT now()
);

CREATE INDEX idx_sessions_status         ON sessions (status);
CREATE INDEX idx_sessions_scheduled_date ON sessions (scheduled_date);

CREATE TRIGGER sessions_updated_at
  BEFORE UPDATE ON sessions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- --------------------------------------------------------
-- participants: 参加者
-- --------------------------------------------------------
CREATE TABLE participants (
  id                    uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id            uuid          NOT NULL REFERENCES sessions (id) ON DELETE CASCADE,
  name                  text          NOT NULL,
  nearest_station       text          NOT NULL,
  nearest_station_line  text,
  note                  text,
  created_at            timestamptz   NOT NULL DEFAULT now()
);

CREATE INDEX idx_participants_session_id ON participants (session_id);

-- --------------------------------------------------------
-- candidate_stations: 候補駅（セッション別）
-- --------------------------------------------------------
CREATE TABLE candidate_stations (
  id            uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id    uuid          NOT NULL REFERENCES sessions (id) ON DELETE CASCADE,
  station_name  text          NOT NULL,
  line_name     text,
  memo          text,
  is_selected   boolean       NOT NULL DEFAULT false,
  -- 将来: 経路API取得後にキャッシュ
  avg_travel_minutes  int,
  max_travel_minutes  int,
  created_at    timestamptz   NOT NULL DEFAULT now()
);

CREATE INDEX idx_candidate_stations_session_id ON candidate_stations (session_id);

-- --------------------------------------------------------
-- session_gyms: 候補体育館（セッション × 体育館）
-- --------------------------------------------------------
CREATE TABLE session_gyms (
  id                      uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id              uuid          NOT NULL REFERENCES sessions (id) ON DELETE CASCADE,
  gym_id                  uuid          NOT NULL REFERENCES gyms (id) ON DELETE CASCADE,
  memo                    text,
  availability_confirmed  boolean       NOT NULL DEFAULT false,
  created_at              timestamptz   NOT NULL DEFAULT now(),
  UNIQUE (session_id, gym_id)
);

CREATE INDEX idx_session_gyms_session_id ON session_gyms (session_id);
CREATE INDEX idx_session_gyms_gym_id     ON session_gyms (gym_id);

-- ============================================================
-- RLS (Row Level Security) — 個人利用向け簡易設定
-- ============================================================

ALTER TABLE gyms               ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions           ENABLE ROW LEVEL SECURITY;
ALTER TABLE participants       ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate_stations ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_gyms       ENABLE ROW LEVEL SECURITY;

-- 個人利用MVP: anon key（ログインなし）でアクセスするため anon ロールに全操作を許可
-- 将来マルチユーザー化する際は authenticated ロールへ変更し owner_id 条件を追加する
CREATE POLICY "allow_anon" ON gyms
  FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE POLICY "allow_anon" ON sessions
  FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE POLICY "allow_anon" ON participants
  FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE POLICY "allow_anon" ON candidate_stations
  FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE POLICY "allow_anon" ON session_gyms
  FOR ALL TO anon USING (true) WITH CHECK (true);

-- ============================================================
-- サンプルデータ（初期投入用）
-- ============================================================

-- 体育館サンプル
INSERT INTO gyms (name, address, nearest_station, nearest_station_line, walk_minutes, court_count, hourly_rate, has_parking, allows_individual, allows_group, website_url, notes)
VALUES
  (
    '代々木第二体育館',
    '東京都渋谷区神南2-1-1',
    '原宿',
    '山手線',
    10,
    4,
    2000,
    false,
    true,
    true,
    'https://www.tef.or.jp/tmg/shisetsu/show.action?id=58',
    '予約は都民向けスポーツ施設サイトから。土日は激戦。'
  ),
  (
    '大田区民体育館',
    '東京都大田区東蒲田2-1-1',
    '蒲田',
    '京浜東北線',
    8,
    6,
    1500,
    true,
    true,
    true,
    'https://www.ota-spo.or.jp/',
    'コート数多め。早めの予約が必要。駐車場あり（有料）。'
  ),
  (
    '渋谷区スポーツセンター',
    '東京都渋谷区東2-4-32',
    '渋谷',
    '山手線',
    15,
    3,
    1800,
    false,
    true,
    true,
    'https://www.ssf.or.jp/ssf_super/guide/shibuya/',
    '渋谷駅から少し遠いが設備良好。'
  );

-- セッションサンプル
INSERT INTO sessions (title, description, scheduled_date, status)
VALUES
  (
    '7月バドミントン',
    '夏の定例バドミントン。中央線沿線で検討中。',
    '2026-07-12',
    'active'
  );

-- 参加者サンプル（セッションIDは実際のIDに置き換えて使用）
-- 以下は sessions テーブルの最初の行を参照する例
INSERT INTO participants (session_id, name, nearest_station, nearest_station_line, note)
SELECT
  s.id,
  p.name,
  p.nearest_station,
  p.nearest_station_line,
  p.note
FROM sessions s
CROSS JOIN (
  VALUES
    ('田中', '吉祥寺', '中央線', NULL),
    ('鈴木', '新宿', '山手線', '17時以降なら参加可'),
    ('山田', '渋谷', '山手線', NULL),
    ('佐藤', '中野', '中央線', '早めに終わりたい')
) AS p(name, nearest_station, nearest_station_line, note)
WHERE s.title = '7月バドミントン';

-- 候補駅サンプル
INSERT INTO candidate_stations (session_id, station_name, line_name, memo)
SELECT
  s.id,
  cs.station_name,
  cs.line_name,
  cs.memo
FROM sessions s
CROSS JOIN (
  VALUES
    ('新宿', '山手線', '全員がアクセスしやすい中心駅'),
    ('中野', '中央線', '新宿寄りでコスパ良い体育館あり'),
    ('代々木', '山手線', '公共体育館あり、アクセス良好')
) AS cs(station_name, line_name, memo)
WHERE s.title = '7月バドミントン';

-- 候補体育館サンプル（セッションと体育館を紐付け）
INSERT INTO session_gyms (session_id, gym_id, memo)
SELECT s.id, g.id, '渋谷から全員アクセス可能。要空き確認。'
FROM sessions s, gyms g
WHERE s.title = '7月バドミントン'
  AND g.name = '代々木第二体育館';

INSERT INTO session_gyms (session_id, gym_id, memo)
SELECT s.id, g.id, '蒲田は遠いが設備と価格が良い。'
FROM sessions s, gyms g
WHERE s.title = '7月バドミントン'
  AND g.name = '大田区民体育館';
