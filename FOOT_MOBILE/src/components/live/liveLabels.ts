import type { LiveMatch } from '@/api/liveMatches';
import { tr } from '@/i18n/tr';

// Labels for the backend's enum values. Unknown values fall back to a neutral word, never the raw value.
const STATUS_LABELS: Record<string, string> = {
  scheduled: 'قادمة',
  warmup: 'الإحماء',
  kickoff: 'بداية المباراة',
  first_half: 'الشوط الأول',
  halftime: 'استراحة',
  second_half: 'الشوط الثاني',
  extra_time: 'الوقت الإضافي',
  penalties: 'ركلات الترجيح',
  finished: 'انتهت',
  cancelled: 'ملغاة',
  postponed: 'مؤجلة',
};

const EVENT_LABELS: Record<string, string> = {
  goal: 'هدف',
  own_goal: 'هدف عكسي',
  penalty_goal: 'هدف من ركلة جزاء',
  missed_penalty: 'ركلة جزاء ضائعة',
  assist: 'تمريرة حاسمة',
  foul: 'خطأ',
  yellow_card: 'بطاقة صفراء',
  second_yellow: 'إنذار ثانٍ',
  red_card: 'بطاقة حمراء',
  substitution: 'تبديل',
  injury: 'إصابة',
  timeout: 'وقت مستقطع',
  half_time: 'نهاية الشوط الأول',
  second_half: 'بداية الشوط الثاني',
  kickoff: 'بداية المباراة',
  match_end: 'نهاية المباراة',
  var: 'مراجعة الفيديو',
};

export function periodLabel(status: string | null | undefined): string {
  return (status && STATUS_LABELS[status]) || tr('مباشر');
}

export function eventLabel(type: string | null | undefined): string {
  return (type && EVENT_LABELS[type]) || tr('حدث');
}

// Minute with added time, e.g. "45+2'". Empty when the feed has no minute yet.
export function minuteLabel(match: Pick<LiveMatch, 'minute' | 'added_time'>): string {
  if (match.minute == null) return '';
  const added = match.added_time ? `+${match.added_time}` : '';
  return `${match.minute}${added}'`;
}
