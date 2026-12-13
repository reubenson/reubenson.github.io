// The touch-surface illustration on the support page (/unda-maris/).
//
// The plate is one gold rectangle cut by the lines drawn in docs/trace-path.svg
// (the owner's Inkscape file, read as it is, with no copy of it here). N cuts,
// each running from the left edge to the right, make N+1 electrodes: everything
// between consecutive cuts. This module fetches that file, builds the electrodes
// as the negatives of the cuts, and lights them under a fingertip that follows
// the pointer (hover, drag or tap; nothing moves on its own): every electrode's
// brightness is its share of what the fingertip covers, measured on the real cut
// pattern, so it shows the cross-fade the interlocking fingers produce.
//
// Mounts on every   <figure class="unda-touch-plate" data-src="…/trace-path.svg">
// Optional:         data-flip   rotates the plate 180° (which end faces up).
//
// The file is read as drawn: <polyline>, <polygon> or straight-line <path>
// elements, with any transforms on them or their groups. Its viewBox is ignored.
// Curves are refused. Edit it in Inkscape freely; the page follows.
// Exported to the site by tools/support-page/export.mjs; preview locally with
// tools/touch-plate/index.html (see the README next to it).

const NS = 'http://www.w3.org/2000/svg';

// Board colour, and the copper from unlit to fully lit: an electrode's level
// (0..1) sets its luminance between the two, all electrodes the same gold.
const SUBSTRATE = '#1d1e1b';
const GOLD_DIM = [92, 76, 42];
const GOLD_LIT = [255, 232, 168];

// Fingertip model: a round Gaussian footprint of this σ, in plate units (the
// file's own: 0.25 mm in the current drawing, so σ ≈ 0.8 mm). Drawn as a circle
// of radius FINGER_DRAWN × σ.
const FINGER_SIGMA = 3.2;
const FINGER_DRAWN = 2.2;
const FINGER_SHADE = '#0b0b09';
const FINGER_BLUR = 0.9;      // its edge's blur, σ in plate units

// Smoothing time constants (seconds), so fast cursor movement doesn't flicker:
// the fingertip glides after the pointer, and each electrode's brightness eases
// toward its new share (this also fades the plate in and out).
const TAU_POSITION = 0.07;
const TAU_LEVEL = 0.09;

// --- reading the drawing ------------------------------------------------------

const I = [1, 0, 0, 1, 0, 0];
const mul = (m, n) => [
    m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];
const apply = (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

function parseTransform(str) {
    let m = I;
    for (const [, fn, args] of (str || '').matchAll(/(\w+)\s*\(([^)]*)\)/g)) {
        const a = args.split(/[\s,]+/).filter(Boolean).map(Number);
        let t;
        switch (fn) {
            case 'matrix': t = a; break;
            case 'translate': t = [1, 0, 0, 1, a[0], a[1] || 0]; break;
            case 'scale': t = [a[0], 0, 0, a[1] ?? a[0], 0, 0]; break;
            case 'rotate': {
                const r = (a[0] * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
                t = [c, s, -s, c, 0, 0];
                if (a.length === 3) t = mul(mul([1, 0, 0, 1, a[1], a[2]], t), [1, 0, 0, 1, -a[1], -a[2]]);
                break;
            }
            default: throw new Error(`unsupported transform ${fn}()`);
        }
        m = mul(m, t);
    }
    return m;
}

// A straight-line path (M/L/H/V/Z, either case), which is what Inkscape turns a
// polyline into once it is edited.
function pathPoints(d) {
    const tok = d.match(/[a-z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/gi) || [];
    const pts = [];
    let x = 0, y = 0, cmd = '', i = 0, start = null;
    const num = () => Number(tok[i++]);
    while (i < tok.length) {
        if (/[a-z]/i.test(tok[i])) cmd = tok[i++];
        const rel = cmd === cmd.toLowerCase();
        switch (cmd.toUpperCase()) {
            case 'M': case 'L': {
                const nx = num(), ny = num();
                x = rel ? x + nx : nx; y = rel ? y + ny : ny;
                if (cmd.toUpperCase() === 'M') { start = [x, y]; cmd = rel ? 'l' : 'L'; }
                break;
            }
            case 'H': { const n = num(); x = rel ? x + n : n; break; }
            case 'V': { const n = num(); y = rel ? y + n : n; break; }
            case 'Z': if (start) [x, y] = start; break;
            default: throw new Error(`path command ${cmd} is not a straight line`);
        }
        pts.push([x, y]);
    }
    return pts;
}

function strokeWidth(el) {
    for (let n = el; n && n.getAttribute; n = n.parentNode) {
        const m = (n.getAttribute('style') || '').match(/stroke-width\s*:\s*([\d.]+)/);
        const w = m ? m[1] : n.getAttribute('stroke-width');
        if (w) return Number(w);
    }
    return 1;
}

// The drawing → the plate: { W, H, cuts, cutWidth, electrodes }, in plate units
// with the origin at the plate's top-left corner.
export function plateFromSvg(text) {
    const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
    if (doc.querySelector('parsererror')) throw new Error('not an SVG file');
    const els = [...doc.querySelectorAll('polyline, polygon, path')];
    if (!els.length) throw new Error('no lines in the drawing');

    let widths = [];
    let cuts = els.map((el) => {
        let m = I;
        for (let n = el; n && n.getAttribute; n = n.parentNode) {
            if (n.tagName === 'svg') break;
            m = mul(parseTransform(n.getAttribute('transform')), m);
        }
        const local = el.tagName === 'path'
            ? pathPoints(el.getAttribute('d') || '')
            : (el.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number)
                .reduce((a, v, i) => (i % 2 ? a[a.length - 1].push(v) : a.push([v]), a), []);
        widths.push(strokeWidth(el) * Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])));
        return local.map((p) => apply(m, p));
    });

    const xs = cuts.flat().map((p) => p[0]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs);
    const tol = (x1 - x0) * 0.01;
    cuts = cuts.map((c, i) => {
        if (Math.abs(c[0][0] - x1) < tol && Math.abs(c[c.length - 1][0] - x0) < tol) c = [...c].reverse();
        if (Math.abs(c[0][0] - x0) > tol || Math.abs(c[c.length - 1][0] - x1) > tol) {
            throw new Error(`line ${i + 1} does not run from one edge of the plate to the other`);
        }
        return c;
    });
    const top = (c) => Math.min(...c.map((p) => p[1]));
    const bottom = (c) => Math.max(...c.map((p) => p[1]));
    cuts.sort((a, b) => top(a) - top(b));
    const gaps = cuts.slice(1).map((c, i) => top(c) - bottom(cuts[i]));
    if (gaps.some((g) => g <= 0)) throw new Error('two lines overlap; each cut needs its own band');

    // The plate's border above the first cut and below the last: the same as the
    // spacing between cuts, so every electrode's spine is as wide as the others.
    const margin = gaps.length ? gaps.reduce((a, b) => a + b) / gaps.length : 4;
    const y0 = top(cuts[0]) - margin;
    const r = (v) => Math.round(v * 100) / 100;
    cuts = cuts.map((c) => c.map(([x, y]) => [r(x - x0), r(y - y0)]));
    const W = r(x1 - x0), H = r(bottom(cuts[cuts.length - 1]) + margin);

    const edges = [[[0, 0], [W, 0]], ...cuts, [[0, H], [W, H]]];
    const electrodes = edges.slice(1).map((lower, i) => [...edges[i], ...[...lower].reverse()]);
    return { W, H, cuts, cutWidth: Math.max(...widths), electrodes };
}

// Per electrode, a W×H map of how much copper each plate unit holds (0..1),
// cuts removed. A fingertip's coupling is then a weighted sum over these.
function copperMaps(plate) {
    const w = Math.ceil(plate.W), h = Math.ceil(plate.H);
    const cv = typeof OffscreenCanvas !== 'undefined'
        ? new OffscreenCanvas(w, h)
        : Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = cv.getContext('2d', { willReadFrequently: true });
    return plate.electrodes.map((poly) => {
        g.globalCompositeOperation = 'source-over';
        g.clearRect(0, 0, w, h);
        g.beginPath();
        poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.closePath();
        g.fill();
        g.globalCompositeOperation = 'destination-out';
        g.lineWidth = plate.cutWidth;
        g.lineJoin = g.lineCap = 'round';
        for (const c of plate.cuts) {
            g.beginPath();
            c.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
            g.stroke();
        }
        const px = g.getImageData(0, 0, w, h).data;
        const map = new Float32Array(w * h);
        for (let i = 0; i < map.length; i++) map[i] = px[i * 4 + 3] / 255;
        return map;
    });
}

// Each electrode's share of the fingertip's coupling at (fx, fy); sums to 1
// while the fingertip is on the plate, and fades to 0 as it leaves.
function shares(maps, w, h, fx, fy) {
    const S = FINGER_SIGMA;
    const x0 = Math.max(0, Math.floor(fx - 3 * S)), x1 = Math.min(w, Math.ceil(fx + 3 * S));
    const y0 = Math.max(0, Math.floor(fy - 3 * S)), y1 = Math.min(h, Math.ceil(fy + 3 * S));
    const gx = [];
    for (let x = x0; x < x1; x++) gx.push(Math.exp(-(((x + 0.5 - fx) / S) ** 2) / 2));
    const cov = maps.map(() => 0);
    let full = 0;
    for (let y = y0; y < y1; y++) {
        const gy = Math.exp(-(((y + 0.5 - fy) / S) ** 2) / 2);
        for (let x = x0, j = 0; x < x1; x++, j++) {
            const wgt = gx[j] * gy, idx = y * w + x;
            full += wgt;
            for (let k = 0; k < maps.length; k++) cov[k] += maps[k][idx] * wgt;
        }
    }
    const total = cov.reduce((a, b) => a + b, 0);
    const onPlate = Math.min(1, full / (2 * Math.PI * S * S) / 0.5);
    return cov.map((c) => (total > 0 ? (c / total) * onPlate : 0));
}

// --- drawing it ---------------------------------------------------------------

const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (parent) parent.appendChild(e);
    return e;
};
const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
const pts = (p) => p.map(([x, y]) => `${x},${y}`).join(' ');

async function mount(fig) {
    const res = await fetch(fig.dataset.src, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`${fig.dataset.src}: HTTP ${res.status}`);
    const plate = plateFromSvg(await res.text());
    const { W, H } = plate;
    const n = plate.electrodes.length;
    const maps = copperMaps(plate);
    const mw = Math.ceil(W), mh = Math.ceil(H);

    // The board, a little larger than the plate.
    const B = 5;
    const svg = el('svg', {
        viewBox: `${-B} ${-B} ${W + 2 * B} ${H + 2 * B}`,
        role: 'img',
        'aria-label': `The touch-surface: ${plate.cuts.length} cuts through one gold plate make ${n} interlocking electrodes.`,
        style: 'display:block;width:100%;max-width:20rem;height:auto;margin:0 auto;cursor:crosshair;-webkit-user-select:none;user-select:none',
    });
    el('rect', { x: -B, y: -B, width: W + 2 * B, height: H + 2 * B, rx: 3, fill: SUBSTRATE }, svg);

    const g = el('g', fig.hasAttribute('data-flip') ? { transform: `rotate(180 ${W / 2} ${H / 2})` } : {}, svg);
    const polys = plate.electrodes.map((p) => el('polygon', { points: pts(p), fill: mix(GOLD_DIM, GOLD_LIT, 0) }, g));
    for (const c of plate.cuts) {
        el('polyline', {
            points: pts(c), fill: 'none', stroke: SUBSTRATE, 'stroke-width': plate.cutWidth,
            'stroke-linejoin': 'round', 'stroke-linecap': 'round',
        }, g);
    }
    // The fingertip: a soft, dark disc, like the shadow of a fingertip on the
    // copper, blurred a little so its edge doesn't compete with the cuts.
    const blurId = `unda-finger-${Math.random().toString(36).slice(2, 8)}`;
    const blur = el('filter', { id: blurId, x: '-50%', y: '-50%', width: '200%', height: '200%' }, el('defs', {}, svg));
    el('feGaussianBlur', { stdDeviation: FINGER_BLUR }, blur);
    const finger = el('circle', {
        r: FINGER_SIGMA * FINGER_DRAWN, fill: FINGER_SHADE, 'fill-opacity': 0.45,
        stroke: FINGER_SHADE, 'stroke-opacity': 0.7, 'stroke-width': 1,
        filter: `url(#${blurId})`, opacity: 0,
    }, g);

    fig.prepend(svg);

    // --- following the pointer
    // A mouse lights the plate while it hovers and lets go when it leaves; a
    // finger or pen lights it while pressed and leaves the last spot lit (a tap
    // is otherwise gone before it is seen). Drawing runs only while something
    // is still easing toward the pointer.
    let target = null;               // where the pointer is, in plate units, or null
    let pos = null;                  // where the fingertip is drawn
    const levels = plate.electrodes.map(() => 0);
    let vis = 0;
    let raf = 0, last = null;

    function frame(now) {
        raf = 0;
        const dt = last === null ? 1 / 60 : Math.min(0.1, (now - last) / 1000);
        last = now;
        const ease = (tau) => 1 - Math.exp(-dt / tau);

        if (target) {
            if (!pos) pos = { ...target };
            pos.x += (target.x - pos.x) * ease(TAU_POSITION);
            pos.y += (target.y - pos.y) * ease(TAU_POSITION);
        }
        const goal = target && pos ? shares(maps, mw, mh, pos.x, pos.y) : levels.map(() => 0);
        let moving = target && pos && Math.hypot(target.x - pos.x, target.y - pos.y) > 0.05;
        goal.forEach((lv, k) => {
            levels[k] += (lv - levels[k]) * ease(TAU_LEVEL);
            if (Math.abs(lv - levels[k]) > 0.002) moving = true;
            polys[k].setAttribute('fill', mix(GOLD_DIM, GOLD_LIT, Math.pow(Math.max(0, levels[k]), 0.8)));
        });
        const visGoal = target ? 1 : 0;
        vis += (visGoal - vis) * ease(TAU_LEVEL);
        if (Math.abs(visGoal - vis) > 0.005) moving = true;
        if (pos) {
            finger.setAttribute('cx', pos.x);
            finger.setAttribute('cy', pos.y);
        }
        finger.setAttribute('opacity', vis);

        if (moving) wake();
        else {
            last = null;
            if (!target) pos = null;     // next entry starts at the pointer, not here
        }
    }
    function wake() { if (!raf) raf = requestAnimationFrame(frame); }
    const follow = (e) => {
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(g.getScreenCTM().inverse());
        target = { x: p.x, y: p.y };
        wake();
    };
    svg.addEventListener('pointerdown', follow);
    svg.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) follow(e); });
    svg.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { target = null; wake(); } });
}

for (const fig of document.querySelectorAll('figure.unda-touch-plate[data-src]')) {
    mount(fig).catch((err) => {
        console.error('touch-plate:', err);
        fig.classList.add('is-error');
    });
}
