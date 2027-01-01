// Original illustrations drawn in code: no stock photos, nothing to license.
const pine = (x: number, y: number, h: number, key: number) => (
  <path key={key} d={`M${x} ${y - h}l${h * 0.22} ${h * 0.42}h${-h * 0.1}l${h * 0.24} ${h * 0.4}h${-h * 0.72}l${h * 0.24} ${-h * 0.4}h${-h * 0.1}z`} />
);
const row = (y: number, n: number, h: number, seed: number) =>
  Array.from({ length: n }, (_, i) => pine((i * 620) / n + ((i * seed) % 23), y + ((i * 7) % 13), h + ((i * seed) % 29), i));

export function Landscape() {
  return (
    <svg viewBox="0 0 600 680" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Illustration of layered hills, a river and a pine forest at sunrise">
      <rect width="600" height="680" fill="#e9dfc8" />
      <circle className="sun" cx="405" cy="190" r="92" fill="#d4ad55" />
      <path d="M0 330C90 250 160 300 240 265s170-75 360 40V680H0Z" fill="#b7c3a6" />
      <path d="M0 400c110-70 200-5 300-30s190-70 300-5V680H0Z" fill="#7f9b7b" />
      <g fill="#4f7a5c">{row(455, 26, 50, 11)}</g>
      <path d="M0 452c140-30 250 35 380 10s150-20 220-10V680H0Z" fill="#4f7a5c" />
      <path d="M330 468c-40 40 60 60 10 100S180 620 200 680h190c-40-60 90-90 60-130s-100-50-70-82Z" fill="#cfd9c6" />
      <g fill="#1f5138">{row(580, 13, 105, 17).filter((_, i) => i < 5 || i > 8)}</g>
      <path d="M0 565c80-20 160 25 215 115H0ZM600 545c-90-5-150 50-190 135h190Z" fill="#1f5138" />
      <g fill="#103b2b">{[pine(45, 668, 230, 1), pine(115, 690, 160, 2), pine(548, 664, 250, 3), pine(487, 695, 150, 4)]}</g>
    </svg>
  );
}

export function BatchArt({ method, id }: { method: string; id: bigint }) {
  const m = method.toLowerCase();
  const kind = /solar/.test(m) ? "sun" : /wind/.test(m) ? "wind" : /forest|tree|redd|afforest|mangrove/.test(m) ? "forest" : /water|hydro|ocean|blue/.test(m) ? "water" : "leaf";
  const shift = Number(id % 5n) * 22;
  return (
    <svg viewBox="0 0 320 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="130" fill={["#e9dfc8", "#dfe6d6", "#f0e6d2"][Number(id % 3n)]} />
      <circle cx={225 - shift} cy="48" r="26" fill="#d4ad55" />
      <path d={`M0 ${88 - shift / 8}c70-35 130 5 200-12s90-10 120 4V130H0Z`} fill="#9db095" />
      <path d="M0 110c90-28 170 14 320-14V130H0Z" fill="#1f5138" />
      {kind === "sun" && [0, 1, 2, 3].map((i) => <path key={i} d={`M${60 + i * 48} 122l10-22h34l-10 22z`} fill="#103b2b" stroke="#e9dfc8" />)}
      {kind === "wind" && [70, 140, 262].map((x, i) => (
        <g key={x} stroke="#103b2b" strokeWidth="3" strokeLinecap="round">
          <path d={`M${x} 112V${50 + i * 8}`} /><path d={`M${x} ${50 + i * 8}v-24m0 24l21 12m-21-12l-21 12`} />
        </g>))}
      {kind === "forest" && <g fill="#103b2b">{[40, 75, 108, 196, 235, 280].map((x, i) => pine(x, 120, 44 + (i % 3) * 14, i))}</g>}
      {kind === "water" && [96, 108, 120].map((y) => <path key={y} d={`M0 ${y}q20-9 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0`} fill="none" stroke="#e9dfc8" strokeWidth="3" />)}
      {kind === "leaf" && <path d="M70 112c0-48 40-66 76-66 0 46-30 72-76 66zm0 0l50-44" fill="#4f7a5c" stroke="#103b2b" strokeWidth="2" />}
    </svg>
  );
}

export const Logo = () => (
  <svg width="34" height="34" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#103b2b" /><path d="M9 23C8 12 17 7 25 8c0 10-6 16-16 15zm0 0l10-10" fill="#d4ad55" stroke="#103b2b" strokeWidth="1.2" /></svg>
);
