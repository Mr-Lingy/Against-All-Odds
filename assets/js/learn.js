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
     1. Prize-ball machine
     ============================================================ */
  function initBag() {
    if (!$('bag-red')) return;
    var inputs = { red: $('bag-red'), blue: $('bag-blue'), green: $('bag-green') };
    var evSel = $('bag-event'), balls = $('bag-balls'), out = $('bag-readout'), mk = $('bag-marker');
    var drawBtn = $('bag-draw'), drawOut = $('bag-draws');
    var EV = {
      red: { label: 'red', has: function (c) { return c === 'red'; } },
      blue: { label: 'blue', has: function (c) { return c === 'blue'; } },
      green: { label: 'green', has: function (c) { return c === 'green'; } },
      redblue: { label: 'red or blue', has: function (c) { return c !== 'green'; } },
      notred: { label: 'not red', has: function (c) { return c !== 'red'; } }
    };
    var draws = { n: 0, hit: 0, last: [] };

    function state() {
      return { red: clampInt(inputs.red, 0, 12, 5), blue: clampInt(inputs.blue, 0, 12, 3), green: clampInt(inputs.green, 0, 12, 2) };
    }
    function renderDraws() {
      drawOut.innerHTML = '';
      if (!draws.n) { drawOut.textContent = ''; return; }
      draws.last.forEach(function (c) { drawOut.appendChild(el('span', { class: 'mb sm', style: 'background:' + COL[c] })); });
      var s = state(), total = s.red + s.blue + s.green, e = EV[evSel.value], fav = 0;
      ['red', 'blue', 'green'].forEach(function (c) { if (e.has(c)) fav += s[c]; });
      drawOut.appendChild(document.createTextNode(' Released ' + draws.n + ': "' + e.label + '" happened ' + draws.hit + ' time(s) (' + pct(draws.hit / draws.n) + '). Theory: ' + pct(fav / total) + '.'));
    }
    function render(resetDraws) {
      if (resetDraws) { draws = { n: 0, hit: 0, last: [] }; }
      var s = state(), total = s.red + s.blue + s.green, e = EV[evSel.value];
      balls.innerHTML = '';
      ['red', 'blue', 'green'].forEach(function (c) {
        for (var i = 0; i < s[c]; i++) balls.appendChild(el('span', { class: 'mb ' + (e.has(c) ? 'fav' : 'dim'), style: 'background:' + COL[c], 'aria-hidden': 'true' }));
      });
      if (!total) {
        out.innerHTML = '<p>Put at least one ball in the machine.</p>';
        mk.style.visibility = 'hidden';
        renderDraws();
        return;
      }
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
      renderDraws();
    }
    drawBtn.addEventListener('click', function () {
      var s = state(), pool = [];
      ['red', 'blue', 'green'].forEach(function (c) { for (var i = 0; i < s[c]; i++) pool.push(c); });
      if (!pool.length) return;
      var c = pool[Math.floor(Math.random() * pool.length)];
      draws.n++; if (EV[evSel.value].has(c)) draws.hit++;
      draws.last.unshift(c); draws.last = draws.last.slice(0, 12);
      renderDraws();
    });
    ['red', 'blue', 'green'].forEach(function (c) { inputs[c].addEventListener('input', function () { render(true); }); });
    evSel.addEventListener('change', function () { render(true); });
    render(true);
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
    var rowsEl = $('tr-rows'), out = $('tr-readout'), bag = $('tr-bag'), note = $('tr-note');
    var EVENTS = {
      same: { label: 'both the same colour', keys: ['RR', 'BB'] },
      diff: { label: 'two different colours', keys: ['RB', 'BR'] },
      tworeds: { label: 'two reds', keys: ['RR'] },
      oneRed: { label: 'at least one red', keys: ['RR', 'RB', 'BR'] }
    };
    var custom = null;   // key of clicked path

    function build() {
      var r = clampInt(rIn, 1, 8, 3), b = clampInt(bIn, 1, 8, 2), T = r + b, replace = repSel.value === 'with';
      var rows = [], D = replace ? T : T - 1;
      [['Red', r, 'R'], ['Blue', b, 'B']].forEach(function (f, i) {
        var rr = r - (replace || i !== 0 ? 0 : 1), bb = b - (replace || i !== 1 ? 0 : 1);
        [['Red', rr, 'R'], ['Blue', bb, 'B']].forEach(function (s, j) {
          rows.push({ key: f[2] + s[2], a: f[0], b: s[0], n1: f[1], d1: T, n2: s[1], d2: D, first: j === 0, ca: f[2] === 'R' ? 'red' : 'blue', cb: s[2] === 'R' ? 'red' : 'blue' });
        });
      });
      return { rows: rows, T: T, D: D, r: r, b: b, replace: replace };
    }
    function render() {
      var m = build(), rows = m.rows;
      // bag
      bag.innerHTML = '';
      for (var i = 0; i < m.r; i++) bag.appendChild(el('span', { class: 'mb', style: 'background:' + COL.red, 'aria-hidden': 'true' }));
      for (i = 0; i < m.b; i++) bag.appendChild(el('span', { class: 'mb', style: 'background:' + COL.blue, 'aria-hidden': 'true' }));

      var selKeys = evSel.value === 'custom' ? (custom ? [custom] : []) : EVENTS[evSel.value].keys;
      rowsEl.innerHTML = '';
      rowsEl.appendChild(el('div', { class: 'trow head' }, [el('span', { text: '1st pick' }), el('span', { text: '2nd pick' }), el('span', { text: 'Path probability' })]));
      rows.forEach(function (rw) {
        var num = rw.n1 * rw.n2, den = rw.d1 * rw.d2;
        var cls = 'trow' + (selKeys.indexOf(rw.key) >= 0 ? ' hl' : '') + (rw.n2 === 0 ? ' zero' : '');
        var c1 = rw.first ? '<span class="br">' + rw.n1 + '/' + rw.d1 + '</span><span class="nd ' + rw.ca + '">' + rw.a + '</span>' : '';
        var c2 = '<span class="br">' + rw.n2 + '/' + rw.d2 + '</span><span class="nd ' + rw.cb + '">' + rw.b + '</span>';
        var c3 = rw.n1 + '/' + rw.d1 + ' × ' + rw.n2 + '/' + rw.d2 + ' = ' + num + '/' + den + (num && simp(num, den)[1] !== den ? ' = ' + ftxt(num, den) : '');
        var btn = el('button', { type: 'button', class: cls, 'aria-pressed': selKeys.indexOf(rw.key) >= 0 ? 'true' : 'false', 'aria-label': rw.a + ' then ' + rw.b + ': ' + c3 });
        btn.innerHTML = '<span>' + c1 + '</span><span>' + c2 + '</span><span>' + c3 + '</span>';
        btn.addEventListener('click', function () { custom = rw.key; evSel.value = 'custom'; render(); });
        rowsEl.appendChild(btn);
      });

      // readout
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
     ============================================================ */
  function initVenn() {
    if (!$('venn-svg')) return;
    var svg = $('venn-svg'), evSel = $('v-event'), out = $('v-readout');
    var inp = { onlyA: $('vn-onlyA'), both: $('vn-both'), onlyB: $('vn-onlyB'), neither: $('vn-neither') };
    var EVS = {
      both: { label: 'likes both P and B', regs: ['both'] },
      or: { label: 'likes P or B (inclusive)', regs: ['onlyA', 'both', 'onlyB'] },
      xor: { label: 'likes P or B but not both', regs: ['onlyA', 'onlyB'] },
      pizza: { label: 'likes P', regs: ['onlyA', 'both'] },
      notP: { label: 'does not like P', regs: ['onlyB', 'neither'] },
      neither: { label: 'likes neither', regs: ['neither'] }
    };
    var RNAME = { onlyA: 'likes P only', both: 'likes both', onlyB: 'likes B only', neither: 'likes neither' };
    var sel = EVS.or.regs.slice(), clicked = null;
    var HL = '#ffd54a';

    function vals() { var o = {}; Object.keys(inp).forEach(function (k) { o[k] = clampInt(inp[k], 0, 30, 0); }); return o; }
    function has(r) { return sel.indexOf(r) >= 0; }
    function fill(r, base) { return has(r) ? HL : base; }

    function draw(v) {
      svg.innerHTML =
        '<rect data-region="neither" x="5" y="5" width="410" height="240" rx="10" fill="' + fill('neither', '#ffffff') + '" stroke="#0f1b3d" stroke-width="2.5"/>' +
        '<text x="18" y="30" class="vl" style="text-anchor:start;font-size:20px" fill="#0f1b3d">ξ</text>' +
        '<circle data-region="onlyA" cx="155" cy="125" r="85" fill="' + fill('onlyA', '#dbe6ff') + '"/>' +
        '<circle data-region="onlyB" cx="265" cy="125" r="85" fill="' + fill('onlyB', '#ffe5d3') + '"/>' +
        '<clipPath id="vclip"><circle cx="265" cy="125" r="85"/></clipPath>' +
        '<circle data-region="both" cx="155" cy="125" r="85" clip-path="url(#vclip)" fill="' + fill('both', '#e6d9f2') + '"/>' +
        '<circle cx="155" cy="125" r="85" fill="none" stroke="#1d4ed8" stroke-width="2.5" pointer-events="none"/>' +
        '<circle cx="265" cy="125" r="85" fill="none" stroke="#c2410c" stroke-width="2.5" pointer-events="none"/>' +
        '<text x="105" y="34" class="vl" fill="#1d4ed8">Pizza (P)</text>' +
        '<text x="315" y="34" class="vl" fill="#c2410c">Burgers (B)</text>' +
        '<text x="108" y="135" class="vn">' + v.onlyA + '</text>' +
        '<text x="210" y="135" class="vn">' + v.both + '</text>' +
        '<text x="312" y="135" class="vn">' + v.onlyB + '</text>' +
        '<text x="378" y="228" class="vn">' + v.neither + '</text>';
    }
    function render() {
      var v = vals(), T = v.onlyA + v.both + v.onlyB + v.neither;
      draw(v);
      $('vt-both').textContent = v.both; $('vt-onlyA').textContent = v.onlyA;
      $('vt-onlyB').textContent = v.onlyB; $('vt-neither').textContent = v.neither;
      var rP = v.onlyA + v.both, rN = v.onlyB + v.neither, cB = v.both + v.onlyB, cN = v.onlyA + v.neither;
      $('vt-rP').textContent = rP; $('vt-rN').textContent = rN; $('vt-cB').textContent = cB; $('vt-cN').textContent = cN;
      $('vt-all').firstChild.textContent = T;
      ['both', 'onlyA', 'onlyB', 'neither'].forEach(function (r) { $('vt-' + r).classList.toggle('hl', has(r)); });

      if (!T) { out.innerHTML = '<p>Enter at least one student.</p>'; return; }
      var count = sel.reduce(function (a, r) { return a + v[r]; }, 0);
      var label = evSel.value === 'custom' ? (clicked ? RNAME[clicked] : 'your region') : EVS[evSel.value].label;
      var html = '<p class="big">P(' + label + ') = ' + chain(count, T) + '</p>' +
        '<p>' + count + ' of the ' + T + ' students surveyed. (These are <b>relative frequencies</b>, so they estimate the probability for the wider group.)</p>';
      if (evSel.value === 'or') html += '<p>Formula check: P(P or B) = P(P) + P(B) − P(P and B) = ' + rP + '/' + T + ' + ' + cB + '/' + T + ' − ' + v.both + '/' + T + ' = ' + (rP + cB - v.both) + '/' + T + '</p>';
      if (evSel.value === 'xor') html += '<p>Formula check: P(P) + P(B) − 2 × P(P and B) = ' + rP + '/' + T + ' + ' + cB + '/' + T + ' − 2 × ' + v.both + '/' + T + ' = ' + (rP + cB - 2 * v.both) + '/' + T + '</p>';
      html += v.both === 0
        ? '<p>Nobody is in both, so P and B are <b>mutually exclusive</b>: P(P and B) = 0.</p>'
        : '<p class="small muted">' + v.both + ' student(s) like both, so P and B overlap. They are not mutually exclusive.</p>';
      out.innerHTML = html;
    }
    function pick(region) {
      clicked = region; sel = [region]; evSel.value = 'custom'; render();
    }
    svg.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-region]') : null;
      if (t) pick(t.getAttribute('data-region'));
    });
    ['both', 'onlyA', 'onlyB', 'neither'].forEach(function (r) {
      var cell = $('vt-' + r);
      cell.addEventListener('click', function () { pick(r); });
      cell.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(r); } });
    });
    evSel.addEventListener('change', function () { if (EVS[evSel.value]) { sel = EVS[evSel.value].regs.slice(); render(); } });
    Object.keys(inp).forEach(function (k) { inp[k].addEventListener('input', render); });
    render();
  }

  document.addEventListener('DOMContentLoaded', function () {
    initBag(); initDice(); initLab(); initTree(); initVenn();
  });
})();
