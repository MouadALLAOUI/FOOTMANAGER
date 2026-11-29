// Menu content for the الجني الذكي. The first part depends on who the visitor is
// (role), the second part on the page they are on. Actions either link to a page
// (`to`) or fetch a short answer from the backend (`endpoint`).

const FAQ_TEAM = { id: 'faq-team', title: 'كيف أسجّل فريقي؟', endpoint: '/genie/faq/how-to-register-team' }
const FAQ_FIELD = { id: 'faq-field', title: 'كيف أحجز ملعباً؟', endpoint: '/genie/faq/how-to-book-field' }
const OPEN_TOURNAMENTS = { id: 'open-tournaments', title: 'البطولات المفتوحة', endpoint: '/genie/open-tournaments' }

// Who the visitor is -> greeting line and their own first actions.
export const ROLE_MENU = {
  visitor: {
    intro: 'مرحباً بك في أجي نقصرو. سجّل لتبدأ، أو تصفّح ما يهمك:',
    actions: [
      { id: 'reg-player', title: 'سجّل كلاعب', to: '/register-player' },
      { id: 'reg-manager', title: 'سجّل فريقك كمسيّر', to: '/register' },
      { id: 'reg-committee', title: 'سجّل لجنة بطولة', to: '/register' },
    ],
  },
  committee: {
    intro: 'هذه أدوات لجنتك. اختر ما تحتاجه الآن:',
    actions: [
      { id: 'committee-home', title: 'لوحة اللجنة', to: '/committee' },
      { id: 'committee-matches', title: 'جدولة المباريات', to: '/committee/matches' },
    ],
  },
  manager: {
    intro: 'مرحباً بك في لوحة المسيّر. اختر ما تحتاجه:',
    actions: [
      { id: 'mgr-home', title: 'لوحة فريقي', to: '/dashboard' },
      { id: 'mgr-matches', title: 'المباريات الودية', to: '/matches' },
    ],
  },
  player: {
    intro: 'مرحباً بك في ملفك كلاعب. اختر ما تحتاجه:',
    actions: [
      { id: 'pl-home', title: 'ملفي كلاعب', to: '/player' },
      { id: 'pl-matches', title: 'المباريات', to: '/matches' },
    ],
  },
  terrain_owner: {
    intro: 'مرحباً بك في لوحة ملعبك. اختر ما تحتاجه:',
    actions: [
      { id: 'ter-home', title: 'لوحة الملعب', to: '/terrain' },
      { id: 'ter-bookings', title: 'حجوزات الملعب', to: '/terrain' },
    ],
  },
}

const DASHBOARD_PREFIXES = ['/committee', '/dashboard', '/terrain', '/admin', '/player']
const INFO_PAGES = ['/about', '/contact', '/help', '/faq', '/terms', '/privacy']
const AUTH_PAGES = ['/login', '/register', '/register-player', '/forgot-password', '/reset-password', '/recovery']

// Page-specific actions, used after the role's actions. Matched in order; the first match wins.
const PAGE_GUIDES = [
  {
    match: (p) => p === '/',
    title: 'الصفحة الرئيسية',
    actions: [FAQ_TEAM, FAQ_FIELD, OPEN_TOURNAMENTS],
  },
  {
    match: (p) => p === '/fields',
    title: 'ملاعب القرب',
    actions: [FAQ_FIELD, { id: 'to-tournaments', title: 'تصفح البطولات', to: '/tournaments' }],
  },
  {
    match: (p) => p === '/tournaments',
    title: 'البطولات',
    actions: [OPEN_TOURNAMENTS, FAQ_TEAM],
  },
  {
    match: (p) => /^\/(tournaments|t)\/[^/]+$/.test(p),
    title: 'تفاصيل البطولة',
    actions: (p) => [
      { id: 'join-tournament', title: 'سجّل فريقي في هذه البطولة', to: `/tournaments/${p.split('/').pop()}/join` },
      FAQ_TEAM,
    ],
  },
  {
    match: (p) => /^\/(tournaments\/[^/]+\/join|j\/[^/]+|join\/[^/]+)$/.test(p),
    title: 'التسجيل في البطولة',
    actions: [FAQ_TEAM],
  },
  {
    match: (p) => p === '/matches',
    title: 'المباريات',
    actions: [{ id: 'to-fields', title: 'احجز ملعباً لمباراتك', to: '/fields' }, FAQ_TEAM],
  },
  {
    match: (p) => /^\/matches\/(details|invite)\//.test(p) || /^\/live\//.test(p) || /^\/match-entry\//.test(p),
    title: 'المباراة',
    actions: [{ id: 'to-matches', title: 'كل المباريات', to: '/matches' }],
  },
  {
    match: (p) => p === '/pricing',
    title: 'الأسعار',
    actions: [{ id: 'to-faq', title: 'أسئلة شائعة', to: '/faq' }, FAQ_TEAM],
  },
  {
    match: (p) => AUTH_PAGES.includes(p),
    title: 'الحساب',
    actions: [{ id: 'to-register-player', title: 'سجّل كلاعب', to: '/register-player' }, FAQ_TEAM],
  },
  {
    match: (p) => INFO_PAGES.includes(p),
    title: 'المعلومات',
    actions: [FAQ_FIELD, FAQ_TEAM, OPEN_TOURNAMENTS],
  },
  {
    match: (p) => DASHBOARD_PREFIXES.some((x) => p === x || p.startsWith(`${x}/`)),
    title: 'لوحة التحكم',
    actions: [],
  },
]

const DEFAULT_PAGE = { title: 'أجي نقصرو', actions: [FAQ_FIELD, FAQ_TEAM] }

function resolvePage(pathname) {
  const page = PAGE_GUIDES.find((g) => g.match(pathname)) ?? DEFAULT_PAGE
  const actions = typeof page.actions === 'function' ? page.actions(pathname) : page.actions
  return { title: page.title, actions }
}

// The menu for a visitor, in this order: a greeting, the role's actions, the page's actions,
// and the personal answers from the backend. Duplicates are removed.
export function buildGenieView(pathname, personalSuggestions = [], role = 'visitor') {
  const menu = ROLE_MENU[role] ?? ROLE_MENU.visitor
  const page = resolvePage(pathname)
  const seen = new Set()

  const actions = [...menu.actions, ...page.actions, ...personalSuggestions]
    .map((a) => ({ id: a.id, title: a.title, to: a.to, endpoint: a.endpoint }))
    .filter((a) => {
      const key = a.to || a.endpoint
      if (!key || seen.has(key)) return false
      seen.add(key)
      return true
    })

  return { intro: menu.intro, pageTitle: page.title, actions }
}
