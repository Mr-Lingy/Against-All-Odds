/* yahtzee.js - Round 2 "Yahtzee: probability and choice".
   Y9.yz is a pure core (no DOM) so it can be tested; the rest builds the hand lab,
   the simulator and the report on rounds/yahtzee.html.
   Teachers: change the points in Y9.yz.CATS (pts) if your class uses different scores. */
(function () {
  'use strict';
  var Y9 = window.Y9 = window.Y9 || {};
  var el = Y9.el;

  /* ================= pure core ================= */
  function counts(d) { var c = [0, 0, 0, 0, 0, 0, 0]; d.forEach(function (v) { c[v]++; }); return c; }
  function hasRun(d, n) {
    var c = counts(d);
    for (var s = 1; s + n - 1 <= 6; s++) {
      var ok = true;
      for (var i = s; i < s + n; i++) if (!c[i]) { ok = false; break; }
      if (ok) return true;
    }
    return false;
  }
  function maxCount(d) { return Math.max.apply(null, counts(d)); }

  var CATS = {
    three:   { id: 'three',   name: '3 of a kind',             pts: 20, rule: 'at least three dice show the same number',   test: function (d) { return maxCount(d) >= 3; } },
    four:    { id: 'four',    name: '4 of a kind',             pts: 30, rule: 'at least four dice show the same number',    test: function (d) { return maxCount(d) >= 4; } },
    fh:      { id: 'fh',      name: 'Full house',              pts: 25, rule: 'three dice of one number and two of another', test: function (d) { var c = counts(d).slice(1).sort(); return c[5] === 3 && c[4] === 2; } },
    sstr:    { id: 'sstr',    name: 'Small straight',          pts: 30, rule: 'four numbers in a row (e.g. 2-3-4-5)',       test: function (d) { return hasRun(d, 4); } },
    lstr:    { id: 'lstr',    name: 'Large straight',          pts: 40, rule: 'five numbers in a row (1-2-3-4-5 or 2-3-4-5-6)', test: function (d) { return hasRun(d, 5); } },
    yahtzee: { id: 'yahtzee', name: 'Yahtzee (5 of a kind)',   pts: 50, rule: 'all five dice show the same number',         test: function (d) { return maxCount(d) === 5; } }
  };
  var ORDER = ['three', 'four', 'fh', 'sstr', 'lstr', 'yahtzee'];

  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function frac(n, d) {
    if (n === 0) return '0';
    var g = gcd(n, d); n /= g; d /= g;
    return d === 1 ? String(n) : n + '/' + d;
  }

  /* hand: 5 values 1-6. hold: 5 booleans (true = keep). One re-roll of the dice not held. */
  function analyse(hand, hold, catId) {
    var cat = CATS[catId];
    var held = [], k = 0;
    hand.forEach(function (v, i) { if (hold[i]) held.push(v); else k++; });
    var total = Math.pow(6, k), fav = 0, outcomes = [];
    for (var idx = 0; idx < total; idx++) {
      var vals = [], x = idx;
      for (var j = 0; j < k; j++) { vals.push((x % 6) + 1); x = Math.floor(x / 6); }
      var ok = cat.test(held.concat(vals));
      if (ok) fav++;
      if (k <= 2) outcomes.push({ vals: vals, ok: ok });
    }
    var p = fav / total;
    return { k: k, held: held, total: total, fav: fav, p: p, pts: cat.pts, ev: p * cat.pts, outcomes: outcomes, cat: cat };
  }

  /* the choice of dice to keep that gives the highest probability (ties: keep more dice) */
  function bestHold(hand, catId) {
    var best = null;
    for (var m = 0; m < 32; m++) {
      var hold = [0, 1, 2, 3, 4].map(function (i) { return !!(m & (1 << i)); });
      var a = analyse(hand, hold, catId);
      if (!best || a.p > best.a.p + 1e-12 || (Math.abs(a.p - best.a.p) < 1e-12 && a.k < best.a.k)) best = { hold: hold, a: a };
    }
    return best.hold;
  }

  function rollDie(rng) { return 1 + Math.floor((rng || Math.random)() * 6); }
  function trial(hand, hold, catId, rng) {
    var d = hand.map(function (v, i) { return hold[i] ? v : rollDie(rng); });
    return CATS[catId].test(d);
  }

  Y9.yz = { CATS: CATS, ORDER: ORDER, analyse: analyse, bestHold: bestHold, trial: trial, frac: frac, counts: counts };

  /* ================= UI ================= */
  var FACES = ['', '\u2680', '\u2681', '\u2682', '\u2683', '\u2684', '\u2685'];
  var PRESETS = {
    A: [1, 2, 3, 5, 6],
    B: [2, 3, 4, 5, 5],
    C: [4, 4, 4, 2, 6],
    D: [2, 2, 3, 3, 5]
  };
  function pctText(p) { var s = (p * 100).toFixed(1); return s.replace(/\.0$/, '') + '%'; }
  function evText(x) { return (Math.round(x * 100) / 100).toFixed(2); }
  function handText(h) { return '[' + h.join(', ') + ']'; }

  var lab = null;       // {hand:[5], panels:[{cat, hold:[5]},{...}]}
  var sims = [null, null];

  function saveLab() { Y9.store.set('yz.lab', lab); }
  function defaultLab() {
    var hand = PRESETS.B.slice();
    return { hand: hand, panels: [
      { cat: 'lstr', hold: bestHold(hand, 'lstr') },
      { cat: 'fh', hold: bestHold(hand, 'fh') }
    ] };
  }
  function validLab(l) {
    return l && Array.isArray(l.hand) && l.hand.length === 5 && Array.isArray(l.panels) && l.panels.length === 2 &&
      l.hand.every(function (v) { return v >= 1 && v <= 6; }) &&
      l.panels.every(function (p) { return CATS[p.cat] && Array.isArray(p.hold) && p.hold.length === 5; });
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!document.getElementById('yz-lab')) return;
    var saved = Y9.store.get('yz.lab', null);
    lab = validLab(saved) ? saved : defaultLab();
    buildLab();
    buildSim();
    buildReport();
  });

  /* ---------- hand lab ---------- */
  var diceBox, panelBox, decisionBox, presetSel;

  function buildLab() {
    diceBox = document.getElementById('yz-dice');
    panelBox = document.getElementById('yz-panels');
    decisionBox = document.getElementById('yz-decision');
    presetSel = document.getElementById('yz-preset');

    presetSel.addEventListener('change', function () {
      var v = presetSel.value;
      if (PRESETS[v]) { setHand(PRESETS[v].slice()); }
    });
    document.getElementById('yz-roll').addEventListener('click', function () {
      setHand([0, 0, 0, 0, 0].map(function () { return rollDie(); }));
      presetSel.value = '';
    });
    renderAll();
  }

  function setHand(h) {
    lab.hand = h;
    lab.panels.forEach(function (p) { p.hold = bestHold(lab.hand, p.cat); });
    sims = [null, null];
    saveLab(); renderAll();
  }

  function renderAll() {
    renderDice();
    panelBox.innerHTML = '';
    lab.panels.forEach(function (p, i) { panelBox.appendChild(renderPanel(p, i)); });
    renderDecision();
    refreshSim();
    document.dispatchEvent(new CustomEvent('yz:lab'));
  }

  function renderDice() {
    diceBox.innerHTML = '';
    lab.hand.forEach(function (v, i) {
      var sel = el('select', { 'aria-label': 'Value of die ' + (i + 1) });
      for (var n = 1; n <= 6; n++) { var o = el('option', { value: String(n), text: String(n) }); if (n === v) o.selected = true; sel.appendChild(o); }
      sel.addEventListener('change', function () {
        lab.hand[i] = parseInt(sel.value, 10);
        presetSel.value = '';
        lab.panels.forEach(function (p) { p.hold = bestHold(lab.hand, p.cat); });
        sims = [null, null];
        saveLab(); renderAll();
      });
      diceBox.appendChild(el('div', { class: 'yz-die-col' }, [
        el('div', { class: 'yz-die', 'aria-hidden': 'true', text: FACES[v] }),
        sel
      ]));
    });
  }

  function renderPanel(p, i) {
    var a = analyse(lab.hand, p.hold, p.cat);
    var id = 'yz-p' + i;
    var box = el('section', { class: 'yz-panel', 'aria-label': 'Strategy ' + (i + 1) });
    box.appendChild(el('h3', { text: 'Strategy ' + (i + 1) }));

    var cs = el('select', { id: id + '-cat', 'aria-label': 'Strategy ' + (i + 1) + ' target hand' });
    ORDER.forEach(function (c) {
      var o = el('option', { value: c, text: CATS[c].name + ' (' + CATS[c].pts + ' pts)' });
      if (c === p.cat) o.selected = true; cs.appendChild(o);
    });
    cs.addEventListener('change', function () {
      p.cat = cs.value; p.hold = bestHold(lab.hand, p.cat); sims[i] = null; saveLab(); renderAll();
    });
    box.appendChild(el('label', { for: id + '-cat', class: 'small' , text: 'I am aiming for:' }));
    box.appendChild(cs);
    box.appendChild(el('p', { class: 'small muted', text: 'Needs: ' + a.cat.rule + '.' }));

    box.appendChild(el('p', { class: 'small', html: '<b>Which dice will you keep?</b> Click a die to keep it or re-roll it.' }));
    var row = el('div', { class: 'yz-hold' });
    lab.hand.forEach(function (v, j) {
      var keep = p.hold[j];
      var b = el('button', { type: 'button', class: 'yz-hbtn' + (keep ? ' keep' : ''), 'aria-pressed': keep ? 'true' : 'false',
        'aria-label': 'Die ' + (j + 1) + ' shows ' + v + ': ' + (keep ? 'keeping' : 're-rolling') }, [
        el('span', { class: 'f', 'aria-hidden': 'true', text: FACES[v] }),
        el('span', { class: 'l', text: keep ? 'keep' : 're-roll' })
      ]);
      b.addEventListener('click', function () { p.hold[j] = !p.hold[j]; sims[i] = null; saveLab(); renderAll(); });
      row.appendChild(b);
    });
    box.appendChild(row);
    var sug = el('button', { type: 'button', class: 'btn alt small-btn', text: 'Show me the best dice to keep' });
    sug.addEventListener('click', function () { p.hold = bestHold(lab.hand, p.cat); sims[i] = null; saveLab(); renderAll(); });
    box.appendChild(sug);

    box.appendChild(el('h4', { text: 'Sample space for the dice you re-roll' }));
    box.appendChild(renderSpace(a));

    var calc = el('div', { class: 'yz-calc', 'aria-live': 'polite' });
    if (a.k === 0) {
      calc.innerHTML = '<p>You are keeping all five dice, so nothing is left to chance: ' +
        (a.fav ? 'your hand <b>is</b> a ' + a.cat.name.toLowerCase() + ' (probability 1).' : 'your hand is <b>not</b> a ' + a.cat.name.toLowerCase() + ' (probability 0).') + '</p>' +
        '<p>Expected value = ' + (a.fav ? '1' : '0') + ' × ' + a.pts + ' = <b>' + evText(a.ev) + ' points</b></p>';
    } else {
      calc.innerHTML =
        '<p><b>Probability</b> = favourable ÷ total = ' + a.fav + ' ÷ ' + a.total + ' = <b>' + frac(a.fav, a.total) + '</b> ≈ ' + pctText(a.p) + '</p>' +
        '<p><b>Expected value</b> = probability × points = ' + frac(a.fav, a.total) + ' × ' + a.pts + ' = <b>' + evText(a.ev) + ' points</b></p>';
    }
    box.appendChild(calc);
    return box;
  }

  function renderSpace(a) {
    var wrap = el('div', { class: 'yz-space table-wrap' });
    if (a.k === 0) { wrap.appendChild(el('p', { class: 'small muted', text: 'No dice are re-rolled, so there is only one outcome.' })); return wrap; }
    if (a.k >= 3) {
      wrap.appendChild(el('p', { class: 'small muted', html: 'You are re-rolling <b>' + a.k + '</b> dice, so there are 6<sup>' + a.k + '</sup> = <b>' + a.total + '</b> outcomes: too many to draw. The computer counted <b>' + a.fav + '</b> favourable. Try keeping more dice to see the full sample space.' }));
      return wrap;
    }
    if (a.k === 1) {
      var t1 = el('table', { class: 'yz-grid' });
      t1.appendChild(el('tr', null, [el('th', { text: 'Die shows' })].concat(a.outcomes.map(function (o) { return el('th', { text: String(o.vals[0]) }); }))));
      t1.appendChild(el('tr', null, [el('th', { text: 'Counts?' })].concat(a.outcomes.map(function (o) {
        return el('td', { class: o.ok ? 'fav' : 'no', 'aria-label': 'Die shows ' + o.vals[0] + (o.ok ? ': favourable' : ': not favourable'), text: o.ok ? '✓' : '✗' });
      }))));
      wrap.appendChild(t1);
      return wrap;
    }
    var t2 = el('table', { class: 'yz-grid' });
    t2.appendChild(el('caption', { class: 'small muted', text: 'Rows: first re-rolled die. Columns: second re-rolled die. Green ✓ = favourable.' }));
    var head = el('tr', null, [el('th', { text: '' })]);
    for (var c = 1; c <= 6; c++) head.appendChild(el('th', { text: String(c) }));
    t2.appendChild(head);
    for (var r = 1; r <= 6; r++) {
      var tr = el('tr', null, [el('th', { text: String(r) })]);
      for (c = 1; c <= 6; c++) {
        var o = a.outcomes[(r - 1) + (c - 1) * 6];      // vals[0] = r (first die), vals[1] = c
        tr.appendChild(el('td', { class: o.ok ? 'fav' : 'no', 'aria-label': 'First die ' + r + ', second die ' + c + (o.ok ? ': favourable' : ': not favourable'), text: o.ok ? '✓' : '' }));
      }
      t2.appendChild(tr);
    }
    wrap.appendChild(t2);
    return wrap;
  }

  function decision() {
    var A = analyse(lab.hand, lab.panels[0].hold, lab.panels[0].cat);
    var B = analyse(lab.hand, lab.panels[1].hold, lab.panels[1].cat);
    var best = Math.abs(A.ev - B.ev) < 1e-9 ? -1 : (A.ev > B.ev ? 0 : 1);
    return { A: A, B: B, res: [A, B], best: best };
  }

  function decisionSentence(d) {
    if (d.best === -1) {
      return 'Both strategies have the same expected value (' + evText(d.A.ev) + ' points), so the expected value cannot separate them. The probabilities are ' + pctText(d.A.p) + ' and ' + pctText(d.B.p) + ', so I would choose the more likely one if I wanted a safer score.';
    }
    var w = d.res[d.best], l = d.res[1 - d.best];
    return 'I should aim for Strategy ' + (d.best + 1) + ' (' + w.cat.name + ') because it has a higher expected value of ' + evText(w.ev) +
      ' compared with Strategy ' + (2 - d.best) + ' (' + l.cat.name + ') with an expected value of ' + evText(l.ev) + ' and a ' + pctText(l.p) + ' probability of success.';
  }

  function renderDecision() {
    var d = decision();
    decisionBox.innerHTML = '';
    decisionBox.appendChild(el('h3', { text: 'Compare your two strategies' }));
    var t = el('table', { class: 'data' });
    t.appendChild(el('thead', null, [el('tr', null, ['', 'Aiming for', 'Keep', 'Favourable / total', 'Probability', 'Points', 'Expected value'].map(function (h) { return el('th', { text: h }); }))]));
    var tb = el('tbody');
    d.res.forEach(function (a, i) {
      tb.appendChild(el('tr', { class: d.best === i ? 'best' : '' }, [
        el('th', { text: 'Strategy ' + (i + 1) }),
        el('td', { text: a.cat.name }),
        el('td', { text: a.held.length ? '[' + a.held.join(', ') + ']' : 'nothing' }),
        el('td', { text: a.fav + ' / ' + a.total }),
        el('td', { text: frac(a.fav, a.total) + ' ≈ ' + pctText(a.p) }),
        el('td', { text: String(a.pts) }),
        el('td', { text: evText(a.ev) })
      ]));
    });
    t.appendChild(tb);
    decisionBox.appendChild(el('div', { class: 'table-wrap' }, [t]));
    var msg = el('p', { class: 'yz-verdict', text: decisionSentence(d) });
    decisionBox.appendChild(msg);
    var extra = '';
    if (d.best !== -1) {
      var hiP = d.A.p > d.B.p + 1e-9 ? 0 : (d.B.p > d.A.p + 1e-9 ? 1 : -1);
      if (hiP !== -1 && hiP !== d.best) {
        extra = 'Notice: Strategy ' + (hiP + 1) + ' is the <b>more likely</b> one (' + pctText(d.res[hiP].p) + ' compared with ' + pctText(d.res[1 - hiP].p) + '), but Strategy ' + (d.best + 1) + ' is worth more points on average. A good statement mentions <b>both</b>.';
      }
    }
    if (extra) decisionBox.appendChild(el('p', { class: 'small', html: extra }));
    decisionBox.appendChild(el('p', { class: 'small muted', text: 'Expected value is the long-run average score. It is not what you will get on any single turn.' }));
  }

  /* ---------- simulator ---------- */
  var simTable, simChart, simSummary;

  function buildSim() {
    simTable = document.getElementById('yz-sim-table');
    simChart = document.getElementById('yz-sim-chart');
    simSummary = document.getElementById('yz-sim-summary');
    var box = document.getElementById('yz-sim-btns');
    [1, 10, 100, 1000].forEach(function (n) {
      var b = el('button', { type: 'button', class: 'btn' + (n === 1000 ? ' gold' : ' alt'), text: 'Run ×' + n });
      b.addEventListener('click', function () { runSim(n); });
      box.appendChild(b);
    });
    var rs = el('button', { type: 'button', class: 'btn alt', text: 'Reset' });
    rs.addEventListener('click', function () { sims = [null, null]; refreshSim(); });
    box.appendChild(rs);
    refreshSim();
  }

  function runSim(n) {
    lab.panels.forEach(function (p, i) {
      var s = sims[i] || (sims[i] = { n: 0, hits: 0, hist: [] });
      for (var t = 0; t < n; t++) {
        var ok = trial(lab.hand, p.hold, p.cat);
        s.n++; if (ok) s.hits++;
        s.hist.push(s.hits);
      }
    });
    refreshSim();
  }

  function refreshSim() {
    if (!simTable) return;
    simTable.innerHTML = '';
    var A = [0, 1].map(function (i) { return analyse(lab.hand, lab.panels[i].hold, lab.panels[i].cat); });
    var any = false;
    [0, 1].forEach(function (i) {
      var s = sims[i], a = A[i];
      if (s && s.n) any = true;
      simTable.appendChild(el('tr', null, [
        el('th', { text: 'Strategy ' + (i + 1) + ': ' + a.cat.name }),
        el('td', { text: s ? String(s.n) : '0' }),
        el('td', { text: s ? String(s.hits) : '0' }),
        el('td', { text: s && s.n ? pctText(s.hits / s.n) : '–' }),
        el('td', { text: pctText(a.p) }),
        el('td', { text: s && s.n ? evText(s.hits / s.n * a.pts) : '–' }),
        el('td', { text: evText(a.ev) })
      ]));
    });
    drawChart(A);
    if (any) {
      var s0 = sims[0], s1 = sims[1];
      var best = A[0].ev === A[1].ev ? 'The two strategies have the same expected value.' : 'Theory says Strategy ' + (A[0].ev > A[1].ev ? 1 : 2) + ' has the higher expected value.';
      simSummary.textContent = 'After ' + s0.n + ' re-rolls each: Strategy 1 average ' + evText(s0.hits / s0.n * A[0].pts) + ' points, Strategy 2 average ' + evText(s1.hits / s1.n * A[1].pts) + ' points. ' + best;
    } else {
      simSummary.textContent = 'Press a Run button to roll your re-rolled dice over and over for both strategies.';
    }
    document.dispatchEvent(new CustomEvent('yz:sim'));
  }

  function drawChart(A) {
    var svg = simChart, W = 640, H = 300, L = 44, R = 12, T = 14, Bt = 34;
    var NS = 'http://www.w3.org/2000/svg';
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    function mk(tag, attrs, text) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; svg.appendChild(e); return e; }
    var maxN = Math.max(10, sims[0] ? sims[0].n : 0);
    function X(n) { return L + (W - L - R) * (n / maxN); }
    function Y(p) { return T + (H - T - Bt) * (1 - p); }
    [0, 0.25, 0.5, 0.75, 1].forEach(function (g) {
      mk('line', { x1: L, x2: W - R, y1: Y(g), y2: Y(g), stroke: '#dfe5f3' });
      mk('text', { x: L - 6, y: Y(g) + 4, 'text-anchor': 'end' }, Math.round(g * 100) + '%');
    });
    mk('text', { x: (L + W - R) / 2, y: H - 6, 'text-anchor': 'middle' }, 'Number of re-rolls');
    mk('text', { x: L, y: H - Bt + 14, 'text-anchor': 'start' }, '0');
    mk('text', { x: W - R, y: H - Bt + 14, 'text-anchor': 'end' }, String(maxN));
    var cols = ['#1d4ed8', '#c2410c'];
    [0, 1].forEach(function (i) {
      mk('line', { x1: L, x2: W - R, y1: Y(A[i].p), y2: Y(A[i].p), stroke: cols[i], 'stroke-dasharray': '6 4', 'stroke-width': 1.5 });
      var s = sims[i];
      if (s && s.n) {
        var step = Math.max(1, Math.floor(s.n / 300)), pts = [];
        for (var n = 1; n <= s.n; n += step) pts.push(X(n).toFixed(1) + ',' + Y(s.hist[n - 1] / n).toFixed(1));
        pts.push(X(s.n).toFixed(1) + ',' + Y(s.hits / s.n).toFixed(1));
        mk('polyline', { points: pts.join(' '), fill: 'none', stroke: cols[i], 'stroke-width': 2 });
      }
    });
  }

  /* ---------- report ---------- */
  function buildReport() {
    var ids = ['how', 'work', 'why', 'frame-a', 'frame-ev', 'frame-b', 'frame-evb', 'frame-pct'];
    ids.forEach(function (f) {
      var e = document.getElementById('yr-' + f);
      if (!e) return;
      e.value = Y9.store.get('yz.report.' + f, '');
      e.addEventListener('input', function () { Y9.store.set('yz.report.' + f, e.value); });
    });
    var data = document.getElementById('yr-data');
    function showData() {
      var d = decision();
      data.innerHTML = '';
      var ul = el('ul');
      ul.appendChild(el('li', { text: '1. My roll: ' + handText(lab.hand) }));
      d.res.forEach(function (a, i) {
        ul.appendChild(el('li', { text: (i + 2) + '. Strategy ' + (i + 1) + ': ' + a.cat.name + '. Keep ' + (a.held.length ? '[' + a.held.join(', ') + ']' : 'nothing') + ' and re-roll ' + a.k + ' dice. Probability = ' + a.fav + '/' + a.total + ' = ' + frac(a.fav, a.total) + ' ≈ ' + pctText(a.p) + '. Expected value = ' + frac(a.fav, a.total) + ' × ' + a.pts + ' = ' + evText(a.ev) + ' points.' }));
      });
      data.appendChild(ul);
    }
    showData();
    document.addEventListener('yz:lab', showData);
    document.getElementById('yr-fill').addEventListener('click', function () {
      var d = decision();
      if (d.best === -1) { document.getElementById('yr-note').textContent = 'Your two strategies have the same expected value, so write your own decision.'; return; }
      var w = d.res[d.best], l = d.res[1 - d.best];
      var set = { 'frame-a': String(d.best + 1), 'frame-ev': evText(w.ev), 'frame-b': String(2 - d.best), 'frame-evb': evText(l.ev), 'frame-pct': pctText(l.p) };
      for (var k in set) { var e = document.getElementById('yr-' + k); e.value = set[k]; Y9.store.set('yz.report.' + k, set[k]); }
      document.getElementById('yr-note').textContent = 'Filled in from your lab. Now write your own statement below, mentioning BOTH probability and expected value.';
    });
    function reportText() {
      var d = decision(), v = function (id) { var e = document.getElementById('yr-' + id); return (e && e.value) || '___'; };
      var s = ['YAHTZEE: PROBABILITY AND CHOICE\n'];
      s.push('1. MY ROLL\n' + handText(lab.hand));
      s.push('\n2. MY TWO STRATEGIES');
      d.res.forEach(function (a, i) { s.push('Strategy ' + (i + 1) + ': ' + a.cat.name + ' (' + a.pts + ' points). Keep ' + (a.held.length ? '[' + a.held.join(', ') + ']' : 'nothing') + ', re-roll ' + a.k + '.'); });
      s.push('\n3. PROBABILITY');
      d.res.forEach(function (a, i) { s.push('Strategy ' + (i + 1) + ': ' + a.fav + ' favourable outcomes out of ' + a.total + ' = ' + frac(a.fav, a.total) + ' ≈ ' + pctText(a.p)); });
      s.push((document.getElementById('yr-work').value || '') + '\n(add your table or tree diagram)');
      s.push('\n4. EXPECTED VALUE');
      d.res.forEach(function (a, i) { s.push('Strategy ' + (i + 1) + ': ' + frac(a.fav, a.total) + ' × ' + a.pts + ' = ' + evText(a.ev) + ' points'); });
      s.push('\n5. DECISION');
      s.push('I should aim for Strategy ' + v('frame-a') + ' because it has a higher expected value of ' + v('frame-ev') + ' compared with Strategy ' + v('frame-b') + ' with an expected value of ' + v('frame-evb') + ' and a ' + v('frame-pct') + ' probability of success.');
      s.push(document.getElementById('yr-why').value || '');
      return s.join('\n');
    }
    /* ---- Word-friendly version: real tables with inline styles, fixed to the page width ---- */
    function esc(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
    function para(t) { return t ? '<p>' + esc(t).replace(/\n/g, '<br>') + '</p>' : ''; }
    var CELL = 'border:1px solid #000;padding:3pt 4pt;text-align:center;font-size:10pt;width:12%;';
    function spaceTable(a) {
      if (a.k === 0 || a.k >= 3) return '<p style="font-size:10pt">' + (a.k === 0 ? 'No dice re-rolled: 1 outcome.' : a.k + ' dice re-rolled: ' + a.total + ' outcomes, ' + a.fav + ' favourable.') + '</p>';
      var h = '<table style="border-collapse:collapse;table-layout:fixed;width:100%"><tbody>';
      if (a.k === 1) {
        h += '<tr><td style="' + CELL + 'background:#e8e8e8"><b>Die shows</b></td>' + a.outcomes.map(function (o) { return '<td style="' + CELL + '">' + o.vals[0] + '</td>'; }).join('') + '</tr>';
        h += '<tr><td style="' + CELL + 'background:#e8e8e8"><b>Favourable?</b></td>' + a.outcomes.map(function (o) { return '<td style="' + CELL + (o.ok ? 'background:#c9f0dc' : '') + '">' + (o.ok ? '✓' : '') + '</td>'; }).join('') + '</tr>';
      } else {
        h += '<tr><td style="' + CELL + 'background:#e8e8e8"></td>';
        for (var c = 1; c <= 6; c++) h += '<td style="' + CELL + 'background:#e8e8e8"><b>' + c + '</b></td>';
        h += '</tr>';
        for (var r = 1; r <= 6; r++) {
          h += '<tr><td style="' + CELL + 'background:#e8e8e8"><b>' + r + '</b></td>';
          for (c = 1; c <= 6; c++) { var o = a.outcomes[(r - 1) + (c - 1) * 6]; h += '<td style="' + CELL + (o.ok ? 'background:#c9f0dc' : '') + '">' + (o.ok ? '✓' : '&nbsp;') + '</td>'; }
          h += '</tr>';
        }
      }
      return h + '</tbody></table>';
    }
    function reportHtml() {
      var d = decision(), v = function (id) { var e = document.getElementById('yr-' + id); return (e && e.value) || '___'; };
      var h = '<div style="font-family:Calibri,Arial,sans-serif;font-size:11pt">';
      h += '<h1 style="font-size:18pt">Yahtzee: probability and choice</h1>';
      h += '<h2 style="font-size:13pt">1. My roll</h2><p>' + esc(handText(lab.hand)) + '</p>';
      h += '<h2 style="font-size:13pt">2. My two strategies</h2><ul>';
      d.res.forEach(function (a, i) { h += '<li>Strategy ' + (i + 1) + ': ' + esc(a.cat.name) + ' (' + a.pts + ' points). Keep ' + (a.held.length ? esc(handText(a.held)) : 'nothing') + ', re-roll ' + a.k + '.</li>'; });
      h += '</ul>';
      h += '<h2 style="font-size:13pt">3. Probability</h2>';
      h += para(document.getElementById('yr-how').value);
      d.res.forEach(function (a, i) {
        h += '<p><b>Strategy ' + (i + 1) + ': ' + esc(a.cat.name) + '</b></p>' + spaceTable(a);
        h += '<p>Probability = ' + a.fav + '/' + a.total + ' = ' + esc(frac(a.fav, a.total)) + ' ≈ ' + pctText(a.p) + '</p>';
      });
      h += para(document.getElementById('yr-work').value);
      h += '<h2 style="font-size:13pt">4. Expected value</h2>';
      h += '<table style="border-collapse:collapse;table-layout:fixed;width:100%"><thead><tr>' +
        ['Strategy', 'Aiming for', 'Probability', 'Points', 'Expected value'].map(function (t) { return '<td style="' + CELL + 'background:#e8e8e8"><b>' + t + '</b></td>'; }).join('') + '</tr></thead><tbody>';
      d.res.forEach(function (a, i) {
        h += '<tr>' + [i + 1, esc(a.cat.name), esc(frac(a.fav, a.total)) + ' (' + pctText(a.p) + ')', a.pts, evText(a.ev)].map(function (t) { return '<td style="' + CELL + '">' + t + '</td>'; }).join('') + '</tr>';
      });
      h += '</tbody></table>';
      h += '<h2 style="font-size:13pt">5. Decision</h2>';
      h += '<p>I should aim for Strategy ' + esc(v('frame-a')) + ' because it has a higher expected value of ' + esc(v('frame-ev')) + ' compared with Strategy ' + esc(v('frame-b')) + ' with an expected value of ' + esc(v('frame-evb')) + ' and a ' + esc(v('frame-pct')) + ' probability of success.</p>';
      h += para(document.getElementById('yr-why').value);
      return h + '</div>';
    }
    function wordFile() {
      return '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>Yahtzee report</title>' +
        '<style>@page{size:21cm 29.7cm;margin:2cm}body{font-family:Calibri,Arial,sans-serif}</style></head><body>' + reportHtml() + '</body></html>';
    }
    var note = document.getElementById('yr-note');
    function legacyCopy(html) {
      var box = document.createElement('div');
      box.contentEditable = 'true'; box.style.cssText = 'position:fixed;left:-9999px;top:0;width:17cm';
      box.innerHTML = html; document.body.appendChild(box);
      var r = document.createRange(); r.selectNodeContents(box);
      var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      sel.removeAllRanges(); document.body.removeChild(box); return ok;
    }
    document.getElementById('yr-copy').addEventListener('click', function () {
      var html = reportHtml(), text = reportText();
      var done = function () { note.textContent = '✔ Copied with tables. Paste it into Word (Ctrl+V). If a table looks too wide, select it and choose Layout, AutoFit, AutoFit Window.'; };
      var fallback = function () {
        if (legacyCopy(html)) done();
        else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { note.textContent = 'Copied as plain text only (this browser blocked rich copy). Use "Download for Word" to keep the tables.'; }, function () { note.textContent = 'Could not copy. Use "Download for Word" instead.'; });
        else note.textContent = 'Copy is not available in this browser. Use "Download for Word" instead.';
      };
      if (navigator.clipboard && window.ClipboardItem && navigator.clipboard.write) {
        try {
          navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([text], { type: 'text/plain' }) })]).then(done, fallback);
        } catch (e) { fallback(); }
      } else fallback();
    });
    var dl = document.getElementById('yr-word');
    if (dl) dl.addEventListener('click', function () {
      var url = URL.createObjectURL(new Blob(['\ufeff', wordFile()], { type: 'application/msword' }));
      var a = document.createElement('a'); a.href = url; a.download = 'Yahtzee report.doc';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      note.textContent = '✔ Downloaded "Yahtzee report.doc". Open it in Word; it is set to A4 with tables that fit the page.';
    });
    document.getElementById('yr-print').addEventListener('click', function () {
      showData();
      document.body.classList.add('printing-report');
      window.print();
      setTimeout(function () { document.body.classList.remove('printing-report'); }, 500);
    });
    Y9.yz._reportText = reportText; Y9.yz._reportHtml = reportHtml; Y9.yz._wordFile = wordFile;
  }
})();
