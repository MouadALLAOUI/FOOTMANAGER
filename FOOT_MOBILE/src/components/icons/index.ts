/* eslint-disable import/export -- the named glyphs deliberately override the same names from the star export */
// The only place the app gets icons from. Import from here, never from 'lucide-react-native' directly.
// Utility icons (arrows, check, close, eye...) pass through from lucide. The names below replace lucide's
// drawing with the AJI NQSSRO glyph, so every existing use of that name changed with it.
export * from 'lucide-react-native';

export {
  HomeGlyph as Home,
  TrophyGlyph as Trophy,
  TeamGlyph as Users,
  JerseyGlyph as Shirt,
  StadiumGlyph as Landmark,
  BallGlyph as CircleDot,
  LiveGlyph as Radio,
  StatsGlyph as BarChart3,
  BookingGlyph as CalendarCheck,
  WhistleGlyph as Whistle,
} from './glyphs';

export { AjiIcon } from './AjiIcon';
export { ICONS, type IconName } from './registry';
