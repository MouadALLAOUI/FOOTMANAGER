import {
  MOCK_BOOKINGS,
  MOCK_CITIES,
  MOCK_MATCH_REQUESTS,
  MOCK_NOTIFICATIONS,
  MOCK_PLAYERS,
  MOCK_PUBLIC_FEED,
  MOCK_RECEIVED_CHALLENGES,
  MOCK_REGISTERED_TEAMS,
  MOCK_STADIUMS,
  MOCK_TOURNAMENTS,
  MOCK_TOURNAMENT_NEWS,
  getMockUserForPersona,
} from './mockData';
import { getActivePreviewPersona } from './previewState';

export interface MockRequestOptions {
  method: string;
  json?: unknown;
  params?: Record<string, unknown>;
}

export async function handleMockApiRequest<T = unknown>(
  path: string,
  options: MockRequestOptions = { method: 'GET' },
): Promise<T | undefined> {
  const method = (options.method || 'GET').toUpperCase();
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const persona = getActivePreviewPersona();
  const mockUser = getMockUserForPersona(persona);

  // Short simulated micro-delay for realistic UI transitions (30ms)
  await new Promise((resolve) => setTimeout(resolve, 30));

  // ── 1. Authentication & Session ──
  if (cleanPath === '/me' || cleanPath.endsWith('/me')) {
    return { user: mockUser } as T;
  }

  if (cleanPath === '/login' || cleanPath.endsWith('/login')) {
    return {
      token: 'preview-jwt-mock-token-morocco',
      user: mockUser ?? getMockUserForPersona('manager_approved'),
    } as T;
  }

  if (cleanPath === '/logout' || cleanPath.endsWith('/logout')) {
    return { message: 'تم تسجيل الخروج بنجاح (وضع المعاينة)' } as T;
  }

  // ── 2. Cities ──
  if (cleanPath.startsWith('/cities')) {
    return { data: MOCK_CITIES } as T;
  }

  // ── 3. Home Feed ──
  if (cleanPath === '/v1/home' || cleanPath === '/home' || cleanPath.endsWith('/home')) {
    return {
      tournaments: MOCK_TOURNAMENTS,
      matches: MOCK_PUBLIC_FEED,
      stadiums: MOCK_STADIUMS,
      stats: {
        teams_count: 56,
        matches_played: 148,
        players_count: 890,
      },
    } as T;
  }

  // ── 4. Stadiums ──
  if (cleanPath === '/stadiums' || cleanPath === '/terrains') {
    return { data: MOCK_STADIUMS } as T;
  }
  if (cleanPath.startsWith('/stadiums/') || cleanPath.startsWith('/terrains/')) {
    const id = parseInt(cleanPath.split('/')[2], 10);
    const stadium = MOCK_STADIUMS.find((s) => s.id === id) ?? MOCK_STADIUMS[0];
    return { data: stadium } as T;
  }

  // ── 5a. Tournament news: /tournaments/{id}/news and /tournaments/{id}/news/{newsId} ──
  const newsParts = cleanPath.split('/').filter(Boolean);
  const tournamentIdx = newsParts.indexOf('tournaments');
  if (tournamentIdx >= 0 && newsParts[tournamentIdx + 2] === 'news') {
    const newsList = MOCK_TOURNAMENT_NEWS[Number(newsParts[tournamentIdx + 1])] ?? [];
    const newsId = newsParts[tournamentIdx + 3];
    if (newsId === undefined) {
      return { data: newsList } as T;
    }
    const item = newsList.find((n) => String(n.id) === newsId) ?? newsList[0];
    return { data: item } as T;
  }

  // ── 5. Tournaments ──
  if (cleanPath.endsWith('/registrations')) {
    return { data: [] } as T;
  }

  if (cleanPath === '/tournaments' || cleanPath === '/v1/tournaments' || cleanPath === '/committee/tournaments') {
    return { data: MOCK_TOURNAMENTS, meta: { total: MOCK_TOURNAMENTS.length } } as T;
  }
  if (cleanPath.includes('/tournaments/') && cleanPath.endsWith('/standings')) {
    return { data: MOCK_TOURNAMENTS[0].groups } as T;
  }
  if (cleanPath.includes('/tournaments/') && cleanPath.endsWith('/fixtures')) {
    return {
      data: [
        {
          id: 1,
          round_label: 'الجولة الأولى',
          home_team: MOCK_REGISTERED_TEAMS[0],
          away_team: MOCK_REGISTERED_TEAMS[1],
          match: { home_score: 3, away_score: 2, status: 'finished' },
          scheduled_at: '2026-11-12T20:00:00Z',
          stadium: MOCK_STADIUMS[0],
          group: { name: 'المجموعة A' },
        },
        {
          id: 2,
          round_label: 'الجولة الأولى',
          home_team: MOCK_REGISTERED_TEAMS[2],
          away_team: MOCK_REGISTERED_TEAMS[3],
          match: { home_score: 1, away_score: 1, status: 'finished' },
          scheduled_at: '2026-11-13T20:00:00Z',
          stadium: MOCK_STADIUMS[1],
          group: { name: 'المجموعة B' },
        },
      ],
    } as T;
  }
  if (cleanPath.includes('/tournaments/') && cleanPath.endsWith('/teams')) {
    return { data: MOCK_REGISTERED_TEAMS } as T;
  }
  if (cleanPath.includes('/tournaments/') && cleanPath.endsWith('/draw')) {
    return {
      data: [
        { group_id: 1, name: 'A' },
        { group_id: 2, name: 'B' },
      ],
    } as T;
  }
  if (cleanPath.startsWith('/tournaments/') || cleanPath.startsWith('/v1/tournaments/') || cleanPath.startsWith('/committee/tournaments/')) {
    const id = parseInt(cleanPath.split('/').find((p) => /^\d+$/.test(p)) ?? '', 10);
    const tournament = MOCK_TOURNAMENTS.find((t) => t.id === id) ?? MOCK_TOURNAMENTS[0];
    return { data: tournament } as T;
  }

  // ── 6. Manager Team & Squad ──
  if (cleanPath === '/manager/team' || cleanPath === '/team') {
    return { data: mockUser?.team ?? MOCK_REGISTERED_TEAMS[0] } as T;
  }
  if (cleanPath === '/manager/team/members' || cleanPath === '/team/members') {
    return { data: MOCK_PLAYERS } as T;
  }
  if (cleanPath.startsWith('/manager/team/player/') || cleanPath.startsWith('/team/player/')) {
    const id = parseInt(cleanPath.split('/').pop() || '1', 10);
    const player = MOCK_PLAYERS.find((p) => p.id === id) ?? MOCK_PLAYERS[0];
    return { data: player } as T;
  }

  // ── 7. Manager Matches & Challenges ──
  if (cleanPath === '/manager/my-match-requests' || cleanPath === '/manager/matches') {
    return { data: MOCK_MATCH_REQUESTS } as T;
  }
  if (cleanPath === '/manager/match-feed' || cleanPath === '/challenges') {
    return { data: MOCK_PUBLIC_FEED } as T;
  }
  if (cleanPath === '/manager/received-challenges') {
    return { data: MOCK_RECEIVED_CHALLENGES } as T;
  }
  if (cleanPath === '/manager/registered-teams') {
    return { data: MOCK_REGISTERED_TEAMS } as T;
  }
  if (cleanPath.startsWith('/manager/matches/') || cleanPath.startsWith('/manager/match-requests/')) {
    const id = parseInt(cleanPath.split('/').pop() || '1', 10);
    const match = MOCK_MATCH_REQUESTS.find((m) => m.id === id || m.match_id === id) ?? MOCK_MATCH_REQUESTS[0];
    return { data: match } as T;
  }
  if (cleanPath.startsWith('/matches/')) {
    const id = parseInt(cleanPath.split('/').pop() || '1', 10);
    const match = MOCK_MATCH_REQUESTS.find((m) => m.id === id) ?? MOCK_MATCH_REQUESTS[0];
    return { data: match } as T;
  }

  // ── 8. Bookings ──
  if (cleanPath === '/manager/bookings' || cleanPath.startsWith('/bookings')) {
    return { data: MOCK_BOOKINGS } as T;
  }

  // ── 9. Notifications ──
  if (cleanPath === '/notifications/unread-count') {
    return { count: 3 } as T;
  }
  if (cleanPath.startsWith('/notifications')) {
    return { data: MOCK_NOTIFICATIONS } as T;
  }

  // ── 10. Admin Approvals & Users ──
  if (cleanPath.startsWith('/admin/approvals')) {
    return {
      data: [
        {
          id: 1,
          type: 'manager',
          name: 'رشيد الإدريسي',
          phone: '+212662345678',
          team_name: 'نهضة البرنوصي',
          city: 'الدار البيضاء',
          status: 'pending',
          created_at: '2026-11-10T12:00:00Z',
        },
      ],
    } as T;
  }
  if (cleanPath.startsWith('/admin/')) {
    return { data: MOCK_REGISTERED_TEAMS } as T;
  }

  // ── 10b. Pitch owner: one field and one booking (owner persona only) ──
  if (persona === 'terrain_owner' && cleanPath.startsWith('/owner/')) {
    const field = {
      id: 1,
      name: 'ملعب المنصوري',
      city: 'الدار البيضاء',
      address: 'شارع الحسن الثاني',
      capacity: 14,
      type: 'synthetic',
      player_format: '7x7',
      price_per_hour: 300,
      price_per_team: 300,
      is_open: true,
      is_available: true,
      is_covered: false,
      has_lighting: true,
      has_benches: true,
      has_vestiaires: true,
      supports_tournaments: false,
      images: [],
      schedules: [],
      facilities: [],
    };
    const booking = {
      id: 1,
      booking_date: '2026-12-03',
      start_time: '18:00',
      end_time: '19:00',
      price: 300,
      total: 300,
      status: 'pending',
      booking_type: 'training',
      flow_type: 'single',
      reservation_type: 'single',
      manager: { id: 101, name: 'يوسف البناني', phone: '+212661234567' },
      team: { id: 1, name: 'نجوم الحي' },
      terrain: { id: 1, name: field.name },
      is_guest: false,
    };
    if (cleanPath === '/owner/terrains') {
      return { terrains: [field] } as T;
    }
    if (cleanPath.startsWith('/owner/terrains/') && cleanPath.endsWith('/calendar')) {
      return {
        terrain: { id: 1, name: field.name, type: field.type, player_format: field.player_format, price_per_team: 300, is_open: true },
        week: { start: '2026-11-30', end: '2026-12-06' },
        stats: { total_bookings: 1, active_subscriptions: 0, empty_slots: 1 },
        days: [
          {
            date: '2026-12-03',
            day_name: 'الخميس',
            is_open: true,
            slots: [
              { start: '18:00', end: '19:00', status: 'booked', booking: { ...booking } },
              { start: '19:00', end: '20:00', status: 'available', booking: null },
            ],
          },
        ],
        pending_bookings: [booking],
      } as T;
    }
    if (cleanPath.startsWith('/owner/terrains/') && cleanPath.endsWith('/slot-closures')) {
      return { closures: [] } as T;
    }
    if (cleanPath.startsWith('/owner/terrains/')) {
      return { terrain: field } as T;
    }
  }

  // ── 11. Generic Mutations (POST, PUT, PATCH, DELETE) ──
  if (method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE') {
    return {
      success: true,
      message: 'تمت العملية بنجاح في وضع المعاينة',
      data: options.json ?? {},
    } as T;
  }

  // Fallback empty object
  return { data: {} } as T;
}
