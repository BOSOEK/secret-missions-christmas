// Purely decorative Christmas layers: fixed glow + snow behind the page, a light string on top,
// and a snowdrift at the bottom. All aria-hidden; animations stop under prefers-reduced-motion.

const BULB_COLORS = ["#ef4444", "#fbbf24", "#22c55e", "#fff1c1"];
const SEGMENT = 96;
const SEGMENTS = 22; // wide enough for large desktop screens; overflow is clipped
// Points on the wire curve M0 4 Q48 22 96 4 at t = .25, .5, .75
const BULBS = [
  { x: 24, y: 10.75 },
  { x: 48, y: 13 },
  { x: 72, y: 10.75 },
];

export function HolidayBackdrop() {
  return (
    <div aria-hidden className="holiday-backdrop">
      <div className="glow glow-a" />
      <div className="glow glow-b" />
      <div className="glow glow-c" />
      <div className="glow glow-d" />
      <div className="snow snow-far" />
      <div className="snow snow-mid" />
      <div className="snow snow-near" />
    </div>
  );
}

export function LightString() {
  return (
    <div aria-hidden className="light-string flex h-[38px] shrink-0 justify-center overflow-x-clip">
      {Array.from({ length: SEGMENTS }, (_, s) => (
        <svg key={s} width={SEGMENT} height={34} viewBox={`0 0 ${SEGMENT} 34`} className="shrink-0 overflow-visible">
          <path d="M0 4 Q48 22 96 4" fill="none" stroke="#1f3a2b" strokeOpacity="0.55" strokeWidth="1.4" />
          {BULBS.map(({ x, y }, b) => {
            const i = s * BULBS.length + b;
            const color = BULB_COLORS[i % BULB_COLORS.length];
            // Deterministic pseudo-random timing so neighbours don't blink in sync.
            const style = { animationDelay: `${-((i * 7919) % 4000) / 1000}s`, animationDuration: `${2.6 + ((i * 31) % 17) / 10}s` };
            return (
              <g key={b}>
                <circle cx={x} cy={y + 10} r={11} fill={color} className="bulb-glow" style={style} />
                <rect x={x - 2.5} y={y - 1} width={5} height={4.5} rx={1} fill="#1f3a2b" />
                <ellipse cx={x} cy={y + 9} rx={3.8} ry={5.8} fill={color} className="bulb" style={style} />
              </g>
            );
          })}
        </svg>
      ))}
    </div>
  );
}

function Tree({ x, scale }: { x: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${70 - 64 * scale}) scale(${scale})`}>
      <path d="M20 4 L36 30 H28 L40 50 H30 L44 64 H-4 L10 50 H0 L12 30 H4 Z" fill="#166534" />
      <path d="M20 0 l2.2 4.6 5 .6-3.7 3.4 1 5-4.5-2.5-4.5 2.5 1-5-3.7-3.4 5-.6z" fill="#fbbf24" className="star" />
      <circle cx="14" cy="34" r="1.8" fill="#fbbf24" className="tree-light" />
      <circle cx="27" cy="44" r="1.8" fill="#ef4444" className="tree-light tree-light-2" />
      <circle cx="10" cy="56" r="1.8" fill="#fff1c1" className="tree-light tree-light-3" />
      <circle cx="31" cy="58" r="1.8" fill="#fbbf24" className="tree-light" />
    </g>
  );
}

export function SnowDrift() {
  return (
    <div aria-hidden className="pointer-events-none relative mt-6 h-[84px] shrink-0 overflow-hidden">
      <svg className="absolute inset-x-0 bottom-0 h-[56px] w-full" viewBox="0 0 400 56" preserveAspectRatio="none">
        <path d="M0 30 C60 8 110 12 170 26 S290 44 340 22 S390 14 400 18 V56 H0Z" fill="#dde7f1" />
        <path d="M0 40 C70 24 120 30 200 38 S330 30 400 36 V56 H0Z" fill="#eef3f8" />
        <path d="M0 40 C70 24 120 30 200 38 S330 30 400 36" fill="none" stroke="#ffffff" strokeWidth="2" />
      </svg>
      <svg className="absolute bottom-[14px] left-1/2 h-[70px] w-[320px] -translate-x-1/2" viewBox="0 0 320 70">
        <Tree x={36} scale={0.7} />
        <Tree x={134} scale={1} />
        <Tree x={250} scale={0.8} />
      </svg>
    </div>
  );
}
