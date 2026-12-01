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

/* Panel mode: the box hugs the panel, so its edge is the paper's edge. */
#canvas-wrap.panel { width: fit-content; max-width: 100%; }
#canvas-wrap.panel svg { max-width: 100%; }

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
      <button id="btn-panel">panel: off</button>
      <button id="btn-strip">strip: off</button>
      <button id="btn-shared">shared start: off</button>
      <button id="btn-reseed">reseed</button>
      <button id="btn-reset">reset</button>
      <button id="btn-link">copy link</button>
      <button id="btn-svg">export svg</button>
      <button id="btn-plot">export plot</button>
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
<em>video</em> crops to a single band and steps through it one line per frame, each frame measured from the next line down, so the bunching rolls up through the frame like swell. After <em>lines/rep</em> frames the band is back where it started, so the loop closes exactly.
<em>strip</em> prints the whole loop once, as a still, and films it through a window that slides down the paper with its top edge riding one line. Each column of the frame is just the strip shifted, so the waves come back from a photograph of the print, and the loop's length is set by how much strip the window has left to travel.
<em>shared start</em> opens every strip on the same window of lines, spaced by the <em>shared seed</em>, and lets only the rest of the band follow <em>seed</em>. Every strip then ends on the frame every other strip begins with, so a series of strips (same settings, different seeds) plays end to end in any order as one continuous film.</div>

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

  // Only read with `panel` on: the loop laid out for print, four 9:16 frames
  // to a panel. Inches, because that's what the printer and the paper speak.
  // panel # is clamped to the panel count when drawn (the max is a ceiling).
  { group: 'panel',  id: 'panelNo',  label: 'panel #',   min: 1,   max: 300,  step: 1,     value: 1 },
  { group: 'panel',  id: 'panelW',   label: 'width in',  min: 1,   max: 8.5,  step: 0.05,  value: 4 },
  { group: 'panel',  id: 'panelH',   label: 'height in', min: 1,   max: 11,   step: 0.05,  value: 7 },

  // Only read with `strip` on: one loop printed as a single static strip, filmed
  // through a window that slides down it. Inches again. The band's height on
  // paper is whatever the strip has left after the window, so `lines/rep` sets
  // the pitch rather than the other way round.
  { group: 'strip',  id: 'stripW',   label: 'width in',  min: 0.5, max: 8,    step: 0.05,  value: 2 },
  { group: 'strip',  id: 'stripH',   label: 'height in', min: 1,   max: 24,   step: 0.05,  value: 6 },
  { group: 'strip',  id: 'stripMark',label: 'marks in',  min: 0,   max: 1,    step: 0.05,  value: 0.25 },
  { group: 'strip',  id: 'aspect',   label: 'frame w:h', min: 0.3, max: 4,    step: 0.01,  value: 1.78 },
  { group: 'strip',  id: 'steps',    label: 'steps/line',min: 1,   max: 4,    step: 1,     value: 1 },
  // Only read with `shared` on. Keep every setting but `seed` the same across
  // a series: the shared lines are only identical if the rest of the field is.
  { group: 'strip',  id: 'sharedSeed', label: 'shared seed', min: 0, max: 9999, step: 1,   value: 1 },
  { group: 'strip',  id: 'blend',    label: 'blend lines', min: 0, max: 40,   step: 1,     value: 8 },
  // How uneven the shared lines are. Low keeps each strip free of the shared
  // seed's layout (see buildStack); 0 opens every strip on plain even rules.
  { group: 'strip',  id: 'sharedContrast', label: 'shared contrast', min: 0, max: 12, step: 0.1, value: 1 },

  { group: 'ink',   id: 'weight',    label: 'weight mm', min: 0.05,  max: 4,    step: 0.05,  value: 0.4 },
  { group: 'ink',   id: 'opacity',   label: 'opacity',   min: 0.02,  max: 1,    step: 0.01,  value: 0.33 },

  { group: 'page',  id: 'width',     label: 'width mm',  min: 20,    max: 1000, step: 1,     value: 200 },
  { group: 'page',  id: 'height',    label: 'height mm', min: 20,    max: 1000, step: 1,     value: 200 },
  // Left/right only: the vertical extent belongs to amplitude and spacing, and
  // reserving space there could only mean clipping the drawing.
  { group: 'page',  id: 'margin',    label: 'side mm',   min: 0,     max: 100,  step: 1,     value: 0 },
  // Blank paper kept clear around the drawing in the exported files only (svg
  // and plot), so a plotter or printer isn't asked to draw to the sheet's
  // edge. The document stays the same size and the drawing shrinks to fit
  // inside it; the preview and the mp4 don't change.
  { group: 'page',  id: 'buffer',    label: 'buffer mm', min: 0,     max: 25,   step: 0.5,   value: 1 },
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
  // Lay the loop out for print instead of playing it: see the Panel section.
  { id: 'panel',   value: false, btn: 'btn-panel',   label: 'panel' },
  // Print the loop as one strip and film it through a sliding window: see Strip.
  { id: 'strip',   value: false, btn: 'btn-strip',   label: 'strip' },
  // Open every strip on the same lines so a series concatenates: see buildStack.
  { id: 'shared',  value: false, btn: 'btn-shared',  label: 'shared start' },
];

// panel and strip are two answers to the same question, so one switches the other off.
const EXCLUSIVE = { panel: 'strip', strip: 'panel' };

const videoOn = c => c.repeat && c.video;
const stripOn = c => videoOn(c) && c.strip;
const panelOn = c => videoOn(c) && c.panel && !c.strip;

// Controls that mean nothing in the current mode are disabled, not hidden, so
// the panel keeps its shape when the mode flips.
const GROUP_DISABLED = {
  celeste: c => c.repeat,   // per-line phase would cross lines; off for now
  repeat:  c => !c.repeat,
  video:   c => !videoOn(c),
  panel:   c => !panelOn(c),
  strip:   c => !stripOn(c),
};
// In video the frame is one band: its height is the band, its line count is
// the period, and every frame is re-anchored so the shared undulation cancels.
const PARAM_DISABLED = {
  lines:     videoOn,
  amplitude: videoOn,
  height:    videoOn,
  // A panel frame is 9:16 and a strip's width comes from its inches, so in
  // either the drawing width follows the band instead.
  width:     c => panelOn(c) || stripOn(c),
  sharedSeed: c => !(stripOn(c) && c.shared),
  blend:      c => !(stripOn(c) && c.shared),
  sharedContrast: c => !(stripOn(c) && c.shared),
};
const TOGGLE_DISABLED = {
  occlude: c => c.repeat,   // lines that never cross hide nothing
  drift:   c => c.repeat,   // drift only drives the celeste
  video:   c => !c.repeat,  // the loop is the repeat
  panel:   c => !videoOn(c),
  strip:   c => !videoOn(c),
  shared:  c => !stripOn(c),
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
  // Print: an 80-frame loop (10 s at 8 fps) as 20 panels of four. On paper the
  // line pitch is ~1.1 mm and the stroke ~0.4 mm, comfortable for a phone photo.
  'panel 80':   { repeat: true, video: true, panel: true, period: 80, spacing: 1,
                  contrast: 3, scaleX: 0.03, scaleY: 0.03, octaves: 2,
                  weight: 0.35, opacity: 0.9, fps: 8 },
  // One loop on a 2 × 6 in strip, filmed 16:9: 111 frames (13.9 s at 8 fps) at
  // a 1.0 mm pitch, ~14 px/line from a photo of a Letter sheet of strips.
  // Thinned from 139 lines after the first plot read as too dense; scale x/y
  // and weight are compensated so the field and the inked stroke (0.32 mm)
  // look the same, just with 20% fewer lines through them.
  'strip 16:9': { repeat: true, video: true, strip: true, period: 111, spacing: 1,
                  contrast: 3, scaleX: 0.0375, scaleY: 0.036, octaves: 2,
                  weight: 0.32, opacity: 1, fps: 8 },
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

  // Envelope blends the weights back to even and the undulation to flat, so
  // the stack resolves into plain rules at the edges.
  const envAt = j => (c.envelope > 0 ? Math.pow(Math.sin((Math.PI * j) / (S - 1)), c.envelope) : 1);

  // One band's weights at column sx, from a given field pair.
  const bandWeights = (f, wf, sx, env, out, contrast = c.contrast) => {
    let sum = 0;
    for (let k = 0; k < K; k++) {
      const ny = NOISE_ORIGIN + (k * L) / K;
      let lx = sx;
      if (wf) {
        // Warp moves where the weights are looked up, never where points are
        // drawn: shifting points sideways per row is what would cross them.
        lx += (wf.noise(NOISE_ORIGIN + sx * c.scaleX * 0.5, ny, L) - 0.5) * c.warp;
      }
      const n = f.noise(NOISE_ORIGIN + lx * c.scaleX, ny, L);
      out[k] = 1 + (Math.exp(contrast * (n - 0.5)) - 1) * env;
      sum += out[k];
    }
    return sum;
  };

  // gaps[j][k]: the gap below line k (mod K) at column j.
  const gaps = Array.from({ length: S }, () => new Float64Array(K));
  let sharedM = 0;

  if (!c.sharedOn) {
    const w = new Float64Array(K);
    for (let j = 0; j < S; j++) {
      const sum = bandWeights(field, warpField, xs[j], envAt(j), w);
      for (let k = 0; k < K; k++) gaps[j][k] = (P * w[k]) / sum;
    }
  } else {
    // ── Shared start band ─────────────────────────────────────────────────
    // Every strip in a series opens on the same lines, so any strip's last
    // frame runs straight into any other's first: the strips concatenate, in
    // any order, and each still loops alone. The first M lines are spaced as
    // the shared seed alone would space them; M is the fewest lines that fill
    // one window (sharedH) at every column. The lines after M take whatever
    // height is left (the shared lines are a partial sum of a band that totals
    // P, so there always is some) and share it by this seed's weights, eased
    // from the shared weights over `blend` lines at each end so the texture
    // doesn't switch abruptly mid-strip or at the seam into the next band.
    //
    // The catch: whatever height the shared lines take in a column, the rest
    // must make up, so every strip inherits the shared seed's large-scale
    // layout of tight and open columns. `sharedContrast` (lower than
    // `contrast`) keeps the shared lines closer to even, which leaves a
    // near-uniform remainder each seed can lay out freely.
    const sField = new Noise(c.sharedSeed, Math.round(c.octaves));
    const sWarp = c.warp > 0 ? new Noise(c.sharedSeed + 7919, Math.round(c.octaves)) : null;
    const sw = Array.from({ length: S }, () => new Float64Array(K));
    for (let j = 0; j < S; j++) {
      const sum = bandWeights(sField, sWarp, xs[j], envAt(j), sw[j], c.sharedContrast);
      for (let k = 0; k < K; k++) gaps[j][k] = (P * sw[j][k]) / sum;
    }
    const cum = new Float64Array(S);
    while (sharedM < K) {
      let lo = Infinity;
      for (let j = 0; j < S; j++) lo = Math.min(lo, cum[j]);
      if (lo >= c.sharedH) break;
      for (let j = 0; j < S; j++) cum[j] += gaps[j][sharedM];
      sharedM++;
    }

    const B = Math.max(0, Math.round(c.blend));
    const w = new Float64Array(K);
    for (let j = 0; j < S; j++) {
      bandWeights(field, warpField, xs[j], envAt(j), w);
      let rest = 0, sum = 0;
      for (let k = 0; k < sharedM; k++) rest += gaps[j][k];
      rest = P - rest;
      for (let k = sharedM; k < K; k++) {
        const t = Math.min(1, (k - sharedM + 1) / (B + 1), (K - k) / (B + 1));
        w[k] = sw[j][k] + t * (w[k] - sw[j][k]);
        sum += w[k];
      }
      for (let k = sharedM; k < K; k++) gaps[j][k] = (rest * w[k]) / sum;
    }
  }

  for (let j = 0; j < S; j++) {
    // One curve shared by every line moves the stack without crossing it.
    const top = (topField.noise(NOISE_ORIGIN + xs[j] * c.scaleX, NOISE_ORIGIN) - 0.5) * c.amplitude * envAt(j);
    let y = cy - ((N - 1) * gap) / 2 + top;
    const g = gaps[j];
    for (let i = 0; i < N; i++) {
      rows[i][j] = y;
      y += g[i % K];
    }
  }

  return { xrows: rows.map(() => xs), rows, S, sharedM };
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

// ─── Plot export ──────────────────────────────────────────────────────────────
// The on-screen SVG leans on nested <svg> viewports to place and clip frames,
// and on filled rects for paper and marks. A pen plotter reads neither: the
// AxiDraw software skips nested <svg> outright (unsupported element) and
// draws every rect as an outline. So the plot file is built separately, as
// bare polylines already mapped into page millimetres and clipped in
// geometry, under one Inkscape layer. Pen width is the pen's business; the
// stroke here only matters for viewing the file.

let lastPlot = null;  // { width, height, paths: [d…] }, millimetres

/**
 * Polylines from a field, mapped to the page by `map(x, y) → [x, y]` (mm) and
 * cut where they cross below `clipH` (drawing units). Lines here never run
 * above 0, so only the bottom edge needs clipping.
 */
function plotPaths(field, perRow, map, clipH = Infinity) {
  const out = [];
  const emit = pts => {
    if (pts.length < 2) return;
    out.push('M' + pts.map(([x, y]) => { const [px, py] = map(x, y); return `${r2(px)} ${r2(py)}`; }).join('L'));
  };
  for (let i = 0; i < field.rows.length; i++) {
    const xs = field.xrows[i], ys = field.rows[i];
    const cross = (p, q) => {
      const t = (clipH - ys[p]) / (ys[q] - ys[p]);
      return [xs[p] + t * (xs[q] - xs[p]), clipH];
    };
    for (const [a, b] of perRow[i]) {
      let cur = [];
      for (let j = a; j <= b; j++) {
        if (ys[j] <= clipH) {
          if (!cur.length && j > a && ys[j - 1] > clipH) cur.push(cross(j - 1, j));
          cur.push([xs[j], ys[j]]);
        } else if (cur.length) {
          cur.push(cross(j - 1, j));
          emit(cur);
          cur = [];
        }
      }
      emit(cur);
    }
  }
  return out;
}

const scaleMap = (sx, sy, tx = 0, ty = 0) => (x, y) => [tx + x * sx, ty + y * sy];
const fullRuns = field => field.rows.map(() => [[0, field.S - 1]]);

// `buffer` (mm) insets the drawing inside the same document: it is shrunk
// uniformly until it clears the buffer on every side, and centred. Uniform so
// the frame's aspect and the lines' proportions survive; on a long strip that
// means the short sides get exactly the buffer and the long ends a little more.
// Returns the transform attribute (or '') and the scale, for the status line.
function insetTransform(W, H, buffer) {
  if (!(buffer > 0)) return { attr: '', k: 1 };
  const k = Math.max(0.01, Math.min((W - 2 * buffer) / W, (H - 2 * buffer) / H));
  const tx = (W - k * W) / 2, ty = (H - k * H) / 2;
  // Four decimals on the scale: at 2 it would move a 150 mm strip by ~0.75 mm.
  return { attr: ` transform="translate(${r2(tx)} ${r2(ty)}) scale(${+k.toFixed(4)})"`, k };
}

// The layer carries the inset as a transform, which the AxiDraw software
// composes like any other, so the path coordinates stay the drawing's own.
// `meta` (the link, fps, seed and settings) rides along in <desc>, which the
// AxiDraw software skips, so the wavy-scans compose tool can read it back.
function plotSvg({ width, height, paths }, buffer = 0, meta = null) {
  const { attr } = insetTransform(width, height, buffer);
  const desc = meta
    ? `<desc id="wavy">${JSON.stringify(meta).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</desc>\n`
    : '';
  return `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" ` +
    `version="1.1" width="${r2(width)}mm" height="${r2(height)}mm" viewBox="0 0 ${r2(width)} ${r2(height)}">\n` + desc +
    `<g inkscape:groupmode="layer" inkscape:label="1 lines" fill="none" stroke="#000" ` +
    `stroke-width="0.3" stroke-linecap="round" stroke-linejoin="round"${attr}>\n` +
    paths.map(d => `<path d="${d}"/>`).join('\n') + `\n</g>\n</svg>\n`;
}

function exportSvg(c, inner, buffer = 0) {
  const { attr } = insetTransform(c.width, c.height, buffer);
  // The buffer is paper too, so it gets the same white as the page.
  const body = attr
    ? `<rect x="0" y="0" width="${r2(c.width)}" height="${r2(c.height)}" fill="#fff"/>` +
      `<g${attr}>${inner}</g>`
    : inner;
  return `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<svg xmlns="http://www.w3.org/2000/svg" version="1.1" ` +
    `width="${r2(c.width)}mm" height="${r2(c.height)}mm" ` +
    `viewBox="0 0 ${r2(c.width)} ${r2(c.height)}">\n${body}\n</svg>\n`;
}

// ─── Render ───────────────────────────────────────────────────────────────────

const svg = document.getElementById('svg');
const statusEl = document.getElementById('status');
let lastInner = '';
let lastPage = { width: cfg.width, height: cfg.height };  // what lastInner was drawn on
let pending = false;

function render() {
  // Physical size only applies to the panel; everything else fills the stage.
  svg.style.width = '';
  svg.parentElement.classList.toggle('panel', panelOn(cfg) || stripOn(cfg));
  if (stripOn(cfg)) {
    prepareStrip();
    return;
  }
  if (panelOn(cfg)) {
    stopVideo();
    drawPanel();
    return;
  }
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
  // Drawing units are already page millimetres here.
  lastPlot = { width: cfg.width, height: cfg.height, paths: plotPaths(field, perRow, scaleMap(1, 1)) };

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

// The encoder only sees `frameAt(n)` for n < `count`, framed W × H in drawing
// units, so video, panel and strip each hand it their own frames and an
// export always matches what's on screen. W is the page width in video mode,
// P · 9/16 in panel mode, and the strip's width in strip mode.
const anim = { stack: null, K: 0, P: 0, W: 0, H: 0, count: 0, frameAt: null, frame: 0, timer: 0 };

function prepareVideo() {
  const K = Math.max(1, Math.round(cfg.period));
  anim.K = K;
  anim.P = K * Math.max(MIN_GAP, Math.abs(cfg.spacing));
  anim.W = cfg.width;
  anim.H = anim.P;
  // 2K lines: frame f reads lines f … f+K, and f runs to K − 1.
  const stack = buildStack({ ...cfg, lines: 2 * K });
  anim.stack = stack;
  anim.count = K;
  anim.frameAt = f => videoFrame(stack, K, f);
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
  lastPlot = { width: page.width, height: page.height, paths: plotPaths(field, perRow, scaleMap(1, 1)) };

  statusEl.textContent =
    `frame ${anim.frame + 1}/${anim.K} · ${r2(page.width)} × ${r2(anim.P)} mm · ` +
    `${(anim.K / cfg.fps).toFixed(2)} s loop · ${Math.round(performance.now() - t0)} ms`;
}

// ─── Panel ────────────────────────────────────────────────────────────────────
// A print prototype: the loop's frames laid out four to a panel, in order,
// as 9:16 cells. The grid follows film-print-pro's (largest 9:16 cell that
// fits, centred, 0.06 in gutters) so a panel here is what a sheet cell would
// carry there. Paper margins and markers are deliberately not drawn yet.

const PANEL_GRID = { cols: 2, rows: 2, gutter: 0.06 };  // inches
const MM_PER_IN = 25.4;
// A 12 MP phone photo of one panel filling the frame: ~3000 px over 7 in.
const PHOTO_PX_PER_IN = 430;

function panelGeometry(c) {
  const { cols, rows, gutter } = PANEL_GRID;
  const pw = c.panelW, ph = c.panelH;
  const cellW = Math.max(0.01, Math.min((pw - (cols - 1) * gutter) / cols,
                                        ((ph - (rows - 1) * gutter) / rows) * (9 / 16)));
  const cellH = cellW * (16 / 9);
  const gridW = cols * cellW + (cols - 1) * gutter;
  const gridH = rows * cellH + (rows - 1) * gutter;
  return { pw, ph, cols, rows, gutter, cellW, cellH,
           x0: (pw - gridW) / 2, y0: (ph - gridH) / 2, perPanel: cols * rows };
}

function drawPanel() {
  const t0 = performance.now();
  const K = Math.max(1, Math.round(cfg.period));
  const P = K * Math.max(MIN_GAP, Math.abs(cfg.spacing));
  const W = P * (9 / 16);
  // The frame is 9:16, so the band is generated at that width; 2K lines because
  // frame f reads lines f … f+K.
  const c = { ...cfg, width: W, lines: 2 * K };
  const stack = buildStack(c);
  const g = panelGeometry(cfg);
  // Hand the same 9:16 stack to the encoder, so the mp4 is the printed frames.
  Object.assign(anim, { stack, K, P, W, H: P, count: K, frameAt: f => videoFrame(stack, K, f) });

  const count = Math.ceil(K / g.perPanel);
  inputs.panelNo.range.max = count;
  inputs.panelNo.number.max = count;
  if (cfg.panelNo > count) {
    cfg.panelNo = count;
    inputs.panelNo.range.value = inputs.panelNo.number.value = count;
  }
  const n = Math.max(1, Math.round(cfg.panelNo));
  const first = (n - 1) * g.perPanel;

  const mm = v => r2(v * MM_PER_IN);
  const cells = [];
  const plot = [];
  for (let s = 0; s < g.perPanel; s++) {
    const col = s % g.cols, row = Math.floor(s / g.cols);
    const x = g.x0 + col * (g.cellW + g.gutter);
    const y = g.y0 + row * (g.cellH + g.gutter);
    const f = first + s;
    if (f < K) {
      const field = videoFrame(stack, K, f);
      // Frame lines run exactly 0 … P, so the cell needs no clipping.
      plot.push(...plotPaths(field, fullRuns(field), scaleMap(
        (g.cellW * MM_PER_IN) / W, (g.cellH * MM_PER_IN) / P, x * MM_PER_IN, y * MM_PER_IN)));
      const { inner } = markup({ ...c, height: P }, field, field.rows.map(() => [[0, field.S - 1]]));
      // A nested <svg> clips to its viewport, so a frame can't bleed into the gutter.
      cells.push(`<svg x="${mm(x)}" y="${mm(y)}" width="${mm(g.cellW)}" height="${mm(g.cellH)}" ` +
                 `viewBox="0 0 ${r2(W)} ${r2(P)}">${inner}</svg>`);
    }
    // Keyline, like film-print-pro's: marks the cell even when it's empty.
    cells.push(`<rect x="${mm(x)}" y="${mm(y)}" width="${mm(g.cellW)}" height="${mm(g.cellH)}" ` +
               `fill="none" stroke="#bbb" stroke-width="0.1"/>`);
  }

  const pageW = g.pw * MM_PER_IN, pageH = g.ph * MM_PER_IN;
  const inner = `<rect x="0" y="0" width="${r2(pageW)}" height="${r2(pageH)}" fill="#fff"/>` + cells.join('');
  svg.setAttribute('viewBox', `0 0 ${r2(pageW)} ${r2(pageH)}`);
  // Roughly actual size: CSS inches are only as true as the screen's DPI.
  svg.style.width = `${g.pw}in`;
  svg.innerHTML = inner;
  lastInner = inner;
  lastPage = { width: pageW, height: pageH };
  lastPlot = { width: pageW, height: pageH, paths: plot };

  // What survives the trip: frame units scale to paper by cellH / P.
  const toPaperMm = (g.cellH * MM_PER_IN) / P;
  const pitchMm = (P / K) * toPaperMm;
  const strokeMm = cfg.weight * toPaperMm;
  const pxPerLine = (pitchMm / MM_PER_IN) * PHOTO_PX_PER_IN;
  statusEl.textContent =
    `panel ${n}/${count} · frames ${first + 1}–${Math.min(K, first + g.perPanel)} of ${K} · ` +
    `cell ${g.cellW.toFixed(2)} × ${g.cellH.toFixed(2)} in · pitch ${pitchMm.toFixed(2)} mm, ` +
    `stroke ${strokeMm.toFixed(2)} mm on paper · ~${pxPerLine.toFixed(0)} px/line in a photo · ` +
    `${(K / cfg.fps).toFixed(1)} s at ${cfg.fps} fps · ${Math.round(performance.now() - t0)} ms`;
}

// ─── Strip ────────────────────────────────────────────────────────────────────
// The whole loop printed once, as a static strip, and filmed afterwards
// through a window that slides down it. Frame F reads the strip with each
// column shifted so the window's top edge follows line F:
//
//   frame F at (x, v) = strip at (x, y_F(x) + v)
//
// which is exactly video mode's re-anchoring, done as a resample of a picture
// rather than a redraw — so it survives the trip through paper and a camera.
//
// With amplitude off, line 0 and line K are both flat, so the window travels
// exactly one band (P) and the strip needs P + one window height. The window
// can be shorter than the band (its bottom edge just crops), which is what
// decouples loop length from lines per frame: K = (usable − window) / pitch.
// `steps` moves the window a fraction of a line per frame — still a pure
// resample, so it multiplies frames without blending any.

// A phone photo of a Letter sheet of strips: ~4000 px over 11 in.
const STRIP_PHOTO_PX_PER_IN = 360;
const STRIP_GAP_IN = 0.5;     // preview: space between the strip and the frame
const STRIP_FRAME_ZOOM = 2;   // preview: the frame shown at twice paper size
const stripView = { dyn: null, sg: null };

function stripGeometry(c) {
  const K = Math.max(1, Math.round(c.period));
  const P = K * Math.max(MIN_GAP, Math.abs(c.spacing));
  const U = c.stripH - 2 * c.stripMark;  // usable height, in
  const h = c.stripW / c.aspect;         // window height, in
  const bandIn = U - h;                  // what the window travels: one band
  if (bandIn <= 0) return null;
  const s = bandIn / P;                  // paper inches per drawing unit
  return { K, P, U, h, bandIn, s, steps: Math.max(1, Math.round(c.steps)),
           W: c.stripW / s, hD: h / s, UD: U / s };
}

function stripFrame(stack, sg, F) {
  const { rows, xrows, S } = stack;
  const fi = Math.floor(F / sg.steps);
  const a = (F % sg.steps) / sg.steps;
  const r0 = rows[fi], r1 = rows[fi + 1];
  const base = new Float64Array(S);
  for (let s = 0; s < S; s++) base[s] = r0[s] + a * (r1[s] - r0[s]);
  const out = [];
  // Lines are ordered and never cross, so the first one wholly below the
  // window ends the frame.
  for (let j = fi; j < rows.length; j++) {
    const src = rows[j];
    const ys = new Float64Array(S);
    let lo = Infinity;
    for (let s = 0; s < S; s++) { ys[s] = src[s] - base[s]; if (ys[s] < lo) lo = ys[s]; }
    if (lo > sg.hD) break;
    out.push(ys);
  }
  return { rows: out, xrows: out.map(() => xrows[0]), S, base };
}

function prepareStrip() {
  stopVideo();
  const sg = stripGeometry(cfg);
  if (!sg) {
    svg.innerHTML = '';
    statusEl.textContent = 'the window is taller than the strip: widen the frame (w:h) or lengthen the strip';
    anim.frameAt = null;
    return;
  }
  // Amplitude would bend line 0, and the strip relies on it being flat.
  const c = { ...cfg, amplitude: 0, width: sg.W, lines: sg.K * (2 + Math.ceil(sg.hD / sg.P)),
              sharedOn: cfg.shared, sharedH: sg.hD };
  const stack = buildStack(c);
  stripView.sharedM = cfg.shared ? stack.sharedM : 0;
  const y0 = stack.rows[0][0];
  for (const r of stack.rows) for (let s = 0; s < r.length; s++) r[s] -= y0;

  // The print: every line from the flat line 0 down to the usable height.
  const printRows = [];
  for (const r of stack.rows) {
    let lo = Infinity;
    for (let s = 0; s < r.length; s++) if (r[s] < lo) lo = r[s];
    if (lo > sg.UD) break;
    printRows.push(r);
  }
  const printField = { rows: printRows, xrows: printRows.map(() => stack.xrows[0]), S: stack.S };
  const { inner: linesInner } = markup({ ...c, height: sg.UD }, printField,
                                       printRows.map(() => [[0, stack.S - 1]]));

  const mm = v => r2(v * MM_PER_IN);
  const sw = cfg.stripW, sh = cfg.stripH, mk = cfg.stripMark;
  // Placeholder registration marks in the reserved bands, until the real
  // scheme is decided.
  const q = Math.min(0.15, mk * 0.6);
  const marks = q > 0 ? [[0.1, (mk - q) / 2], [sw - 0.1 - q, (mk - q) / 2],
                         [0.1, sh - (mk + q) / 2], [sw - 0.1 - q, sh - (mk + q) / 2]]
    .map(([x, y]) => `<rect x="${mm(x)}" y="${mm(y)}" width="${mm(q)}" height="${mm(q)}" fill="#000"/>`).join('')
    : '';
  const lineViewport = `x="0" y="${mm(mk)}" width="${mm(sw)}" height="${mm(sg.U)}" viewBox="0 0 ${r2(sg.W)} ${r2(sg.UD)}"`;
  const stripOnly = `<rect x="0" y="0" width="${mm(sw)}" height="${mm(sh)}" fill="#fff"/>` +
                    `<svg ${lineViewport}>${linesInner}</svg>` + marks;

  // Preview: the strip at paper size, the frame beside it at twice that.
  const fx = sw + STRIP_GAP_IN;
  const fw = sw * STRIP_FRAME_ZOOM, fh = sg.h * STRIP_FRAME_ZOOM;
  const totalW = fx + fw, totalH = Math.max(sh, fh);
  svg.setAttribute('viewBox', `0 0 ${mm(totalW)} ${mm(totalH)}`);
  svg.style.width = `${totalW}in`;
  // With a shared start, mark where this strip's own lines begin (preview only).
  let sharedMark = '';
  if (stripView.sharedM > 0 && stripView.sharedM < stack.rows.length) {
    const r = stack.rows[stripView.sharedM], xs = stack.xrows[0];
    const d = 'M' + Array.from(r, (y, s) => `${r2(xs[s])} ${r2(y)}`).join('L');
    sharedMark = `<svg ${lineViewport}><path d="${d}" fill="none" stroke="#27f" stroke-width="1.5" ` +
                 `stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/></svg>`;
  }
  svg.innerHTML =
    `<rect x="0" y="0" width="${mm(totalW)}" height="${mm(totalH)}" fill="#f5f5f5"/>` +
    stripOnly + sharedMark +
    `<rect x="0" y="0" width="${mm(sw)}" height="${mm(sh)}" fill="none" stroke="#bbb" stroke-width="0.2"/>` +
    `<g id="strip-dyn"></g>`;
  stripView.dyn = svg.querySelector('#strip-dyn');
  stripView.sg = sg;
  stripView.c = c;
  stripView.lineViewport = lineViewport;
  stripView.frameViewport = `x="${mm(fx)}" y="0" width="${mm(fw)}" height="${mm(fh)}" viewBox="0 0 ${r2(sg.W)} ${r2(sg.hD)}"`;

  // export svg hands over the printable strip alone, at paper size.
  lastInner = stripOnly;
  lastPage = { width: sw * MM_PER_IN, height: sh * MM_PER_IN };
  // The plot: lines cut at the bottom of the usable height (the last few
  // straddle it), and the placeholder marks as outlined squares.
  const markPaths = q > 0 ? [[0.1, (mk - q) / 2], [sw - 0.1 - q, (mk - q) / 2],
                             [0.1, sh - (mk + q) / 2], [sw - 0.1 - q, sh - (mk + q) / 2]]
    .map(([x, y]) => `M${mm(x)} ${mm(y)}h${mm(q)}v${mm(q)}h${mm(-q)}Z`) : [];
  lastPlot = {
    width: sw * MM_PER_IN, height: sh * MM_PER_IN,
    paths: [...plotPaths(printField, fullRuns(printField),
                         scaleMap((sw * MM_PER_IN) / sg.W, (sg.U * MM_PER_IN) / sg.UD, 0, mk * MM_PER_IN),
                         sg.UD),
            ...markPaths],
  };

  const count = sg.K * sg.steps;
  Object.assign(anim, { stack, K: sg.K, P: sg.P, W: sg.W, H: sg.hD, count,
                        frameAt: F => stripFrame(stack, sg, F) });
  anim.frame %= count;
  drawStripFrame();
  anim.timer = setInterval(() => {
    anim.frame = (anim.frame + 1) % anim.count;
    drawStripFrame();
  }, 1000 / cfg.fps);
}

function drawStripFrame() {
  const { sg, c } = stripView;
  const field = stripFrame(anim.stack, sg, anim.frame);
  const xs = field.xrows[0];

  // The window on the strip: top edge along the current line, bottom edge
  // one window height below, in the strip's own drawing units.
  const top = [], bot = [];
  for (let s = 0; s < field.S; s++) {
    top.push(`${r2(xs[s])} ${r2(field.base[s])}`);
    bot.push(`${r2(xs[s])} ${r2(field.base[s] + sg.hD)}`);
  }
  const win = `<path d="M${top.join('L')}L${bot.reverse().join('L')}Z" fill="#d22" fill-opacity="0.12" ` +
              `stroke="#d22" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`;

  const { inner } = markup({ ...c, height: sg.hD }, field, field.rows.map(() => [[0, field.S - 1]]));
  stripView.dyn.innerHTML =
    `<svg ${stripView.lineViewport}>${win}</svg>` +
    `<svg ${stripView.frameViewport}>${inner}</svg>`;

  const toMm = sg.s * MM_PER_IN;
  const pitchMm = (sg.P / sg.K) * toMm;
  const px = (pitchMm / MM_PER_IN) * STRIP_PHOTO_PX_PER_IN;
  statusEl.textContent =
    `frame ${anim.frame + 1}/${anim.count} · ${(anim.count / cfg.fps).toFixed(1)} s at ${cfg.fps} fps · ` +
    `frame ${cfg.stripW} × ${sg.h.toFixed(2)} in · pitch ${pitchMm.toFixed(2)} mm` +
    `${pitchMm < 0.6 ? ' (tight)' : ''}, stroke ${(cfg.weight * toMm).toFixed(2)} mm on paper · ` +
    `~${px.toFixed(0)} px/line in a photo · ${Math.round(sg.h / sg.s / (sg.P / sg.K))} lines per frame` +
    sharedStatus(sg);
}

function sharedStatus(sg) {
  if (!cfg.shared) return '';
  const M = stripView.sharedM, B = Math.round(cfg.blend), own = sg.K - M;
  if (M >= sg.K) return ' · shared start fills the whole loop: nothing left to vary';
  return ` · lines 0–${M - 1} shared (seed ${cfg.sharedSeed}), ${own} own` +
         (own < 2 * B + 1 ? ` (shorter than the ${B}-line blends)` : '');
}

/** Canvas twin of markup(), for the encoder: one stroke per line so overlaps still accumulate. */
function paintFrame(ctx, c, field, W, H, P, frameW) {
  const sx = W / frameW, sy = H / P;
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
  if (!videoOn(cfg) || !anim.frameAt) return;
  if (typeof VideoEncoder === 'undefined') { flash(btn, 'no WebCodecs here'); return; }

  // Snapshot: the preview keeps animating and the sliders stay live.
  const c = { ...cfg };
  const { frameAt, count, H: frameH, W: frameW } = anim;
  const label = btn.textContent;
  btn.disabled = true;

  try {
    const { Muxer, ArrayBufferTarget } = await import(MP4_MUXER);

    let W = even(c.videoPx);
    let H = even((c.videoPx * frameH) / frameW);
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

    const total = count * Math.round(c.loops);
    const dt = 1e6 / c.fps;  // µs
    for (let n = 0; n < total; n++) {
      if (failure) throw failure;
      paintFrame(ctx, c, frameAt(n % count), W, H, frameH, frameW);
      const frame = new VideoFrame(canvas, { timestamp: Math.round(n * dt), duration: Math.round(dt) });
      encoder.encode(frame, { keyFrame: n % count === 0 });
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
    if (cfg[t.id] && EXCLUSIVE[t.id]) cfg[EXCLUSIVE[t.id]] = false;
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
  download(new Blob([exportSvg(lastPage, lastInner, cfg.buffer)], { type: 'image/svg+xml' }),
           `wavy-${cfg.seed}-${Date.now().toString(36)}.svg`);
  flash(btnSvg, 'svg saved ✓');
});

btnMp4.addEventListener('click', () => exportVideo(btnMp4));

const btnPlot = document.getElementById('btn-plot');
btnPlot.addEventListener('click', () => {
  if (!lastPlot) return;
  syncUrl();  // so the link in the file is this exact drawing
  const meta = { tool: 'wavy', v: 1, link: location.href, fps: cfg.fps, seed: cfg.seed, settings: { ...cfg } };
  download(new Blob([plotSvg(lastPlot, cfg.buffer, meta)], { type: 'image/svg+xml' }),
           `wavy-plot-${cfg.seed}-${Date.now().toString(36)}.svg`);
  flash(btnPlot, 'plot saved ✓');
});

// ─── Boot ─────────────────────────────────────────────────────────────────────

readUrl();
syncPanel();
render();
</script>
