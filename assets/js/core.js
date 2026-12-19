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

  document.addEventListener('DOMContentLoaded', function () {
    buildChrome();
    initCriteria();
    applyGates();
  });
})();
