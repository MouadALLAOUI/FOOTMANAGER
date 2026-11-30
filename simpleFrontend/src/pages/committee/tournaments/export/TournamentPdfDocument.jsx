import { Document, Page, View, Text, Image, StyleSheet, Font } from '@react-pdf/renderer'
import w400 from '../../../../fonts/static/Tajawal-Regular.ttf'
import w600 from '../../../../fonts/static/Tajawal-Bold.ttf'
import w700 from '../../../../fonts/static/Tajawal-Bold.ttf'
import w800 from '../../../../fonts/static/Tajawal-ExtraBold.ttf'

// Font family used by every style in this report. Tajawal (OFL, static files) renders Arabic correctly in react-pdf.
const FONT = 'Tajawal'

Font.register({
  family: FONT,
  fonts: [
    { src: w400, fontWeight: 400 },
    { src: w600, fontWeight: 600 },
    { src: w700, fontWeight: 700 },
    { src: w800, fontWeight: 800 },
  ],
})

const C = {
  brand: '#047857',
  brandSoft: '#ecfdf5',
  brandLine: '#a7f3d0',
  ink: '#0f172a',
  text: '#1f2937',
  muted: '#64748b',
  line: '#e2e8f0',
  zebra: '#f8fafc',
  head: '#0f172a',
  gold: '#b45309',
  goldSoft: '#fef3c7',
  silverSoft: '#f1f5f9',
  red: '#be123c',
  green: '#047857',
}

const PAGE_PADDING_X = 32
const CONTENT_W = 595.28 - PAGE_PADDING_X * 2 // usable width of an A4 page with our margins

const styles = StyleSheet.create({
  page: {
    paddingTop: 40,
    paddingBottom: 60,
    paddingHorizontal: PAGE_PADDING_X,
    fontFamily: FONT,
    fontSize: 9,
    color: C.text,
    backgroundColor: '#ffffff',
  },

  // Fixed footer on every page
  footer: {
    position: 'absolute',
    bottom: 24,
    left: PAGE_PADDING_X,
    right: PAGE_PADDING_X,
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: C.line,
    paddingTop: 7,
  },
  footerText: { fontSize: 7.5, color: C.muted },
  footerBrand: { fontSize: 7.5, fontWeight: 700, color: C.brand },

  // Cover
  coverBand: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingBottom: 16,
    marginBottom: 16,
    borderBottomWidth: 2,
    borderBottomColor: C.brand,
  },
  coverLogo: {
    width: 64,
    height: 64,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.line,
    marginLeft: 14,
  },
  coverLogoFallback: {
    width: 64,
    height: 64,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.zebra,
    marginLeft: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverTitleBox: {
    width: CONTENT_W - 78,
  },
  brandPill: {
    alignSelf: 'flex-end',
    backgroundColor: C.brandSoft,
    borderWidth: 1,
    borderColor: C.brandLine,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginBottom: 6,
  },
  brandPillText: { fontSize: 8, fontWeight: 800, color: C.brand },
  tournamentTitle: { fontSize: 20, fontWeight: 800, color: C.ink, textAlign: 'right' },
  metaLine: { fontSize: 9, color: C.muted, textAlign: 'right', marginTop: 3 },

  statusBox: {
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 7,
    paddingHorizontal: 12,
    marginBottom: 14,
    alignItems: 'center',
  },
  statusBoxDone: { backgroundColor: C.brandSoft, borderColor: C.brandLine },
  statusBoxLive: { backgroundColor: C.goldSoft, borderColor: '#fde68a' },
  statusText: { fontSize: 10, fontWeight: 800, color: C.ink },

  statRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  statCard: {
    width: (CONTENT_W - 24) / 4,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.zebra,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  statNumber: { fontSize: 17, fontWeight: 800, color: C.ink },
  statLabel: { fontSize: 7.5, fontWeight: 600, color: C.muted, marginTop: 2, textAlign: 'center' },

  honorRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  honorCard: {
    width: (CONTENT_W - 12) / 2,
    borderRadius: 12,
    borderWidth: 1.5,
    padding: 12,
    alignItems: 'center',
  },
  honorCardChampion: { backgroundColor: C.goldSoft, borderColor: '#fde68a' },
  honorCardRunner: { backgroundColor: C.silverSoft, borderColor: '#cbd5e1' },
  honorLabel: { fontSize: 8.5, fontWeight: 800, color: C.muted, marginBottom: 4 },
  honorLabelGold: { fontSize: 8.5, fontWeight: 800, color: C.gold, marginBottom: 4 },
  honorName: { fontSize: 13, fontWeight: 800, color: C.ink, textAlign: 'center' },

  // Section heading
  sectionTitle: {
    fontSize: 13,
    fontWeight: 800,
    color: C.ink,
    textAlign: 'right',
    width: CONTENT_W,
  },
  sectionMeta: {
    fontSize: 8,
    color: C.muted,
    textAlign: 'right',
    width: CONTENT_W,
    marginTop: 2,
  },
  sectionRule: {
    borderBottomWidth: 1.5,
    borderBottomColor: C.brand,
    width: CONTENT_W,
    marginTop: 5,
    marginBottom: 10,
  },
  subTitle: {
    fontSize: 10,
    fontWeight: 800,
    color: C.brand,
    textAlign: 'right',
    width: CONTENT_W,
    marginTop: 10,
    marginBottom: 5,
  },
  block: { marginBottom: 14 },

  // Tables (RTL: first column is on the right; rows use row-reverse)
  table: {
    width: CONTENT_W,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 6,
  },
  thRow: {
    flexDirection: 'row-reverse',
    backgroundColor: C.head,
    alignItems: 'center',
    minHeight: 22,
  },
  tr: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: C.line,
    minHeight: 22,
  },
  trZebra: { backgroundColor: C.zebra },
  trTop: { backgroundColor: '#fefce8' },
  cell: {
    paddingHorizontal: 5,
    paddingVertical: 4,
    justifyContent: 'center',
  },
  thText: {
    fontSize: 8,
    fontWeight: 800,
    color: '#ffffff',
    textAlign: 'center',
  },
  tdText: {
    fontSize: 8.5,
    color: C.text,
    textAlign: 'center',
  },
  tdStrong: {
    fontSize: 8.5,
    fontWeight: 700,
    color: C.ink,
    textAlign: 'center',
  },
  tdName: {
    fontSize: 8.5,
    fontWeight: 700,
    color: C.ink,
    textAlign: 'right',
  },
  tdMuted: {
    fontSize: 8,
    color: C.muted,
    textAlign: 'right',
  },
  teamCell: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
  },
  teamLogo: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginLeft: 6,
  },
  scoreBox: {
    backgroundColor: C.head,
    borderRadius: 5,
    paddingHorizontal: 8,
    paddingVertical: 2,
    alignSelf: 'center',
  },
  scoreText: { fontSize: 9, fontWeight: 800, color: '#ffffff' },

  empty: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: C.zebra,
    fontSize: 9,
    color: C.muted,
    textAlign: 'center',
    width: CONTENT_W,
  },
  note: {
    fontSize: 7.5,
    color: C.muted,
    textAlign: 'right',
    width: CONTENT_W,
    marginTop: 6,
  },

  // Signatures
  sigRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    marginTop: 30,
  },
  sigBox: {
    width: (CONTENT_W - 20) / 2,
    alignItems: 'center',
  },
  sigTitle: { fontSize: 10, fontWeight: 800, color: C.ink, marginBottom: 46 },
  sigLine: {
    width: '80%',
    borderTopWidth: 1,
    borderTopColor: C.ink,
    paddingTop: 4,
    alignItems: 'center',
  },
  sigHint: { fontSize: 7.5, color: C.muted },
})

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

const EVENT_LABELS = {
  goal: 'هدف',
  penalty_goal: 'هدف (ركلة جزاء)',
  own_goal: 'هدف عكسي',
  missed_penalty: 'ركلة جزاء ضائعة',
  yellow_card: 'بطاقة صفراء',
  second_yellow: 'إنذار ثانٍ',
  red_card: 'بطاقة حمراء',
}
const SCORING_OR_CARD = new Set(Object.keys(EVENT_LABELS))

const STATUS_LABELS = {
  finished: 'منتهية',
  scheduled: 'مجدولة',
  live: 'جارية',
  postponed: 'مؤجلة',
  cancelled: 'ملغاة',
}

// Numeric dd/mm/yyyy (and optional HH:mm). Digits keep their order inside right-to-left text.
function fmtDate(value, withTime = false) {
  if (!value) return '—'
  const d = new Date(String(value).replace(' ', 'T'))
  if (isNaN(d.getTime())) return '—'
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const base = `${dd}/${mm}/${d.getFullYear()}`
  if (!withTime) return base
  const hh = String(d.getHours()).padStart(2, '0')
  const min = String(d.getMinutes()).padStart(2, '0')
  return `${base} ${hh}:${min}`
}

function img(images, url) {
  return url && images?.has(url) ? url : null
}

function teamName(t) {
  return t?.name || t?.team?.name || '—'
}

// Knockout tie label; an empty slot shows as waiting for a winner.
function matchupLabel(f) {
  if (f.bye_team && !f.home_team && !f.away_team) return `${f.bye_team.name} (تأهل مباشر)`
  return `${f.home_team?.name || 'بانتظار الفائز'} ضد ${f.away_team?.name || 'بانتظار الفائز'}`
}

function teamLogo(images, t) {
  return img(images, t?.logo_url || t?.team?.logo_url)
}

function sgnDiff(n) {
  const v = Number(n ?? 0)
  return v > 0 ? `+${v}` : `${v}`
}

// Generic table: columns = [{ label, w (pt), align?: 'right'|'center', render?(row, idx) }]
function Table({ columns, rows, rowKey, rowStyle, empty }) {
  if (!rows || rows.length === 0) {
    return <Text style={styles.empty}>{empty || 'لا توجد بيانات متاحة'}</Text>
  }
  return (
    <View style={styles.table}>
      <View style={styles.thRow} fixed>
        {columns.map((col) => (
          <View key={col.label} style={[styles.cell, { width: col.w }]}>
            <Text style={styles.thText}>{col.label}</Text>
          </View>
        ))}
      </View>
      {rows.map((row, idx) => (
        <View key={rowKey ? rowKey(row, idx) : idx} style={[styles.tr, idx % 2 === 1 ? styles.trZebra : {}, rowStyle?.(row, idx) || {}]} wrap={false}>
          {columns.map((col) => (
            <View key={col.label} style={[styles.cell, { width: col.w }]}>
              {col.render ? col.render(row, idx) : <Text style={styles.tdText}>{String(row[col.key] ?? '—')}</Text>}
            </View>
          ))}
        </View>
      ))}
    </View>
  )
}

function TeamCell({ images, team, bold }) {
  const logo = teamLogo(images, team)
  return (
    <View style={styles.teamCell}>
      {logo ? <Image src={logo} style={styles.teamLogo} /> : null}
      <Text style={bold ? styles.tdName : styles.tdMuted}>{teamName(team)}</Text>
    </View>
  )
}

function SectionHead({ title, meta }) {
  return (
    <View wrap={false}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {meta ? <Text style={styles.sectionMeta}>{meta}</Text> : null}
      <View style={styles.sectionRule} />
    </View>
  )
}

function Footer({ tournamentName, brand, generated }) {
  return (
    <View style={styles.footer} fixed>
      <Text style={styles.footerBrand}>{brand}</Text>
      <Text style={styles.footerText}>{tournamentName} — تاريخ الاستخراج: {generated}</Text>
      <Text style={styles.footerText} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
    </View>
  )
}

// ---------------------------------------------------------------------------
// document
// ---------------------------------------------------------------------------

export default function TournamentPdfDocument({ data, images, appName }) {
  const {
    tournament,
    teams = [],
    fixtures = [],
    standings,
    statistics = {},
    sponsors = [],
    partners = [],
    bracket = [],
    squads = [],
  } = data || {}
  if (!tournament) return null

  const isCompleted = tournament.status === 'completed'
  const brand = appName || 'أجي نقصرو'
  const logo = img(images, tournament.logo_url)
  const generated = fmtDate(new Date().toISOString(), true)
  const docTitle = isCompleted ? 'التقرير الختامي الرسمي' : 'تقرير البطولة (مرحلي)'

  const summary = statistics?.summary || {}
  const standingRows = standings?.groups?.[0]?.rows || []
  // Every group (or the single league table) gets its own standings table, so nothing is cut off.
  const standingGroups = (standings?.groups || []).filter((g) => (g.rows || []).length > 0)
  const standingTable = (rows) => (
    <Table
      columns={[
        { label: 'المركز', w: 30, render: (_, i) => <Text style={styles.tdStrong}>{String(i + 1)}</Text> },
        { label: 'الفريق', w: 147, render: (r) => <TeamCell images={images} team={r.team} bold /> },
        { label: 'لعب', w: 44, key: 'played' },
        { label: 'فاز', w: 44, key: 'wins' },
        { label: 'تعادل', w: 44, key: 'draws' },
        { label: 'خسر', w: 44, key: 'losses' },
        { label: 'له', w: 44, key: 'goals_for' },
        { label: 'عليه', w: 44, key: 'goals_against' },
        { label: 'الفارق', w: 44, render: (r) => <Text style={[styles.tdStrong, { color: Number(r.goal_difference ?? 0) >= 0 ? C.green : C.red }]}>{sgnDiff(r.goal_difference)}</Text> },
        { label: 'النقاط', w: 46, render: (r) => <Text style={[styles.tdStrong, { color: C.brand, fontSize: 9.5 }]}>{String(r.points ?? 0)}</Text> },
      ].map((c) => (c.key && !c.render ? { ...c, render: (r) => <Text style={styles.tdText}>{String(r[c.key] ?? 0)}</Text> } : c))}
      rows={rows}
      rowKey={(r, i) => r.team_id ?? i}
      rowStyle={(r, i) => (i === 0 ? styles.trTop : {})}
      empty="لا تتوفر بيانات ترتيب بعد"
    />
  )
  const records = statistics?.records || {}

  const finished = fixtures.filter((f) => f.match?.status === 'finished')
  const totalGoals = summary.total_goals ?? finished.reduce((s, f) => s + Number(f.match?.home_score ?? 0) + Number(f.match?.away_score ?? 0), 0)
  const avgGoals = summary.average_goals_per_match ?? (finished.length ? Number((totalGoals / finished.length).toFixed(2)) : 0)

  const champion = isCompleted ? (tournament.winner_team || statistics?.champion || standingRows[0]?.team || null) : null
  const runnerUp = isCompleted ? (tournament.runner_up_team || standingRows[1]?.team || null) : null

  const matchdays = [...new Set(fixtures.map((f) => f.matchday).filter((m) => m != null))].sort((a, b) => a - b)
  const fixturesByDay = matchdays.length
    ? matchdays.map((m) => ({ key: `md-${m}`, title: `الجولة ${m}`, items: fixtures.filter((f) => f.matchday === m) }))
    : [{ key: 'all', title: 'كل المباريات', items: fixtures }]

  // Matches that have goal / card events recorded
  const eventMatches = fixtures.filter((f) => (f.match?.events || []).some((e) => SCORING_OR_CARD.has(e.type)))

  const scorers = statistics?.top_scorers || []
  const assists = statistics?.top_assists || []
  const yellow = statistics?.yellow_cards || []
  const red = statistics?.red_cards || []
  const own = statistics?.own_goals || []

  const bestAttack = statistics?.best_attack
  const bestDefense = statistics?.best_defense
  const bestGk = statistics?.best_goalkeeper

  const coverFacts = [
    ['الطبعة', tournament.edition],
    ['الفئة', tournament.category],
    ['المكان', tournament.location],
    ['تاريخ البداية', fmtDate(tournament.start_date)],
    ['تاريخ النهاية', fmtDate(tournament.end_date)],
    ['عدد الفرق', String(teams.length)],
  ].filter(([, v]) => v && v !== '—')

  const keyRecords = [
    ['هداف البطولة', scorers[0] ? `${scorers[0].name} (${scorers[0].count} أهداف)` : 'لم يُحسم بعد'],
    ['أقوى خط هجوم', bestAttack ? `${teamName(bestAttack)} (${bestAttack.goals ?? 0} هدف)` : 'لم يُحسم بعد'],
    ['أقوى خط دفاع', bestDefense ? `${teamName(bestDefense)} (${bestDefense.goals_against ?? 0} هدف في المرمى)` : 'لم يُحسم بعد'],
    ['أفضل حارس مرمى', bestGk?.name || bestGk?.player?.name || 'لم يُحسم بعد'],
    ['أكبر نتيجة فوز', records.biggest_win
      ? `${teamName(records.biggest_win.home_team)} ${records.biggest_win.home_score} - ${records.biggest_win.away_score} ${teamName(records.biggest_win.away_team)}`
      : 'لا توجد بيانات'],
    ['أكثر الأهداف في مباراة', records.most_goals_in_match
      ? `${teamName(records.most_goals_in_match.home_team)} ${records.most_goals_in_match.home_score} - ${records.most_goals_in_match.away_score} ${teamName(records.most_goals_in_match.away_team)}`
      : 'لا توجد بيانات'],
    ['أكثر الفرق شباكاً نظيفة', records.most_clean_sheets?.name ? `${records.most_clean_sheets.name} (${records.most_clean_sheets.count ?? 0})` : 'لا توجد بيانات'],
  ]

  return (
    <Document title={`${tournament.name} — ${docTitle}`} author={brand} subject="تقرير بطولة">
      {/* ============================ 1. COVER ============================ */}
      <Page size="A4" style={styles.page}>
        <View style={styles.coverBand}>
          {logo ? (
            <Image src={logo} style={styles.coverLogo} />
          ) : (
            <View style={styles.coverLogoFallback}>
              <Text style={{ fontSize: 22, fontWeight: 800, color: C.brand }}>{(tournament.name || 'T').charAt(0)}</Text>
            </View>
          )}
          <View style={styles.coverTitleBox}>
            <View style={styles.brandPill}>
              <Text style={styles.brandPillText}>{brand}</Text>
            </View>
            <Text style={styles.tournamentTitle}>{tournament.name}</Text>
            <Text style={styles.metaLine}>{docTitle}</Text>
          </View>
        </View>

        <View style={[styles.statusBox, isCompleted ? styles.statusBoxDone : styles.statusBoxLive]}>
          <Text style={styles.statusText}>
            {isCompleted ? 'البطولة مكتملة رسمياً' : 'البطولة لا تزال جارية — الأرقام مرحلية'}
          </Text>
        </View>

        <View style={styles.statRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{teams.length}</Text>
            <Text style={styles.statLabel}>فريقاً مشاركاً</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{finished.length}</Text>
            <Text style={styles.statLabel}>مباراة منتهية</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{totalGoals}</Text>
            <Text style={styles.statLabel}>إجمالي الأهداف</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{avgGoals}</Text>
            <Text style={styles.statLabel}>متوسط الأهداف للمباراة</Text>
          </View>
        </View>

        {isCompleted && champion && (
          <View style={styles.honorRow}>
            <View style={[styles.honorCard, styles.honorCardChampion]}>
              <Text style={styles.honorLabelGold}>بطل البطولة</Text>
              <Text style={styles.honorName}>{teamName(champion)}</Text>
            </View>
            <View style={[styles.honorCard, styles.honorCardRunner]}>
              <Text style={styles.honorLabel}>وصيف البطولة</Text>
              <Text style={styles.honorName}>{teamName(runnerUp)}</Text>
            </View>
          </View>
        )}

        <SectionHead title="معلومات البطولة" />
        <Table
          columns={[
            { label: 'البيان', w: 180, render: (r) => <Text style={styles.tdName}>{r[0]}</Text> },
            { label: 'القيمة', w: CONTENT_W - 180, render: (r) => <Text style={styles.tdText}>{r[1]}</Text> },
          ]}
          rows={coverFacts}
          rowKey={(r) => r[0]}
          empty="لا توجد معلومات إضافية"
        />

        <Footer tournamentName={tournament.name} brand={brand} generated={generated} />
      </Page>

      {/* ============================ 2. RECORDS + TEAMS ============================ */}
      <Page size="A4" style={styles.page}>
        <SectionHead title="أبرز الأرقام والسجلات" meta="أرقام معتمدة من سجل المباريات المنتهية" />
        <Table
          columns={[
            { label: 'السجل', w: 180, render: (r) => <Text style={styles.tdName}>{r[0]}</Text> },
            { label: 'التفاصيل', w: CONTENT_W - 180, render: (r) => <Text style={styles.tdText}>{r[1]}</Text> },
          ]}
          rows={keyRecords}
          rowKey={(r) => r[0]}
        />

        <View style={{ height: 18 }} />
        <SectionHead title="الفرق المشاركة" meta={`${teams.length} فريقاً`} />
        <Table
          columns={[
            { label: '#', w: 28, render: (_, i) => <Text style={styles.tdStrong}>{String(i + 1)}</Text> },
            { label: 'الفريق', w: 165, render: (t) => <TeamCell images={images} team={t.team || t} bold /> },
            { label: 'المدينة', w: 78, render: (t) => <Text style={styles.tdText}>{t.team?.city || '—'}</Text> },
            { label: 'الفئة', w: 66, render: (t) => <Text style={styles.tdText}>{t.team?.category || '—'}</Text> },
            { label: 'اللاعبون', w: 56, render: (t) => <Text style={styles.tdText}>{String(t.team?.players_count ?? '—')}</Text> },
            { label: 'المسير', w: 138, render: (t) => <Text style={styles.tdMuted}>{t.team?.manager_name || '—'}</Text> },
          ]}
          rows={teams}
          rowKey={(t, i) => t.id ?? i}
          empty="لا توجد فرق مسجلة"
        />

        {sponsors.length > 0 && (
          <>
            <View style={{ height: 18 }} />
            <SectionHead title="الرعاة" meta={`${sponsors.length} راعياً`} />
            <Table
              columns={[
                { label: '#', w: 28, render: (_, i) => <Text style={styles.tdStrong}>{String(i + 1)}</Text> },
                { label: 'الراعي', w: 260, render: (s) => <Text style={styles.tdName}>{s.name || s.title || '—'}</Text> },
                { label: 'المستوى', w: CONTENT_W - 288, render: (s) => <Text style={styles.tdText}>{s.level || s.tier || '—'}</Text> },
              ]}
              rows={sponsors}
              rowKey={(s, i) => s.id ?? i}
            />
          </>
        )}

        <Footer tournamentName={tournament.name} brand={brand} generated={generated} />
      </Page>

      {/* ============================ 3. STANDINGS ============================ */}
      <Page size="A4" style={styles.page}>
        <SectionHead
          title={isCompleted ? 'جدول الترتيب النهائي' : 'جدول الترتيب الحالي'}
          meta={standingGroups.length > 1 ? `${standingGroups.length} مجموعات` : `${standingRows.length} فريقاً`}
        />
        {standingGroups.length === 0 ? (
          <Text style={styles.empty}>لا تتوفر بيانات ترتيب بعد</Text>
        ) : (
          standingGroups.map((g, gi) => (
            <View key={g.id ?? gi} style={styles.block}>
              {standingGroups.length > 1 ? <Text style={styles.subTitle}>{g.name || `المجموعة ${gi + 1}`}</Text> : null}
              {standingTable(g.rows)}
            </View>
          ))
        )}
        <Text style={styles.note}>
          الترتيب يُحسب حسب مجموع النقاط، ثم فارق الأهداف، ثم الأهداف المسجلة، وفق لائحة البطولة.
        </Text>

        <Footer tournamentName={tournament.name} brand={brand} generated={generated} />
      </Page>

      {/* ============================ 4. FIXTURES ============================ */}
      <Page size="A4" style={styles.page}>
        <SectionHead title="جدول المباريات والنتائج" meta={`${fixtures.length} مباراة — ${finished.length} منتهية`} />
        {fixturesByDay.map((day) => (
          <View key={day.key} style={styles.block}>
            <Text style={styles.subTitle}>{day.title}</Text>
            <Table
              columns={[
                { label: '#', w: 26, render: (_, i) => <Text style={styles.tdMuted}>{String(i + 1)}</Text> },
                { label: 'المضيف', w: 132, render: (f) => <TeamCell images={images} team={f.home_team} bold /> },
                {
                  label: 'النتيجة',
                  w: 70,
                  render: (f) => {
                    const m = f.match
                    if (m?.status === 'finished') {
                      return (
                        <View style={styles.scoreBox}>
                          <Text style={styles.scoreText}>{`${m.home_score ?? 0} - ${m.away_score ?? 0}`}</Text>
                        </View>
                      )
                    }
                    return <Text style={styles.tdMuted}>{STATUS_LABELS[m?.status] || STATUS_LABELS[f.status] || '—'}</Text>
                  },
                },
                { label: 'الضيف', w: 132, render: (f) => <TeamCell images={images} team={f.away_team} bold /> },
                { label: 'التاريخ', w: 96, render: (f) => <Text style={styles.tdText}>{fmtDate(f.scheduled_at, true)}</Text> },
                { label: 'الملعب', w: CONTENT_W - 26 - 132 - 70 - 132 - 96, render: (f) => <Text style={styles.tdMuted}>{f.stadium?.name || '—'}</Text> },
              ]}
              rows={day.items}
              rowKey={(f, i) => f.id ?? i}
              empty="لا توجد مباريات في هذه الجولة"
            />
          </View>
        ))}

        <Footer tournamentName={tournament.name} brand={brand} generated={generated} />
      </Page>

      {/* ============================ 5. MATCH EVENTS ============================ */}
      <Page size="A4" style={styles.page}>
        <SectionHead title="تفاصيل المباريات: الأهداف والبطاقات" meta={`${eventMatches.length} مباراة مسجّلة بالأحداث`} />
        {eventMatches.length === 0 ? (
          <Text style={styles.empty}>لم تُسجَّل أحداث المباريات (الأهداف والبطاقات) بعد</Text>
        ) : (
          eventMatches.map((f) => {
            const evs = (f.match?.events || [])
              .filter((e) => SCORING_OR_CARD.has(e.type))
              .sort((a, b) => (a.minute ?? 0) - (b.minute ?? 0))
            return (
              <View key={f.id} style={styles.block} wrap={false}>
                <Text style={styles.subTitle}>
                  {`${teamName(f.home_team)} ${f.match?.home_score ?? 0} - ${f.match?.away_score ?? 0} ${teamName(f.away_team)}`}
                </Text>
                <Table
                  columns={[
                    { label: 'الدقيقة', w: 50, render: (e) => <Text style={styles.tdStrong}>{e.minute != null ? `${e.minute}'` : '—'}</Text> },
                    { label: 'الحدث', w: 120, render: (e) => <Text style={styles.tdText}>{EVENT_LABELS[e.type] || e.type}</Text> },
                    { label: 'اللاعب', w: 160, render: (e) => <Text style={styles.tdName}>{e.player?.name || '—'}</Text> },
                    { label: 'صانع اللعب', w: 110, render: (e) => <Text style={styles.tdMuted}>{e.assist_player?.name || '—'}</Text> },
                    { label: 'الفريق', w: CONTENT_W - 50 - 120 - 160 - 110, render: (e) => <Text style={styles.tdMuted}>{e.team?.name || '—'}</Text> },
                  ]}
                  rows={evs}
                  rowKey={(e, i) => e.id ?? i}
                  empty="لا توجد أحداث"
                />
              </View>
            )
          })
        )}

        <Footer tournamentName={tournament.name} brand={brand} generated={generated} />
      </Page>

      {/* ============================ 6. PLAYER STATISTICS ============================ */}
      <Page size="A4" style={styles.page}>
        <SectionHead title="إحصائيات اللاعبين" meta="هدافون، صناع أهداف، بطاقات، أهداف عكسية" />

        <Text style={styles.subTitle}>هدافو البطولة</Text>
        <Table
          columns={[
            { label: '#', w: 30, render: (_, i) => <Text style={styles.tdStrong}>{String(i + 1)}</Text> },
            { label: 'اللاعب', w: 230, render: (p) => <Text style={styles.tdName}>{p.name || '—'}</Text> },
            { label: 'الفريق', w: 191, render: (p) => <Text style={styles.tdMuted}>{p.team_name || '—'}</Text> },
            { label: 'الأهداف', w: CONTENT_W - 30 - 230 - 191, render: (p) => <Text style={[styles.tdStrong, { color: C.brand }]}>{String(p.count ?? 0)}</Text> },
          ]}
          rows={scorers}
          rowKey={(p, i) => p.player_id ?? i}
          empty="لم تُسجَّل أهداف بعد"
        />

        <Text style={styles.subTitle}>صناع الأهداف</Text>
        <Table
          columns={[
            { label: '#', w: 30, render: (_, i) => <Text style={styles.tdStrong}>{String(i + 1)}</Text> },
            { label: 'اللاعب', w: 230, render: (p) => <Text style={styles.tdName}>{p.name || '—'}</Text> },
            { label: 'الفريق', w: 191, render: (p) => <Text style={styles.tdMuted}>{p.team_name || '—'}</Text> },
            { label: 'التمريرات الحاسمة', w: CONTENT_W - 30 - 230 - 191, render: (p) => <Text style={styles.tdStrong}>{String(p.count ?? 0)}</Text> },
          ]}
          rows={assists}
          rowKey={(p, i) => p.player_id ?? i}
          empty="لا توجد بيانات"
        />

        <Text style={styles.subTitle}>البطاقات الصفراء</Text>
        <Table
          columns={[
            { label: '#', w: 30, render: (_, i) => <Text style={styles.tdStrong}>{String(i + 1)}</Text> },
            { label: 'اللاعب', w: 230, render: (p) => <Text style={styles.tdName}>{p.name || '—'}</Text> },
            { label: 'الفريق', w: 191, render: (p) => <Text style={styles.tdMuted}>{p.team_name || '—'}</Text> },
            { label: 'العدد', w: CONTENT_W - 30 - 230 - 191, render: (p) => <Text style={styles.tdStrong}>{String(p.count ?? 0)}</Text> },
          ]}
          rows={yellow}
          rowKey={(p, i) => p.player_id ?? i}
          empty="لا توجد بطاقات صفراء"
        />

        <Text style={styles.subTitle}>البطاقات الحمراء</Text>
        <Table
          columns={[
            { label: '#', w: 30, render: (_, i) => <Text style={styles.tdStrong}>{String(i + 1)}</Text> },
            { label: 'اللاعب', w: 230, render: (p) => <Text style={styles.tdName}>{p.name || '—'}</Text> },
            { label: 'الفريق', w: 191, render: (p) => <Text style={styles.tdMuted}>{p.team_name || '—'}</Text> },
            { label: 'العدد', w: CONTENT_W - 30 - 230 - 191, render: (p) => <Text style={[styles.tdStrong, { color: C.red }]}>{String(p.count ?? 0)}</Text> },
          ]}
          rows={red}
          rowKey={(p, i) => p.player_id ?? i}
          empty="لا توجد بطاقات حمراء"
        />

        {own.length > 0 && (
          <>
            <Text style={styles.subTitle}>أهداف عكسية</Text>
            <Table
              columns={[
                { label: '#', w: 30, render: (_, i) => <Text style={styles.tdStrong}>{String(i + 1)}</Text> },
                { label: 'اللاعب', w: 230, render: (p) => <Text style={styles.tdName}>{p.name || '—'}</Text> },
                { label: 'الفريق', w: 191, render: (p) => <Text style={styles.tdMuted}>{p.team_name || '—'}</Text> },
                { label: 'العدد', w: CONTENT_W - 30 - 230 - 191, render: (p) => <Text style={styles.tdStrong}>{String(p.count ?? 0)}</Text> },
              ]}
              rows={own}
              rowKey={(p, i) => p.player_id ?? i}
            />
          </>
        )}

        <Footer tournamentName={tournament.name} brand={brand} generated={generated} />
      </Page>

      {/* ============================ 6b. RULES, KNOCKOUT BRACKET, SQUADS ============================ */}
      <Page size="A4" style={styles.page}>
        {tournament.rules ? (
          <>
            <SectionHead title="قوانين البطولة" />
            <Text style={{ fontSize: 9, color: C.text, textAlign: 'right', width: CONTENT_W, lineHeight: 1.6 }}>{tournament.rules}</Text>
          </>
        ) : null}

        <SectionHead title="شجرة الإقصاء" meta={bracket.length ? `${bracket.length} جولة` : undefined} />
        {bracket.length === 0 ? (
          <Text style={styles.empty}>لا توجد مرحلة إقصاء في هذه البطولة</Text>
        ) : (
          bracket.map((round) => (
            <View key={round.round_id}>
              <Text style={styles.subTitle}>{round.name}</Text>
              <Table
                columns={[
                  { label: 'المواجهة', w: CONTENT_W - 150 - 90, render: (f) => <Text style={styles.tdName}>{matchupLabel(f)}</Text> },
                  {
                    label: 'النتيجة',
                    w: 150,
                    render: (f) => <Text style={styles.tdStrong}>{f.home_score != null && f.away_score != null ? `${f.home_score} - ${f.away_score}` : '—'}</Text>,
                  },
                  { label: 'الحالة', w: 90, render: (f) => <Text style={styles.tdMuted}>{STATUS_LABELS[f.status] || f.status || '—'}</Text> },
                ]}
                rows={round.fixtures || []}
                rowKey={(f) => f.id}
              />
            </View>
          ))
        )}

        <SectionHead title="تشكيلات الفرق" meta="اللاعبون المسجّلون في البطولة فقط" />
        {squads.filter((s) => s.players.length > 0).length === 0 ? (
          <Text style={styles.empty}>لم تُسجَّل تشكيلات بعد</Text>
        ) : (
          squads
            .filter((s) => s.players.length > 0)
            .map((s) => (
              <View key={s.team_id}>
                <Text style={styles.subTitle}>
                  {s.name || '—'} ({s.players.length} لاعباً)
                </Text>
                <Table
                  columns={[
                    { label: '#', w: 40, render: (p) => <Text style={styles.tdStrong}>{p.number != null ? String(p.number) : '—'}</Text> },
                    { label: 'اللاعب', w: CONTENT_W - 40 - 180, render: (p) => <Text style={styles.tdName}>{p.name || '—'}</Text> },
                    { label: 'المركز', w: 180, render: (p) => <Text style={styles.tdMuted}>{p.position || '—'}</Text> },
                  ]}
                  rows={s.players}
                  rowKey={(p) => p.id}
                />
              </View>
            ))
        )}

        <Footer tournamentName={tournament.name} brand={brand} generated={generated} />
      </Page>

      {/* ============================ 7. APPROVAL ============================ */}
      <Page size="A4" style={styles.page}>
        <SectionHead title="الاعتماد والتوقيع" />
        <Text style={{ fontSize: 9, color: C.text, textAlign: 'right', width: CONTENT_W }}>
          تم إعداد هذا التقرير من سجلات البطولة المعتمدة على منصة {brand} بتاريخ {generated}.
          {isCompleted
            ? ' وتُعد الأرقام والترتيب الواردة فيه نهائية بعد اعتماد لجنة البطولة.'
            : ' وتُعد الأرقام والترتيب مرحلية، ولم تُعتمد نهائياً بعد.'}
        </Text>

        <View style={styles.sigRow}>
          <View style={styles.sigBox}>
            <Text style={styles.sigTitle}>رئيس لجنة البطولة</Text>
            <View style={styles.sigLine}>
              <Text style={styles.sigHint}>الاسم والتوقيع والتاريخ</Text>
            </View>
          </View>
          <View style={styles.sigBox}>
            <Text style={styles.sigTitle}>المصادقة (المنصة / الجهة المنظمة)</Text>
            <View style={styles.sigLine}>
              <Text style={styles.sigHint}>الختم والتوقيع</Text>
            </View>
          </View>
        </View>

        <Footer tournamentName={tournament.name} brand={brand} generated={generated} />
      </Page>
    </Document>
  )
}
