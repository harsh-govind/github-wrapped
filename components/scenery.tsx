/** Sky and hills behind a page's opening section. */
export function Scenery() {
  return (
    <div className="scenery" aria-hidden="true">
      <span className="sun" />
      <svg viewBox="0 0 1440 360" preserveAspectRatio="xMidYMax slice">
        <path className="ridge-3" d="M0,190 C120,120 220,60 350,96 C470,130 540,210 690,176 C850,140 930,24 1090,50 C1240,74 1330,150 1440,120 V360 H0 Z" />
        <path className="ridge-2" d="M0,250 C160,170 300,190 450,236 C600,282 720,214 880,186 C1040,158 1160,232 1290,236 C1360,238 1400,222 1440,206 V360 H0 Z" />
        <path className="ridge-1" d="M0,300 C200,252 380,322 600,310 C820,298 960,262 1140,290 C1270,310 1360,300 1440,284 V360 H0 Z" />
      </svg>
    </div>
  );
}
