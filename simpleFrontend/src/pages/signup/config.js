import api from '../../api/client'

// Each role asks only for what that role needs. `steps` are shown one at a time.
// `submit` is the existing backend endpoint for the role; it returns the new user id used as the request number.

export const POSITIONS = [
  { value: 'goalkeeper', label: 'حارس مرمى' },
  { value: 'defender', label: 'مدافع' },
  { value: 'midfielder', label: 'وسط ميدان' },
  { value: 'forward', label: 'مهاجم' },
]

export const TEAM_CATEGORIES = [
  { value: 'adult', label: 'كبار' },
  { value: 'teenager', label: 'شباب' },
  { value: 'children', label: 'أطفال' },
]

const account = {
  id: 'account',
  title: 'حسابك',
  fields: [
    { name: 'name', label: 'الاسم الكامل', required: true },
    { name: 'phone', label: 'رقم الهاتف', required: true, type: 'tel', placeholder: '06xxxxxxxx', kind: 'phone' },
    { name: 'password', label: 'كلمة المرور (8 أحرف على الأقل)', required: true, type: 'password', kind: 'password' },
  ],
}

export const ROLE_CONFIG = {
  player: {
    label: 'لاعب',
    intro: 'ابحث عن مباراة أو فريق، وتابع البطولات القريبة منك.',
    steps: [
      account,
      {
        id: 'profile',
        title: 'ملفك كلاعب',
        fields: [
          { name: 'city', label: 'المدينة', required: true },
          { name: 'position', label: 'مركزك', required: true, kind: 'select', options: POSITIONS },
        ],
      },
    ],
    submit: async (v) => {
      const { data } = await api.post('/register-player', {
        name: v.name.trim(),
        phone: v.phone.trim(),
        password: v.password,
        is_whatsapp: true,
        city: v.city.trim(),
        position: v.position,
      })
      return data?.user?.id
    },
  },

  manager: {
    label: 'مسيّر فريق',
    intro: 'أضف فريقك، أرسل تحديات المباريات، وتابع ترتيبك.',
    steps: [
      account,
      {
        id: 'team',
        title: 'فريقك',
        fields: [
          { name: 'team_name', label: 'اسم الفريق', required: true },
          { name: 'team_category', label: 'فئة الفريق', required: true, kind: 'select', options: TEAM_CATEGORIES },
          { name: 'member_count', label: 'عدد اللاعبين', required: true, kind: 'number', min: 1 },
        ],
      },
    ],
    submit: async (v) => {
      const { data } = await api.post('/register', {
        name: v.name.trim(),
        phone: v.phone.trim(),
        password: v.password,
        is_whatsapp: true,
        team_name: v.team_name.trim(),
        team_category: v.team_category,
        member_count: Number(v.member_count),
      })
      return data?.user?.id
    },
  },

  owner: {
    label: 'صاحب ملعب',
    intro: 'اعرض ملعبك، واستقبل الحجوزات، وأدر المواعيد في مكان واحد.',
    steps: [
      account,
      {
        id: 'stadium',
        title: 'ملعبك',
        fields: [
          { name: 'stadium_name', label: 'اسم الملعب', required: true },
          { name: 'city', label: 'المدينة', required: true },
          { name: 'address', label: 'العنوان', required: true },
          { name: 'price_per_hour', label: 'سعر الساعة (درهم)', required: true, kind: 'number', min: 0 },
        ],
      },
    ],
    submit: async (v, { images = [] } = {}) => {
      const account = await api.post('/register-terrain-owner', {
        name: v.name.trim(),
        phone: v.phone.trim(),
        password: v.password,
        is_whatsapp: true,
      })
      const userId = account.data?.user?.id
      await api.post('/register-terrain-details', {
        user_id: userId,
        name: v.stadium_name.trim(),
        city: v.city.trim(),
        address: v.address.trim(),
        price_per_hour: Number(v.price_per_hour),
        images,
      })
      return userId
    },
  },

  committee: {
    label: 'لجنة بطولة',
    intro: 'أنشئ بطولتك، أدر التسجيل والفرق، وانشر المواعيد والنتائج.',
    steps: [
      {
        ...account,
        fields: [
          { name: 'name', label: 'اسم اللجنة أو الجمعية', required: true },
          ...account.fields.slice(1),
        ],
      },
    ],
    submit: async (v) => {
      const { data } = await api.post('/register-committee', {
        name: v.name.trim(),
        phone: v.phone.trim(),
        password: v.password,
        is_whatsapp: true,
      })
      return data?.user?.id
    },
  },
}

export const ROLE_KEYS = Object.keys(ROLE_CONFIG)

// Client checks mirror the server rules, so a visitor fixes mistakes before submitting.
export function validateStep(step, values) {
  const errors = {}
  for (const f of step.fields) {
    const raw = values[f.name]
    const val = raw == null ? '' : String(raw).trim()
    if (f.required && !val) {
      errors[f.name] = 'هذا الحقل مطلوب'
      continue
    }
    if (!val) continue
    if (f.kind === 'phone' && !/^(0|\+?212)[5-7]\d{8}$/.test(val.replace(/\s/g, ''))) {
      errors[f.name] = 'أدخل رقم هاتف مغربياً صحيحاً'
    }
    if (f.kind === 'password' && val.length < 8) {
      errors[f.name] = 'كلمة المرور يجب أن تكون 8 أحرف على الأقل'
    }
    if (f.kind === 'number' && (Number.isNaN(Number(val)) || Number(val) < (f.min ?? 0))) {
      errors[f.name] = 'أدخل رقماً صحيحاً'
    }
  }
  return errors
}
