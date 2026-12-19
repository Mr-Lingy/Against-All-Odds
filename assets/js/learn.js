/* learn.js - the interactives on learn/basics.html.
   Each init* function does nothing if its elements are not on the page. */
(function () {
  'use strict';
  var Y9 = window.Y9, el = Y9.el;

  /* ---------- helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function clampInt(inp, min, max, def) {
    var v = parseInt(inp.value, 10);
    if (isNaN(v)) v = def;
    v = Math.max(min, Math.min(max, v));
    inp.value = v;
    return v;
  }
  function simp(n, d) { if (!d) return [n, d]; var g = Y9.gcd(n, d) || 1; return [n / g, d / g]; }
  function ftxt(n, d) { var s = simp(n, d); return s[1] === 1 ? String(s[0]) : s[0] + '/' + s[1]; }
  function frac(n, d, raw) {
    var s = raw ? [n, d] : simp(n, d);
    if (s[1] === 1) return '<b>' + s[0] + '</b>';
    return '<span class="frac"><span>' + s[0] + '</span><span class="sr">/</span><span>' + s[1] + '</span></span>';
  }
  function dec(x) { return String(Math.round(x * 1000) / 1000); }
  function pct(x) { return (Math.round(x * 1000) / 10) + '%'; }
  function words(p) {
    if (p === 0) return 'impossible';
    if (p === 1) return 'certain';
    if (p < 0.4) return 'unlikely';
    if (p <= 0.6) return 'about an even chance';
    return 'likely';
  }
  /* "n/d = simplified = decimal = percent" with duplicates removed */
  function chain(n, d) {
    var s = simp(n, d), parts = [frac(n, d, true)];
    if (s[0] !== n || s[1] !== d) parts.push(frac(n, d));
    var p = d ? n / d : 0;
    parts.push(dec(p));
    parts.push(pct(p));
    return parts.join(' = ');
  }
  var COL = { red: '#d62839', blue: '#2f6fcf', green: '#1b9a5f' };

  /* ============================================================
     1. Prize-ball machine (animated)
     Balls tumble in a globe. "Release one ball" drops a random ball down the chute;
     the result is recorded when it lands. Without canvas support, or if the user prefers
     reduced motion, it draws a still picture and records the result immediately.
     ============================================================ */
  function initBag() {
    if (!$('bag-red')) return;
    var inputs = { red: $('bag-red'), blue: $('bag-blue'), green: $('bag-green') };
    var evSel = $('bag-event'), out = $('bag-readout'), mk = $('bag-marker');
    var drawBtn = $('bag-draw'), drawOut = $('bag-draws'), canvas = $('bag-canvas');
    var EV = {
      red: { label: 'red', has: function (c) { return c === 'red'; } },
      blue: { label: 'blue', has: function (c) { return c === 'blue'; } },
      green: { label: 'green', has: function (c) { return c === 'green'; } },
      redblue: { label: 'red or blue', has: function (c) { return c !== 'green'; } },
      notred: { label: 'not red', has: function (c) { return c !== 'red'; } }
    };
    var draws = { n: 0, hit: 0, last: [] };

    /* --- machine geometry --- */
    var W = 340, H = 400, CX = 170, CY = 150, R = 135, BR = 13, TRAY_Y = 356;
    var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var ctx = null;
    try { ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null; } catch (e) { ctx = null; }
    if (ctx) {
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    var balls = [], rel = null, tray = null, rafId = 0, last = 0, visible = true;

    function state() {
      return { red: clampInt(inputs.red, 0, 12, 5), blue: clampInt(inputs.blue, 0, 12, 3), green: clampInt(inputs.green, 0, 12, 2) };
    }
    function has(c) { return EV[evSel.value].has(c); }

    /* --- physics --- */
    function step(k) {
      var i, j, a, c, dx, dy, d, d2, nx, ny, ov, va, vc, dv, sp;
      for (i = 0; i < balls.length; i++) {
        a = balls[i]; if (a.st !== 'in') continue;
        a.vy += 0.22 * k;
        if (a.y > CY + R * 0.25) { a.vy -= 0.5 * k * Math.random(); a.vx += (Math.random() - 0.5) * 0.5 * k; }   // air jets keep them tumbling
        sp = Math.sqrt(a.vx * a.vx + a.vy * a.vy);
        if (sp > 7) { a.vx *= 7 / sp; a.vy *= 7 / sp; }
        a.x += a.vx * k; a.y += a.vy * k;
        dx = a.x - CX; dy = a.y - CY; d = Math.sqrt(dx * dx + dy * dy);
        if (d > R - BR) {
          nx = dx / d; ny = dy / d;
          a.x = CX + nx * (R - BR); a.y = CY + ny * (R - BR);
          va = a.vx * nx + a.vy * ny;
          if (va > 0) { a.vx -= 1.9 * va * nx; a.vy -= 1.9 * va * ny; }
        }
      }
      for (i = 0; i < balls.length; i++) {
        for (j = i + 1; j < balls.length; j++) {
          a = balls[i]; c = balls[j];
          if (a.st !== 'in' || c.st !== 'in') continue;
          dx = c.x - a.x; dy = c.y - a.y; d2 = dx * dx + dy * dy;
          if (d2 < 4 * BR * BR && d2 > 0.0001) {
            d = Math.sqrt(d2); nx = dx / d; ny = dy / d; ov = (2 * BR - d) / 2;
            a.x -= nx * ov; a.y -= ny * ov; c.x += nx * ov; c.y += ny * ov;
            va = a.vx * nx + a.vy * ny; vc = c.vx * nx + c.vy * ny;
            if (va - vc > 0) { dv = va - vc; a.vx -= dv * nx; a.vy -= dv * ny; c.vx += dv * nx; c.vy += dv * ny; }
          }
        }
      }
    }
    function rebuild() {
      var s = state(); balls = []; rel = null; tray = null;
      drawBtn.disabled = false;
      ['red', 'blue', 'green'].forEach(function (c) {
        for (var i = 0; i < s[c]; i++) {
          var ang = Math.random() * Math.PI * 2, r = Math.random() * (R - BR * 2.5);
          balls.push({ c: c, x: CX + Math.cos(ang) * r, y: CY + Math.sin(ang) * r, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4, st: 'in' });
        }
      });
      for (var k = 0; k < 40; k++) step(1);     // let overlaps settle
    }

    /* --- release animation --- */
    function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
    function recordDraw(c) {
      draws.n++; if (has(c)) draws.hit++;
      draws.last.unshift(c); draws.last = draws.last.slice(0, 12);
      renderDraws();
    }
    function advance(ms) {
      if (!rel) return;
      rel.t += ms;
      var t = rel.t, b = rel.b, u, bottom = CY + R - BR;
      if (t < 450) { u = ease(t / 450); b.x = rel.x0 + (CX - rel.x0) * u; b.y = rel.y0 + (bottom - rel.y0) * u; }
      else if (t < 900) { u = (t - 450) / 450; u = u * u; b.x = CX; b.y = bottom + (TRAY_Y - bottom) * u; }
      else {
        b.x = CX; b.y = TRAY_Y;
        if (!rel.logged) { rel.logged = true; recordDraw(b.c); }
        if (t >= 2100) {         // ball goes back in the machine
          b.st = 'in'; b.x = CX; b.y = CY - R + BR + 4; b.vx = (Math.random() - 0.5) * 2; b.vy = 1;
          rel = null; drawBtn.disabled = false;
        }
      }
    }

    /* --- drawing --- */
    var COLHI = { red: '#ff6b78', blue: '#6aa2ff', green: '#4fd49a' };
    function drawBall(b) {
      var on = has(b.c);
      ctx.globalAlpha = on ? 1 : 0.35;
      ctx.beginPath(); ctx.arc(b.x, b.y, BR, 0, Math.PI * 2); ctx.fillStyle = COL[b.c]; ctx.fill();
      ctx.beginPath(); ctx.arc(b.x - 4, b.y - 4, 4.5, 0, Math.PI * 2); ctx.fillStyle = COLHI[b.c]; ctx.fill();
      ctx.globalAlpha = 1;
      if (on) { ctx.beginPath(); ctx.arc(b.x, b.y, BR + 2, 0, Math.PI * 2); ctx.strokeStyle = '#f5b700'; ctx.lineWidth = 3; ctx.stroke(); }
    }
    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, W, H);
      // chute and tray
      ctx.fillStyle = '#cfd8ee'; ctx.strokeStyle = '#0f1b3d'; ctx.lineWidth = 3;
      ctx.fillRect(CX - 19, CY + R - 3, 38, TRAY_Y - (CY + R) + 1); ctx.strokeRect(CX - 19, CY + R - 3, 38, TRAY_Y - (CY + R) + 1);
      ctx.fillStyle = '#0f1b3d'; ctx.fillRect(CX - 62, TRAY_Y + BR + 2, 124, 14);
      // globe
      ctx.beginPath(); ctx.arc(CX, CY, R, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(210, 225, 255, 0.5)'; ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = '#0f1b3d'; ctx.stroke();
      ctx.beginPath(); ctx.arc(CX - 40, CY - 55, 60, Math.PI * 1.1, Math.PI * 1.45); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.stroke();
      // balls (the releasing ball last, so it is on top)
      balls.forEach(function (b) { if (b.st === 'in') drawBall(b); });
      balls.forEach(function (b) { if (b.st !== 'in') drawBall(b); });
      if (tray && !rel) drawBall({ c: tray.c, x: CX, y: TRAY_Y });
      if (!balls.length) { ctx.fillStyle = '#566078'; ctx.font = '14px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Add some balls!', CX, CY + 5); }
    }
    function loop(ts) {
      rafId = 0;
      if (!ctx || reduce || !visible || document.hidden) return;
      var ms = Math.min(40, ts - (last || ts)); last = ts;
      step(ms / 16.67); advance(ms); draw();
      rafId = requestAnimationFrame(loop);
    }
    function start() { if (!rafId && ctx && !reduce) { last = 0; rafId = requestAnimationFrame(loop); } }
    if (window.IntersectionObserver && canvas) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) start(); }).observe(canvas);
    }
    document.addEventListener('visibilitychange', start);

    /* --- readouts --- */
    function renderDraws() {
      drawOut.innerHTML = '';
      if (!draws.n) { drawOut.textContent = ''; return; }
      draws.last.forEach(function (c) { drawOut.appendChild(el('span', { class: 'mb sm', style: 'background:' + COL[c] })); });
      var s = state(), total = s.red + s.blue + s.green, e = EV[evSel.value], fav = 0;
      ['red', 'blue', 'green'].forEach(function (c) { if (e.has(c)) fav += s[c]; });
      drawOut.appendChild(el('br'));
      drawOut.appendChild(document.createTextNode('Released ' + draws.n + ': "' + e.label + '" happened ' + draws.hit + ' time(s) (' + pct(draws.hit / draws.n) + '). Theory: ' + pct(fav / total) + '.'));
    }
    function render(rebuildBalls, resetDraws) {
      if (resetDraws) draws = { n: 0, hit: 0, last: [] };
      var s = state(), total = s.red + s.blue + s.green, e = EV[evSel.value];
      if (rebuildBalls) rebuild();
      canvas.setAttribute('aria-label', 'Animated ball machine holding ' + s.red + ' red, ' + s.blue + ' blue and ' + s.green + ' green balls. Balls that match "' + e.label + '" have a gold ring.');
      if (!total) {
        out.innerHTML = '<p>Put at least one ball in the machine.</p>';
        mk.style.visibility = 'hidden';
        drawBtn.disabled = true;
        renderDraws(); draw();
        return;
      }
      if (!rel) drawBtn.disabled = false;
      mk.style.visibility = 'visible';
      var fav = 0;
      ['red', 'blue', 'green'].forEach(function (c) { if (e.has(c)) fav += s[c]; });
      var p = fav / total;
      var html = '<p class="big">P(' + e.label + ') = ' + chain(fav, total) + '</p>' +
        '<p>' + fav + ' favourable ball' + (fav === 1 ? '' : 's') + ' out of ' + total + ' in total. That makes the event <b>' + words(p) + '</b>.</p>';
      if (evSel.value === 'notred') {
        html += '<p>Check with the complement: P(not red) = 1 − P(red) = 1 − ' + frac(s.red, total) + ' = ' + frac(fav, total) + '</p>';
      }
      out.innerHTML = html;
      mk.style.left = (p * 100) + '%';
      renderDraws(); draw();
    }

    drawBtn.addEventListener('click', function () {
      var pool = balls.filter(function (b) { return b.st === 'in'; });
      if (!pool.length || rel) return;
      if (!ctx || reduce) {                         // no animation: record straight away and show the ball in the tray
        var c = pool[Math.floor(Math.random() * pool.length)].c;
        tray = { c: c }; recordDraw(c); draw(); return;
      }
      var b = pool[Math.floor(Math.random() * pool.length)];
      b.st = 'out'; rel = { b: b, t: 0, x0: b.x, y0: b.y, logged: false };
      drawBtn.disabled = true;
    });
    ['red', 'blue', 'green'].forEach(function (c) { inputs[c].addEventListener('input', function () { render(true, true); }); });
    evSel.addEventListener('change', function () { render(false, true); });
    render(true, true);
    start();
  }

  /* ============================================================
     2. Two-dice sample space
     ============================================================ */
  function initDice() {
    if (!$('dice-grid')) return;
    var grid = $('dice-grid'), sel = {}, evSel = $('dice-event'), out = $('dice-readout');
    var rollBtn = $('dice-roll'), rollOut = $('dice-rolls'), bars = $('dice-bars');
    var P = {
      sum7: function (a, b) { return a + b === 7; },
      sum2: function (a, b) { return a + b === 2; },
      lt4: function (a, b) { return a + b < 4; },
      ge10: function (a, b) { return a + b >= 10; },
      even: function (a, b) { return (a + b) % 2 === 0; },
      doubles: function (a, b) { return a === b; },
      oddprod: function (a, b) { return a % 2 === 1 && b % 2 === 1; }
    };
    var NAMES = { sum7: 'sum is 7', sum2: 'sum is 2', lt4: 'sum is less than 4', ge10: 'sum is at least 10', even: 'sum is even', doubles: 'a double', oddprod: 'both dice odd', custom: 'your event' };
    var cells = {}, rolls = { n: 0, hit: 0 };

    var head = el('tr', null, [el('th', { text: '1st \\ 2nd' })]);
    for (var b = 1; b <= 6; b++) head.appendChild(el('th', { scope: 'col', text: String(b) }));
    grid.appendChild(head);
    for (var a = 1; a <= 6; a++) {
      var tr = el('tr', null, [el('th', { scope: 'row', text: String(a) })]);
      for (b = 1; b <= 6; b++) {
        (function (a, b) {
          var btn = el('button', { type: 'button', 'aria-pressed': 'false', 'aria-label': 'First die ' + a + ', second die ' + b + ', sum ' + (a + b), text: String(a + b) });
          btn.addEventListener('click', function () {
            var k = a + '-' + b;
            if (sel[k]) delete sel[k]; else sel[k] = true;
            evSel.value = 'custom';
            paint();
          });
          cells[a + '-' + b] = btn;
          tr.appendChild(el('td', null, [btn]));
        })(a, b);
      }
      grid.appendChild(tr);
    }
    // bars: ways to make each sum
    var ways = [];
    for (var s = 2; s <= 12; s++) ways.push(6 - Math.abs(7 - s));
    ways.forEach(function (w, i) {
      bars.appendChild(el('div', { class: 'col' }, [
        el('span', { class: 'n', text: String(w) }),
        el('div', { class: 'b', style: 'height:' + (w * 16) + 'px' }),
        el('span', { text: String(i + 2) })
      ]));
    });

    function applyPreset(name) {
      sel = {};
      if (!P[name]) return;
      for (var a = 1; a <= 6; a++) for (var b = 1; b <= 6; b++) if (P[name](a, b)) sel[a + '-' + b] = true;
    }
    function paint() {
      var k = 0;
      Object.keys(cells).forEach(function (key) {
        var on = !!sel[key];
        if (on) k++;
        cells[key].classList.toggle('sel', on);
        cells[key].setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      var name = NAMES[evSel.value] || 'your event';
      if (!k) out.innerHTML = '<p>Choose an event, or click cells to build your own.</p>';
      else out.innerHTML = '<p class="big">P(' + name + ') = ' + chain(k, 36) + '</p><p>' + k + ' of the 36 equally likely pairs are highlighted.</p>';
      rolls = { n: 0, hit: 0 }; rollOut.textContent = '';
      Object.keys(cells).forEach(function (key) { cells[key].classList.remove('rolled'); });
    }
    evSel.addEventListener('change', function () { applyPreset(evSel.value); paint(); });
    rollBtn.addEventListener('click', function () {
      var a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6), key = a + '-' + b;
      Object.keys(cells).forEach(function (k2) { cells[k2].classList.remove('rolled'); });
      cells[key].classList.add('rolled');
      rolls.n++; if (sel[key]) rolls.hit++;
      rollOut.textContent = 'You rolled ' + a + ' and ' + b + ' (sum ' + (a + b) + ')' + (sel[key] ? ': in your event ✔' : ': not in your event') +
        '. In ' + rolls.n + ' roll(s) it happened ' + rolls.hit + ' time(s).';
    });
    applyPreset(evSel.value);
    paint();
  }

  /* ============================================================
     3. Experiment lab
     ============================================================ */
  function drawRunning(svg, arr, theory, caption) {
    var W = 640, H = 260, L = 46, R = 14, T = 12, B = 32, pw = W - L - R, ph = H - T - B;
    var maxX = Math.max(10, arr.length);
    function X(n) { return L + (Math.log10(n) / Math.log10(maxX)) * pw; }
    function Y(p) { return T + (1 - p) * ph; }
    var g = '';
    [0, 0.25, 0.5, 0.75, 1].forEach(function (p) {
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(p) + '" y2="' + Y(p) + '" stroke="#e1e6f2"/>' +
           '<text x="' + (L - 6) + '" y="' + (Y(p) + 4) + '" text-anchor="end">' + Math.round(p * 100) + '%</text>';
    });
    [1, 10, 100, 1000, 10000, 100000].filter(function (v) { return v <= maxX; }).forEach(function (v) {
      g += '<line x1="' + X(v) + '" x2="' + X(v) + '" y1="' + T + '" y2="' + (T + ph) + '" stroke="#eef1f8"/>' +
           '<text x="' + X(v) + '" y="' + (H - 14) + '" text-anchor="middle">' + v.toLocaleString() + '</text>';
    });
    g += '<text x="' + (L + pw / 2) + '" y="' + (H - 1) + '" text-anchor="middle">number of trials (log scale)</text>';
    if (theory != null) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(theory) + '" y2="' + Y(theory) + '" stroke="#c2410c" stroke-dasharray="6 4" stroke-width="1.8"/>';
    if (arr.length) {
      var step = Math.max(1, Math.floor(arr.length / 300)), pts = [];
      for (var i = 0; i < arr.length; i += step) pts.push(X(i + 1).toFixed(1) + ',' + Y(arr[i]).toFixed(1));
      var last = arr.length - 1;
      if (last % step !== 0) pts.push(X(last + 1).toFixed(1) + ',' + Y(arr[last]).toFixed(1));
      g += '<polyline fill="none" stroke="#1d4ed8" stroke-width="2.4" points="' + pts.join(' ') + '"/>';
    }
    svg.innerHTML = g;
    svg.setAttribute('aria-label', 'Running relative frequency against number of trials. ' + (caption || ''));
  }

  function initLab() {
    if (!$('lab-device')) return;
    var dev = $('lab-device'), stats = $('lab-stats'), svg = $('lab-chart'), sum = $('lab-summary');
    var mys = $('lab-mystery'), est = $('lab-estimate'), msg = $('lab-msg');
    var DEV = {
      coin: { label: 'heads', p: 0.5 },
      die: { label: 'a 6', p: 1 / 6 },
      mystery: { label: 'gold', p: null }
    };
    var MAX = 100000, S, hiddenP, revealed;
    function newMystery() { hiddenP = Math.round((0.15 + Math.random() * 0.7) * 100) / 100; revealed = false; msg.textContent = ''; est.value = ''; }
    function fresh() { S = { n: 0, k: 0, arr: [] }; }
    function truth() { return dev.value === 'mystery' ? hiddenP : DEV[dev.value].p; }

    function render() {
      var d = DEV[dev.value], isM = dev.value === 'mystery', p = truth();
      mys.style.display = isM ? 'block' : 'none';
      var theoryText = isM && !revealed ? 'hidden until you reveal' : dec(p) + ' (' + pct(p) + ')';
      var html = '<p><b>Trials:</b> ' + S.n + ' &nbsp; <b>' + d.label[0].toUpperCase() + d.label.slice(1) + ':</b> ' + S.k + '</p>' +
        '<p><b>Relative frequency:</b> ' + (S.n ? S.k + '/' + S.n + ' = ' + dec(S.k / S.n) + ' (' + pct(S.k / S.n) + ')' : '–') + '</p>' +
        '<p><b>Theoretical probability:</b> ' + theoryText + '</p>';
      if (!isM || revealed) html += '<p><b>Expected number</b> after ' + S.n + ' trials = p × n = ' + (Math.round(p * S.n * 10) / 10) + ' &nbsp; (actual: ' + S.k + ')</p>';
      stats.innerHTML = html;
      sum.textContent = S.n ? 'After ' + S.n + ' trial(s) the relative frequency is ' + pct(S.k / S.n) + '.' : 'No trials yet. Press a Run button.';
      drawRunning(svg, S.arr, (isM && !revealed) ? null : p, sum.textContent);
    }
    function run(times) {
      var p = truth();
      if (S.n + times > MAX) { sum.textContent = 'Limit reached. Press Reset.'; return; }
      for (var i = 0; i < times; i++) {
        S.n++; if (Math.random() < p) S.k++;
        S.arr.push(S.k / S.n);
      }
      render();
    }
    Array.prototype.forEach.call(document.querySelectorAll('.lab-run'), function (b) {
      b.addEventListener('click', function () { run(parseInt(b.getAttribute('data-n'), 10)); });
    });
    $('lab-reset').addEventListener('click', function () { fresh(); if (dev.value === 'mystery') { revealed = false; msg.textContent = ''; } render(); });
    dev.addEventListener('change', function () { fresh(); if (dev.value === 'mystery') newMystery(); render(); });
    $('lab-new').addEventListener('click', function () { fresh(); newMystery(); render(); });
    $('lab-reveal').addEventListener('click', function () {
      var r = Y9.parse(est.value);
      var v = r ? (r.kind === 'integer' || r.kind === 'decimal') && r.value > 1 ? r.value / 100 : r.value : null;
      if (v == null || v < 0 || v > 1) { msg.textContent = 'Type an estimate between 0 and 1, like 0.4 or 40%.'; return; }
      if (!S.n) { msg.textContent = 'Run some trials first, so your estimate is based on evidence.'; return; }
      revealed = true;
      var diff = Math.abs(v - hiddenP);
      msg.innerHTML = 'The true probability was <b>' + dec(hiddenP) + '</b> (' + pct(hiddenP) + '). Your estimate ' + dec(v) + ' was off by <b>' + dec(diff) + '</b>. ' +
        'After ' + S.n + ' trials your relative frequency was ' + dec(S.k / S.n) + '. ' +
        (diff <= 0.03 ? 'Very close! More trials usually give a better estimate.' : 'Try again with more trials: does the line settle closer to the answer?');
      render();
    });
    fresh(); newMystery(); render();
  }

  /* ============================================================
     4. Tree builder
     ============================================================ */
  function initTree() {
    if (!$('tr-rows')) return;
    var rIn = $('tr-red'), bIn = $('tr-blue'), repSel = $('tr-rep'), evSel = $('tr-event');
    var host = $('tr-rows'), out = $('tr-readout'), bag = $('tr-bag'), note = $('tr-note');
    var EVENTS = {
      same: { label: 'both the same colour', keys: ['RR', 'BB'] },
      diff: { label: 'two different colours', keys: ['RB', 'BR'] },
      tworeds: { label: 'two reds', keys: ['RR'] },
      oneRed: { label: 'at least one red', keys: ['RR', 'RB', 'BR'] }
    };
    var custom = null;   // key of the clicked path

    function build() {
      var r = clampInt(rIn, 1, 8, 3), b = clampInt(bIn, 1, 8, 2), T = r + b, replace = repSel.value === 'with';
      var rows = [], D = replace ? T : T - 1;
      [['Red', r, 'R'], ['Blue', b, 'B']].forEach(function (f, i) {
        var rr = r - (replace || i !== 0 ? 0 : 1), bb = b - (replace || i !== 1 ? 0 : 1);
        [['Red', rr, 'R'], ['Blue', bb, 'B']].forEach(function (s2, j) {
          rows.push({ key: f[2] + s2[2], i: i, j: j, a: f[0], b: s2[0], n1: f[1], d1: T, n2: s2[1], d2: D });
        });
      });
      return { rows: rows, T: T, D: D, r: r, b: b, replace: replace };
    }
    function render() {
      var m = build(), rows = m.rows;
      bag.innerHTML = '';
      for (var i = 0; i < m.r; i++) bag.appendChild(el('span', { class: 'mb', style: 'background:' + COL.red, 'aria-hidden': 'true' }));
      for (i = 0; i < m.b; i++) bag.appendChild(el('span', { class: 'mb', style: 'background:' + COL.blue, 'aria-hidden': 'true' }));

      var selKeys = evSel.value === 'custom' ? (custom ? [custom] : []) : EVENTS[evSel.value].keys;
      function row(i, j) { return rows[i * 2 + j]; }
      var tree = Y9.tree({
        label: 'Tree diagram for two picks from the bag',
        leafH: 84, minW: 640,
        stage1: [{ label: 'Red', cls: 'red' }, { label: 'Blue', cls: 'blue' }],
        stage2: [[{ label: 'Red', cls: 'red' }, { label: 'Blue', cls: 'blue' }], [{ label: 'Red', cls: 'red' }, { label: 'Blue', cls: 'blue' }]],
        b1: function (i) { var rw = row(i, 0); return frac(rw.n1, rw.d1, true); },
        b2: function (i, j) { var rw = row(i, j); return frac(rw.n2, rw.d2, true); },
        out: function (i, j) {
          var rw = row(i, j), num = rw.n1 * rw.n2, den = rw.d1 * rw.d2;
          var h = '<b>P(' + rw.a + ', ' + rw.b + ')</b><br>' + frac(rw.n1, rw.d1, true) + ' × ' + frac(rw.n2, rw.d2, true) + ' = ' + frac(num, den, true);
          if (num && simp(num, den)[1] !== den) h += ' = ' + frac(num, den);
          return h;
        },
        zero: function (i, j) { return row(i, j).n2 === 0; },
        onPath: function (i, j) { custom = row(i, j).key; evSel.value = 'custom'; render(); }
      });
      host.innerHTML = '';
      host.appendChild(tree.el);
      tree.hl(rows.filter(function (rw) { return selKeys.indexOf(rw.key) >= 0; }).map(function (rw) { return rw.i + '-' + rw.j; }));

      var total = m.T * m.D, html = '';
      var all = rows.reduce(function (a, rw) { return a + rw.n1 * rw.n2; }, 0);
      if (selKeys.length) {
        var parts = rows.filter(function (rw) { return selKeys.indexOf(rw.key) >= 0; });
        var sumN = parts.reduce(function (a, rw) { return a + rw.n1 * rw.n2; }, 0);
        var label = evSel.value === 'custom' ? 'P(' + parts[0].a + ', then ' + parts[0].b + ')' : 'P(' + EVENTS[evSel.value].label + ')';
        html += '<p class="big">' + label + ' = ' + parts.map(function (rw) { return rw.n1 * rw.n2 + '/' + total; }).join(' + ') + ' = ' + sumN + '/' + total + ' = ' + ftxt(sumN, total) + ' = ' + pct(sumN / total) + '</p>';
        if (parts.length > 1) html += '<p>Add the paths that make up the event.</p>';
      } else html += '<p>Click a path, or choose an event.</p>';
      html += '<p class="small muted">Check: all four paths add to ' + all + '/' + total + ' = ' + (all === total ? '1 ✔' : '?') + '</p>';
      out.innerHTML = html;
      note.textContent = m.replace
        ? 'With replacement: the bag is back to ' + m.r + ' red and ' + m.b + ' blue for the second pick, so both sets of branches match.'
        : 'Without replacement: after a red is removed the bag has ' + (m.r - 1) + ' red and ' + m.b + ' blue; after a blue is removed it has ' + m.r + ' red and ' + (m.b - 1) + ' blue. Either way, ' + m.D + ' marbles remain.';
    }
    [rIn, bIn].forEach(function (i) { i.addEventListener('input', render); });
    repSel.addEventListener('change', render);
    evSel.addEventListener('change', render);
    render();
  }

  /* ============================================================
     5. Linked Venn + two-way table
     The Venn diagram is built once. Hovering or clicking a region, a table cell OR a table
     total highlights the same students in both views, plus the row / column headings.
     ============================================================ */
  function initVenn() {
    if (!$('venn-svg')) return;
    var svg = $('venn-svg'), evSel = $('v-event'), out = $('v-readout'), link = $('v-link');
    var inp = { onlyA: $('vn-onlyA'), both: $('vn-both'), onlyB: $('vn-onlyB'), neither: $('vn-neither') };
    var REGS = ['onlyA', 'both', 'onlyB', 'neither'];
    var EVS = {
      both: { label: 'likes both P and B', regs: ['both'] },
      or: { label: 'likes P or B (inclusive)', regs: ['onlyA', 'both', 'onlyB'] },
      xor: { label: 'likes P or B but not both (exclusive)', regs: ['onlyA', 'onlyB'] },
      pizza: { label: 'likes P', regs: ['onlyA', 'both'] },
      burger: { label: 'likes B', regs: ['onlyB', 'both'] },
      notP: { label: 'does not like P', regs: ['onlyB', 'neither'] },
      notB: { label: 'does not like B', regs: ['onlyA', 'neither'] },
      neither: { label: 'likes neither', regs: ['neither'] },
      all: { label: 'a student in the survey', regs: REGS.slice() }
    };
    var RNAME = { onlyA: 'likes P only', both: 'likes both', onlyB: 'likes B only', neither: 'likes neither' };
    // single regions: where they live in each view
    var WHERE = {
      both: { venn: 'the overlap of the two circles', row: 'vh-rP', col: 'vh-cB', cell: 'row "Likes P", column "Likes B"' },
      onlyA: { venn: 'inside P but outside B', row: 'vh-rP', col: 'vh-cN', cell: 'row "Likes P", column "No B"' },
      onlyB: { venn: 'inside B but outside P', row: 'vh-rN', col: 'vh-cB', cell: 'row "No P", column "Likes B"' },
      neither: { venn: 'outside both circles', row: 'vh-rN', col: 'vh-cN', cell: 'row "No P", column "No B"' }
    };
    // table totals: which regions add up to each one
    var TOTALS = {
      'vt-rP': { regs: ['onlyA', 'both'], label: 'likes P', heads: ['vh-rP'], venn: 'all of circle P (P only plus the overlap)', cell: 'the "Likes P" row total' },
      'vt-rN': { regs: ['onlyB', 'neither'], label: 'does not like P', heads: ['vh-rN'], venn: 'everything outside circle P', cell: 'the "No P" row total' },
      'vt-cB': { regs: ['both', 'onlyB'], label: 'likes B', heads: ['vh-cB'], venn: 'all of circle B (B only plus the overlap)', cell: 'the "Likes B" column total' },
      'vt-cN': { regs: ['onlyA', 'neither'], label: 'does not like B', heads: ['vh-cN'], venn: 'everything outside circle B', cell: 'the "No B" column total' },
      'vt-all': { regs: REGS.slice(), label: 'a student in the survey', heads: [], venn: 'the whole rectangle (every student surveyed)', cell: 'the grand total' }
    };
    var sel = EVS.or.regs.slice(), customLabel = null, peek = null;   // peek = array of regions or null
    var HL = '#ffd54a', PEEK = '#fff0a0';
    var BASE = { neither: '#ffffff', onlyA: '#dbe6ff', onlyB: '#ffe5d3', both: '#e6d9f2' };

    svg.innerHTML =
      '<rect id="vr-neither" data-region="neither" x="5" y="5" width="410" height="240" rx="10" fill="#fff" stroke="#0f1b3d" stroke-width="2.5"/>' +
      '<text x="18" y="30" class="vl" style="text-anchor:start;font-size:20px" fill="#0f1b3d">ξ</text>' +
      '<circle id="vr-onlyA" data-region="onlyA" cx="155" cy="125" r="85" fill="#dbe6ff"/>' +
      '<circle id="vr-onlyB" data-region="onlyB" cx="265" cy="125" r="85" fill="#ffe5d3"/>' +
      '<clipPath id="vclip"><circle cx="265" cy="125" r="85"/></clipPath>' +
      '<circle id="vr-both" data-region="both" cx="155" cy="125" r="85" clip-path="url(#vclip)" fill="#e6d9f2"/>' +
      '<circle cx="155" cy="125" r="85" fill="none" stroke="#1d4ed8" stroke-width="2.5" pointer-events="none"/>' +
      '<circle cx="265" cy="125" r="85" fill="none" stroke="#c2410c" stroke-width="2.5" pointer-events="none"/>' +
      '<text x="105" y="34" class="vl" fill="#1d4ed8">Pizza (P)</text>' +
      '<text x="315" y="34" class="vl" fill="#c2410c">Burgers (B)</text>' +
      '<text id="vv-onlyA" x="108" y="135" class="vn"></text>' +
      '<text id="vv-both" x="210" y="135" class="vn"></text>' +
      '<text id="vv-onlyB" x="312" y="135" class="vn"></text>' +
      '<text id="vv-neither" x="378" y="228" class="vn"></text>';

    function vals() { var o = {}; Object.keys(inp).forEach(function (k) { o[k] = clampInt(inp[k], 0, 30, 0); }); return o; }
    function has(r) { return sel.indexOf(r) >= 0; }
    function peeks(r) { return !!peek && peek.indexOf(r) >= 0; }
    function sameAs(a, b) { return !!a && !!b && a.length === b.length && a.every(function (r) { return b.indexOf(r) >= 0; }); }
    function mark(id, on, cls) { var n = $(id); if (n) n.classList.toggle(cls, !!on); }
    function sum(v, regs) { return regs.reduce(function (a, r) { return a + v[r]; }, 0); }

    function paint() {
      var v = vals(), T = sum(v, REGS);
      REGS.forEach(function (r) {
        $('vr-' + r).setAttribute('fill', has(r) ? HL : (peeks(r) ? PEEK : BASE[r]));
        $('vv-' + r).textContent = v[r];
        $('vt-' + r).textContent = v[r];
        mark('vt-' + r, has(r), 'hl'); mark('vt-' + r, peeks(r) && !has(r), 'peek');
      });
      $('vt-rP').textContent = sum(v, TOTALS['vt-rP'].regs); $('vt-rN').textContent = sum(v, TOTALS['vt-rN'].regs);
      $('vt-cB').textContent = sum(v, TOTALS['vt-cB'].regs); $('vt-cN').textContent = sum(v, TOTALS['vt-cN'].regs);
      $('vt-all').firstChild.textContent = T;
      // a total lights up when the selection (or the preview) is exactly the regions that add up to it
      Object.keys(TOTALS).forEach(function (id) {
        mark(id, sameAs(sel, TOTALS[id].regs), 'hl');
        mark(id, sameAs(peek, TOTALS[id].regs) && !sameAs(sel, TOTALS[id].regs), 'peek');
      });
      // row / column headings: for a single region, its row and column; for a total, its own heading
      var focus = peek || sel, heads = [];
      if (focus.length === 1) heads = [WHERE[focus[0]].row, WHERE[focus[0]].col];
      else Object.keys(TOTALS).forEach(function (id) { if (sameAs(focus, TOTALS[id].regs)) heads = TOTALS[id].heads; });
      ['vh-rP', 'vh-rN', 'vh-cB', 'vh-cN'].forEach(function (id) { mark(id, heads.indexOf(id) >= 0, 'hl'); });
      // the sentence that explains the relationship
      var msg = 'Hover over or click a region, a table cell or a table total to see where the same students appear in the other view.';
      var tot = null; Object.keys(TOTALS).forEach(function (id) { if (sameAs(focus, TOTALS[id].regs)) tot = TOTALS[id]; });
      if (focus.length === 1) {
        var w = WHERE[focus[0]];
        msg = '<b>Same students, two views:</b> in the Venn diagram they are <em>' + w.venn + '</em>; in the table they are in <em>' + w.cell + '</em>: <b>' + v[focus[0]] + '</b> student' + (v[focus[0]] === 1 ? '' : 's') + '.';
      } else if (tot) {
        msg = '<b>Same students, two views:</b> in the Venn diagram they are <em>' + tot.venn + '</em>; in the table they are <em>' + tot.cell + '</em>: <b>' + sum(v, tot.regs) + '</b> student' + (sum(v, tot.regs) === 1 ? '' : 's') + '. A total adds up the regions that make it.';
      }
      link.innerHTML = msg;

      if (!T) { out.innerHTML = '<p>Enter at least one student.</p>'; return; }
      var count = sum(v, sel);
      var label = evSel.value === 'custom' ? (customLabel || 'your selection') : EVS[evSel.value].label;
      var html = '<p class="big">P(' + label + ') = ' + chain(count, T) + '</p>' +
        '<p>' + count + ' of the ' + T + ' students surveyed. (These are <b>relative frequencies</b>, so they estimate the probability for the wider group.)</p>';
      if (evSel.value === 'or') html += '<p>Formula check: P(P or B) = P(P) + P(B) − P(P and B) = ' + sum(v, TOTALS['vt-rP'].regs) + '/' + T + ' + ' + sum(v, TOTALS['vt-cB'].regs) + '/' + T + ' − ' + v.both + '/' + T + ' = ' + (sum(v, TOTALS['vt-rP'].regs) + sum(v, TOTALS['vt-cB'].regs) - v.both) + '/' + T + '</p>';
      if (evSel.value === 'xor') html += '<p>Formula check: P(P) + P(B) − 2 × P(P and B) = ' + sum(v, TOTALS['vt-rP'].regs) + '/' + T + ' + ' + sum(v, TOTALS['vt-cB'].regs) + '/' + T + ' − 2 × ' + v.both + '/' + T + ' = ' + (sum(v, TOTALS['vt-rP'].regs) + sum(v, TOTALS['vt-cB'].regs) - 2 * v.both) + '/' + T + '</p>';
      if (sameAs(sel, REGS)) html += '<p>Every student is in the survey, so this event is <b>certain</b>: P = 1.</p>';
      html += v.both === 0
        ? '<p>Nobody is in both, so P and B are <b>mutually exclusive</b>: P(P and B) = 0.</p>'
        : '<p class="small muted">' + v.both + ' student(s) like both, so P and B overlap. They are not mutually exclusive.</p>';
      out.innerHTML = html;
    }

    function pickRegions(regs, label) { sel = regs.slice(); customLabel = label; evSel.value = 'custom'; paint(); }
    function setPeek(regs) { if ((peek || []).join() !== (regs || []).join()) { peek = regs && regs.length ? regs : null; paint(); } }
    function regionOf(e) { var t = e.target && e.target.closest ? e.target.closest('[data-region]') : null; return t ? t.getAttribute('data-region') : null; }
    function activate(node, regsFn, labelFn) {
      node.addEventListener('click', function () { pickRegions(regsFn(), labelFn()); });
      node.addEventListener('mouseover', function () { setPeek(regsFn()); });
      node.addEventListener('mouseleave', function () { setPeek(null); });
      node.addEventListener('focus', function () { setPeek(regsFn()); });
      node.addEventListener('blur', function () { setPeek(null); });
      node.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickRegions(regsFn(), labelFn()); } });
    }

    // the diagram itself
    svg.addEventListener('click', function (e) { var r = regionOf(e); if (r) pickRegions([r], RNAME[r]); });
    svg.addEventListener('mouseover', function (e) { var r = regionOf(e); setPeek(r ? [r] : null); });
    svg.addEventListener('mouseleave', function () { setPeek(null); });
    // table body cells
    REGS.forEach(function (r) { activate($('vt-' + r), function () { return [r]; }, function () { return RNAME[r]; }); });
    // table totals (new): select every region that adds up to the total
    Object.keys(TOTALS).forEach(function (id) {
      var node = $(id), t = TOTALS[id];
      node.setAttribute('data-total', ''); node.setAttribute('tabindex', '0'); node.setAttribute('role', 'button');
      node.setAttribute('title', 'Click to select: ' + t.label);
      activate(node, function () { return t.regs; }, function () { return t.label; });
    });
    evSel.addEventListener('change', function () { if (EVS[evSel.value]) { sel = EVS[evSel.value].regs.slice(); paint(); } });
    Object.keys(inp).forEach(function (k) { inp[k].addEventListener('input', paint); });
    paint();
  }

  document.addEventListener('DOMContentLoaded', function () {
    initBag(); initDice(); initLab(); initTree(); initVenn();
  });
})();
