// Committee (لجان البطولات) packages shown on the pricing page.
// Prices and the list of features come from the database (admin plans page):
// only the features enabled on a plan appear on its card.
// `slug` must match a plan's slug. Edit the wording below.
export const COMMITTEE_TIERS = [
  {
    slug: 'bronze',
    name: 'البداية',
    tagline: 'جرّب تنظيم بطولتك الأولى',
    pitch: 'بطولة مجانية كاملة، بلا التزام.',
  },
  {
    slug: 'gold',
    name: 'الاحتراف',
    tagline: 'تنظيم كامل مع تواصل مباشر مع الفرق',
    pitch: 'الأكثر طلباً: المندوب والواتساب والبوسترات في بطولة واحدة.',
    highlight: 'الأكثر طلباً',
  },
  {
    slug: 'platinum',
    name: 'المؤسسات',
    tagline: 'للأندية والجمعيات والمدن الرياضية',
    pitch: 'عدة بطولات في نفس الموسم، بتقارير وأرشفة كاملة.',
  },
]

// Features a committee card can show: only those granted to committees, shared or platform-wide.
export const COMMITTEE_FEATURE_SCOPES = ['committee', 'shared', 'platform']

export const COMMITTEE_PLANS_TITLE = 'خطط تنظيم البطولات'
export const COMMITTEE_PLANS_SUBTITLE =
  'ادفع لكل بطولة تنظمها. اختر الخطة التي تناسب حجمها، وكل خطة تشمل المنصة وروابط المتابعة.'
