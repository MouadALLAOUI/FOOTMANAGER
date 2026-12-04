# AJI NQSSRO — تقرير تدقيق UX/UI وخطة التطوير (تطبيق Android)

> الحالة: **تقرير وخطة فقط — لم يُعدَّل أي كود.** بانتظار موافقتك قبل التنفيذ.
> المصادر: `FOOT_MOBILE/` (التطبيق)، `simpleFrontend/` (الموقع)، `backend/routes/api.php` (الـ API)، وصور الحزمة المرجعية `AJI_NQSSRO_Claude_Reference_Pack.zip`.
>
> **وسم الأدلة:** `[مُتحقَّق]` = تم التأكد منه بقراءة الملف أو تشغيل الأمر. `[افتراض]` = استنتاج يحتاج تأكيدًا. `[توصية]` = اقتراح تصميمي.

---

## 0. ملخص تنفيذي

- التطبيق **مكتمل هيكليًا** تقريبًا: 100 ملف شاشة في `app/`، و30 شاشة في `src/screens/`، وخمسة أدوار (manager، player، terrain، committee، admin) إضافة إلى زوار `(public)`. [مُتحقَّق]
- **أهم الفجوات:**
  1. لا توجد واجهة **جمهور مباشرة** (مباشر/Live) ولا أخبار ولا معرض ولا إنجازات ولا "لاعب الأسبوع" في التطبيق، رغم أن الموقع والـ API يدعمونها. [مُتحقَّق: لا تبويب Live في `src/navigation/tabs.ts`، وكلمات news/gallery/achievement/player-of-the-week صفر نتيجة في `src/api` و`app`]
  2. تجربة الزائر تبدأ من `app/(public)/index.tsx` (890 سطرًا) وهي شاشة طويلة مكتظة، لا تشبه "الصفحة الرئيسية النظيفة" في الموقع.
  3. **مسار المعاينة `(public)/preview` غير محمي بـ `__DEV__`** في الإنتاج، رغم أن أغلب وظائف المعاينة الوهمية مُقيَّدة بـ `__DEV__`. [مُتحقَّق]
  4. لا يوجد خط عربي محمّل (`typography.ts` لا يحدد `fontFamily`)، والألوان تعتمد على خط النظام. [مُتحقَّق]
  5. نصوص عربية مكتوبة مباشرة في الشاشات بدل نظام الترجمة (مثال: `src/screens/TournamentsListScreen.tsx`، نحو 32 سطرًا بنص عربي). [مُتحقَّق بالعد، لم أراجع كل سطر]
- **الهوية البصرية الحالية صالحة وتُبقى:** لون الليمون `#A8FF24` والفحمي `#101418` (في `src/theme/colors.ts`)، وهي نفس روح الموقع. [مُتحقَّق]
- **لم أعتمد** توصية مولّد الأنظمة التصميمية في مهارة `ui-ux-pro-max` (انظر القسم 6): ألوانه حمراء وخطه Bebas Neue لا يحتوي حروفًا عربية، فيُرفض.

---

## 1. خريطة المستودع

| الجزء | المسار | الحالة / التقنية | الدليل |
|---|---|---|---|
| تطبيق Android | `FOOT_MOBILE/` | Expo `~58.0.21`، React Native `0.88.1`، React `19.3.0`، expo-router `~58.0.28`، TanStack Query، zustand، lucide-react-native | `package.json` [مُتحقَّق] |
| الإعدادات | `FOOT_MOBILE/app.json`، `eas.json` | الحزمة `com.aji.n9essro`، الاسم "AJI NQSSRO" | [مُتحقَّق] |
| البيئة | `FOOT_MOBILE/.env` | موجود، مستثنى من git (`.gitignore` سطر 34)، يحوي ثلاثة مفاتيح: `EXPO_PUBLIC_API_URL`، `EXPO_PUBLIC_APP_ENV`، `EXPO_PUBLIC_SUPPORT_CONTACT`. **ملاحظة: الملاحظة السابقة قالت إنه غير موجود، والتصحيح هنا.** القيم لم تُقرأ. | [مُتحقَّق] |
| الموقع | `simpleFrontend/` | React + Vite (JSX)، مسارات كثيرة (انظر القسم 2) | [مُتحقَّق] |
| الخلفية | `backend/` | Laravel، `routes/api.php` بحوالي 460 سطرًا من المسارات، Sanctum | [مُتحقَّق] |
| الحزمة المرجعية | `Downloads/AJI_NQSSRO_Claude_Reference_Pack.zip` | 4 صور موقع + صورة اتجاه بصري + ملف توجيهات | [مُتحقَّق] |

**مشتركات بين الموقع والتطبيق:** لا يوجد كود مشترك (التطبيق React Native، والموقع React DOM). المشترك هو **الـ API** وقواعد الأدوار، وهو ما يجب أن يبقى كما هو. [توصية]

**الاختبارات:** `package.json` لا يحوي سكربت اختبار ولا `jest`. السكربتات المتاحة: `typecheck` و`lint` فقط. [مُتحقَّق]

---

## 2. قدرات الموقع حسب الدور

> المصدر: مسارات `simpleFrontend/src` (تحديد الدور من بادئة المسار، لذا هو `[افتراض]` جزئيًا) + لقطات الشاشة الأربع.

### الزائر (عام)
- الرئيسية: بحث عن بطولة/فريق/لاعب، تحديد المدينة، حجز ملعب، تنظيم بطولة. [لقطة 01]
- **مباشر** (`/live`، `/live/:matchId`، `/live/:token`) و**الملاعب** (`/stadiums`، `/fields`) و**البطولات** (`/tournaments/:slug`). [لقطة 02، 03]
- معلومات بطولة: ترتيب، مباريات، فرق مشاركة، معرض، أخبار، إحصائيات، لوحة معلومات التسجيل. [لقطة 03]
- ملفات عامة: `/players/:id`، `/teams/:id`، `/p/:id`، `/t/:slug`، `/j/:slug`، `/join/:slug`، `/feed`، `/media`، `/rules`، `/pricing`، `/plans`، `/faq`، `/contact`، `/about`، `/privacy`، `/terms`.
- قسم "لماذا أجي نقصرو؟" وCTA "هل تملك ملعبًا؟". [لقطة 04]

### التسجيل والدخول
- `/login`، `/register`، `/register-player`، `/signup/:role`، `/forgot-password`، `/reset-password`، `/recovery`، `/pending`، `/auth/callback`، `/onboarding`. [مُتحقَّق]

### المدير (manager)
- `/dashboard/*`، `/team`، `/teams/:id`، `/matches`، `/matches/:matchId`، `/recruitment`، `/formation`، `/requests`، `/notifications`، `/settings`، `/profile`، `/tournaments/create`، `/tournaments/wizard`. [مُتحقَّق]
- إنشاء مباراة ودعوات واستقبال تحديات وإدارة تشكيلة وقبول طلبات. [مُتحقَّق من الـ API]

### اللاعب (player)
- `/player/*`، `/player/onboarding`، `/players`، `/applications`، `/bookings`. [مُتحقَّق]

### مالك الملعب (terrain)
- `/terrain/*`، `/terrains`، `/fields`، `/calendar`، `/facilities`، `/closures`، `/cancellations`، `/bookings`، `/analytics`. [مُتحقَّق]

### اللجنة (committee)
- `/committee/*`، `/committees`، `/tournaments/wizard`. [مُتحقَّق]

### الإدارة (admin / sub-admin)
- `/admin/*` (overview، requests، managers، owners، players، teams، cities، plans، moderation، analytics، activity، messages، notifications، presets، facilities، sub-admins، settings)، `/sub-admins`، `/presets`. [مُتحقَّق]

---

## 3. قدرات الـ API (`backend/routes/api.php`)

أهم مجموعات المسارات (مُتحقَّق):

| المجموعة | أمثلة المسارات | الحماية |
|---|---|---|
| عام | `/v1/home`، `/v1/matches`، `/v1/live-matches`، `/v1/live-tournament-matches`، `/v1/leaderboard`، `/v1/stats`، `/v1/search`، `/v1/stadiums`، `/v1/feed`، `/v1/comments`، `/v1/competitions` | بدون |
| بطولات عامة | `/v1/tournaments/{id}` وفرعيها: `fixtures`، `live`، `teams`، `draw`، `standings`، `bracket`، `statistics`، `news`، `gallery`، `sponsors`، `partners`، `registration`، `join`، `matches/{match}`، `contact` | بدون (التسجيل والانضمام تحت `auth:sanctum`) |
| لايف | `/live/{token}/data`، `/live/{token}/react`، `/v1/live/{match}` وأحداث التسجيل `follow` | بدون / `auth:sanctum` |
| مطابقة مباشرة (إدخال نتيجة مفوَّض) | `/match-entry/{token}/...` | رمز مميز (token) |
| إشعارات | `/notifications` وتفضيلاته و`pin`/`important` | `auth:sanctum` |
| حجوزات | `/bookings/history`، `/upcoming`، `/{booking}`، `/{booking}/receipt`، `/confirm`، `/{booking}/cancel` | `auth:sanctum` + `user.approved` + `module.maintenance:bookings` |
| فريق المدير | `/manager/team/*`: profile، gallery، fixtures، statistics، attendance، formations، captain، announcements، players | `manager.approved` + `activity.not_locked` عند التعديل |
| مباريات المدير | `/live/{match}/start|pause|resume|minute|finish|events|lineup|mvp` | `manager.approved` + `activity.not_locked` |
| تحديات واستقبال | `/manager/match-requests`، `/manager/challenges`، `/manager/received-challenges` | حسب الدور |
| مالك الملعب | `/owner/terrains/*` (calendar، slot-closures، working-hours، guest-bookings) | حسب الدور |

**ملاحظة:** الـ API غني جدًا، والتطبيق يستهلك جزءًا منه (انظر القسم 4).

---

## 4. تدقيق تطبيق Android الحالي

### 4.1 الأدوار والتنقل `[مُتحقَّق]`
- `src/navigation/tabs.ts` يحدد التبويبات حسب الدور:
  - **manager:** الرئيسية، المباريات، الفريق، الحجوزات، الملف الشخصي (5).
  - **player:** الرئيسية، المباريات، الحجوزات، الفريق، الملف الشخصي (5).
  - **terrain:** الرئيسية، الحجوزات، الملاعب، الملف الشخصي (4).
  - **committee:** الرئيسية، البطولات، الملف الشخصي (3).
  - **admin / sub_admin:** الرئيسية، الموافقات، المستخدمون، الملف الشخصي (4).
- **لا يوجد تبويب جمهور** (مباشر / بطولات / ملاعب) للزائر أو اللاعب العادي. الزائر يرى `app/(public)/index.tsx` فقط، وهي شاشة طويلة.
- `src/components/navigation/AjiNqssroTabBar.tsx` يستخدم أيقونات `lucide-react-native`. [مُتحقَّق]
- `src/components/navigation/ExploreNavBar.tsx` و`ModeSwitchFAB.tsx` موجودان، ولم أتحقق بعد من أين يُستخدمان. [افتراض]

### 4.2 الشاشات المكتملة وظيفيًا (تستهلك API حقيقي) `[مُتحقَّق من وجود استدعاء]`
- الدخول وتجديد الجلسة (`src/auth/*`)، التسجيل، نسيت كلمة المرور.
- بطولات عامة: قائمة، تفاصيل، فرق، ترتيب، مباريات، تفاصيل مباراة (`/v1/tournaments/*`).
- ملاعب عامة: قائمة وتفاصيل (`/v1/stadiums`).
- مدير: مباريات، فريق، لاعبون، تشكيلة، حجوزات، تحديات، إدخال نتيجة (`/manager/...`).
- لاعب: تطبيقات، مباريات، حجوزات.
- مالك ملعب: ملاعب، حجوزات، تقويم، إغلاق فترات.
- لجنة: بطولات، فرق، مباريات، ترتيب، أحداث مباراة، بدء/إلغاء بطولة.
- إدارة: موافقات، مستخدمون (قفل/فتح النشاط).

### 4.3 شاشات أو وظائف غير موجودة في التطبيق `[مُتحقَّق: صفر نتيجة بحث]`
- **أخبار البطولة** (`/tournaments/{id}/news`).
- **معرض البطولة/الفريق** (`/tournaments/{id}/gallery`، `/manager/team/gallery`). المدير يملك واجهة معرض في الموقع؛ التطبيق لا.
- **رعاة وشركاء** البطولة (`sponsors`، `partners`).
- **الإنجازات** (`/achievements`) و**لاعب الأسبوع** (`/player-of-the-week`).
- **تصويت المباراة المميزة** (`/featured-match`، `/matches/{match}/vote`).
- **إعلانات الفريق** للمدير (`/manager/team/announcements`) و"إقرار القراءة" للاعب.
- **حضور التدريب** (`/manager/team/attendance`).
- **إدخال نتيجة مفوَّض** عبر الرابط (`/match-entry/{token}`).
- **زيارات الموقع** (`/visits`) و**الموقع الأقرب** (`/location/nearest`): لا تحتاج واجهة، لكن قد تُعرض.

### 4.4 مشاكل ملحوظة في الكود `[مُتحقَّق]`
1. `app/(public)/preview.tsx` يعرض `PreviewScreenDirectory` **بدون** بوابة `__DEV__` أو `DevOnlyGate`. بينما `(public)/dev/*` مُغلَّفة بـ `DevOnlyGate`. الخطر: زائر في إصدار الإنتاج يصل إلى دليل المعاينة. [درجة: متوسطة]
2. بيانات المعاينة الوهمية (`src/preview/mockApi.ts`، `mockData.ts`) تُفعَّل فقط عند `__DEV__ && isPreviewModeActive()`، وهذا آمن نسبيًا، لكن المسار أعلاه يكشف الواجهة نفسها.
3. `app/(public)/index.tsx` يضع أيقونة 🛡️ داخل نص (سطر 263) بدل SVG، وقاعدة مهارة UX تمنع الإيموجي كأيقونات. [مُتحقَّق بالسطر]
4. `src/theme/typography.ts` بلا `fontFamily`: لا يوجد خط عربي مخصص، والتصميم يعتمد على خط النظام (يختلف بين Android/iOS). [مُتحقَّق]
5. نصوص عربية ثابتة في الشاشات بدل `i18n` (مثال `TournamentsListScreen.tsx`). [مُتحقَّق بالعد]
6. `eas.json` → `submit.ios.appleId` قيمة نائبة `you@apple.com`. هذا يخص iOS فقط ولا يؤثر على بناء Android. [مُتحقَّق]
7. `app.json` → `expo.extra.appEnv` قيمته `development`، و`EXPO_PUBLIC_APP_ENV` في `.env` يتقدم عليها. يجب التأكد من أن إصدار الإنتاج يضبط `production`. [افتراض: لم أتحقق من أمر بناء الإنتاج]
8. ملفات مشروع ظاهرة في المستودع: `FOOT_MOBILE/.claude/settings.json` (أدوات Claude المحلية)، لا تُعدَّل هنا.

### 4.5 أصول الهوية الموجودة (يجب الحفاظ عليها) `[مُتحقَّق]`
- الأيقونة: `icon.png`، `android-icon-foreground.png`، `android-icon-background.png`، `android-icon-monochrome.png`، `favicon.png`، `splash-icon.png`.
- الشعار والتعبير: `role-header-logo.png`، `ref-*` (أيقونات مرجعية)، `preset-team-logo-*`، `team-setup-*`، صور الأدوار `role-*.png`، `dashboard-*`، `manager-hero-*`، `player-jersey-*`، `stadium-thumbnail-default.png`.
- الألوان: `primaryLime #A8FF24`، `charcoalBlack #101418`، `charcoalSurface #161B22`، `lightGrayBg #F2F4F5`، ووضع فاتح/داكن مدعوم عبر `ThemeProvider`. [مُتحقَّق]
- اللغات: `ar`، `en`، `fr` في `src/i18n/locales/`. الاتجاه RTL يُفرض عبر `I18nManager.forceRTL` في `src/i18n/I18nProvider.tsx`. [مُتحقَّق]
- مكوّنات جاهزة للحالات: `Loading`، `Skeleton`، `EmptyState`، `ErrorState`، `OfflineBanner`، `useNetworkStatus`، `ActivityLockBanner`، `MaintenanceGate`. [مُتحقَّق]

---

## 5. مصفوفة التطابق (الموقع ↔ التطبيق)

| قدرة الموقع / رحلة المستخدم | الدور | شاشة التطبيق الحالية | الحالة | الـ API | المعالجة المقترحة للجوال | المخاطر / الأسئلة |
|---|---|---|---|---|---|---|
| الرئيسية والبحث | زائر | `app/(public)/index.tsx` | **جزئي** (طويلة، بلا بحث عام) | `/v1/home`، `/v1/search` | شاشة بحث سريعة + بطاقات أفقية | هل البحث العام مطلوب في الإصدار الأول؟ |
| مباشر (Live) | زائر/لاعب | لا يوجد تبويب | **مفقود** | `/v1/live-matches`، `/v1/live-tournament-matches`، `/live/{token}/data` | تبويب "مباشر" | يحتاج قرارًا: هل يُضاف تبويب سادس للزائر؟ |
| الملاعب العامة | زائر | `(public)/stadiums` | **مكتمل** | `/v1/stadiums` | قائمة + خريطة مصغرة | — |
| البطولات العامة | زائر | `(public)/tournaments` + `[id]` | **جزئي** (بلا أخبار/معرض/رعاة) | `/v1/tournaments/*` | تفاصيل ببويبات أفقية | هل تُضاف الأخبار والمعرض؟ |
| أخبار البطولة | زائر | لا يوجد | **مفقود** | `/v1/tournaments/{id}/news` | قائمة + تفصيل | — |
| معرض | زائر/مدير | لا يوجد | **مفقود** | `.../gallery`، `/manager/team/gallery` | شبكة صور | رفع الصور للمدير يحتاج أذونات الكاميرا (موجودة في `app.json`) |
| الترتيب والمجموعات | زائر | `(public)/tournaments/[id]` | **مكتمل** | `/v1/tournaments/{id}/standings` | جدول قابل للتمرير أفقيًا | تأكيد عرض المجموعات كاملة |
| المباريات والنتائج | زائر/مدير | `matches/*` + `(public)/tournaments/[id]/matches` | **مكتمل** | `/v1/matches`، `.../fixtures` | بطاقات مباراة | — |
| تفاصيل مباراة | زائر/لاعب | `(public)/tournaments/[id]/match/[matchId]` | **مكتمل** | `/v1/tournaments/{id}/matches/{match}` | — | — |
| الإحصائيات | زائر/مدير | `TeamScreen` (جزئي) | **جزئي** | `/v1/stats`، `.../statistics` | — | تحديد أي إحصائيات تُعرض |
| إنجازات ولاعب الأسبوع | زائر | لا يوجد | **مفقود** | `/v1/achievements`، `/v1/player-of-the-week` | بطاقة في الرئيسية | — |
| تصويت المباراة المميزة | لاعب | لا يوجد | **مفقود** | `/v1/featured-match`، `/vote` | بطاقة تصويت | — |
| الفريق (مدير) | مدير | `(manager)/team/*` | **مكتمل** | `/manager/team/*` | — | — |
| إعلانات الفريق | مدير/لاعب | لا يوجد | **مفقود** | `.../announcements` | قائمة + "قرأت" | — |
| حضور التدريب | مدير | لا يوجد | **مفقود** | `.../attendance` | شاشة تحضير | — |
| إنشاء مباراة/تحدٍّ | مدير | `(manager)/matches/create` | **مكتمل** | `/manager/match-requests`، `/manager/challenges` | — | — |
| إدخال النتيجة | مدير | `(manager)/matches/[id]` | **مكتمل** | `/manager/matches/{id}/submit-score` | — | — |
| إدخال نتيجة مفوَّض (رابط) | زائر بالرمز | لا يوجد | **مفقود** | `/match-entry/{token}/*` | شاشة بمعرّف الرمز | ضرورة وجود رابط عميق (deep link) |
| الحجوزات (لاعب/مدير/مالك) | الثلاثة | `(player)/bookings`، `(manager)/bookings`، `(terrain)/bookings` | **مكتمل** | `/bookings/*`، `/manager/bookings`، `/owner/bookings` | — | — |
| الملاعب (مالك) | مالك | `(terrain)/fields` + `setup` | **مكتمل** | `/owner/terrains/*` | — | — |
| إغلاق الفترات | مالك | `SlotClosureModal` | **مكتمل** | `/owner/terrains/{id}/slot-closures` | — | — |
| البطولات (لجنة) | لجنة | `(committee)/tournaments/*` | **مكتمل** | `/committee/tournaments/*` | — | إنشاء البطولة من التطبيق؟ (الموقع فيه wizard) |
| الإدارة | إدارة | `(admin)/*` | **مكتمل** | `/admin/*` | — | — |
| الإشعارات | الكل | `notifications.tsx` لكل دور | **مكتمل** | `/notifications` | — | — |
| الإعدادات واللغة والمظهر | الكل | `settings.tsx` لكل دور | **مكتمل** | — | — | — |
| إخطار الجوال | الكل | `services/notifications/push-notifications.ts` | **مكتمل** | `/devices` | — | — |

---

## 6. اتجاه التصميم (UX/UI)

### 6.1 ما قاله مولّد الأنظمة التصميمية (مرفوض)
- شغّلتُ `ui-ux-pro-max` بالاستعلام `football team manager mobile sports app tournaments matches bookings` مع `--design-system --direction rtl`. النتيجة: **Vibrant & Block-based**، ألوان حمراء (`#DC2626`، `#FEF2F2`)، خط **Bebas Neue** للعناوين و**Source Sans 3** للنص.
- **الرفض:** الأحمر يخالف هوية الليمون والفحمي المعتمدة، وBebas Neue لا يحتوي حروفًا عربية، و"Source Sans 3" غير مخصص للعربية [افتراض: لم أتحقق من تغطيته للعربية]. الخلاصة: لا يصلح للمشروع كما هو.
- ملاحظة: الأداة لا تقبل `--rtl` مع `--design-system`، والبديل `--direction rtl`.

### 6.2 الاتجاه المقترح `[توصية]`
- **الهوية:** الليمون `#A8FF24` كلون تفاعل وحالة نشطة فقط، والفحمي `#101418` كخلفية داكنة للشاشات التحريرية (البطولة، المباراة المباشرة، الملف الشخصي للاعب). كما في لقطة 03 (الليمون للحالة النشطة والأزرار الأساسية).
- **التباين:** الشاشات التحريرية (الرئيسية، بطولة، لاعب) داكنة وبصرية، والشاشات الوظيفية (حجوزات، جداول، نماذج) فاتحة ونظيفة. هذا ما تطلبه البريف.
- **الحركة:** مدة 150–300 ms، مع احترام `prefers-reduced-motion`. لا تدرّج ولا توهج كثيف.
- **الأيقونات:** `lucide-react-native` فقط، ولا إيموجي كأيقونات (يُستبدل 🛡️ في `(public)/index.tsx`).
- **المسافات:** مناطق لمس 44×44 على الأقل، وحد أدنى 8 px بين الأهداف.
- **الخط:** **يحتاج قرارك**. الموقع يستخدم خطًا عربيًا عريضًا (لقطات الشاشة). يجب اختيار خط عربي مرخّص وتحميله عبر `expo-font` (غير موجود في `package.json` حاليًا، وإضافته تحتاج موافقتك).
- **الاتجاه:** RTL افتراضي. الأيقونات الاتجاهية (سهم الرجوع، التقدم) تُعكس. الرسوم البيانية للنتائج تبقى من اليسار إلى اليمين.
- **الوضع الداكن والفاتح:** كلاهما مدعوم. التباين 4.5:1 للنص.

### 6.3 تنقل مقترح للجوال
- **الزائر:** 4 تبويبات: الرئيسية، **مباشر**، البطولات، الملاعب (مطابقة للموقع). [توصية، بانتظار قرارك]
- **المدير:** 5 تبويبات كما هي (الرئيسية، المباريات، الفريق، الحجوزات، الملف).
- **اللاعب:** 5 تبويبات كما هي، مع بطاقة "مباشر" وتصويت المباراة في الرئيسية.
- **مالك الملعب:** 4 تبويبات كما هي.
- **اللجنة:** 3 تبويبات كما هي، ويمكن إضافة "الأخبار" و"المعرض" لاحقًا.
- **الإدارة:** 4 تبويبات كما هي.

### 6.4 الحالات المطلوبة (تحميل، فارغ، خطأ، رفض الصلاحية، بلا اتصال)
- كل شاشة تستخدم `Skeleton` عند التحميل، و`EmptyState` عند غياب البيانات، و`ErrorState` مع زر "إعادة المحاولة"، و`OfflineBanner` عند فقدان الاتصال. هذه المكونات موجودة، فيُعاد استخدامها. [مُتحقَّق]
- رفض الصلاحية: `(auth)/account-blocked`، `account-rejected`، `account-pending` موجودة. [مُتحقَّق]

---

## 7. الفجوات والمخاطر والأسئلة لصاحب المنتج

**أسئلة تحتاج قرارك قبل التنفيذ:**
1. **الصورتان الجديدتان** اللتان أرسلتهما في المحادثة لم يُفهم منهما شيء مكتوب. أيّ شاشتين هما؟ (لقطة من التطبيق الحالي أم الموقع أم تصميم مقترح؟)
2. **الجمهور:** هل تُضاف تبويبات "مباشر" و"البطولات" و"الملاعب" للزائر في الإصدار الأول؟
3. **الخط العربي:** أي خط تفضّله؟ وهل تسمح بإضافة `expo-font`؟
4. **صفحة المعاينة:** هل نُغلقها في الإنتاج عبر `DevOnlyGate` (توصيتي)، أم تبقى للمطوّرين فقط؟
5. **لوحة الألوان:** الصورة المرجعية داكنة خضراء، والكود فحمي وليمون. هل نُبقي الكود (توصيتي) أم نعتمد الأخضر؟
6. **الميزات المفقودة:** أيّها يدخل الإصدار الأول؟ (الأخبار، المعرض، الإنجازات، لاعب الأسبوع، تصويت المباراة، الإعلانات، حضور التدريب، إدخال النتيجة المفوَّض).
7. **الاختبارات:** هل تضيف `jest-expo` وتختبر المكونات والشاشات الحرجة؟ (حاليًا لا يوجد اختبار، والتحقق يقتصر على `tsc` و`lint`).
8. **البناء:** لن أشغّل بناء EAS أو تطبيقًا على الجهاز إلا بطلبك.

**مخاطر:**
- كشف شاشة المعاينة للإنتاج (القسم 4.4 بند 1).
- تفاوت خط النظام بين Android وiOS يكسر التخطيط العربي.
- تكرار النصوص الثابتة يُفقد الترجمة (fr/en).
- اعتماد الزائر على شاشة الرئيسية الطويلة يبطئ الأداء (تحتاج قياسًا على جهاز حقيقي).
- الـ API قد يتغير شكله. أي تغيير في عقود `/v1/*` يحتاج توثيقًا وموافقة، وفق البريف.

---

## 8. الخطة المرحلية

> كل مرحلة صغيرة وقابلة للمراجعة، وتُنفَّذ بعد موافقتك.

### المرحلة 0 — تنظيف وتصليحات آمنة (لا تغيير وظيفي)
- إغلاق `(public)/preview` في الإنتاج بـ `DevOnlyGate`.
- استبدال 🛡️ بأيقونة `lucide`.
- نقل النصوص العربية الثابتة إلى `src/i18n/locales/*.json` (ابدأ بـ `TournamentsListScreen.tsx`).
- **الملفات:** `app/(public)/preview.tsx`، `app/(public)/index.tsx`، `src/screens/TournamentsListScreen.tsx`، `src/i18n/locales/{ar,en,fr}.json`.
- **الاختبار:** `npx tsc --noEmit`، `npx eslint <الملفات>`، ومراجعة يدوية للغات الثلاث بعد التعديل.

### المرحلة 1 — الخط والتصميم الأساسي
- اختيار الخط، وتحميله عبر `expo-font`، وإضافته إلى `typography.ts` مع خط احتياطي.
- ضبط الوضع الداكن والفاتح والـ tokens.
- **الملفات:** `src/theme/typography.ts`، `src/theme/colors.ts`، `src/theme/ThemeProvider.tsx`، `app/_layout.tsx`، `package.json` (بعد الموافقة).
- **الاختبار:** `tsc`، `lint`، ومعاينة على جهاز تطوير (بعد طلبك).

### المرحلة 2 — تنقل الزائر ورئيسيته
- تبويبات الزائر: الرئيسية، مباشر، البطولات، الملاعب.
- تقسيم `(public)/index.tsx` إلى مكونات صغيرة في `src/components/home/`.
- **الملفات:** `src/navigation/tabs.ts`، `src/components/navigation/AjiNqssroTabBar.tsx`، `app/(public)/_layout.tsx`، `app/(public)/index.tsx`، ومكونات جديدة في `src/components/home/`.
- **الاختبار:** `tsc`، `lint`، وتحقق من التنقل بالعربية وRTL.

### المرحلة 3 — الميزات الجماهيرية المفقودة (بعد قرارك رقم 6)
- مباشر (Live)، أخبار البطولة، المعرض، إنجازات ولاعب الأسبوع.
- **الملفات:** `src/api/publicTournaments.ts`، `src/api/*.ts` جديدة، `app/(public)/tournaments/[id]/*`، `src/screens/*`.
- **الاختبار:** `tsc`، `lint`، ومراجعة استهلاك كل endpoint.

### المرحلة 4 — ميزات الأدوار المفقودة
- إعلانات الفريق، حضور التدريب، تصويت المباراة المميزة، إدخال النتيجة المفوَّض.
- **الملفات:** `src/api/managerTeam.ts`، `src/screens/ManagerSquadScreen.tsx`، `app/(manager)/team/*`، `app/(player)/*`.
- **الاختبار:** `tsc`، `lint`، ومعاينة كل دور.

### المرحلة 5 — الاختبارات والجودة
- إضافة `jest-expo` (بعد موافقتك) واختبار الشاشات الحرجة: الدخول، الحجز، إدخال النتيجة، الترجمة/RTL.
- **الملفات:** `package.json`، `jest.config.*`، `__tests__/*`.

**الاعتماديات:** المرحلة 1 قبل 2 (الخط والألوان قبل التنقل). المرحلة 3 تنتظر قرارك 2 و6. المرحلة 4 مستقلة. المرحلة 5 تأتي أخيرًا.

---

## 9. الملفات المتوقع تعديلها لكل مرحلة

| المرحلة | الملفات المحتملة |
|---|---|
| 0 | `app/(public)/preview.tsx`، `app/(public)/index.tsx`، `src/screens/TournamentsListScreen.tsx`، `src/i18n/locales/ar.json`، `en.json`، `fr.json` |
| 1 | `src/theme/typography.ts`، `src/theme/colors.ts`، `src/theme/ThemeProvider.tsx`، `app/_layout.tsx`، `package.json` |
| 2 | `src/navigation/tabs.ts`، `src/components/navigation/AjiNqssroTabBar.tsx`، `app/(public)/_layout.tsx`، `app/(public)/index.tsx`، `src/components/home/*` |
| 3 | `src/api/publicTournaments.ts`، `src/api/matches.ts`، `app/(public)/tournaments/[id]/*`، `src/screens/TournamentDetailScreen.tsx` |
| 4 | `src/api/managerTeam.ts`، `src/screens/ManagerSquadScreen.tsx`، `app/(manager)/team/*`، `app/(player)/*` |
| 5 | `package.json`، `jest.config.*`، `__tests__/*` |

---

## 10. ما لم أتحقق منه

- لم أشغّل التطبيق ولا بناء EAS (بحسب طلبك).
- لم أتحقق من أن كل شاشة تعرض بيانات حقيقية؛ الحكم على الاستهلاك مبني على وجود استدعاء API في الكود (`src/api`)، وليس على تشغيل الشاشة.
- لم أقرأ قيم `.env` (تحوي مفاتيح تشغيل).
- لم أراجع كل سطر من الـ 30 شاشة في `src/screens/`، بل عيّنت منها.
- لم أتحقق من أن الاستعلامات (grep) شاملة: `live` مثلًا وردت في 11 ملفًا، ولم أفرز أي شاشة تستخدمها للجمهور.
- لم أحدد ما إذا كانت الصور الجديدة التي أرسلتها في المحادثة تعرض شاشات حالية أم تصاميم مقترحة (بانتظار جوابك).
