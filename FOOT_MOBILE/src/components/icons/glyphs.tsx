import type { ReactNode } from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import type { LucideIcon, LucideProps } from 'lucide-react-native';

// AJI NQSSRO's own glyphs. One 24x24 grid, 2px rounded strokes, flat solid shapes, a single colour.
// They accept the same props as lucide icons, so either can be used wherever an icon is expected.

function glyph(draw: (color: string, filled: boolean) => ReactNode): LucideIcon {
  function Glyph({ size = 24, color = 'currentColor', strokeWidth = 2, fill, style }: LucideProps) {
    const tint = String(color);
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
        <G stroke={tint} strokeWidth={Number(strokeWidth)} strokeLinecap="round" strokeLinejoin="round">
          {draw(tint, Boolean(fill) && fill !== 'none')}
        </G>
      </Svg>
    );
  }
  return Glyph as unknown as LucideIcon;
}

// Outline by default, solid when a fill is passed (the selected state).
export const HomeGlyph = glyph((c, filled) => (
  <Path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z" fill={filled ? c : 'none'} />
));

export const BallGlyph = glyph((c) => (
  <>
    <Circle cx={12} cy={12} r={9} />
    <Path d="m12 8.2 3.6 2.6-1.4 4.3H9.8l-1.4-4.3Z" fill={c} />
    <Path d="M12 3v5.2M20.6 9.2l-5 1.6M17.3 19.3l-3.1-4.2M6.7 19.3l3.1-4.2M3.4 9.2l5 1.6" />
  </>
));

export const TrophyGlyph = glyph((c) => (
  <>
    <Path d="M7 3h10v6a5 5 0 0 1-10 0Z" fill={c} />
    <Path d="M7 5H4v1.5A3.5 3.5 0 0 0 7.5 10M17 5h3v1.5A3.5 3.5 0 0 1 16.5 10M12 14v4M8 21h8M10 18h4" />
  </>
));

export const TeamGlyph = glyph((c) => (
  <>
    <Circle cx={12} cy={7} r={3} fill={c} />
    <Path d="M7.5 20v-2.5a4.5 4.5 0 0 1 9 0V20Z" fill={c} />
    <Circle cx={4.5} cy={10} r={1.8} fill={c} />
    <Circle cx={19.5} cy={10} r={1.8} fill={c} />
    <Path d="M2 18v-1a2.8 2.8 0 0 1 3.3-2.7M22 18v-1a2.8 2.8 0 0 0-3.3-2.7" />
  </>
));

export const JerseyGlyph = glyph((c) => (
  <Path d="M8 3 3 6l2 5 2-1v11h10V10l2 1 2-5-5-3a4 4 0 0 1-8 0Z" fill={c} />
));

export const StadiumGlyph = glyph((c) => (
  <>
    <Path d="M3 11c0-1.7 4-3 9-3s9 1.3 9 3-4 3-9 3-9-1.3-9-3Z" />
    <Path d="M3 11v6c0 1.7 4 3 9 3s9-1.3 9-3v-6M7 13.6v6M17 13.6v6M12 8V3" />
    <Path d="m12 3 4 1.5L12 6Z" fill={c} />
  </>
));

export const LiveGlyph = glyph((c) => (
  <>
    <Path d="m10 8.5 5.5 3.5-5.5 3.5Z" fill={c} />
    <Path d="M6.5 7.5a7 7 0 0 0 0 9M17.5 7.5a7 7 0 0 1 0 9M3.5 5a11 11 0 0 0 0 14M20.5 5a11 11 0 0 1 0 14" />
  </>
));

export const ScoreGlyph = glyph((c) => (
  <>
    <Rect x={2} y={5} width={20} height={14} rx={3} />
    <Path d="M7 9.5v5M17 9.5v5" />
    <Circle cx={12} cy={10} r={0.6} fill={c} />
    <Circle cx={12} cy={14} r={0.6} fill={c} />
  </>
));

export const StatsGlyph = glyph((c) => (
  <>
    <Rect x={3} y={13} width={4} height={8} rx={1} fill={c} />
    <Rect x={10} y={8} width={4} height={13} rx={1} fill={c} />
    <Rect x={17} y={3} width={4} height={18} rx={1} fill={c} />
  </>
));

export const StandingsGlyph = glyph((c) => (
  <>
    <Path d="M9 21v-9h6v9M3 21v-6h6M15 21v-4h6v4M2 21h20" />
    <Path d="m12 2 1.1 2.3 2.5.3-1.8 1.7.5 2.5L12 7.6 9.7 8.8l.5-2.5-1.8-1.7 2.5-.3Z" fill={c} />
  </>
));

export const BookingGlyph = glyph(() => (
  <>
    <Rect x={3} y={4} width={18} height={17} rx={3} />
    <Path d="M8 2v4M16 2v4M3 10h18m-12.5 5.5 2.5 2.5 4.5-5" />
  </>
));

export const BracketGlyph = glyph((c) => (
  <>
    <Path d="M3 4h5v6H3M3 14h5v6H3M8 7h4v10H8M12 12h5" />
    <Circle cx={19} cy={12} r={2} fill={c} />
  </>
));

export const RatingGlyph = glyph((c) => (
  <>
    <Path d="M12 3 4 6v6c0 4.5 3.4 7.7 8 9 4.6-1.3 8-4.5 8-9V6Z" />
    <Path d="m12 8 1.2 2.5 2.7.3-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.3Z" fill={c} />
  </>
));

export const TeamCardGlyph = glyph((c) => (
  <>
    <Rect x={2} y={5} width={20} height={15} rx={3} />
    <Path d="M9 3v4M15 3v4M14 11h4M14 15h4" />
    <Circle cx={8} cy={11} r={1.8} fill={c} />
    <Path d="M5 17a3 3 0 0 1 6 0Z" fill={c} />
  </>
));

export const WhistleGlyph = glyph((c) => (
  <>
    <Path d="M3 14a5.5 5.5 0 0 0 11 0v-1.5l7-2V7H8.5A5.5 5.5 0 0 0 3 14Z" fill={c} />
    <Path d="M9 4V2M13 4l1-1.5M5 4 4 2.5" />
  </>
));
