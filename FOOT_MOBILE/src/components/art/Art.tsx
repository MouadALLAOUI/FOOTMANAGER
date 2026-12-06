import type { ReactNode } from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { art } from '@/theme/colors';

/**
 * AJI NQSSRO illustrations: flat geometry, four brand colours, no text, no gradients.
 * Every scene is drawn on 320x240 with its subject inside the middle 320x180, so it
 * survives both 4:3 cards and 16:9 banners. Usage rules: ASSET_LIBRARY.md.
 */
export interface Ink {
  /** main shapes */
  fg: string;
  /** the one highlight */
  accent: string;
  /** quiet shapes and lines */
  mute: string;
  /** cut-outs: the colour behind */
  bg: string;
}

export const TONES = {
  night: { bg: art.ink, fg: art.paper, accent: art.lime, mute: art.slate },
  lime: { bg: art.lime, fg: art.ink, accent: art.paper, mute: art.slate },
  paper: { bg: art.paper, fg: art.ink, accent: art.lime, mute: art.slate },
} as const;

const line = (color: string, width: number) =>
  ({ stroke: color, strokeWidth: width, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' }) as const;

function Ball({ x, y, r, c }: { x: number; y: number; r: number; c: Ink }): React.JSX.Element {
  return (
    <G transform={`translate(${x} ${y}) scale(${r / 20})`}>
      <Circle r={20} fill={c.fg} />
      <Path d="M0 -8 L7.6 -2.5 L4.7 6.5 L-4.7 6.5 L-7.6 -2.5 Z" fill={c.bg} />
      <Path d="M0 -8 V-19 M7.6 -2.5 L18 -6 M4.7 6.5 L11 15 M-4.7 6.5 L-11 15 M-7.6 -2.5 L-18 -6" {...line(c.bg, 2.4)} />
    </G>
  );
}

function Cup({ x, y, s, c }: { x: number; y: number; s: number; c: Ink }): React.JSX.Element {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Path d="M-26 -40 H-46 C-46 -14 -34 -4 -20 -2 M26 -40 H46 C46 -14 34 -4 20 -2" {...line(c.fg, 8)} />
      <Path d="M-30 -50 H30 V-18 C30 2 16 14 0 14 C-16 14 -30 2 -30 -18 Z" fill={c.accent} />
      <Rect x={-6} y={13} width={12} height={20} fill={c.fg} />
      <Rect x={-26} y={32} width={52} height={14} rx={3} fill={c.fg} />
      <Path d="M0 -38 L4 -27 L15 -27 L6 -20 L9 -10 L0 -16 L-9 -10 L-6 -20 L-15 -27 L-4 -27 Z" fill={c.bg} />
    </G>
  );
}

/** A player striking the ball: circles and thick round strokes, no face. */
function Striker({ c }: { c: Ink }): React.JSX.Element {
  return (
    <G>
      <Circle cx={150} cy={60} r={15} fill={c.fg} />
      <Path d="M146 86 L132 128" {...line(c.accent, 30)} />
      <Path d="M144 90 L112 102 L100 84 M150 90 L178 104 L196 92" {...line(c.fg, 11)} />
      <Path d="M130 134 L118 164 L126 196" {...line(c.fg, 15)} />
      <Path d="M138 132 L172 150 L204 138" {...line(c.fg, 15)} />
    </G>
  );
}

function Goal({ c }: { c: Ink }): React.JSX.Element {
  return (
    <G>
      <Path d="M76 90 V180 M108 90 V180 M140 90 V180 M180 90 V180 M212 90 V180 M244 90 V180 M62 112 H258 M62 140 H258" {...line(c.mute, 2)} />
      <Path d="M56 188 V74 H264 V188" {...line(c.fg, 10)} />
    </G>
  );
}

function Calendar({ c }: { c: Ink }): React.JSX.Element {
  return (
    <G>
      <Rect x={86} y={66} width={148} height={124} rx={14} {...line(c.fg, 8)} />
      <Path d="M86 102 H234 M122 52 V78 M198 52 V78" {...line(c.fg, 8)} />
      {[0, 1, 2].map((col) => [0, 1].map((row) => <Rect key={`${col}${row}`} x={108 + col * 40} y={118 + row * 32} width={24} height={20} rx={5} fill={col === 2 && row === 1 ? c.accent : c.mute} />))}
    </G>
  );
}

function Shirt({ x, y, s, fill }: { x: number; y: number; s: number; fill: string }): React.JSX.Element {
  return <Path transform={`translate(${x} ${y}) scale(${s})`} d="M-20 -40 L-48 -26 L-38 -4 L-26 -9 V40 H26 V-9 L38 -4 L48 -26 L20 -40 C16 -28 -16 -28 -20 -40 Z" fill={fill} />;
}

const SCENES = {
  trophy: (c: Ink) => (
    <G>
      <Path d="M20 210 L132 30 H188 L300 210" fill={c.mute} opacity={0.25} />
      <Cup x={160} y={130} s={1.35} c={c} />
      <Circle cx={70} cy={78} r={7} fill={c.accent} />
      <Rect x={244} y={64} width={14} height={14} rx={2} fill={c.fg} transform="rotate(25 251 71)" />
      <Path d="M262 150 l16 -8 M46 144 l-14 -10" {...line(c.accent, 7)} />
    </G>
  ),
  pitch: (c: Ink) => (
    <G>
      <Path d="M92 40 H228 L300 208 H20 Z" fill={c.mute} opacity={0.35} />
      <Path d="M92 40 H228 L300 208 H20 Z M58 120 H262 M126 40 L120 66 H200 L194 40 M96 208 L104 168 H216 L224 208" {...line(c.fg, 5)} />
      <Circle cx={160} cy={120} r={30} {...line(c.fg, 5)} />
      <Ball x={160} y={120} r={16} c={{ ...c, fg: c.accent }} />
    </G>
  ),
  stadium: (c: Ink) => (
    <G>
      <Path d="M52 118 V54 M268 118 V54" {...line(c.fg, 7)} />
      <Rect x={34} y={40} width={36} height={22} rx={4} fill={c.accent} />
      <Rect x={250} y={40} width={36} height={22} rx={4} fill={c.accent} />
      <Path d="M20 130 C80 78 240 78 300 130 V176 H20 Z" fill={c.fg} />
      <Path d="M44 132 C100 96 220 96 276 132 M44 150 C100 122 220 122 276 150" {...line(c.bg, 5)} />
      <Rect x={20} y={176} width={280} height={34} fill={c.mute} />
      <Path d="M160 176 V210" {...line(c.bg, 4)} />
    </G>
  ),
  kick: (c: Ink) => (
    <G>
      <Path d="M20 200 H300" {...line(c.mute, 5)} />
      <Striker c={c} />
      <Ball x={238} y={122} r={21} c={c} />
      <Path d="M262 96 l24 -18 M270 122 h26 M262 148 l22 14" {...line(c.accent, 7)} />
    </G>
  ),
  goal: (c: Ink) => (
    <G>
      <Goal c={c} />
      <Ball x={210} y={112} r={22} c={{ ...c, fg: c.accent }} />
      <Path d="M30 190 H290" {...line(c.mute, 6)} />
    </G>
  ),
  ball: (c: Ink) => (
    <G>
      <Path d="M0 190 L140 30 H200 L60 190 Z" fill={c.mute} opacity={0.35} />
      <Path d="M150 210 L290 50 H320 V76 L202 210 Z" fill={c.accent} />
      <Ball x={160} y={120} r={62} c={c} />
    </G>
  ),
  /** behind a score: very light pitch lines and two thin lime curves, so crests and numbers lead */
  scorePitch: (c: Ink) => (
    <G>
      <Path d="M20 60 H300 V180 H20 Z M160 60 V180 M20 92 H56 V148 H20 M300 92 H264 V148 H300" {...line(c.mute, 1.5)} />
      <Circle cx={160} cy={120} r={44} {...line(c.mute, 1.5)} />
      <Path d="M56 102 C72 110 72 130 56 138 M264 102 C248 110 248 130 264 138" {...line(c.mute, 1.5)} />
      <Path d="M0 176 C90 198 230 198 320 170" {...line(c.accent, 2.5)} />
      <Path d="M0 66 C70 44 150 46 190 52" {...line(c.accent, 1.5)} />
    </G>
  ),
  emptyGoal: (c: Ink) => (
    <G>
      <Goal c={c} />
      <Ball x={270} y={174} r={16} c={{ ...c, fg: c.accent }} />
    </G>
  ),
  emptyCalendar: (c: Ink) => <Calendar c={c} />,
  emptyTrophy: (c: Ink) => <Cup x={160} y={120} s={1.5} c={c} />,
  emptyTeam: (c: Ink) => (
    <G>
      <Shirt x={88} y={128} s={0.85} fill={c.mute} />
      <Shirt x={232} y={128} s={0.85} fill={c.mute} />
      <Shirt x={160} y={120} s={1.35} fill={c.fg} />
      <Circle cx={160} cy={124} r={13} fill={c.accent} />
    </G>
  ),
  news: (c: Ink) => (
    <G>
      <Rect x={70} y={52} width={180} height={136} rx={12} fill={c.fg} />
      <Rect x={88} y={70} width={144} height={52} rx={6} fill={c.accent} />
      <Path d="M90 140 H230 M90 156 H206 M90 172 H168" {...line(c.mute, 8)} />
      <Ball x={238} y={178} r={24} c={c} />
    </G>
  ),
  onboardingTeam: (c: Ink) => (
    <G>
      <Rect x={66} y={42} width={188} height={160} rx={14} fill={c.fg} />
      <Path d="M66 122 H254" {...line(c.mute, 3)} />
      <Circle cx={160} cy={122} r={24} {...line(c.mute, 3)} />
      {[[160, 66], [104, 96], [216, 96], [124, 160], [196, 160]].map(([x, y]) => (
        <Circle key={`${x}-${y}`} cx={x} cy={y} r={11} fill={c.accent} />
      ))}
      <Path d="M112 150 C128 132 140 118 152 84 M140 90 L153 80 L158 96" {...line(c.bg, 4)} />
    </G>
  ),
  onboardingBooking: (c: Ink) => (
    <G>
      <Calendar c={c} />
      <Ball x={238} y={178} r={26} c={{ ...c, fg: c.accent }} />
    </G>
  ),
  onboardingLeagues: (c: Ink) => (
    <G>
      <Rect x={50} y={150} width={70} height={50} rx={6} fill={c.mute} />
      <Rect x={125} y={126} width={70} height={74} rx={6} fill={c.fg} />
      <Rect x={200} y={166} width={70} height={34} rx={6} fill={c.mute} />
      <Cup x={160} y={92} s={0.85} c={c} />
      <Ball x={85} y={130} r={18} c={c} />
    </G>
  ),
  /** stands where a real photograph is missing; deliberately a diagram, never a fake photo */
  noPhotoPitch: (c: Ink) => (
    <G opacity={0.6}>
      <Rect x={62} y={62} width={196} height={116} rx={6} {...line(c.mute, 5)} />
      <Path d="M160 62 V178 M62 96 H92 V144 H62 M258 96 H228 V144 H258" {...line(c.mute, 5)} />
      <Circle cx={160} cy={120} r={22} {...line(c.mute, 5)} />
    </G>
  ),
  /** a player without a photo: a shirt, never an invented face */
  noPhotoPlayer: (c: Ink) => <Shirt x={160} y={124} s={1.6} fill={c.mute} />,
} satisfies Record<string, (ink: Ink) => ReactNode>;

export type SceneName = keyof typeof SCENES;

export function Art({
  scene,
  ink,
  width = '100%',
  height = '100%',
  background = false,
}: {
  scene: SceneName;
  ink: Ink;
  width?: number | `${number}%`;
  height?: number | `${number}%`;
  /** paint `ink.bg` behind, for covers */
  background?: boolean;
}): React.JSX.Element {
  return (
    <Svg width={width} height={height} viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" aria-hidden>
      {background ? <Rect width={320} height={240} fill={ink.bg} /> : null}
      {SCENES[scene](ink)}
    </Svg>
  );
}
