---
layout: demo.njk
title: Wavy
description: A parameterized SVG generator for fields of noise-displaced lines.
hideSeeMore: true
year: 2026
---

<style>
* { box-sizing: border-box; }

body {
  margin: 0;
  padding: 12px;
  background: #f5f5f5;
  font-family: monospace;
  font-size: 13px;
  user-select: none;
}

#app {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  max-width: 1060px;
  margin: 0 auto;
}

#panel {
  flex: 0 0 246px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

#stage {
  flex: 1 1 auto;
  min-width: 0;
}

.pgroup h2 {
  margin: 0 0 6px;
  /* open-font.njk sits in every demo.njk head and sets h1–h6 to a serif face,
     so a heading has to opt back into the panel's monospace explicitly. */
  font-family: monospace;
  font-size: 11px;
  font-weight: normal;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #888;
  border-bottom: 1px solid #ddd;
  padding-bottom: 3px;
}

.prow {
  display: grid;
  grid-template-columns: 1fr 52px;
  grid-template-areas: "label num" "range range";
  gap: 2px 6px;
  align-items: center;
  margin-bottom: 5px;
}

.prow .pname { grid-area: label; color: #333; }
.prow input[type=number] {
  grid-area: num;
  width: 100%;
  font-family: monospace;
  font-size: 11px;
  padding: 2px 3px;
  border: 1px solid #bbb;
  background: #fff;
}
.prow input[type=range] {
  grid-area: range;
  width: 100%;
  margin: 0;
  height: 14px;
  accent-color: #222;
}

#controls {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  margin-bottom: 10px;
}

button {
  font-family: monospace;
  font-size: 12px;
  padding: 4px 10px;
  cursor: pointer;
  border: 1px solid #999;
  background: #fff;
}

button:hover { border-color: #555; }

button:disabled {
  opacity: 0.35;
  cursor: default;
  border-color: #999;
}

.pgroup.off { opacity: 0.4; }

button.active {
  background: #222;
  color: #fff;
  border-color: #222;
}

#presets {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 10px;
}

#presets button { font-size: 11px; padding: 3px 8px; }

#canvas-wrap {
  border: 1px solid #ccc;
  background: #fff;
  line-height: 0;
}

svg { display: block; width: 100%; height: auto; }

#status {
  margin-top: 8px;
  color: #666;
  font-size: 11px;
  min-height: 1.4em;
}

#legend {
  max-width: 1060px;
  margin: 18px auto 0;
  white-space: pre-wrap;
  color: #777;
  font-size: 11px;
  line-height: 1.6;
  border-top: 1px solid #ddd;
  padding-top: 10px;
}

#legend a { color: #555; }

@media (max-width: 720px) {
  #app { flex-direction: column-reverse; }
  #panel { flex: 1 1 auto; width: 100%; }
}
</style>

<!-- No blank lines inside this block: markdown-it ends an HTML block at the
     first one and wraps whatever follows in a stray <p>. -->
<div id="app">
  <aside id="panel"></aside>
  <div id="stage">
    <div id="presets"></div>
    <div id="controls">
      <button id="btn-occlude">occlude: off</button>
      <button id="btn-invert">invert: off</button>
      <button id="btn-drift">drift: off</button>
      <button id="btn-repeat">repeat: off</button>
      <button id="btn-video">video: off</button>
      <button id="btn-reseed">reseed</button>
      <button id="btn-reset">reset</button>
      <button id="btn-link">copy link</button>
      <button id="btn-svg">export svg</button>
      <button id="btn-mp4">export mp4</button>
    </div>
    <div id="canvas-wrap"><svg id="svg"></svg></div>
    <div id="status"></div>
  </div>
</div>

<div id="legend">After <a href="https://turtletoy.net/turtle/65cb465053" target="_blank" rel="noopener">way wavy way</a> by ge1doot — a stack of horizontal lines, each one pushed off its baseline by a shared 2D noise field. The lines are close enough together that their overlap, not any single line, is what draws the form.
Every number below feeds one generator; the SVG on screen <em>is</em> the export, so what you tune is what you plot. State lives in the URL — <em>copy link</em> hands someone the exact drawing.
The <em>celeste</em> group adds a second layer: two ranks of a sine wave detuned against each other, after the organ stop of the same name. The detune is in cents and acts on the rate down the stack, so where the ranks fall out of phase the lines cancel to unison and a node prints as a line of stillness across the drawing. <em>drift</em> hands the detune to the noise field, so the ranks open out and close again.
<em>repeat</em> trades the displacement field for a stack that cannot cross: each line sits a positive gap below the last, with the noise deciding only how a band of <em>lines/rep</em> lines shares out its height. That height is fixed, so the band tiles down the page as an exact copy, and <em>contrast</em> sets how hard its lines bunch and spread.
<em>video</em> crops to a single band and steps through it one line per frame, each frame measured from the next line down, so the bunching rolls up through the frame like swell. After <em>lines/rep</em> frames the band is back where it started, so the loop closes exactly.</div>

<script>
// ─── Parameter schema ─────────────────────────────────────────────────────────
// The single source of truth: the panel UI, the defaults, the URL serialization
// and the clamping are all generated from this list. Adding a knob is one line
// here plus one use of `cfg.<id>` down in buildField().

const PARAMS = [
  { group: 'field', id: 'lines',     label: 'lines',     min: 1,     max: 600,  step: 1,     value: 300 },
  { group: 'field', id: 'samples',   label: 'samples',   min: 2,     max: 400,  step: 1,     value: 201 },
  { group: 'field', id: 'spacing',   label: 'spacing',   min: -2,    max: 2,    step: 0.01,  value: 0.1 },
  { group: 'field', id: 'amplitude', label: 'amplitude', min: 0,     max: 400,  step: 1,     value: 200 },

  { group: 'noise', id: 'scaleX',    label: 'scale x',   min: 0.001, max: 0.2,  step: 0.001, value: 0.01 },
  { group: 'noise', id: 'scaleY',    label: 'scale y',   min: 0.001, max: 0.2,  step: 0.001, value: 0.01 },
  { group: 'noise', id: 'octaves',   label: 'octaves',   min: 1,     max: 8,    step: 1,     value: 3 },
  { group: 'noise', id: 'warp',      label: 'warp',      min: 0,     max: 200,  step: 1,     value: 0 },
  { group: 'noise', id: 'envelope',  label: 'envelope',  min: 0,     max: 6,    step: 0.1,   value: 0 },
  { group: 'noise', id: 'seed',      label: 'seed',      min: 0,     max: 9999, step: 1,     value: 1 },

  // Two ranks of a sine wave, detuned against each other — an organ celeste.
  // `amp` 0 switches the whole layer off, so it costs nothing when unused.
  { group: 'celeste', id: 'celAmp',    label: 'amp mm',    min: 0,   max: 100,  step: 0.5,   value: 0 },
  { group: 'celeste', id: 'celCycles', label: 'cycles x',  min: 0,   max: 80,   step: 0.25,  value: 3 },
  { group: 'celeste', id: 'celPeriod', label: 'lines/cyc', min: 2,   max: 64,   step: 0.5,   value: 8 },
  { group: 'celeste', id: 'celDetune', label: 'detune ¢',  min: 0,   max: 1200, step: 1,     value: 14 },

  // Only read with `repeat` on. The band of `period` lines is tiled down the
  // page as an exact copy, every `period · spacing` mm; `contrast` sets how
  // hard the lines inside the band bunch and spread.
  { group: 'repeat', id: 'period',   label: 'lines/rep', min: 1,   max: 300,  step: 1,     value: 24 },
  { group: 'repeat', id: 'contrast', label: 'contrast',  min: 0,   max: 12,   step: 0.1,   value: 3 },

  // Only read with `repeat` and `video` on. The frame is one band tall, and the
  // loop is one band long: `period` frames, one line per frame.
  { group: 'video',  id: 'fps',      label: 'fps',       min: 1,   max: 60,   step: 1,     value: 12 },
  { group: 'video',  id: 'videoPx',  label: 'width px',  min: 240, max: 3840, step: 2,     value: 1080 },
  { group: 'video',  id: 'loops',    label: 'loops',     min: 1,   max: 20,   step: 1,     value: 1 },

  { group: 'ink',   id: 'weight',    label: 'weight mm', min: 0.05,  max: 4,    step: 0.05,  value: 0.4 },
  { group: 'ink',   id: 'opacity',   label: 'opacity',   min: 0.02,  max: 1,    step: 0.01,  value: 0.33 },

  { group: 'page',  id: 'width',     label: 'width mm',  min: 20,    max: 1000, step: 1,     value: 200 },
  { group: 'page',  id: 'height',    label: 'height mm', min: 20,    max: 1000, step: 1,     value: 200 },
  // Left/right only: the vertical extent belongs to amplitude and spacing, and
  // reserving space there could only mean clipping the drawing.
  { group: 'page',  id: 'margin',    label: 'side mm',   min: 0,     max: 100,  step: 1,     value: 0 },
];

// Booleans live outside PARAMS because they render as buttons, not sliders.
const TOGGLES = [
  { id: 'occlude', value: false, btn: 'btn-occlude', label: 'occlude' },
  { id: 'invert',  value: false, btn: 'btn-invert',  label: 'invert' },
  // Hand the detune over to the noise field, so the two ranks drift apart and
  // return to unison instead of holding a fixed interval.
  { id: 'drift',   value: false, btn: 'btn-drift',   label: 'drift' },
  // Swap the displacement field for a stack built from positive gaps, so lines
  // never cross and a band of them can tile exactly. See buildStack().
  { id: 'repeat',  value: false, btn: 'btn-repeat',  label: 'repeat' },
  // Animate the band: see the Video section.
  { id: 'video',   value: false, btn: 'btn-video',   label: 'video' },
];

const videoOn = c => c.repeat && c.video;

// Controls that mean nothing in the current mode are disabled, not hidden, so
// the panel keeps its shape when the mode flips.
const GROUP_DISABLED = {
  celeste: c => c.repeat,   // per-line phase would cross lines; off for now
  repeat:  c => !c.repeat,
  video:   c => !videoOn(c),
};
// In video the frame is one band: its height is the band, its line count is
// the period, and every frame is re-anchored so the shared undulation cancels.
const PARAM_DISABLED = {
  lines:     videoOn,
  amplitude: videoOn,
  height:    videoOn,
};
const TOGGLE_DISABLED = {
  occlude: c => c.repeat,   // lines that never cross hide nothing
  drift:   c => c.repeat,   // drift only drives the celeste
  video:   c => !c.repeat,  // the loop is the repeat
};

const PARAM_BY_ID = Object.fromEntries(PARAMS.map(p => [p.id, p]));

function defaultCfg() {
  const cfg = {};
  for (const p of PARAMS) cfg[p.id] = p.value;
  for (const t of TOGGLES) cfg[t.id] = t.value;
  return cfg;
}

// Named corners of the parameter space. Each is a sparse patch over the
// defaults, so a preset only names what it actually changes.
const PRESETS = {
  'original': {},
  'ridges':   { lines: 120, samples: 300, spacing: 1.2, amplitude: 60, scaleX: 0.02,
                scaleY: 0.05, octaves: 4, opacity: 1, weight: 0.3, occlude: true },
  'weave':    { lines: 400, samples: 240, spacing: 0.4, amplitude: 120, scaleX: 0.008,
                scaleY: 0.09, octaves: 2, opacity: 0.25, weight: 0.3 },
  'dunes':    { lines: 240, samples: 300, spacing: 0.5, amplitude: 150, scaleX: 0.006,
                scaleY: 0.012, octaves: 6, warp: 60, envelope: 1.2, opacity: 0.3 },
  'combing':  { lines: 300, samples: 320, spacing: 0.66, amplitude: 40, scaleX: 0.05,
                scaleY: 0.004, octaves: 2, opacity: 0.5, weight: 0.25 },

  // An honest 14¢ organ detune, made visible by spending 600 lines at 4 per
  // cycle — 150 cycles down the stack, where a line affords only ~40 across.
  // No noise at all: this one is pure interference.
  // 240 samples, not 400: at 3 cycles across the page that is still 80 per
  // cycle, and the saving halves the heaviest preset in the set.
  'unda maris': { lines: 600, samples: 240, spacing: 0.28, amplitude: 0, celAmp: 18,
                  celCycles: 3, celPeriod: 4, celDetune: 14, weight: 0.25, opacity: 0.5 },
  // The node widened to a semitone and laid over noise terrain, so the line of
  // stillness meanders with the landscape instead of running straight.
  'celeste':    { lines: 260, samples: 300, spacing: 0.5, amplitude: 90, scaleX: 0.012,
                  celAmp: 16, celCycles: 3, celPeriod: 8, celDetune: 100,
                  weight: 0.3, opacity: 0.5 },
  // Detune handed to the noise field: pools where the ranks open out, and
  // passages where they close back to unison and the node dissolves.
  'still lines':{ lines: 260, samples: 300, spacing: 0.5, amplitude: 60, scaleX: 0.008,
                  scaleY: 0.006, celAmp: 20, celCycles: 4, celPeriod: 7, celDetune: 220,
                  drift: true, weight: 0.3, opacity: 0.5 },

  // Repeat mode: a 30-line band of bunched strata, tiled 8 times.
  'strata':     { repeat: true, lines: 240, samples: 300, spacing: 0.7, amplitude: 40,
                  period: 30, contrast: 4, scaleX: 0.01, scaleY: 0.05, octaves: 3,
                  weight: 0.3, opacity: 0.8 },
  // Finer, harder-bunched band with warp folding the weights sideways.
  'grain':      { repeat: true, lines: 400, samples: 320, spacing: 0.45, amplitude: 20,
                  period: 80, contrast: 7, scaleX: 0.02, scaleY: 0.03, octaves: 4,
                  warp: 40, weight: 0.2, opacity: 0.6 },
  // Video: a 16:9 band of 60 lines, smooth enough down the stack (two cells,
  // two octaves) that the bunches roll rather than flicker. 5 s at 12 fps.
  'swell':      { repeat: true, video: true, width: 128, period: 60, spacing: 1.2,
                  contrast: 3, scaleX: 0.015, scaleY: 0.04, octaves: 2,
                  weight: 0.35, opacity: 0.9, fps: 12 },
};

const cfg = defaultCfg();

// ─── Noise ────────────────────────────────────────────────────────────────────
// ge1doot's gradient-ish value noise, with the permutation table filled from a
// seeded PRNG instead of Math.random so a given `seed` always redraws the same
// field. The table is random bytes rather than a shuffled permutation — that's
// the original, and the slight bias in it is part of the look.

function mulberry32(a) {
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Noise {
  constructor(seed, octaves) {
    const rnd = mulberry32(seed | 0);
    this.p = new Uint8Array(512);
    for (let i = 0; i < 512; i++) this.p[i] = rnd() * 256;
    this.octaves = octaves;
    // Octave amplitudes are 1/2, 1/4, 1/8 … so the sum falls short of 1 and
    // shrinks the field as octaves drop. Dividing it out keeps `amplitude`
    // meaning the same thing at every octave count.
    let e = 1, s = 0;
    for (let i = 0; i < octaves; i++) { e *= 0.5; s += e; }
    this.norm = s;
  }

  lerp(t, a, b) { return a + t * (b - a); }

  grad2d(i, x, y) {
    const v = (i & 1) === 0 ? x : y;
    return (i & 2) === 0 ? -v : v;
  }

  /**
   * `py`, when given, wraps the y lattice every `py` cells so the field
   * repeats exactly in y. The lattice index is wrapped before it is masked to
   * the table, so the period holds even when it is wider than the table.
   */
  noise2d(x2d, y2d, py) {
    const X = Math.floor(x2d) & 255;
    let Y = Math.floor(y2d), Y1;
    if (py) {
      Y = ((Y % py) + py) % py;
      Y1 = ((Y + 1) % py) & 255;
      Y &= 255;
    } else {
      Y &= 255;
      Y1 = Y + 1;
    }
    const x = x2d - Math.floor(x2d);
    const y = y2d - Math.floor(y2d);
    const fx = (3 - 2 * x) * x * x;   // smoothstep
    const fy = (3 - 2 * y) * y * y;
    const pa = this.p[X], pb = this.p[X + 1];
    return this.lerp(
      fy,
      this.lerp(fx, this.grad2d(this.p[pa + Y], x, y), this.grad2d(this.p[pb + Y], x - 1, y)),
      this.lerp(fx, this.grad2d(this.p[pa + Y1], x, y - 1), this.grad2d(this.p[pb + Y1], x - 1, y - 1))
    );
  }

  /** Fractal sum, normalized to roughly [0, 1]. `py`: optional y period, in base-octave cells. */
  noise(x, y, py) {
    let e = 1, k = 1, s = 0;
    for (let i = 0; i < this.octaves; ++i) {
      e *= 0.5;
      // Octave k samples at k·y, so its period in lattice cells is k·py.
      s += e * (1 + this.noise2d(k * x, k * y, py ? py * k : 0)) / 2;
      k *= 2;
    }
    return s / this.norm;
  }
}

// ─── Field ────────────────────────────────────────────────────────────────────
// Every line is sampled at the same x positions, and with warp off it is drawn
// there too, so all rows share one `xs` array. Warp pushes each point sideways,
// giving every row its own x positions — hence `xrows` alongside `rows`.

const NOISE_ORIGIN = 100;  // keep sampling away from the table's 0,0 corner
const TAU = Math.PI * 2;

// Detune is carried in cents, not as an absolute offset, so the beat rate scales
// with the carrier the way it does on an organ: double the frequency and the
// beating doubles with it. An offset in raw units would lose that.
const centsToRatio = cents => Math.pow(2, cents / 1200);

function buildField(c) {
  const N = Math.max(1, Math.round(c.lines));
  const S = Math.max(2, Math.round(c.samples));
  const field = new Noise(c.seed, Math.round(c.octaves));
  // A second, independent field displaces where the first one gets sampled.
  const warpField = c.warp > 0 ? new Noise(c.seed + 7919, Math.round(c.octaves)) : null;

  // ── Celeste: two ranks of a sine wave, detuned against each other ──────────
  // sin θ + sin(θr) = 2·sin(θ(1+r)/2)·cos(θ(r−1)/2): a carrier at the mean
  // frequency inside an envelope at half the difference. Where the envelope
  // crosses zero the ranks cancel and the whole stack collapses to unison — a
  // node, which prints as a line of stillness running across the drawing.
  //
  // The ratio acts on the *stack* rate, not on x, and that is the load-bearing
  // choice. Nulls across the drawing are `cycles·δ` along x but `lines·δ/period`
  // down the stack, and a page affords ~40 visible cycles along a line against
  // 600 lines here — so only the stack has the headroom to show an honest organ
  // detune (14¢ is δ≈0.008, needing lines/period ≳ 123) rather than an interval
  // wide enough to have stopped being a detune.
  const celeste = c.celAmp !== 0;
  const ratio = centsToRatio(c.celDetune);
  // Low octave count: the modulator wants to be a slow swell, not weather.
  const detuneField = celeste && c.drift ? new Noise(c.seed + 104729, 2) : null;

  // A narrow page and a wide margin can meet in the middle; keep a live strip
  // rather than letting x1 cross x0 and draw the field backwards.
  const margin = Math.min(c.margin, (c.width - 1) / 2);
  const x0 = margin;
  const x1 = c.width - margin;
  const cy = c.height / 2;

  const xs = new Float64Array(S);
  for (let j = 0; j < S; j++) xs[j] = x0 + (j / (S - 1)) * (x1 - x0);

  const rows = [];
  const xrows = [];
  for (let i = 0; i < N; i++) {
    const ny = NOISE_ORIGIN + i * c.scaleY;
    // Baseline drift, centered so changing `lines` doesn't walk the stack off
    // the page the way a raw i * spacing would.
    const base = cy + (i - (N - 1) / 2) * c.spacing;
    const ys = new Float64Array(S);
    const wx = warpField ? new Float64Array(S) : xs;

    for (let j = 0; j < S; j++) {
      const u = j / (S - 1);
      const sx = xs[j];
      if (warpField) {
        // Half-frequency warp: broad pushes rather than jitter. The terrain is
        // still sampled at sx, so the point carries its height sideways, and
        // the drawing itself shifts rather than just the lookup.
        const dx = (warpField.noise(NOISE_ORIGIN + sx * c.scaleX * 0.5, ny * 0.5) - 0.5) * c.warp;
        // Soft-limit the push to the room left before the page side it heads
        // toward: small pushes pass through untouched, big ones compress
        // against the edge instead of being clipped, and the ends stay pinned
        // to the margins because there is no room there at all.
        const room = dx > 0 ? x1 - sx : sx - x0;
        wx[j] = room > 0 ? sx + room * Math.tanh(dx / room) : sx;
      }
      const h = field.noise(NOISE_ORIGIN + sx * c.scaleX, ny) - 0.5;

      let cel = 0;
      if (celeste) {
        const theta = TAU * (u * c.celCycles + i / c.celPeriod);
        // With drift on the detune is driven by the field, so the ranks open out
        // and close back to unison; noise stops being the terrain and becomes
        // the modulator. noise() lands in ~[0,1], so 0 cents is reachable.
        const r = detuneField
          ? centsToRatio(c.celDetune * detuneField.noise(2 * NOISE_ORIGIN + sx * c.scaleX,
                                                         2 * NOISE_ORIGIN + i * c.scaleY))
          : ratio;
        // Both ranks share the spatial wave; only the stack rate is detuned.
        const theta2 = TAU * (u * c.celCycles + (i / c.celPeriod) * r);
        cel = c.celAmp * (Math.sin(theta) + Math.sin(theta2)) / 2;
      }

      // envelope 0 → sin^0 → flat 1. Higher values pinch the field shut at the
      // left and right edges, so the stack resolves back into plain rules.
      // It has to take the celeste with it, or the edges keep ringing.
      const env = c.envelope > 0 ? Math.pow(Math.sin(Math.PI * u), c.envelope) : 1;
      ys[j] = base + (h * c.amplitude + cel) * env;
    }
    rows.push(ys);
    xrows.push(wx);
  }

  return { xrows, rows, S };
}

// ─── Stack (repeat mode) ──────────────────────────────────────────────────────
// buildField displaces every line on its own, so neighbours cross wherever the
// noise changes between them by more than `spacing` — at the defaults, almost
// everywhere. Nothing short of clamping amplitude stops that, so repeat mode
// uses a different construction in which crossing is impossible:
//
//   y_{i+1}(x) = y_i(x) + g_i(x),   g_i(x) > 0
//
// The gaps come from noise weights w_k(x) = exp(contrast·(n − 0.5)), periodic
// over a band of K lines, normalized so each band sums to P = K·spacing:
//
//   g_i(x) = P · w_{i mod K}(x) / Σ_k w_k(x)
//
// Every column of K gaps then adds to exactly P, so line i+K is line i moved
// down by P at every x: the band tiles rigidly, with no seam. The noise only
// decides how each band's height is shared out among its lines.
//
// The band itself is periodic because the weight noise wraps its y lattice
// every L cells and the band's K lines are spread across exactly those L.

const MIN_GAP = 0.01;  // mm; a non-positive spacing would collapse the stack

function buildStack(c) {
  const N = Math.max(1, Math.round(c.lines));
  const S = Math.max(2, Math.round(c.samples));
  const K = Math.max(1, Math.round(c.period));
  const oct = Math.round(c.octaves);
  const field = new Noise(c.seed, oct);
  const warpField = c.warp > 0 ? new Noise(c.seed + 7919, oct) : null;
  // A separate field for the shared undulation, so it isn't correlated with
  // the weights through the table.
  const topField = new Noise(c.seed + 31337, oct);

  // scaleY becomes L/K, rounded so a band spans a whole number of cells.
  const L = Math.max(1, Math.round(K * c.scaleY));
  const gap = Math.max(MIN_GAP, Math.abs(c.spacing));
  const P = K * gap;

  const margin = Math.min(c.margin, (c.width - 1) / 2);
  const x0 = margin;
  const x1 = c.width - margin;
  const cy = c.height / 2;

  const xs = new Float64Array(S);
  for (let j = 0; j < S; j++) xs[j] = x0 + (j / (S - 1)) * (x1 - x0);

  const rows = [];
  for (let i = 0; i < N; i++) rows.push(new Float64Array(S));
  const w = new Float64Array(K);

  for (let j = 0; j < S; j++) {
    const u = j / (S - 1);
    const sx = xs[j];
    // Envelope blends the weights back to even and the undulation to flat, so
    // the stack resolves into plain rules at the edges.
    const env = c.envelope > 0 ? Math.pow(Math.sin(Math.PI * u), c.envelope) : 1;

    let sum = 0;
    for (let k = 0; k < K; k++) {
      const ny = NOISE_ORIGIN + (k * L) / K;
      let lx = sx;
      if (warpField) {
        // Warp moves where the weights are looked up, never where points are
        // drawn: shifting points sideways per row is what would cross them.
        lx += (warpField.noise(NOISE_ORIGIN + sx * c.scaleX * 0.5, ny, L) - 0.5) * c.warp;
      }
      const n = field.noise(NOISE_ORIGIN + lx * c.scaleX, ny, L);
      const wk = 1 + (Math.exp(c.contrast * (n - 0.5)) - 1) * env;
      w[k] = wk;
      sum += wk;
    }

    // One curve shared by every line moves the stack without crossing it.
    const top = (topField.noise(NOISE_ORIGIN + sx * c.scaleX, NOISE_ORIGIN) - 0.5) * c.amplitude * env;
    let y = cy - ((N - 1) * gap) / 2 + top;
    const scale = P / sum;
    for (let i = 0; i < N; i++) {
      rows[i][j] = y;
      y += w[i % K] * scale;
    }
  }

  return { xrows: rows.map(() => xs), rows, S };
}

// ─── Occlusion ────────────────────────────────────────────────────────────────
// Read the stack as a terrain lit from the front: the last line is nearest the
// viewer and every line hides whatever sits below its crest. Walking front to
// back with a per-column horizon turns the field from a transparent weave into
// a solid landscape, and breaks each line into the runs that survive.
//
// Warp gives each row its own x positions, so the horizon can't be indexed by
// sample. It lives on a fixed grid of page columns instead: each row is tested
// against it by interpolation, then rasterized into it segment by segment.

const HORIZON_OVERSAMPLE = 4;  // columns per sample: enough to hold a crest

function computeRuns(c, field) {
  const { xrows, rows, S } = field;
  const perRow = rows.map(() => []);

  if (!c.occlude || c.repeat) {
    for (let i = 0; i < rows.length; i++) perRow[i].push([0, S - 1]);
    return perRow;
  }

  const C = S * HORIZON_OVERSAMPLE;
  const scale = (C - 1) / c.width;
  const horizon = new Float64Array(C).fill(Infinity);

  const horizonAt = x => {
    const f = Math.min(C - 1, Math.max(0, x * scale));
    const k = Math.min(C - 2, Math.floor(f));
    const a = horizon[k], b = horizon[k + 1];
    // An unset column on either side means the horizon ends here: visible.
    if (a === Infinity || b === Infinity) return Infinity;
    return a + (f - k) * (b - a);
  };

  for (let i = rows.length - 1; i >= 0; i--) {
    const xs = xrows[i];
    const ys = rows[i];

    // Test the whole row before writing any of it, so a line folded back by
    // warp can't hide itself.
    let start = -1;
    for (let j = 0; j < S; j++) {
      if (ys[j] < horizonAt(xs[j])) {
        if (start < 0) start = j;
      } else if (start >= 0) {
        if (j - 1 > start) perRow[i].push([start, j - 1]);
        start = -1;
      }
    }
    if (start >= 0 && S - 1 > start) perRow[i].push([start, S - 1]);

    for (let j = 0; j < S - 1; j++) {
      let xa = xs[j] * scale, ya = ys[j];
      let xb = xs[j + 1] * scale, yb = ys[j + 1];
      if (xa > xb) { [xa, xb] = [xb, xa]; [ya, yb] = [yb, ya]; }
      const span = xb - xa;
      const kEnd = Math.min(C - 1, Math.floor(xb));
      for (let k = Math.max(0, Math.ceil(xa)); k <= kEnd; k++) {
        const y = span > 0 ? ya + ((k - xa) / span) * (yb - ya) : Math.min(ya, yb);
        if (y < horizon[k]) horizon[k] = y;
      }
    }
  }
  return perRow;
}

// ─── SVG ──────────────────────────────────────────────────────────────────────

const r2 = v => Math.round(v * 100) / 100;

// One <path> per line rather than one for the whole field: a self-overlapping
// path strokes as a single shape, so the overlaps would stop accumulating and
// `opacity` would lose its meaning. Runs from one line never overlap each
// other, so grouping them into that line's path is free.
function markup(c, field, perRow) {
  const { xrows, rows } = field;
  const paths = [];

  for (let i = 0; i < rows.length; i++) {
    const runs = perRow[i];
    if (runs.length === 0) continue;
    const xs = xrows[i];
    const ys = rows[i];
    const d = [];
    for (const [a, b] of runs) {
      const pts = new Array(b - a + 1);
      for (let j = a; j <= b; j++) pts[j - a] = `${r2(xs[j])} ${r2(ys[j])}`;
      d.push('M' + pts.join('L'));
    }
    paths.push(`<path d="${d.join('')}"/>`);
  }

  const bg = c.invert
    ? `<rect x="0" y="0" width="${r2(c.width)}" height="${r2(c.height)}" fill="#000"/>`
    : `<rect x="0" y="0" width="${r2(c.width)}" height="${r2(c.height)}" fill="#fff"/>`;

  const g = `<g fill="none" stroke="${c.invert ? '#fff' : '#000'}" stroke-width="${r2(c.weight)}"` +
            ` stroke-opacity="${r2(c.opacity)}" stroke-linecap="round" stroke-linejoin="round">` +
            paths.join('') + '</g>';

  return { inner: bg + g, pathCount: paths.length };
}

function exportSvg(c, inner) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<svg xmlns="http://www.w3.org/2000/svg" version="1.1" ` +
    `width="${r2(c.width)}mm" height="${r2(c.height)}mm" ` +
    `viewBox="0 0 ${r2(c.width)} ${r2(c.height)}">\n${inner}\n</svg>\n`;
}

// ─── Render ───────────────────────────────────────────────────────────────────

const svg = document.getElementById('svg');
const statusEl = document.getElementById('status');
let lastInner = '';
let lastPage = { width: cfg.width, height: cfg.height };  // what lastInner was drawn on
let pending = false;

function render() {
  if (videoOn(cfg)) {
    prepareVideo();
    drawVideoFrame();
    return;
  }
  stopVideo();

  const t0 = performance.now();

  const field = cfg.repeat ? buildStack(cfg) : buildField(cfg);
  const perRow = computeRuns(cfg, field);
  const { inner, pathCount } = markup(cfg, field, perRow);

  svg.setAttribute('viewBox', `0 0 ${r2(cfg.width)} ${r2(cfg.height)}`);
  svg.innerHTML = inner;
  lastInner = inner;
  lastPage = { width: cfg.width, height: cfg.height };

  const runCount = perRow.reduce((n, r) => n + r.length, 0);
  const pointCount = perRow.reduce((n, r) => n + r.reduce((m, [a, b]) => m + (b - a + 1), 0), 0);
  statusEl.textContent =
    `${pathCount} paths · ${runCount} strokes · ${pointCount.toLocaleString()} points · ` +
    `${Math.round(performance.now() - t0)} ms`;
}

// ─── Video ────────────────────────────────────────────────────────────────────
// The frame is one band tall (P = period · spacing) and frame f draws lines
// f … f+K relative to line f:
//
//   slot j of frame f = y_{f+j}(x) − y_f(x)
//
// Stepping f re-anchors the frame on the next line, so slot j moves by
// g_{f+j} − g_f: the bunching that lives at line m shows up at slot m − f and
// rolls up through the frame one slot per frame. Slots 0 and K are always flat
// at 0 and P (the band sums to P at every x), so they frame the picture, and
// frame K is frame 0 again because the gaps are K-periodic — the loop closes
// exactly, and the video also tiles vertically without a seam.

const anim = { stack: null, K: 0, P: 0, frame: 0, timer: 0 };

function prepareVideo() {
  const K = Math.max(1, Math.round(cfg.period));
  anim.K = K;
  anim.P = K * Math.max(MIN_GAP, Math.abs(cfg.spacing));
  // 2K lines: frame f reads lines f … f+K, and f runs to K − 1.
  anim.stack = buildStack({ ...cfg, lines: 2 * K });
  anim.frame %= K;
  clearInterval(anim.timer);
  anim.timer = setInterval(() => {
    anim.frame = (anim.frame + 1) % anim.K;
    drawVideoFrame();
  }, 1000 / cfg.fps);
}

function stopVideo() {
  clearInterval(anim.timer);
  anim.timer = 0;
}

function videoFrame(stack, K, f) {
  const { rows, xrows, S } = stack;
  const base = rows[f];
  const out = [];
  for (let j = 0; j <= K; j++) {
    const src = rows[f + j];
    const ys = new Float64Array(S);
    for (let s = 0; s < S; s++) ys[s] = src[s] - base[s];
    out.push(ys);
  }
  return { rows: out, xrows: out.map(() => xrows[0]), S };
}

function drawVideoFrame() {
  const t0 = performance.now();
  const page = { ...cfg, height: anim.P };
  const field = videoFrame(anim.stack, anim.K, anim.frame);
  const perRow = field.rows.map(() => [[0, field.S - 1]]);
  const { inner } = markup(page, field, perRow);

  svg.setAttribute('viewBox', `0 0 ${r2(page.width)} ${r2(page.height)}`);
  svg.innerHTML = inner;
  lastInner = inner;
  lastPage = { width: page.width, height: page.height };

  statusEl.textContent =
    `frame ${anim.frame + 1}/${anim.K} · ${r2(page.width)} × ${r2(anim.P)} mm · ` +
    `${(anim.K / cfg.fps).toFixed(2)} s loop · ${Math.round(performance.now() - t0)} ms`;
}

/** Canvas twin of markup(), for the encoder: one stroke per line so overlaps still accumulate. */
function paintFrame(ctx, c, field, W, H, P) {
  const sx = W / c.width, sy = H / P;
  ctx.globalAlpha = 1;
  ctx.fillStyle = c.invert ? '#000' : '#fff';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = c.invert ? '#fff' : '#000';
  ctx.globalAlpha = c.opacity;
  ctx.lineWidth = c.weight * sx;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const xs = field.xrows[0];
  for (const ys of field.rows) {
    ctx.beginPath();
    ctx.moveTo(xs[0] * sx, ys[0] * sy);
    for (let s = 1; s < field.S; s++) ctx.lineTo(xs[s] * sx, ys[s] * sy);
    ctx.stroke();
  }
}

// WebCodecs gives frame-exact timestamps, which a real-time MediaRecorder
// capture can't, and a seamless loop depends on that. The muxer is only
// fetched when someone actually exports.
const MP4_MUXER = 'https://cdn.jsdelivr.net/npm/mp4-muxer@5.2.2/+esm';
// High → Main → Baseline, highest levels first; the first one this browser
// will encode at the requested size wins.
const VIDEO_CODECS = ['avc1.640034', 'avc1.4d0034', 'avc1.42003e', 'avc1.42001f'];
const MAX_VIDEO_SIDE = 4096;
const even = n => Math.max(2, 2 * Math.round(n / 2));  // H.264 wants even sides

async function exportVideo(btn) {
  if (!videoOn(cfg) || !anim.stack) return;
  if (typeof VideoEncoder === 'undefined') { flash(btn, 'no WebCodecs here'); return; }

  // Snapshot: the preview keeps animating and the sliders stay live.
  const c = { ...cfg };
  const { stack, K, P } = anim;
  const label = btn.textContent;
  btn.disabled = true;

  try {
    const { Muxer, ArrayBufferTarget } = await import(MP4_MUXER);

    let W = even(c.videoPx);
    let H = even((c.videoPx * P) / c.width);
    const over = Math.max(W, H) / MAX_VIDEO_SIDE;
    if (over > 1) { W = even(W / over); H = even(H / over); }

    let config = null;
    for (const codec of VIDEO_CODECS) {
      const cand = { codec, width: W, height: H, framerate: c.fps,
                     bitrate: Math.max(1e6, Math.round(W * H * c.fps * 0.3)) };
      if ((await VideoEncoder.isConfigSupported(cand)).supported) { config = cand; break; }
    }
    if (!config) throw new Error(`no H.264 encoder for ${W}×${H}`);

    const muxer = new Muxer({
      target: new ArrayBufferTarget(),
      video: { codec: 'avc', width: W, height: H, frameRate: c.fps },
      fastStart: 'in-memory',
    });
    let failure = null;
    const encoder = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: e => { failure = e; },
    });
    encoder.configure(config);

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const total = K * Math.round(c.loops);
    const dt = 1e6 / c.fps;  // µs
    for (let n = 0; n < total; n++) {
      if (failure) throw failure;
      paintFrame(ctx, c, videoFrame(stack, K, n % K), W, H, P);
      const frame = new VideoFrame(canvas, { timestamp: Math.round(n * dt), duration: Math.round(dt) });
      encoder.encode(frame, { keyFrame: n % K === 0 });
      frame.close();
      if (n % 8 === 0) btn.textContent = `encoding ${Math.round((100 * n) / total)}%`;
      // Back-pressure: don't queue the whole loop of frames in memory.
      while (encoder.encodeQueueSize > 4) await new Promise(r => setTimeout(r, 0));
    }
    await encoder.flush();
    if (failure) throw failure;
    encoder.close();
    muxer.finalize();

    download(new Blob([muxer.target.buffer], { type: 'video/mp4' }),
             `wavy-${c.seed}-${Date.now().toString(36)}.mp4`);
    btn.textContent = label;
    flash(btn, 'mp4 saved ✓');
  } catch (e) {
    console.error(e);
    btn.textContent = label;
    flash(btn, 'export failed');
  } finally {
    btn.disabled = !videoOn(cfg);
  }
}

// Sliders fire far faster than a 300-line field can be rebuilt; coalesce to one
// render per frame so dragging stays responsive at the top of the ranges.
function scheduleRender() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => { pending = false; render(); syncUrl(); });
}

// ─── URL state ────────────────────────────────────────────────────────────────
// Only non-defaults go in the hash, so a link stays short and a preset that
// matches the defaults produces a bare URL.

function syncUrl() {
  const base = defaultCfg();
  const parts = [];
  for (const p of PARAMS) if (cfg[p.id] !== base[p.id]) parts.push(`${p.id}=${cfg[p.id]}`);
  for (const t of TOGGLES) if (cfg[t.id] !== base[t.id]) parts.push(`${t.id}=${cfg[t.id] ? 1 : 0}`);
  const hash = parts.length ? '#' + parts.join('&') : '';
  history.replaceState(null, '', location.pathname + location.search + hash);
}

function readUrl() {
  const hash = location.hash.replace(/^#/, '');
  if (!hash) return;
  for (const pair of hash.split('&')) {
    const [k, v] = pair.split('=');
    if (PARAM_BY_ID[k]) {
      const n = parseFloat(v);
      if (Number.isFinite(n)) cfg[k] = clamp(PARAM_BY_ID[k], n);
    } else if (TOGGLES.some(t => t.id === k)) {
      cfg[k] = v === '1' || v === 'true';
    }
  }
}

function clamp(p, n) {
  return Math.min(p.max, Math.max(p.min, n));
}

// ─── Panel ────────────────────────────────────────────────────────────────────

const panel = document.getElementById('panel');
const btnMp4 = document.getElementById('btn-mp4');
const inputs = {};  // id → { range, number }
const sections = {};  // group → section element

for (const groupName of [...new Set(PARAMS.map(p => p.group))]) {
  const section = document.createElement('div');
  section.className = 'pgroup';
  sections[groupName] = section;

  const heading = document.createElement('h2');
  heading.textContent = groupName;
  section.appendChild(heading);

  for (const p of PARAMS.filter(q => q.group === groupName)) {
    const row = document.createElement('div');
    row.className = 'prow';

    const name = document.createElement('span');
    name.className = 'pname';
    name.textContent = p.label;

    const number = document.createElement('input');
    number.type = 'number';
    Object.assign(number, { min: p.min, max: p.max, step: p.step, value: cfg[p.id] });

    const range = document.createElement('input');
    range.type = 'range';
    Object.assign(range, { min: p.min, max: p.max, step: p.step, value: cfg[p.id] });

    const commit = (raw) => {
      const n = parseFloat(raw);
      if (!Number.isFinite(n)) return;
      cfg[p.id] = clamp(p, n);
      range.value = cfg[p.id];
      number.value = cfg[p.id];
      scheduleRender();
    };

    range.addEventListener('input', () => commit(range.value));
    // `change` rather than `input` on the number field, so a half-typed "12"
    // on the way to "120" doesn't trigger a render at 12.
    number.addEventListener('change', () => commit(number.value));

    row.append(name, number, range);
    section.appendChild(row);
    inputs[p.id] = { range, number };
  }

  panel.appendChild(section);
}

/** Push cfg back out to every control — after a preset, reseed or reset. */
function syncPanel() {
  for (const p of PARAMS) {
    const off = !!(GROUP_DISABLED[p.group]?.(cfg) || PARAM_DISABLED[p.id]?.(cfg));
    inputs[p.id].range.value = cfg[p.id];
    inputs[p.id].number.value = cfg[p.id];
    inputs[p.id].range.disabled = off;
    inputs[p.id].number.disabled = off;
  }
  for (const [group, section] of Object.entries(sections)) {
    section.classList.toggle('off', !!GROUP_DISABLED[group]?.(cfg));
  }
  for (const t of TOGGLES) {
    const btn = document.getElementById(t.btn);
    btn.textContent = `${t.label}: ${cfg[t.id] ? 'on' : 'off'}`;
    btn.classList.toggle('active', cfg[t.id]);
    btn.disabled = !!TOGGLE_DISABLED[t.id]?.(cfg);
  }
  btnMp4.disabled = !videoOn(cfg);
}

// ─── Presets ──────────────────────────────────────────────────────────────────

const presetsEl = document.getElementById('presets');
for (const [name, patch] of Object.entries(PRESETS)) {
  const btn = document.createElement('button');
  btn.textContent = name;
  btn.addEventListener('click', () => {
    Object.assign(cfg, defaultCfg(), patch);
    syncPanel();
    scheduleRender();
  });
  presetsEl.appendChild(btn);
}

// ─── Controls ─────────────────────────────────────────────────────────────────

for (const t of TOGGLES) {
  document.getElementById(t.btn).addEventListener('click', () => {
    cfg[t.id] = !cfg[t.id];
    syncPanel();
    scheduleRender();
  });
}

document.getElementById('btn-reseed').addEventListener('click', () => {
  cfg.seed = Math.floor(Math.random() * 10000);
  syncPanel();
  scheduleRender();
});

document.getElementById('btn-reset').addEventListener('click', () => {
  Object.assign(cfg, defaultCfg());
  syncPanel();
  scheduleRender();
});

function flash(btn, text) {
  const was = btn.textContent;
  btn.textContent = text;
  setTimeout(() => { btn.textContent = was; }, 1100);
}

const btnLink = document.getElementById('btn-link');
btnLink.addEventListener('click', async () => {
  syncUrl();
  try {
    await navigator.clipboard.writeText(location.href);
    flash(btnLink, 'copied ✓');
  } catch {
    flash(btnLink, location.href);
  }
});

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  // Some browsers read the blob asynchronously after click(), so don't revoke yet.
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const btnSvg = document.getElementById('btn-svg');
btnSvg.addEventListener('click', () => {
  // lastPage, not cfg: in video the drawing is one band tall, not the page.
  download(new Blob([exportSvg(lastPage, lastInner)], { type: 'image/svg+xml' }),
           `wavy-${cfg.seed}-${Date.now().toString(36)}.svg`);
  flash(btnSvg, 'svg saved ✓');
});

btnMp4.addEventListener('click', () => exportVideo(btnMp4));

// ─── Boot ─────────────────────────────────────────────────────────────────────

readUrl();
syncPanel();
render();
</script>
