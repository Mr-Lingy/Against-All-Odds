/* montyhall.js - Round 1 "Win a Car":
   prediction, hands-on game, class-data pooling, simulator with chart, report builder.
   The simulation core (Y9.sim) is a pure function so it can be tested without a browser. */
(function () {
  'use strict';
  var Y9 = window.Y9 = window.Y9 || {};
  var el = Y9.el;

  /* ================= simulation core ================= */
  Y9.sim = {
    /* One game with N doors. The player picks a door at random.
       host 'knows'  : host opens N-2 goat doors, leaving one other door closed. Always valid.
       host 'random' : host opens N-2 of the other doors at random. If he reveals the car the game is void. */
    trial: function (N, host, rng) {
      rng = rng || Math.random;
      var car = Math.floor(rng() * N), pick = Math.floor(rng() * N);
      if (host === 'knows') return { valid: true, keep: pick === car, sw: pick !== car };
      var left = Math.floor(rng() * (N - 1));      // which of the other N-1 doors stays closed
      if (left >= pick) left++;
      if (pick === car) return { valid: true, keep: true, sw: false };
      if (left === car) return { valid: true, keep: false, sw: true };
      return { valid: false, keep: false, sw: false };
    },
    theory: function (N, host) {
      return host === 'knows' ? { keep: 1 / N, sw: (N - 1) / N } : { keep: 0.5, sw: 0.5 };
    }
  };

  /* ================= helpers ================= */
  function pct(x, digits) { return (x * 100).toFixed(digits == null ? 1 : digits) + '%'; }
  function ratioText(w, n) { return n ? pct(w / n) : '–'; }

  document.addEventListener('DOMContentLoaded', function () {
    if (!document.getElementById('mh-predict')) return;
    initPredict();
    initGame();
    initPool();
    initSim();
    initReport();
  });

  /* ================= Step 1: predict ================= */
  function initPredict() {
    var form = document.getElementById('mh-predict');
    var saved = Y9.store.get('mh.prediction', null);
    var why = document.getElementById('pred-why');
    var status = document.getElementById('pred-status');
    if (saved) {
      var r = form.querySelector('input[name="pred"][value="' + saved.choice + '"]');
      if (r) r.checked = true;
      why.value = saved.why || '';
      var c = form.querySelector('input[name="pconf"][value="' + saved.conf + '"]');
      if (c) c.checked = true;
      status.textContent = '✔ Prediction saved. You can edit it, but remember what you first thought.';
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ch = form.querySelector('input[name="pred"]:checked');
      if (!ch) { status.textContent = 'Pick one of the three options first.'; return; }
      if (why.value.trim().length < 15) { status.textContent = 'Add a sentence or two explaining WHY you think that. It matters later.'; return; }
      var cf = form.querySelector('input[name="pconf"]:checked');
      Y9.store.set('mh.prediction', { choice: ch.value, why: why.value.trim(), conf: cf ? cf.value : '' });
      status.textContent = '✔ Prediction saved. Steps 2 to 6 are now unlocked.';
      Y9.unlock('predict');
      var next = document.getElementById('step-play');
      if (next) next.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  /* ================= Step 2: play the game ================= */
  function initGame() {
    var doorsEl = document.getElementById('doors');
    var msg = document.getElementById('stage-msg');
    var actions = document.getElementById('game-actions');
    var table = document.getElementById('my-trials');
    var state, car, pick, opened;

    function trials() { return Y9.store.get('mh.trials', { keep: { w: 0, n: 0 }, sw: { w: 0, n: 0 } }); }
    function renderTable() {
      var t = trials();
      table.innerHTML = '';
      [['keep', 'Always keep', 'keep'], ['sw', 'Always switch', 'switch']].forEach(function (r) {
        var d = t[r[0]];
        table.appendChild(el('tr', null, [
          el('td', null, [el('span', { class: 'pill ' + r[2], text: r[1] })]),
          el('td', { class: 'num', text: String(d.w) }),
          el('td', { class: 'num', text: String(d.n) }),
          el('td', { class: 'num', text: ratioText(d.w, d.n) })
        ]));
      });
    }

    function buildDoors() {
      doorsEl.innerHTML = '';
      for (var i = 0; i < 3; i++) {
        (function (i) {
          var b = el('button', { type: 'button', class: 'door', 'data-door': String(i), 'aria-label': 'Door ' + (i + 1) + ', closed' }, [
            el('span', { text: String(i + 1) }), el('span', { class: 'knob', 'aria-hidden': 'true' })
          ]);
          b.addEventListener('click', function () { choose(i); });
          doorsEl.appendChild(b);
        })(i);
      }
    }
    function door(i) { return doorsEl.children[i]; }
    function reveal(i, won) {
      var d = door(i), isCar = i === car;
      d.className = 'door open' + (won && isCar ? ' won' : '') + (i === pick ? ' picked' : '');
      d.innerHTML = '<span class="big" aria-hidden="true">' + (isCar ? '🚗' : '🐐') + '</span>' + (isCar ? 'Car' : 'Goat');
      d.setAttribute('aria-label', 'Door ' + (i + 1) + ', ' + (isCar ? 'car' : 'goat'));
      d.disabled = true;
    }

    function start() {
      state = 'pick';
      car = Math.floor(Math.random() * 3);
      pick = null; opened = null;
      buildDoors();
      actions.innerHTML = '';
      msg.textContent = 'Pick a door. One hides a car, two hide goats.';
    }
    function choose(i) {
      if (state !== 'pick') return;
      pick = i;
      var cands = [0, 1, 2].filter(function (d) { return d !== pick && d !== car; });
      opened = cands[Math.floor(Math.random() * cands.length)];
      reveal(opened, false);
      for (var d = 0; d < 3; d++) { if (d !== opened) door(d).disabled = true; }
      door(pick).classList.add('picked');
      var other = [0, 1, 2].filter(function (d) { return d !== pick && d !== opened; })[0];
      state = 'decide';
      msg.textContent = 'You picked Door ' + (pick + 1) + '. The host (who knows where the car is) opens Door ' + (opened + 1) + ': a goat. Keep or switch?';
      actions.innerHTML = '';
      actions.appendChild(el('button', { type: 'button', class: 'btn alt', text: 'Keep Door ' + (pick + 1), onclick: function () { finish('keep', pick); } }));
      actions.appendChild(el('button', { type: 'button', class: 'btn gold', text: 'Switch to Door ' + (other + 1), onclick: function () { finish('sw', other); } }));
    }
    function finish(strategy, finalDoor) {
      if (state !== 'decide') return;
      state = 'done';
      var won = finalDoor === car;
      for (var d = 0; d < 3; d++) reveal(d, won);
      var t = trials();
      t[strategy].n++; if (won) t[strategy].w++;
      Y9.store.set('mh.trials', t);
      renderTable();
      msg.innerHTML = won ? '🎉 You <b>won</b> the car! (' + (strategy === 'keep' ? 'kept' : 'switched') + ')' : 'Goat. You <b>lost</b>. (' + (strategy === 'keep' ? 'kept' : 'switched') + ')';
      actions.innerHTML = '';
      actions.appendChild(el('button', { type: 'button', class: 'btn', text: 'Play again', onclick: start }));
    }

    document.getElementById('clear-trials').addEventListener('click', function () {
      if (window.confirm('Clear your own trial results?')) { Y9.store.set('mh.trials', { keep: { w: 0, n: 0 }, sw: { w: 0, n: 0 } }); renderTable(); }
    });
    document.getElementById('copy-trials').addEventListener('click', function () {
      var t = trials();
      var line = [t.keep.w, t.keep.n, t.sw.w, t.sw.n].join(',');
      var note = document.getElementById('copy-note');
      function ok() { note.textContent = 'Copied: ' + line + '  (keep wins, keep games, switch wins, switch games)'; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(line).then(ok, function () { note.textContent = 'Copy this: ' + line; });
      else note.textContent = 'Copy this: ' + line;
    });
    start();
    renderTable();
  }

  /* ================= Step 3: pool class data ================= */
  function initPool() {
    var ta = document.getElementById('pool-input');
    var out = document.getElementById('pool-out');
    var useMine = document.getElementById('pool-mine');
    ta.value = Y9.store.get('mh.pool', '');
    function calc() {
      var rows = [], skipped = 0;
      ta.value.split(/\r?\n/).forEach(function (line) {
        if (!line.trim()) return;
        var p = line.trim().split(/[\s,;\t]+/).map(Number);
        if (p.length === 4 && p.every(function (x) { return isFinite(x) && x >= 0 && Number.isInteger(x); }) && p[0] <= p[1] && p[2] <= p[3]) rows.push(p);
        else skipped++;
      });
      if (useMine.checked) { var t = Y9.store.get('mh.trials', null); if (t) rows.push([t.keep.w, t.keep.n, t.sw.w, t.sw.n]); }
      var tot = rows.reduce(function (a, r) { return [a[0] + r[0], a[1] + r[1], a[2] + r[2], a[3] + r[3]]; }, [0, 0, 0, 0]);
      Y9.store.set('mh.pool', ta.value);
      Y9.store.set('mh.poolTotals', tot);
      out.innerHTML = '';
      if (!rows.length) { out.appendChild(el('p', { class: 'muted', text: 'Paste one line per student to see the pooled results.' })); return; }
      out.appendChild(el('p', { class: 'small muted', text: rows.length + ' set(s) of results used' + (skipped ? ' · ' + skipped + ' line(s) skipped (each line needs 4 whole numbers, and wins can\'t exceed games)' : '') + '.' }));
      var tbl = el('table', { class: 'data' }, [
        el('tr', null, [el('th', { text: 'Strategy' }), el('th', { text: 'Wins' }), el('th', { text: 'Games' }), el('th', { text: 'Win %' })]),
        el('tr', null, [el('td', null, [el('span', { class: 'pill keep', text: 'Always keep' })]), el('td', { class: 'num', text: String(tot[0]) }), el('td', { class: 'num', text: String(tot[1]) }), el('td', { class: 'num', text: ratioText(tot[0], tot[1]) })]),
        el('tr', null, [el('td', null, [el('span', { class: 'pill switch', text: 'Always switch' })]), el('td', { class: 'num', text: String(tot[2]) }), el('td', { class: 'num', text: String(tot[3]) }), el('td', { class: 'num', text: ratioText(tot[2], tot[3]) })])
      ]);
      out.appendChild(el('div', { class: 'table-wrap' }, [tbl]));
    }
    ta.addEventListener('input', calc);
    useMine.addEventListener('change', calc);
    calc();
  }

  /* ================= Step 4: simulator ================= */
  function initSim() {
    var doorsIn = document.getElementById('sim-doors');
    var hostSel = document.getElementById('sim-host');
    var nSel = document.getElementById('sim-n');
    var runBtn = document.getElementById('sim-run');
    var resetBtn = document.getElementById('sim-reset');
    var tableBody = document.getElementById('sim-table');
    var voidNote = document.getElementById('sim-void');
    var chart = document.getElementById('sim-chart');
    var summary = document.getElementById('sim-summary');
    var MAX = 200000;
    var S;

    function fresh() { return { N: null, host: null, games: 0, valid: 0, voids: 0, kw: 0, sw: 0, ck: [], cs: [] }; }
    S = fresh();

    function currentSettings() {
      var N = Math.max(3, Math.min(100, parseInt(doorsIn.value, 10) || 3));
      doorsIn.value = N;
      return { N: N, host: hostSel.value };
    }
    function run() {
      var cfg = currentSettings();
      if (S.games > 0 && (S.N !== cfg.N || S.host !== cfg.host)) S = fresh();   // settings changed: start a new experiment
      S.N = cfg.N; S.host = cfg.host;
      var n = parseInt(nSel.value, 10);
      if (S.games + n > MAX) { summary.textContent = 'Limit reached. Press Reset to start a new experiment.'; return; }
      for (var i = 0; i < n; i++) {
        var t = Y9.sim.trial(S.N, S.host);
        S.games++;
        if (t.valid) { S.valid++; if (t.keep) S.kw++; if (t.sw) S.sw++; } else S.voids++;
        S.ck.push(S.valid ? S.kw / S.valid : null);
        S.cs.push(S.valid ? S.sw / S.valid : null);
      }
      Y9.store.set('mh.lastSim', { N: S.N, host: S.host, games: S.games, valid: S.valid, kw: S.kw, sw: S.sw });
      render();
    }
    function reset() { S = fresh(); render(); }

    function render() {
      var th = Y9.sim.theory(S.N || parseInt(doorsIn.value, 10) || 3, S.host || hostSel.value);
      tableBody.innerHTML = '';
      [['keep', 'Always keep', S.kw, th.keep], ['switch', 'Always switch', S.sw, th.sw]].forEach(function (r) {
        tableBody.appendChild(el('tr', null, [
          el('td', null, [el('span', { class: 'pill ' + r[0], text: r[1] })]),
          el('td', { class: 'num', text: String(r[2]) }),
          el('td', { class: 'num', text: String(S.valid) }),
          el('td', { class: 'num', text: ratioText(r[2], S.valid) }),
          el('td', { class: 'num', text: pct(r[3]) })
        ]));
      });
      voidNote.textContent = (S.host === 'random' || (!S.host && hostSel.value === 'random'))
        ? 'Games where the host accidentally revealed the car (thrown out): ' + S.voids
        : '';
      summary.textContent = S.valid
        ? 'After ' + S.valid + ' valid games: keeping won ' + ratioText(S.kw, S.valid) + ', switching won ' + ratioText(S.sw, S.valid) + '. Theory predicts ' + pct(th.keep) + ' and ' + pct(th.sw) + '.'
        : 'No games run yet.';
      drawChart(th);
    }

    function drawChart(th) {
      var W = 640, H = 300, L = 46, R = 16, T = 14, B = 34;
      var pw = W - L - R, ph = H - T - B;
      var total = S.ck.length;
      var maxX = Math.max(10, total);
      function X(n) { return L + (Math.log10(n) / Math.log10(maxX)) * pw; }
      function Y(p) { return T + (1 - p) * ph; }
      var g = '';
      [0, 0.25, 0.5, 0.75, 1].forEach(function (p) {
        g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(p) + '" y2="' + Y(p) + '" stroke="#e1e6f2"/>' +
             '<text x="' + (L - 6) + '" y="' + (Y(p) + 4) + '" text-anchor="end">' + Math.round(p * 100) + '%</text>';
      });
      var xt = [1, 10, 100, 1000, 10000, 100000].filter(function (v) { return v <= maxX; });
      xt.forEach(function (v) {
        g += '<line x1="' + X(v) + '" x2="' + X(v) + '" y1="' + T + '" y2="' + (T + ph) + '" stroke="#eef1f8"/>' +
             '<text x="' + X(v) + '" y="' + (H - 14) + '" text-anchor="middle">' + v.toLocaleString() + '</text>';
      });
      g += '<text x="' + (L + pw / 2) + '" y="' + (H - 1) + '" text-anchor="middle">number of valid-or-void games played (log scale)</text>';
      // theory lines
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(th.keep) + '" y2="' + Y(th.keep) + '" stroke="#1d4ed8" stroke-dasharray="6 4" stroke-width="1.5"/>';
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(th.sw) + '" y2="' + Y(th.sw) + '" stroke="#c2410c" stroke-dasharray="6 4" stroke-width="1.5"/>';
      // data lines (downsample to ~300 points, always include last)
      function path(arr, colour) {
        if (!arr.length) return '';
        var step = Math.max(1, Math.floor(arr.length / 300)), pts = [];
        for (var i = 0; i < arr.length; i += step) if (arr[i] != null) pts.push(X(i + 1).toFixed(1) + ',' + Y(arr[i]).toFixed(1));
        var last = arr.length - 1;
        if (last % step !== 0 && arr[last] != null) pts.push(X(last + 1).toFixed(1) + ',' + Y(arr[last]).toFixed(1));
        return '<polyline fill="none" stroke="' + colour + '" stroke-width="2.4" points="' + pts.join(' ') + '"/>';
      }
      g += path(S.ck, '#1d4ed8') + path(S.cs, '#c2410c');
      chart.innerHTML = g;
      chart.setAttribute('aria-label', 'Chart of running win percentage for keep and switch strategies against number of games. ' + summary.textContent);
    }

    runBtn.addEventListener('click', run);
    resetBtn.addEventListener('click', reset);
    [doorsIn, hostSel].forEach(function (c) { c.addEventListener('change', function () { if (S.games === 0) render(); }); });
    render();
  }

  /* ================= Step 6: report builder ================= */
  function initReport() {
    var fields = ['intro', 'results', 'discussion', 'strategy'];
    fields.forEach(function (f) {
      var ta = document.getElementById('rep-' + f);
      ta.value = Y9.store.get('mh.report.' + f, '');
      ta.addEventListener('input', function () { Y9.store.set('mh.report.' + f, ta.value); });
    });
    var p1 = document.getElementById('rep-pct-switch'), p2 = document.getElementById('rep-pct-keep'), p3 = document.getElementById('rep-best');
    [[p1, 'sw'], [p2, 'keep'], [p3, 'best']].forEach(function (x) {
      x[0].value = Y9.store.get('mh.report.' + x[1], '');
      x[0].addEventListener('input', function () { Y9.store.set('mh.report.' + x[1], x[0].value); });
    });

    function dataSummary() {
      var pred = Y9.store.get('mh.prediction', null);
      var mine = Y9.store.get('mh.trials', null);
      var pool = Y9.store.get('mh.poolTotals', null);
      var sim = Y9.store.get('mh.lastSim', null);
      var L = [];
      var names = { keep: 'Keeping the first door wins more often', sw: 'Switching doors gives a higher chance of winning', same: 'Switching makes no difference' };
      L.push('My prediction: ' + (pred ? (names[pred.choice] || pred.choice) + '. Because: ' + pred.why : '(not recorded)'));
      if (mine && (mine.keep.n || mine.sw.n)) L.push('My own games: keep ' + mine.keep.w + '/' + mine.keep.n + ' (' + ratioText(mine.keep.w, mine.keep.n) + '), switch ' + mine.sw.w + '/' + mine.sw.n + ' (' + ratioText(mine.sw.w, mine.sw.n) + ').');
      if (pool && (pool[1] || pool[3])) L.push('Class data: keep ' + pool[0] + '/' + pool[1] + ' (' + ratioText(pool[0], pool[1]) + '), switch ' + pool[2] + '/' + pool[3] + ' (' + ratioText(pool[2], pool[3]) + ').');
      if (sim) L.push('Latest simulation (' + sim.N + ' doors, host ' + (sim.host === 'knows' ? 'knows' : 'opens at random') + '): ' + sim.valid + ' valid games, keep ' + ratioText(sim.kw, sim.valid) + ', switch ' + ratioText(sim.sw, sim.valid) + '.');
      return L;
    }
    var box = document.getElementById('rep-data');
    function showData() {
      box.innerHTML = '';
      var items = dataSummary();
      var ul = el('ul');
      items.forEach(function (t) { ul.appendChild(el('li', { text: t })); });
      box.appendChild(ul);
    }
    showData();
    document.getElementById('rep-refresh').addEventListener('click', showData);

    function reportText() {
      var s = [];
      s.push('THE GAME SHOW PARADOX\n');
      s.push('1. INTRODUCTION\n' + (document.getElementById('rep-intro').value || ''));
      s.push('\n2. HYPOTHESIS\n' + dataSummary()[0]);
      s.push('\n3. RESULTS\n' + dataSummary().slice(1).join('\n') + '\n' + (document.getElementById('rep-results').value || ''));
      s.push('\n4. DISCUSSION\n' + (document.getElementById('rep-discussion').value || '') +
        '\n\nMy data shows that switching doors gives a win rate of ' + (p1.value || '___') + ', while keeping gives a win rate of ' + (p2.value || '___') +
        '. Therefore, the best strategy is to ' + (p3.value || '___') + '.' + (document.getElementById('rep-strategy').value ? '\n' + document.getElementById('rep-strategy').value : ''));
      return s.join('\n');
    }
    var note = document.getElementById('rep-note');
    document.getElementById('rep-copy').addEventListener('click', function () {
      var t = reportText();
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { note.textContent = '✔ Copied. Paste it into your document and add your table or tree diagram.'; }, function () { note.textContent = 'Could not copy. Select the text yourself.'; });
      else note.textContent = 'Copy is not available in this browser. Use Print instead.';
    });
    document.getElementById('rep-print').addEventListener('click', function () {
      showData();
      document.body.classList.add('printing-report');
      window.print();
      setTimeout(function () { document.body.classList.remove('printing-report'); }, 500);
    });
  }
})();
