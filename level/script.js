document.addEventListener('DOMContentLoaded', function () {
    'use strict';

    const NS = 'http://www.w3.org/2000/svg';
    const W = 800;
    const H = 460;
    const svg = document.getElementById('room');
    const checkButton = document.getElementById('checkButton');
    const hint = document.getElementById('hint');
    const result = document.getElementById('result');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const DIFFICULTY_NAMES = ['Easy', 'Mild', 'Tricky', 'Sneaky', 'Devious'];
    const PICTURES = [
        { sky: '#cfe6f5', land: '#7fb069', far: '#a9cf8f', sun: '#f6c85f' },
        { sky: '#f7d9c4', land: '#c97b4a', far: '#e0a77c', sun: '#fff1c1' },
        { sky: '#dbe9e1', land: '#4f8a6f', far: '#86b39c', sun: '#ffffff' },
        { sky: '#e7e1f2', land: '#6c6a9e', far: '#9a98c4', sun: '#f4b6a8' }
    ];
    const HINTS = {
        single: 'Drag left or right anywhere on the wall to tilt the frame. Let go gently. A fast flick makes it swing and settle somewhere else.',
        gallery: 'Drag a frame to move it, and use its ↻ handle to tilt it. Level all three, line up their tops, and space them evenly.'
    };

    // ---------- storage (prefixed so it never collides with Get Centered on the same site) ----------
    function save(key, value) {
        try { localStorage.setItem('onTheLevel_' + key, JSON.stringify(value)); } catch (e) { /* storage unavailable */ }
    }
    function load(key, fallback) {
        try {
            const raw = localStorage.getItem('onTheLevel_' + key);
            return raw === null ? fallback : JSON.parse(raw);
        } catch (e) {
            return fallback;
        }
    }

    let mode = load('mode', 'single');
    if (mode !== 'single' && mode !== 'gallery') mode = 'single';
    let stats = load('stats', {});
    if (typeof stats !== 'object' || stats === null) stats = {};

    function modeStats() {
        if (!stats[mode]) stats[mode] = { scores: [], high: 0, attempts: 0, last: 0 };
        return stats[mode];
    }

    // ---------- game state ----------
    let roomNumber = 1;
    let scene = null;
    let phase = 'play';
    let moved = false;
    let selected = 0;
    let drag = null;
    let animFrame = null;
    let refs = { frames: [], reveal: null };

    // ---------- helpers ----------
    function el(tag, attrs, parent) {
        const node = document.createElementNS(NS, tag);
        for (const key in attrs) node.setAttribute(key, attrs[key]);
        if (parent) parent.appendChild(node);
        return node;
    }
    function rand(a, b) { return a + Math.random() * (b - a); }
    function sign() { return Math.random() < 0.5 ? -1 : 1; }
    function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
    function clampAngle(a) { return clamp(a, -25, 25); }
    function difficulty() { return Math.min(5, 1 + Math.floor((roomNumber - 1) / 4)); }

    function svgPoint(event) {
        const pt = svg.createSVGPoint();
        pt.x = event.clientX;
        pt.y = event.clientY;
        return pt.matrixTransform(svg.getScreenCTM().inverse());
    }

    // ---------- scene setup ----------
    function newScene() {
        stopAnimation();
        const d = difficulty();
        const strength = 0.8 + d * 0.6;
        const distractors = {
            stripes: sign() * rand(0.4, 1) * strength,
            molding: d >= 2 ? sign() * rand(0.5, 1) * strength : 0,
            baseboard: d >= 2 ? sign() * rand(0.3, 0.8) * strength : 0,
            hasTrim: d >= 2,
            pictureTilt: d >= 3,
            decoy: (d >= 4 && mode === 'single') ? sign() * rand(2, 4) : null,
            decoySide: sign()
        };

        const frames = [];
        if (mode === 'single') {
            const start = sign() * rand(2, 8);
            frames.push({
                x: 400, y: 90, w: 220, h: 160,
                angle: start, target: start, vel: 0,
                pic: distractors.pictureTilt ? sign() * rand(1.5, 3.5) : 0,
                palette: Math.floor(Math.random() * PICTURES.length)
            });
        } else {
            const xs = [rand(130, 200), rand(340, 460), rand(600, 670)];
            for (let i = 0; i < 3; i++) {
                frames.push({
                    x: xs[i], y: rand(140, 300), w: rand(110, 160), h: rand(90, 150),
                    angle: sign() * rand(1, 6),
                    pic: distractors.pictureTilt ? sign() * rand(1.5, 3.5) : 0,
                    palette: (i + Math.floor(Math.random() * PICTURES.length)) % PICTURES.length
                });
            }
        }

        scene = { distractors, frames };
        phase = 'play';
        moved = false;
        selected = 0;
        drag = null;
        result.innerHTML = '';
        hint.textContent = HINTS[mode];
        checkButton.textContent = 'Check level';
        render();
        updateDisplay();
    }

    // ---------- drawing ----------
    function render() {
        svg.innerHTML = '';
        const dist = scene.distractors;
        const defs = el('defs', {}, svg);

        el('rect', { x: 0, y: 0, width: W, height: H, fill: '#f3ede2' }, svg);
        const stripes = el('g', { transform: 'rotate(' + dist.stripes + ' 400 230)' }, svg);
        for (let x = -600; x < 1400; x += 44) {
            el('rect', { x: x, y: -400, width: 20, height: 1300, fill: '#e7dcc8' }, stripes);
        }
        if (dist.hasTrim) {
            el('rect', { x: -100, y: 26, width: 1000, height: 18, fill: '#d9cfbd', transform: 'rotate(' + dist.molding + ' 400 35)' }, svg);
            el('rect', { x: -100, y: 412, width: 1000, height: 70, fill: '#cbbfa8', transform: 'rotate(' + dist.baseboard + ' 400 440)' }, svg);
        }
        if (dist.decoy !== null) drawDecoy(dist.decoy, 400 + dist.decoySide * 280);

        refs.frames = scene.frames.map(function (f, i) { return drawFrame(f, i, defs); });
        if (mode === 'single') {
            el('circle', { cx: scene.frames[0].x, cy: scene.frames[0].y, r: 5, fill: '#555', 'pointer-events': 'none' }, svg);
        }
        refs.reveal = el('g', { 'pointer-events': 'none' }, svg);
        applyTransforms();
    }

    function drawDecoy(angle, x) {
        const g = el('g', { transform: 'translate(' + x + ' 110) rotate(' + angle + ')', 'pointer-events': 'none' }, svg);
        el('polyline', { points: '-34,42 0,0 34,42', fill: 'none', stroke: '#6b6b6b', 'stroke-width': 1.5 }, g);
        el('rect', { x: -55, y: 34, width: 110, height: 80, fill: '#2f2f2f', rx: 2 }, g);
        el('rect', { x: -47, y: 42, width: 94, height: 64, fill: '#f2efe8' }, g);
        el('rect', { x: -30, y: 54, width: 60, height: 40, fill: '#d3c6b0' }, g);
        el('circle', { cx: x, cy: 110, r: 4, fill: '#555' }, svg);
    }

    function drawFrame(f, i, defs) {
        const single = mode === 'single';
        const g = el('g', { 'data-i': i, class: single ? '' : 'movable' }, svg);
        const top = single ? 45 : -f.h / 2;
        const left = -f.w / 2;
        const inset = 12;
        const pal = PICTURES[f.palette];

        if (single) {
            el('polyline', {
                points: (-f.w * 0.36) + ',' + (top + 12) + ' 0,0 ' + (f.w * 0.36) + ',' + (top + 12),
                fill: 'none', stroke: '#6b6b6b', 'stroke-width': 1.5
            }, g);
        }

        const sel = el('rect', {
            x: left - 8, y: top - 8, width: f.w + 16, height: f.h + 16, rx: 6,
            fill: 'none', stroke: '#1d9e75', 'stroke-width': 2, 'stroke-dasharray': '6 5', visibility: 'hidden'
        }, g);

        el('rect', { x: left, y: top, width: f.w, height: f.h, fill: '#7a4a1f', rx: 2 }, g);
        const clipId = 'clip' + i;
        const clip = el('clipPath', { id: clipId }, defs);
        el('rect', { x: left + inset, y: top + inset, width: f.w - inset * 2, height: f.h - inset * 2 }, clip);

        const pic = el('g', { 'clip-path': 'url(#' + clipId + ')' }, g);
        el('rect', { x: left, y: top, width: f.w, height: f.h, fill: pal.sky }, pic);
        el('circle', { cx: f.w * 0.2, cy: top + f.h * 0.32, r: f.h * 0.1, fill: pal.sun }, pic);
        const tilt = Math.tan(f.pic * Math.PI / 180);
        const farY = top + f.h * 0.52;
        const nearY = top + f.h * 0.64;
        el('polygon', {
            points: [left, farY + tilt * left - 6, 0, farY - 14, -left, farY + tilt * -left - 4, -left, top + f.h, left, top + f.h].reduce(pairUp, ''),
            fill: pal.far
        }, pic);
        el('polygon', {
            points: [left, nearY + tilt * left, -left, nearY + tilt * -left, -left, top + f.h, left, top + f.h].reduce(pairUp, ''),
            fill: pal.land
        }, pic);
        el('rect', {
            x: left + inset, y: top + inset, width: f.w - inset * 2, height: f.h - inset * 2,
            fill: 'none', stroke: 'rgba(0,0,0,0.25)', 'stroke-width': 1
        }, g);

        // bubble level (shown on reveal), sitting on the top edge of the frame
        const lw = Math.min(150, f.w * 0.7);
        const levelGroup = el('g', { visibility: 'hidden', 'pointer-events': 'none' }, g);
        el('rect', { x: -lw / 2, y: top - 20, width: lw, height: 18, rx: 9, fill: '#c8e39b', stroke: '#3b6d11', 'stroke-width': 1.5 }, levelGroup);
        el('line', { x1: -13, y1: top - 18, x2: -13, y2: top - 4, stroke: '#27500a', 'stroke-width': 1 }, levelGroup);
        el('line', { x1: 13, y1: top - 18, x2: 13, y2: top - 4, stroke: '#27500a', 'stroke-width': 1 }, levelGroup);
        const bubble = el('ellipse', { cx: 0, cy: top - 11, rx: 9, ry: 5, fill: '#f4fae9', stroke: '#3b6d11', 'stroke-width': 0.75 }, levelGroup);

        let handle = null;
        if (!single) {
            handle = el('g', { class: 'handle', transform: 'translate(' + (f.w / 2 + 16) + ' ' + (top - 16) + ')', visibility: 'hidden' }, g);
            el('circle', { r: 15, fill: '#333' }, handle);
            const t = el('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: '#fff', 'font-size': 18 }, handle);
            t.textContent = '↻';
        }

        return { g: g, sel: sel, levelGroup: levelGroup, bubble: bubble, handle: handle, lw: lw };
    }

    function pairUp(acc, v, idx) {
        return acc + (idx % 2 === 0 ? (acc ? ' ' : '') + v.toFixed(1) : ',' + v.toFixed(1));
    }

    function applyTransforms() {
        scene.frames.forEach(function (f, i) {
            const r = refs.frames[i];
            r.g.setAttribute('transform', 'translate(' + f.x.toFixed(2) + ' ' + f.y.toFixed(2) + ') rotate(' + f.angle.toFixed(3) + ')');
            if (mode === 'gallery') {
                const show = (i === selected && phase === 'play') ? 'visible' : 'hidden';
                r.sel.setAttribute('visibility', show);
                r.handle.setAttribute('visibility', show);
            }
        });
        if (mode === 'gallery') {
            // draw the selected frame on top
            const sg = refs.frames[selected] && refs.frames[selected].g;
            if (sg && sg !== refs.reveal.previousSibling) svg.insertBefore(sg, refs.reveal);
        }
        svg.setAttribute('aria-label', describeRoom());
    }

    function describeRoom() {
        if (mode === 'single') return 'A wall with one picture frame hanging from a nail.';
        return 'A wall with three picture frames to level, line up and space evenly. Frame ' + (selected + 1) + ' is selected.';
    }

    // ---------- swing physics (single frame only) ----------
    function startAnimation() {
        const f = scene.frames[0];
        if (reduceMotion) {
            f.angle = f.target;
            f.vel = 0;
            applyTransforms();
            return;
        }
        if (!animFrame) animFrame = requestAnimationFrame(step);
    }

    function step() {
        const f = scene.frames[0];
        const accel = (f.target - f.angle) * 0.08 - f.vel * 0.12;
        f.vel += accel;
        f.angle += f.vel;
        if (Math.abs(f.vel) < 0.002 && Math.abs(f.target - f.angle) < 0.002) {
            f.angle = f.target;
            f.vel = 0;
            animFrame = null;
        } else {
            animFrame = requestAnimationFrame(step);
        }
        applyTransforms();
    }

    function stopAnimation() {
        if (animFrame) {
            cancelAnimationFrame(animFrame);
            animFrame = null;
        }
    }

    // ---------- input ----------
    svg.addEventListener('pointerdown', function (event) {
        if (phase !== 'play') return;
        const p = svgPoint(event);

        if (mode === 'single') {
            const f = scene.frames[0];
            stopAnimation();
            f.vel = 0;
            f.target = f.angle;
            drag = { type: 'tilt', startX: p.x, startAngle: f.angle, lastT: performance.now(), v: 0 };
        } else {
            const hit = event.target.closest('[data-i]');
            if (!hit) return;
            const i = parseInt(hit.getAttribute('data-i'), 10);
            selected = i;
            const f = scene.frames[i];
            if (event.target.closest('.handle')) {
                drag = { type: 'rotate', i: i, startAngle: f.angle, startPointer: Math.atan2(p.y - f.y, p.x - f.x) };
            } else {
                drag = { type: 'move', i: i, offX: p.x - f.x, offY: p.y - f.y };
            }
            applyTransforms();
        }
        svg.setPointerCapture(event.pointerId);
        svg.classList.add('dragging');
        event.preventDefault();
    });

    svg.addEventListener('pointermove', function (event) {
        if (!drag) return;
        const p = svgPoint(event);

        if (drag.type === 'tilt') {
            const f = scene.frames[0];
            const now = performance.now();
            const next = clampAngle(drag.startAngle + (p.x - drag.startX) * 0.05);
            const dt = Math.max(1, now - drag.lastT);
            drag.v = 0.7 * drag.v + 0.3 * ((next - f.angle) / dt) * 16;
            drag.lastT = now;
            f.angle = next;
            f.target = next;
        } else if (drag.type === 'rotate') {
            const f = scene.frames[drag.i];
            let delta = (Math.atan2(p.y - f.y, p.x - f.x) - drag.startPointer) * 180 / Math.PI;
            if (delta > 180) delta -= 360;
            if (delta < -180) delta += 360;
            f.angle = clampAngle(drag.startAngle + delta);
        } else {
            const f = scene.frames[drag.i];
            f.x = clamp(p.x - drag.offX, f.w / 2 + 10, W - f.w / 2 - 10);
            f.y = clamp(p.y - drag.offY, f.h / 2 + 50, 405 - f.h / 2);
        }
        moved = true;
        applyTransforms();
    });

    function endDrag() {
        if (!drag) return;
        if (drag.type === 'tilt') {
            const f = scene.frames[0];
            // if the finger paused before letting go, there's no fling
            const v = (performance.now() - drag.lastT > 80) ? 0 : clamp(drag.v, -1.5, 1.5);
            if (v !== 0) {
                f.target = clampAngle(f.angle + v * 0.5 * rand(0.5, 1));
                f.vel = v;
                startAnimation();
            }
        }
        drag = null;
        svg.classList.remove('dragging');
    }
    svg.addEventListener('pointerup', endDrag);
    svg.addEventListener('pointercancel', endDrag);

    function nudge(amount) {
        if (phase !== 'play') return;
        const f = scene.frames[mode === 'single' ? 0 : selected];
        stopAnimation();
        f.angle = clampAngle(f.angle + amount);
        if (mode === 'single') {
            f.target = f.angle;
            f.vel = 0;
        }
        moved = true;
        applyTransforms();
    }

    document.getElementById('tiltLeft').addEventListener('click', function () { nudge(-0.2); });
    document.getElementById('tiltRight').addEventListener('click', function () { nudge(0.2); });

    document.addEventListener('keydown', function (event) {
        if (event.target.closest && event.target.closest('button') && (event.key === 'Enter' || event.key === ' ')) return;
        const big = event.shiftKey ? 1 : 0.2;
        if (event.key === 'ArrowLeft') { nudge(-big); event.preventDefault(); }
        else if (event.key === 'ArrowRight') { nudge(big); event.preventDefault(); }
        else if (mode === 'gallery' && phase === 'play' && ['1', '2', '3'].indexOf(event.key) !== -1) {
            selected = parseInt(event.key, 10) - 1;
            applyTransforms();
        }
    });

    // ---------- scoring ----------
    checkButton.addEventListener('click', function () {
        if (phase === 'reveal') {
            newScene();
            return;
        }
        if (!moved) {
            result.textContent = 'Move the frame first.';
            return;
        }
        stopAnimation();
        if (mode === 'single') {
            const f = scene.frames[0];
            f.angle = f.target;
            f.vel = 0;
        }
        phase = 'reveal';
        applyTransforms();

        const score = mode === 'single' ? scoreSingle() : scoreGallery();
        recordScore(score);
        roomNumber++;
        checkButton.textContent = 'Next room';
        hint.textContent = '';
        checkButton.focus();
    });

    function verdict(score) {
        if (score >= 100) return 'Dead level!';
        if (score >= 90) return 'Carpenter approved.';
        if (score >= 75) return 'Pretty close.';
        if (score >= 50) return 'Your eye is wandering.';
        return 'The room got you.';
    }

    function showLevel(i) {
        const f = scene.frames[i];
        const r = refs.frames[i];
        const maxShift = r.lw / 2 - 12;
        r.bubble.setAttribute('cx', clamp(-f.angle * 14, -maxShift, maxShift).toFixed(2));
        r.levelGroup.setAttribute('visibility', 'visible');
    }

    function scoreSingle() {
        const f = scene.frames[0];
        const err = Math.abs(f.angle);
        const score = Math.max(0, Math.round(100 - 25 * err));
        showLevel(0);

        // where it should have hung: a dashed level outline and a true-level line
        el('line', { x1: 0, y1: f.y + 45, x2: W, y2: f.y + 45, stroke: '#1d9e75', 'stroke-width': 1.5, 'stroke-dasharray': '8 6' }, refs.reveal);
        el('rect', { x: f.x - f.w / 2, y: f.y + 45, width: f.w, height: f.h, fill: 'none', stroke: '#1d9e75', 'stroke-width': 2, 'stroke-dasharray': '8 6', rx: 2 }, refs.reveal);

        const side = f.angle > 0 ? 'right' : 'left';
        result.innerHTML = '';
        result.appendChild(document.createTextNode(err.toFixed(2) + '° off level, score ' + score + '. ' + verdict(score)));
        const detail = document.createElement('small');
        detail.textContent = err < 0.005 ? 'Not a hair off.' : 'The ' + side + ' side was hanging low.';
        result.appendChild(detail);
        return score;
    }

    function scoreGallery() {
        const frames = scene.frames;
        frames.forEach(function (f, i) { showLevel(i); });

        const levelErr = frames.reduce(function (s, f) { return s + Math.abs(f.angle); }, 0) / frames.length;
        const levelPts = Math.max(0, 40 - levelErr * 10);

        const tops = frames.map(function (f) { return f.y - f.h / 2; });
        const topSpread = Math.max.apply(null, tops) - Math.min.apply(null, tops);
        const topPts = Math.max(0, 30 - topSpread * 0.6);

        const sorted = frames.slice().sort(function (a, b) { return a.x - b.x; });
        const gap1 = (sorted[1].x - sorted[1].w / 2) - (sorted[0].x + sorted[0].w / 2);
        const gap2 = (sorted[2].x - sorted[2].w / 2) - (sorted[1].x + sorted[1].w / 2);
        const overlap = gap1 < 0 || gap2 < 0;
        const gapDiff = Math.abs(gap1 - gap2);
        const spacePts = overlap ? 0 : Math.max(0, 30 - gapDiff * 0.6);

        const score = Math.round(levelPts + topPts + spacePts);

        // reveal: the average top line, how far each top missed it, and the two gaps
        const meanTop = tops.reduce(function (s, t) { return s + t; }, 0) / tops.length;
        const x1 = sorted[0].x - sorted[0].w / 2 - 10;
        const x2 = sorted[2].x + sorted[2].w / 2 + 10;
        el('line', { x1: x1, y1: meanTop, x2: x2, y2: meanTop, stroke: '#1d9e75', 'stroke-width': 1.5, 'stroke-dasharray': '8 6' }, refs.reveal);
        frames.forEach(function (f, i) {
            if (Math.abs(tops[i] - meanTop) > 2) {
                el('line', { x1: f.x, y1: tops[i], x2: f.x, y2: meanTop, stroke: '#d85a30', 'stroke-width': 2 }, refs.reveal);
            }
        });
        const gy = Math.min(400, Math.max.apply(null, frames.map(function (f) { return f.y + f.h / 2; })) + 28);
        [[sorted[0], sorted[1], gap1], [sorted[1], sorted[2], gap2]].forEach(function (pair) {
            const a = pair[0].x + pair[0].w / 2;
            const b = pair[1].x - pair[1].w / 2;
            el('line', { x1: a, y1: gy, x2: b, y2: gy, stroke: pair[2] < 0 ? '#d85a30' : '#1d9e75', 'stroke-width': 2 }, refs.reveal);
            el('line', { x1: a, y1: gy - 7, x2: a, y2: gy + 7, stroke: '#555', 'stroke-width': 1.5 }, refs.reveal);
            el('line', { x1: b, y1: gy - 7, x2: b, y2: gy + 7, stroke: '#555', 'stroke-width': 1.5 }, refs.reveal);
            const label = el('text', { x: (a + b) / 2, y: gy - 10, 'text-anchor': 'middle', 'font-size': 14, fill: '#333' }, refs.reveal);
            label.textContent = Math.round(pair[2]) + ' px';
        });

        result.innerHTML = '';
        result.appendChild(document.createTextNode('Score ' + score + '. ' + verdict(score)));
        const detail = document.createElement('small');
        detail.textContent = 'Level ' + Math.round(levelPts) + '/40 (avg ' + levelErr.toFixed(2) + '° off) · Tops ' +
            Math.round(topPts) + '/30 (' + Math.round(topSpread) + ' px apart) · Spacing ' + Math.round(spacePts) + '/30' +
            (overlap ? ' (frames overlap)' : ' (gaps differ by ' + Math.round(gapDiff) + ' px)');
        result.appendChild(detail);
        return score;
    }

    function recordScore(score) {
        const s = modeStats();
        s.attempts++;
        s.last = score;
        s.scores.push(score);
        if (s.scores.length > 100) s.scores.shift();
        if (score > s.high) s.high = score;
        save('stats', stats);
        updateDisplay();
    }

    // ---------- display ----------
    function updateDisplay() {
        const s = modeStats();
        const avg = s.scores.length ? s.scores.reduce(function (a, b) { return a + b; }, 0) / s.scores.length : 0;
        document.getElementById('scoreDisplay').textContent = s.last;
        document.getElementById('averageDisplay').textContent = avg.toFixed(1);
        document.getElementById('highDisplay').textContent = s.high;
        document.getElementById('attemptsDisplay').textContent = s.attempts;
        document.getElementById('roomLabel').textContent = 'Room ' + roomNumber + ' · ' + DIFFICULTY_NAMES[difficulty() - 1];
        document.getElementById('modeSingle').setAttribute('aria-pressed', String(mode === 'single'));
        document.getElementById('modeGallery').setAttribute('aria-pressed', String(mode === 'gallery'));
    }

    function setMode(next) {
        if (next === mode) return;
        mode = next;
        save('mode', mode);
        roomNumber = 1;
        newScene();
    }

    document.getElementById('modeSingle').addEventListener('click', function () { setMode('single'); });
    document.getElementById('modeGallery').addEventListener('click', function () { setMode('gallery'); });

    document.getElementById('restartButton').addEventListener('click', function () {
        roomNumber = 1;
        newScene();
    });

    document.getElementById('resetStats').addEventListener('click', function () {
        if (!window.confirm('Reset score, average, high score and attempts for this mode?')) return;
        stats[mode] = { scores: [], high: 0, attempts: 0, last: 0 };
        save('stats', stats);
        updateDisplay();
    });

    newScene();
});
