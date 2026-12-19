/* core.js - shared helpers: DOM builder, storage, number parsing/checking,
   site header/footer, success-criteria checklists, section gating.
   No dependencies. */
(function () {
  'use strict';
  var Y9 = (window.Y9 = window.Y9 || {});

  /* ---------- tiny DOM helper ---------- */
  Y9.el = function (tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === false || v == null) return;
        if (k === 'class') n.className = v;
        else if (k === 'html') n.innerHTML = v;
        else if (k === 'text') n.textContent = v;
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') n.addEventListener(k.slice(2), v);
        else n.setAttribute(k, v === true ? '' : v);
      });
    }
    (kids || []).forEach(function (c) {
      if (c == null) return;
      n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return n;
  };

  /* ---------- storage (localStorage, falls back to memory) ----------
     Everything stays on the student's own device. Nothing is sent anywhere. */
  var KEY = 'y9prob:v1';
  var memory = {};
  function readAll() {
    try {
      var s = window.localStorage.getItem(KEY);
      return s ? JSON.parse(s) : {};
    } catch (e) {
      return memory;
    }
  }
  function writeAll(d) {
    memory = d;
    try { window.localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* private mode etc. */ }
  }
  Y9.store = {
    get: function (path, def) {
      var o = readAll();
      var parts = path.split('.');
      for (var i = 0; i < parts.length; i++) {
        if (o == null || typeof o !== 'object' || !(parts[i] in o)) return def;
        o = o[parts[i]];
      }
      return o;
    },
    set: function (path, val) {
      var o = readAll();
      var parts = path.split('.');
      var cur = o;
      for (var i = 0; i < parts.length - 1; i++) {
        if (typeof cur[parts[i]] !== 'object' || cur[parts[i]] === null) cur[parts[i]] = {};
        cur = cur[parts[i]];
      }
      cur[parts[parts.length - 1]] = val;
      writeAll(o);
    },
    clearAll: function () { writeAll({}); }
  };

  /* ---------- number parsing / checking ----------
     Accepts 2/5, 0.4, .4, 40%, 4/10, "2 / 5" and so on, and compares VALUES,
     so equivalent forms are all accepted. */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a; }
  Y9.gcd = gcd;

  Y9.parse = function (raw) {
    if (raw == null) return null;
    var s = String(raw).trim().toLowerCase().replace(/÷/g, '/').replace(/−/g, '-');
    if (!s) return null;
    if (/\d\s+\d/.test(s)) return null;             // "1 1/2" or "1 2": ambiguous, ask again
    s = s.replace(/\s+/g, '').replace(/,/g, '');
    var pct = false, m;
    if (s.charAt(s.length - 1) === '%') { pct = true; s = s.slice(0, -1); }
    if ((m = s.match(/^(-?\d+(?:\.\d+)?|-?\.\d+)\/(-?\d+(?:\.\d+)?)$/))) {
      var n = parseFloat(m[1]), d = parseFloat(m[2]);
      if (d === 0) return null;
      return { value: (n / d) * (pct ? 0.01 : 1), kind: pct ? 'percent' : 'fraction', n: n, d: d,
               intFrac: Number.isInteger(n) && Number.isInteger(d) };
    }
    if (/^-?(\d+\.?\d*|\.\d+)$/.test(s)) {
      var v = parseFloat(s);
      return { value: pct ? v / 100 : v, kind: pct ? 'percent' : (s.indexOf('.') >= 0 ? 'decimal' : 'integer') };
    }
    return null;
  };

  /* spec: { answer: number | {min,max}, form: 'any'|'simplest', tol, assumePercent }
     returns { status: empty|invalid|wrong|unsimplified|wrongform|correct, value } */
  Y9.checkNumber = function (raw, spec) {
    if (raw == null || String(raw).trim() === '') return { status: 'empty' };
    var p = Y9.parse(raw);
    if (!p) return { status: 'invalid' };
    var v = p.value;
    if (spec.assumePercent && (p.kind === 'integer' || p.kind === 'decimal') && v > 1) { v = v / 100; }
    var a = spec.answer, match;
    if (a !== null && typeof a === 'object') {
      match = v >= a.min - 1e-9 && v <= a.max + 1e-9;
    } else {
      var exact = p.kind === 'fraction' || (p.kind === 'integer' && Number.isInteger(a));
      var tol = spec.tol != null ? spec.tol : (exact ? 1e-9 : 0.005);
      match = Math.abs(v - a) <= tol;
    }
    if (!match) return { status: 'wrong', value: v };
    if (spec.form === 'simplest' && !(a !== null && typeof a === 'object') && !Number.isInteger(a)) {
      if (p.kind === 'fraction' && p.intFrac) {
        return (gcd(p.n, p.d) === 1 && p.d > 0) ? { status: 'correct', value: v } : { status: 'unsimplified', value: v };
      }
      return { status: 'wrongform', value: v };
    }
    return { status: 'correct', value: v };
  };

  /* ---------- page chrome ---------- */
  var ROOT = '';
  var NAV = [
    { id: 'home', label: 'Home', href: 'index.html' },
    { id: 'basics', label: 'The basics', href: 'learn/basics.html' },
    { id: 'monty', label: 'Round 1: Win a Car', href: 'rounds/monty-hall.html' },
    { id: 'yahtzee', label: 'Round 2: Yahtzee', href: 'https://sites.google.com/stpeters.vic.edu.au/yahtzee-step-by-step/home', external: true },
    { id: 'practice', label: 'Practice quiz', href: 'practice/quiz.html' },
    { id: 'teacher', label: 'Teachers', href: 'teacher/index.html' }
  ];

  function buildChrome() {
    var el = Y9.el;
    ROOT = document.body.getAttribute('data-root') || '';
    var current = document.body.getAttribute('data-nav') || '';

    var skip = el('a', { class: 'skip', href: '#main', text: 'Skip to content' });
    document.body.insertBefore(skip, document.body.firstChild);

    var nav = el('nav', { 'aria-label': 'Main' }, NAV.map(function (n) {
      var a = el('a', { href: n.external ? n.href : ROOT + n.href, text: n.label });
      if (n.external) { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener'); a.setAttribute('title', 'Opens the existing Yahtzee guide in a new tab'); }
      if (n.id === current) a.setAttribute('aria-current', 'page');
      return a;
    }));
    var header = el('header', { class: 'site-header' }, [
      el('div', { class: 'bar' }, [
        el('a', { class: 'brand', href: ROOT + 'index.html', html: '<span class="star">★</span> Against All Odds<small>Year 9 STEM · Probability</small>' }),
        nav
      ]),
      el('div', { class: 'marquee', 'aria-hidden': 'true' })
    ]);
    document.body.insertBefore(header, skip.nextSibling);

    var main = document.querySelector('main');
    if (main && !main.id) main.id = 'main';

    var footer = el('footer', { class: 'site-footer' }, [
      el('p', { html: 'Against All Odds · Year 9 STEM · Victorian Curriculum F–10 Version 2.0 (Mathematics, Science). ' +
        'Your progress is saved in this browser only; nothing is sent anywhere.' }),
      el('p', { html: 'Victorian Curriculum F–10 content elements © VCAA, licensed CC BY-NC.' })
    ]);
    document.body.appendChild(footer);
  }

  /* ---------- success-criteria checklists ---------- */
  function initCriteria() {
    var lists = document.querySelectorAll('ul.criteria');
    Array.prototype.forEach.call(lists, function (ul) {
      var page = ul.getAttribute('data-page') || 'page';
      Array.prototype.forEach.call(ul.querySelectorAll('li'), function (li, i) {
        var id = 'crit-' + page + '-' + i;
        var cb = Y9.el('input', { type: 'checkbox', id: id });
        var path = 'criteria.' + page + '.' + i;
        cb.checked = !!Y9.store.get(path, false);
        cb.addEventListener('change', function () { Y9.store.set(path, cb.checked); });
        var label = Y9.el('label', { for: id }, [cb, Y9.el('span', { html: li.innerHTML })]);
        li.innerHTML = '';
        li.appendChild(label);
      });
    });
  }

  /* ---------- gating (progressive disclosure) ----------
     <section data-needs="predict">  stays locked until Y9.unlock('predict').
     Add ?preview=1 to the URL to open everything (teacher preview). */
  var preview = /[?&]preview=1/.test(window.location.search);
  Y9.unlock = function (name) {
    Y9.store.set('gate.' + name, true);
    applyGates();
  };
  function applyGates() {
    var nodes = document.querySelectorAll('[data-needs]');
    Array.prototype.forEach.call(nodes, function (n) {
      var need = n.getAttribute('data-needs');
      var open = preview || Y9.store.get('gate.' + need, false);
      var note = n.querySelector(':scope > .lock-note');
      if (open) {
        n.classList.remove('locked');
        if (note) note.remove();
      } else {
        n.classList.add('locked');
        if (!note) {
          var msg = n.getAttribute('data-lock-msg') || 'Complete the previous step first to unlock this one.';
          n.insertBefore(Y9.el('div', { class: 'lock-note', text: '🔒 ' + msg }), n.firstChild);
        }
      }
    });
  }

  /* ---------- progress helper used by home page ---------- */
  Y9.progressFor = function (ids) {
    var done = 0;
    ids.forEach(function (id) { var s = Y9.store.get('q.' + id, null); if (s && s.correct) done++; });
    return { done: done, total: ids.length };
  };

  /* ---------- tree diagram drawing ----------
     A left-to-right tree: Start -> first branches -> second branches -> outcomes.
     Lines are SVG (percent coordinates, so it scales); labels and nodes are HTML so inputs work.
     spec: { label, root, stage1:[{label,cls}], stage2:[[{label,cls}]],
             b1(i), b2(i,j), out(i,j)  -> Node or html string,
             zero(i,j), onPath(i,j), leafH, minW }
     returns { el, hl(keys) } where keys look like '0-1' (stage1 index - stage2 index). */
  Y9.tree = function (spec) {
    var el = Y9.el, s1 = spec.stage1, s2 = spec.stage2;
    var L = 0; s2.forEach(function (a) { L += a.length; });
    var H = Math.max(230, L * (spec.leafH || 72));
    var X = { root: 7, n1: 34, n2: 62, out: 70 };
    var k = 0, leafY = [], y1 = [];
    s2.forEach(function (arr) {
      var ys = arr.map(function () { return ((k++) + 0.5) / L * 100; });
      leafY.push(ys);
      y1.push(ys.reduce(function (a, b) { return a + b; }, 0) / ys.length);
    });
    var yRoot = y1.reduce(function (a, b) { return a + b; }, 0) / y1.length;
    var lines = '';
    s1.forEach(function (n, i) {
      lines += '<line data-l="1-' + i + '" x1="' + X.root + '" y1="' + yRoot + '" x2="' + X.n1 + '" y2="' + y1[i] + '"/>';
      s2[i].forEach(function (m, j) {
        lines += '<line data-l="2-' + i + '-' + j + '" x1="' + X.n1 + '" y1="' + y1[i] + '" x2="' + X.n2 + '" y2="' + leafY[i][j] + '"/>';
      });
    });
    var box = el('div', { class: 'ptree tree', style: 'height:' + H + 'px;min-width:' + (spec.minW || 600) + 'px', role: 'group', 'aria-label': spec.label || 'Tree diagram' });
    box.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + lines + '</svg>';
    function put(parent, c) { if (c == null) return; if (typeof c === 'string') parent.innerHTML = c; else parent.appendChild(c); }
    function at(cls, x, y, content) {
      if (content && typeof content !== 'string' && content.tagName === 'INPUT') cls += ' has-input';
      var n = el('div', { class: cls, style: 'left:' + x + '%;top:' + y + '%' });
      put(n, content); box.appendChild(n); return n;
    }
    function clickable(node, i, j) {
      node.classList.add('clickable');
      node.setAttribute('role', 'button'); node.setAttribute('tabindex', '0');
      node.addEventListener('click', function () { spec.onPath(i, j); });
      node.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); spec.onPath(i, j); } });
    }
    var ref = { n1: [], n2: [], out: [], l1: [], l2: [] };
    at('nd root', X.root, yRoot, spec.root || 'Start');
    s1.forEach(function (b, i) {
      ref.l1[i] = box.querySelector('[data-l="1-' + i + '"]');
      ref.n1[i] = at('nd ' + (b.cls || ''), X.n1, y1[i], b.label);
      if (spec.b1) at('pt-lbl', (X.root + X.n1) / 2, (yRoot + y1[i]) / 2, spec.b1(i));
      ref.n2[i] = []; ref.out[i] = []; ref.l2[i] = [];
      s2[i].forEach(function (c, j) {
        ref.l2[i][j] = box.querySelector('[data-l="2-' + i + '-' + j + '"]');
        ref.n2[i][j] = at('nd ' + (c.cls || ''), X.n2, leafY[i][j], c.label);
        if (spec.b2) at('pt-lbl', X.n1 + 0.62 * (X.n2 - X.n1), y1[i] + 0.62 * (leafY[i][j] - y1[i]), spec.b2(i, j));   // 62% along the branch, where the two lines have spread apart
        ref.out[i][j] = at('pt-out', X.out, leafY[i][j], spec.out ? spec.out(i, j) : null);
        if (spec.zero && spec.zero(i, j)) { [ref.l2[i][j], ref.n2[i][j], ref.out[i][j]].forEach(function (n) { n.classList.add('zero'); }); }
        if (spec.onPath) { clickable(ref.out[i][j], i, j); clickable(ref.n2[i][j], i, j); }
      });
    });
    function hl(keys) {
      var set = {}; (keys || []).forEach(function (q) { set[q] = true; });
      s1.forEach(function (b, i) {
        var any = false;
        s2[i].forEach(function (c, j) {
          var on = !!set[i + '-' + j]; if (on) any = true;
          ref.l2[i][j].classList.toggle('hl', on); ref.n2[i][j].classList.toggle('hl', on); ref.out[i][j].classList.toggle('hl', on);
        });
        ref.l1[i].classList.toggle('hl', any); ref.n1[i].classList.toggle('hl', any);
      });
    }
    return { el: box, hl: hl };
  };

  document.addEventListener('DOMContentLoaded', function () {
    buildChrome();
    initCriteria();
    applyGates();
  });
})();
