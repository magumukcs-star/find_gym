export type SessionStatus = 'draft' | 'active' | 'confirmed' | 'archived';

export interface Session {
  id: string;
  title: string;
  description?: string;
  scheduled_date?: string;
  status: SessionStatus;
  confirmed_gym_id?: string;
  created_at: string;
  updated_at: string;
}

export interface Participant {
  id: string;
  session_id: string;
  name: string;
  nearest_station: string;
  nearest_station_line?: string;
  note?: string;
  created_at: string;
}

export interface Gym {
  id: string;
  name: string;
  prefecture?: string;
  city?: string;
  address?: string;
  nearest_station?: string;
  nearest_station_line?: string;
  walk_minutes?: number;
  court_count?: number;
  courts_badminton?: number;
  hourly_rate?: number;
  has_parking: boolean;
  /** null = 未確認 */
  allows_individual: boolean | null;
  /** null = 未確認 */
  allows_group: boolean | null;
  website_url?: string;
  source_url?: string;
  reservation_url?: string;
  phone?: string;
  notes?: string;
  fee_note?: string;
  hours_note?: string;
  closed_days_note?: string;
  parking_note?: string;
  confidence?: string;
  verification_status?: string;
  last_checked?: string;
  created_source?: string;
  is_active?: boolean;
  lat?: number;
  lng?: number;
  created_at: string;
  updated_at: string;
}

export interface CandidateStation {
  id: string;
  session_id: string;
  station_name: string;
  line_name?: string;
  memo?: string;
  is_selected: boolean;
  avg_travel_minutes?: number;
  max_travel_minutes?: number;
  created_at: string;
}

export interface SessionGym {
  id: string;
  session_id: string;
  gym_id: string;
  memo?: string;
  availability_confirmed: boolean;
  created_at: string;
}

// ─── Mock Data ───────────────────────────────────────────────────────────────

export const MOCK_SESSIONS: Session[] = [
  {
    id: '1',
    title: '6月バドミントン大会',
    description: '池袋・新宿・渋谷方面から集まりやすい場所を探中',
    scheduled_date: '2026-06-28',
    status: 'active',
    created_at: '2026-06-01T10:00:00Z',
    updated_at: '2026-06-10T15:30:00Z',
  },
  {
    id: '2',
    title: '7月定期練習',
    description: '毎月恒例の練習会',
    scheduled_date: '2026-07-12',
    status: 'draft',
    created_at: '2026-06-15T09:00:00Z',
    updated_at: '2026-06-15T09:00:00Z',
  },
  {
    id: '3',
    title: '5月交流戦',
    description: 'サークル対抗の交流戦',
    scheduled_date: '2026-05-18',
    status: 'confirmed',
    confirmed_gym_id: '2',
    created_at: '2026-05-01T08:00:00Z',
    updated_at: '2026-05-10T12:00:00Z',
  },
];

export const MOCK_PARTICIPANTS: Participant[] = [
  {
    id: 'p1',
    session_id: '1',
    name: '田中 太郎',
    nearest_station: '渋谷',
    nearest_station_line: '山手線',
    note: '',
    created_at: '2026-06-02T10:00:00Z',
  },
  {
    id: 'p2',
    session_id: '1',
    name: '佐藤 花子',
    nearest_station: '新宿',
    nearest_station_line: '山手線',
    note: '15分遅刻予定',
    created_at: '2026-06-02T11:00:00Z',
  },
  {
    id: 'p3',
    session_id: '1',
    name: '鈴木 一郎',
    nearest_station: '池袋',
    nearest_station_line: '山手線',
    note: '',
    created_at: '2026-06-03T09:00:00Z',
  },
  {
    id: 'p4',
    session_id: '1',
    name: '山田 美咲',
    nearest_station: '品川',
    nearest_station_line: '京浜東北線',
    note: '早めに来られます',
    created_at: '2026-06-04T14:00:00Z',
  },
  {
    id: 'p5',
    session_id: '2',
    name: '高橋 健太',
    nearest_station: '吉祥寺',
    nearest_station_line: '中央線',
    note: '',
    created_at: '2026-06-15T10:00:00Z',
  },
];

export const MOCK_CANDIDATE_STATIONS: CandidateStation[] = [
  {
    id: 'cs1',
    session_id: '1',
    station_name: '新宿',
    line_name: '山手線 / 中央線',
    memo: '乗り換え便利',
    is_selected: false,
    avg_travel_minutes: 22,
    max_travel_minutes: 38,
    created_at: '2026-06-05T10:00:00Z',
  },
  {
    id: 'cs2',
    session_id: '1',
    station_name: '渋谷',
    line_name: '山手線 / 東急各線',
    memo: '渋谷スクランブルスクエア近く',
    is_selected: false,
    avg_travel_minutes: 20,
    max_travel_minutes: 42,
    created_at: '2026-06-05T10:05:00Z',
  },
  {
    id: 'cs3',
    session_id: '1',
    station_name: '代々木',
    line_name: '山手線 / 中央線',
    memo: '静かで体育館多め',
    is_selected: true,
    avg_travel_minutes: 17,
    max_travel_minutes: 28,
    created_at: '2026-06-05T10:10:00Z',
  },
];

export const MOCK_GYMS: Gym[] = [
  {
    id: 'g1',
    name: '渋谷区スポーツセンター',
    address: '東京都渋谷区神南1-1-1',
    nearest_station: '渋谷',
    nearest_station_line: '山手線',
    walk_minutes: 5,
    court_count: 4,
    hourly_rate: 600,
    has_parking: false,
    allows_individual: true,
    allows_group: true,
    website_url: 'https://example.com/shibuya-sports',
    phone: '03-1234-5678',
    notes: '予約は3日前から。シューズは白底必須。シャトル持込不可。',
    lat: 35.6617,
    lng: 139.7016,
    created_at: '2026-05-01T00:00:00Z',
    updated_at: '2026-05-01T00:00:00Z',
  },
  {
    id: 'g2',
    name: '新宿区総合体育館',
    address: '東京都新宿区大久保2-3-1',
    nearest_station: '新宿',
    nearest_station_line: '山手線',
    walk_minutes: 8,
    court_count: 6,
    hourly_rate: 720,
    has_parking: true,
    allows_individual: true,
    allows_group: true,
    website_url: 'https://example.com/shinjuku-gym',
    phone: '03-2345-6789',
    notes: '土日は混雑。個人利用は抽選あり。',
    lat: 35.6948,
    lng: 139.7035,
    created_at: '2026-05-01T00:00:00Z',
    updated_at: '2026-05-01T00:00:00Z',
  },
  {
    id: 'g3',
    name: '代々木スポーツ会館',
    address: '東京都渋谷区千駄ヶ谷1-2-3',
    nearest_station: '代々木',
    nearest_station_line: '山手線',
    walk_minutes: 3,
    court_count: 4,
    hourly_rate: 500,
    has_parking: false,
    allows_individual: false,
    allows_group: true,
    website_url: 'https://example.com/yoyogi-sports',
    phone: '03-3456-7890',
    notes: '団体予約のみ受付。最低8名から。前月1日9時より電話予約開始。',
    lat: 35.6836,
    lng: 139.7015,
    created_at: '2026-05-01T00:00:00Z',
    updated_at: '2026-05-01T00:00:00Z',
  },
  {
    id: 'g4',
    name: '目黒区体育館',
    address: '東京都目黒区目黒2-4-1',
    nearest_station: '目黒',
    nearest_station_line: '山手線',
    walk_minutes: 6,
    court_count: 4,
    hourly_rate: 640,
    has_parking: true,
    allows_individual: true,
    allows_group: true,
    website_url: 'https://example.com/meguro-gym',
    phone: '03-4567-8901',
    notes: '施設が綺麗。シャワー完備。',
    lat: 35.6334,
    lng: 139.7157,
    created_at: '2026-05-01T00:00:00Z',
    updated_at: '2026-05-01T00:00:00Z',
  },
  {
    id: 'g5',
    name: '港区スポーツセンター',
    address: '東京都港区芝5-6-1',
    nearest_station: '三田',
    nearest_station_line: '都営浅草線',
    walk_minutes: 5,
    court_count: 6,
    hourly_rate: 680,
    has_parking: false,
    allows_individual: true,
    allows_group: true,
    website_url: 'https://example.com/minato-sports',
    phone: '03-5678-9012',
    notes: '施設の設備が充実。事前にオンライン予約必須。',
    lat: 35.6439,
    lng: 139.7486,
    created_at: '2026-05-01T00:00:00Z',
    updated_at: '2026-05-01T00:00:00Z',
  },
];

export const MOCK_SESSION_GYMS: SessionGym[] = [
  {
    id: 'sg1',
    session_id: '1',
    gym_id: 'g1',
    memo: '空き確認済み。電話で予約枠を押さえた。',
    availability_confirmed: true,
    created_at: '2026-06-06T10:00:00Z',
  },
  {
    id: 'sg2',
    session_id: '1',
    gym_id: 'g2',
    memo: '要電話確認。土日の個人利用が競争率高め。',
    availability_confirmed: false,
    created_at: '2026-06-06T10:05:00Z',
  },
  {
    id: 'sg3',
    session_id: '1',
    gym_id: 'g3',
    memo: '団体のみなので除外候補。人数が8名超えたら検討。',
    availability_confirmed: false,
    created_at: '2026-06-06T10:10:00Z',
  },
];

// ─── Helper functions ─────────────────────────────────────────────────────────

export function getSession(id: string): Session | undefined {
  return MOCK_SESSIONS.find((s) => s.id === id);
}

export function getParticipants(sessionId: string): Participant[] {
  return MOCK_PARTICIPANTS.filter((p) => p.session_id === sessionId);
}

export function getCandidateStations(sessionId: string): CandidateStation[] {
  return MOCK_CANDIDATE_STATIONS.filter((cs) => cs.session_id === sessionId);
}

export function getSessionGyms(sessionId: string): (SessionGym & { gym: Gym })[] {
  return MOCK_SESSION_GYMS.filter((sg) => sg.session_id === sessionId).map((sg) => ({
    ...sg,
    gym: MOCK_GYMS.find((g) => g.id === sg.gym_id)!,
  }));
}

export function getGym(id: string): Gym | undefined {
  return MOCK_GYMS.find((g) => g.id === id);
}

export const STATUS_LABELS: Record<SessionStatus, string> = {
  draft: '下書き',
  active: '進行中',
  confirmed: '確定',
  archived: 'アーカイブ',
};
