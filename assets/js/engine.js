/* engine.js - interactive question renderer with rapid, specific feedback.
   Question types: num, choice, fields (Venn / two-way table), tree, selecttable.
   Questions live in data/questions.js. Any element with data-question="id"
   is filled automatically, so questions can be dropped into any page. */
(function () {
  'use strict';
  var Y9 = window.Y9, el = Y9.el;

  var LEVEL = { guided: 'Guided', complete: 'Complete it', independent: 'On your own' };
  var BUILD = {};

  function say(fb, kind, html) { fb.className = 'fb show ' + kind; fb.innerHTML = html; }

  function confControl(id, saved) {
    var wrap = el('fieldset', { class: 'conf' }, [el('legend', { text: 'How sure are you? (optional, but it helps you check your own judgement)' })]);
    [['guess', 'Just a guess'], ['fairly', 'Fairly sure'], ['certain', 'Certain']].forEach(function (o) {
      var rid = 'conf-' + id + '-' + o[0];
      var inp = el('input', { type: 'radio', name: 'conf-' + id, id: rid, value: o[0] });
      if (saved.conf === o[0]) inp.checked = true;
      wrap.appendChild(el('label', { for: rid }, [inp, ' ' + o[1]]));
    });
    wrap.getValue = function () { var c = wrap.querySelector('input:checked'); return c ? c.value : null; };
    return wrap;
  }

  /* ---------- num ---------- */
  BUILD.num = function (q, body) {
    var input = el('input', { type: 'text', class: 'ans', id: 'in-' + q.id, autocomplete: 'off', 'aria-label': q.label || 'Your answer',
      placeholder: q.placeholder || (q.form === 'simplest' ? 'e.g. 2/5' : 'e.g. 2/5, 0.4 or 40%') });
    body.appendChild(el('div', { class: 'row' }, [input, q.unit ? el('span', { class: 'unit', text: q.unit }) : null]));
    return {
      values: function () { return { v: input.value }; },
      restore: function (v) { if (v && v.v != null) input.value = v.v; },
      check: function (attempts) {
        var r = Y9.checkNumber(input.value, { answer: q.answer, form: q.form || 'any', tol: q.tol, assumePercent: q.assumePercent });
        if (r.status === 'empty') return { status: 'empty', msg: '<p>Type an answer first.</p>' };
        if (r.status === 'invalid') return { status: 'invalid', msg: '<p>I couldn\'t read that. Try a fraction like <b>2/5</b>, a decimal like <b>0.4</b> or a percentage like <b>40%</b>.</p>' };
        if (r.status === 'correct') return { status: 'correct', msg: '' };
        if (r.status === 'unsimplified') return { status: 'wrong', msg: '<p>That value is right, but the fraction isn\'t simplified yet. What number divides both the top and the bottom?</p>' };
        if (r.status === 'wrongform') return { status: 'wrong', msg: '<p>That\'s the right value. This question asks for a <b>simplified fraction</b>, so give it in that form.</p>' };
        var i, w;
        for (i = 0; i < (q.wrong || []).length; i++) {
          w = q.wrong[i];
          if ((w.v != null && Math.abs(r.value - w.v) < 1e-6) || (w.test && w.test(r.value))) return { status: 'wrong', msg: '<p>' + w.msg + '</p>' };
        }
        if (q.prob !== false && (r.value > 1 || r.value < 0)) {
          return { status: 'wrong', msg: '<p>A probability is always between 0 and 1. Has anything been counted twice, or is the total wrong?</p>' };
        }
        return { status: 'wrong', msg: attempts === 0 ? '<p>Not quite. Re-read the question and check your working.</p>' : '<p>Still not there. Try a hint, or compare with what each outcome means.</p>' };
      },
      mark: function (res) {
        input.classList.toggle('ok', res.status === 'correct');
        input.classList.toggle('bad', res.status === 'wrong');
        input.setAttribute('aria-invalid', res.status === 'wrong' ? 'true' : 'false');
      }
    };
  };

  /* ---------- choice ---------- */
  BUILD.choice = function (q, body) {
    var list = el('ul', { class: 'opts' });
    var radios = {};
    q.options.forEach(function (o) {
      var id = 'opt-' + q.id + '-' + o.id;
      var r = el('input', { type: 'radio', name: 'opt-' + q.id, id: id, value: o.id });
      radios[o.id] = r;
      list.appendChild(el('li', null, [el('label', { for: id }, [r, el('span', { html: o.text })])]));
    });
    body.appendChild(el('fieldset', null, [el('legend', { class: 'small', text: 'Choose one answer' }), list]));
    function chosen() { for (var k in radios) if (radios[k].checked) return k; return null; }
    return {
      values: function () { return { v: chosen() }; },
      restore: function (v) { if (v && v.v && radios[v.v]) radios[v.v].checked = true; },
      check: function () {
        var c = chosen();
        if (!c) return { status: 'empty', msg: '<p>Pick an answer first.</p>' };
        var opt = q.options.filter(function (o) { return o.id === c; })[0];
        if (c === q.correct) return { status: 'correct', msg: opt.feedback ? '<p>' + opt.feedback + '</p>' : '' };
        return { status: 'wrong', msg: '<p>' + (opt.feedback || 'Not that one. Think about what the question is really asking.') + '</p>', picked: c };
      },
      mark: function (res) {
        Object.keys(radios).forEach(function (k) {
          var lab = radios[k].closest('label');
          lab.style.borderColor = '';
          if (res.status === 'correct' && radios[k].checked) lab.style.borderColor = '#1b9a5f';
          if (res.status === 'wrong' && radios[k].checked) lab.style.borderColor = '#c53030';
        });
      }
    };
  };

  /* ---------- fields (Venn, two-way table) ---------- */
  function intBox(key, label, store) {
    var inp = el('input', { type: 'text', inputmode: 'numeric', class: 'cell', autocomplete: 'off', 'aria-label': label, maxlength: '4' });
    store[key] = inp;
    return inp;
  }
  BUILD.fields = function (q, body) {
    var inputs = {};
    if (q.layout === 'venn') {
      var sets = q.sets || ['A', 'B'];
      var v = el('div', { class: 'venn', role: 'group', 'aria-label': 'Venn diagram with two overlapping sets' }, [
        el('span', { class: 'set-label a', text: sets[0] }),
        el('span', { class: 'set-label b', text: sets[1] }),
        el('div', { class: 'circle a', 'aria-hidden': 'true' }),
        el('div', { class: 'circle b', 'aria-hidden': 'true' })
      ]);
      [['onlyA', sets[0] + ' only'], ['both', 'both sets'], ['onlyB', sets[1] + ' only'], ['neither', 'neither set (outside both circles)']].forEach(function (k) {
        var b = intBox(k[0], 'Number in region: ' + k[1], inputs);
        b.classList.add('k-' + k[0]);
        v.appendChild(b);
      });
      v.appendChild(el('span', { class: 'neither-note', text: 'outside both' }));
      body.appendChild(v);
    } else if (q.layout === 'twoway') {
      var t = q.table;
      var tbl = el('table', { class: 'grid-table' });
      var hr = el('tr', null, [el('th', { text: '' })]);
      t.cols.forEach(function (c) { hr.appendChild(el('th', { scope: 'col', text: c })); });
      tbl.appendChild(hr);
      t.rows.forEach(function (r) {
        var tr = el('tr', null, [el('th', { scope: 'row', text: r.label })]);
        r.cells.forEach(function (c, ci) {
          if (c !== null && typeof c === 'object') tr.appendChild(el('td', null, [intBox(c.key, 'Missing value: ' + r.label + ', ' + t.cols[ci], inputs)]));
          else tr.appendChild(el('td', { text: String(c) }));
        });
        tbl.appendChild(tr);
      });
      body.appendChild(el('div', { class: 'table-wrap' }, [tbl]));
    }
    var keys = Object.keys(q.answers);
    return {
      values: function () { var o = {}; keys.forEach(function (k) { o[k] = inputs[k].value; }); return o; },
      restore: function (o) { if (o) keys.forEach(function (k) { if (o[k] != null) inputs[k].value = o[k]; }); },
      check: function () {
        var vals = {}, missing = false, invalid = false;
        keys.forEach(function (k) {
          var raw = inputs[k].value.trim();
          if (raw === '') { missing = true; return; }
          var p = Y9.parse(raw);
          if (!p || !Number.isInteger(p.value)) invalid = true; else vals[k] = p.value;
        });
        if (missing) return { status: 'empty', msg: '<p>Fill in every box before checking.</p>' };
        if (invalid) return { status: 'invalid', msg: '<p>Use whole numbers only in these boxes.</p>' };
        var fields = {}, ok = 0, bad = [];
        keys.forEach(function (k) { fields[k] = vals[k] === q.answers[k]; if (fields[k]) ok++; else bad.push(k); });
        if (ok === keys.length) return { status: 'correct', msg: '', fields: fields };
        var msgs = ['<p><b>' + ok + ' of ' + keys.length + ' boxes correct.</b> The red boxes need another look.</p>'];
        if (q.sumTo) {
          var sum = keys.reduce(function (s, k) { return s + vals[k]; }, 0);
          if (sum !== q.sumTo) msgs.push('<p>Your boxes add up to <b>' + sum + '</b>, but there are <b>' + q.sumTo + '</b> in total. ' + (q.sumMsg || '') + '</p>');
        }
        bad.forEach(function (k) { if (q.fieldHints && q.fieldHints[k]) msgs.push('<p>' + q.fieldHints[k] + '</p>'); });
        return { status: 'wrong', msg: msgs.join(''), fields: fields };
      },
      mark: function (res) {
        keys.forEach(function (k) {
          inputs[k].classList.remove('ok', 'bad');
          if (res.fields) inputs[k].classList.add(res.fields[k] ? 'ok' : 'bad');
        });
      }
    };
  };

  /* ---------- tree (two-stage) ---------- */
  function mulFrac(a, b) {
    var pa = Y9.parse(a), pb = Y9.parse(b);
    var n = pa.n * pb.n, d = pa.d * pb.d, g = Y9.gcd(n, d);
    return (n / g) + '/' + (d / g);
  }
  BUILD.tree = function (q, body) {
    var inputs = {}, expected = {}, editable = [];
    var prefill = q.prefill || [];
    function mk(key, label, answerStr, numeric) {
      var inp = el('input', { type: 'text', autocomplete: 'off', 'aria-label': label, placeholder: '?' });
      inputs[key] = inp;
      expected[key] = numeric;
      if (q.display || prefill.indexOf(key) >= 0) { inp.value = answerStr; inp.disabled = true; }
      else editable.push(key);
      return inp;
    }
    var t = Y9.tree({
      label: 'Two-stage tree diagram',
      root: q.rootLabel || 'Start',
      stage1: q.stage1.map(function (b, i) { return { label: b.label, cls: 'c' + (i % 2) }; }),
      stage2: q.stage2.map(function (arr) { return arr.map(function (b, j) { return { label: b.label, cls: 'c' + (j % 2) }; }); }),
      b1: function (i) { return mk('s1-' + i, 'Probability of ' + q.stage1[i].label + ' on the first pick', q.stage1[i].answer, Y9.parse(q.stage1[i].answer).value); },
      b2: function (i, j) { return mk('s2-' + i + '-' + j, 'Probability of ' + q.stage2[i][j].label + ' second, after ' + q.stage1[i].label + ' first', q.stage2[i][j].answer, Y9.parse(q.stage2[i][j].answer).value); },
      out: function (i, j) {
        var prod = mulFrac(q.stage1[i].answer, q.stage2[i][j].answer);
        return el('span', { class: 'pt-outwrap' }, [
          el('span', { class: 'small', text: 'P(' + q.stage1[i].label + ', ' + q.stage2[i][j].label + ') =' }),
          mk('out-' + i + '-' + j, 'Probability of ' + q.stage1[i].label + ' then ' + q.stage2[i][j].label, prod, Y9.parse(prod).value)
        ]);
      }
    });
    body.appendChild(el('div', { class: 'treewrap' }, [t.el]));
    return {
      values: function () { var o = {}; editable.forEach(function (k) { o[k] = inputs[k].value; }); return o; },
      restore: function (o) { if (o) editable.forEach(function (k) { if (o[k] != null) inputs[k].value = o[k]; }); },
      check: function () {
        var missing = false, invalid = false, res = {};
        editable.forEach(function (k) {
          var raw = inputs[k].value;
          var r = Y9.checkNumber(raw, { answer: expected[k], form: 'any' });
          if (r.status === 'empty') missing = true;
          else if (r.status === 'invalid') invalid = true;
          else res[k] = r.status === 'correct';
        });
        if (missing) return { status: 'empty', msg: '<p>Fill in every empty box before checking.</p>' };
        if (invalid) return { status: 'invalid', msg: '<p>Use fractions like <b>3/5</b> or decimals like <b>0.6</b>.</p>' };
        var bad = editable.filter(function (k) { return !res[k]; });
        if (!bad.length) return { status: 'correct', msg: '', fields: res };
        var msgs = ['<p><b>' + (editable.length - bad.length) + ' of ' + editable.length + ' boxes correct.</b> Red boxes need another look.</p>'];
        var th = q.treeHints || {};
        ['s1', 's2', 'out'].forEach(function (p) {
          if (th[p] && bad.some(function (k) { return k.indexOf(p) === 0; })) msgs.push('<p>' + th[p] + '</p>');
        });
        q.stage1.forEach(function (b1, i) {
          var sum = 0, all = true;
          q.stage2[i].forEach(function (b2, j) { var p = Y9.parse(inputs['s2-' + i + '-' + j].value); if (!p) all = false; else sum += p.value; });
          if (all && Math.abs(sum - 1) > 1e-6) msgs.push('<p>The branches that leave the same point must add to 1. Yours after <b>' + b1.label + '</b> don\'t.</p>');
        });
        return { status: 'wrong', msg: msgs.join(''), fields: res };
      },
      mark: function (r) {
        editable.forEach(function (k) {
          inputs[k].classList.remove('ok', 'bad');
          if (r.fields) inputs[k].classList.add(r.fields[k] ? 'ok' : 'bad');
        });
      }
    };
  };

  /* ---------- selecttable (classify each row) ---------- */
  BUILD.selecttable = function (q, body) {
    var sels = [];
    var tbl = el('table', { class: 'data' }, [el('tr', null, [el('th', { text: q.colHead || 'Case' }), el('th', { text: q.selHead || 'Result' })])]);
    q.rows.forEach(function (r, i) {
      var s = el('select', { 'aria-label': r.label }, [el('option', { value: '', text: 'Choose…' })].concat(q.options.map(function (o) { return el('option', { value: o, text: o }); })));
      sels.push(s);
      tbl.appendChild(el('tr', null, [el('td', { html: r.label }), el('td', null, [s])]));
    });
    body.appendChild(el('div', { class: 'table-wrap' }, [tbl]));
    return {
      values: function () { return sels.map(function (s) { return s.value; }); },
      restore: function (a) { if (a) sels.forEach(function (s, i) { if (a[i]) s.value = a[i]; }); },
      check: function () {
        if (sels.some(function (s) { return s.value === ''; })) return { status: 'empty', msg: '<p>Choose an answer in every row.</p>' };
        var marks = sels.map(function (s, i) { return s.value === q.rows[i].answer; });
        var ok = marks.filter(Boolean).length;
        if (ok === marks.length) return { status: 'correct', msg: '', marks: marks };
        var msgs = ['<p><b>' + ok + ' of ' + marks.length + ' rows correct.</b></p>'];
        q.rows.forEach(function (r, i) { if (!marks[i] && r.hint) msgs.push('<p>' + r.hint + '</p>'); });
        return { status: 'wrong', msg: msgs.join(''), marks: marks };
      },
      mark: function (res) {
        sels.forEach(function (s, i) { s.classList.remove('ok', 'bad'); if (res.marks) s.classList.add(res.marks[i] ? 'ok' : 'bad'); });
      }
    };
  };

  /* ---------- renderer ---------- */
  Y9.renderQuestion = function (q, mount) {
    var saved = Y9.store.get('q.' + q.id, null) || { attempts: 0, hints: 0, correct: false, revealed: false, conf: null, values: null };
    var root = el('section', { class: 'q' + (q.display ? ' example' : ''), id: 'q-' + q.id, 'data-qid': q.id });
    var head = el('div', { class: 'q-head' });
    if (q.display) head.appendChild(el('span', { class: 'badge example', text: 'Worked example' }));
    else if (q.level) head.appendChild(el('span', { class: 'badge ' + q.level, text: LEVEL[q.level] }));
    root.appendChild(head);
    root.appendChild(el('div', { class: 'q-prompt', html: q.prompt }));
    var body = el('div', { class: 'q-body' });
    var ctl = BUILD[q.type](q, body);

    if (q.display) {
      root.appendChild(body);
      if (q.explain) root.appendChild(el('div', { class: 'worked', html: q.explain }));
      mount.appendChild(root);
      return { root: root };
    }

    var form = el('form', { class: 'q-form', novalidate: 'novalidate' });
    form.appendChild(body);
    var conf = confControl(q.id, saved);
    form.appendChild(conf);

    var checkBtn = el('button', { type: 'submit', class: 'btn', text: 'Check' });
    var hintBtn = (q.hints && q.hints.length) ? el('button', { type: 'button', class: 'btn alt hints-btn' }) : null;
    var workedBtn = q.worked ? el('button', { type: 'button', class: 'btn alt hints-btn', text: 'Show worked solution' }) : null;
    form.appendChild(el('div', { class: 'btn-row' }, [checkBtn, hintBtn, workedBtn]));
    var fb = el('div', { class: 'fb', role: 'status', 'aria-live': 'polite' });
    var hintList = el('ol', { class: 'hints' });
    var workedBox = el('div', { class: 'worked', style: 'display:none' });
    form.appendChild(fb);
    form.appendChild(hintList);
    form.appendChild(workedBox);
    root.appendChild(form);
    mount.appendChild(root);

    function save() { Y9.store.set('q.' + q.id, saved); document.dispatchEvent(new CustomEvent('y9:answered', { detail: { id: q.id } })); }
    function renderHints() {
      hintList.innerHTML = '';
      for (var i = 0; i < saved.hints; i++) hintList.appendChild(el('li', { html: q.hints[i] }));
      if (hintBtn) {
        var left = q.hints.length - saved.hints;
        hintBtn.textContent = left > 0 ? 'Hint (' + left + ' left)' : 'No more hints';
        hintBtn.disabled = left <= 0;
      }
    }
    function updateWorked() {
      if (!workedBtn) return;
      var unlocked = saved.attempts >= 2 || saved.correct;
      workedBtn.disabled = !unlocked;
      workedBtn.title = unlocked ? '' : 'Unlocks after two attempts, so you get a real go first';
      if (!unlocked) workedBtn.textContent = 'Worked solution (unlocks after 2 tries)';
      else workedBtn.textContent = 'Show worked solution';
    }
    function showWorked() {
      workedBox.style.display = 'block';
      workedBox.innerHTML = '<h4>Worked solution</h4>' + q.worked;
      if (!saved.correct) { saved.revealed = true; save(); }
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var res = ctl.check(saved.attempts);
      if (res.status === 'empty' || res.status === 'invalid') { say(fb, 'info', res.msg); ctl.mark && ctl.mark({ status: res.status }); return; }
      saved.attempts++;
      if (saved.attempts === 1) { saved.firstCorrect = res.status === 'correct'; saved.firstConf = conf.getValue(); }
      saved.conf = conf.getValue();
      saved.values = ctl.values();
      if (res.status === 'correct') {
        saved.correct = true;
        var extra = saved.revealed ? ' (you used the worked solution, so try a similar one later without it)' : '';
        say(fb, 'good', '<p><strong>✔ Correct!</strong>' + extra + '</p>' + (res.msg || '') + (q.explain ? '<p>' + q.explain + '</p>' : ''));
      } else {
        saved.correct = false;
        var nudge = '';
        if (saved.attempts >= 2) nudge = '<p class="small">' + (hintBtn && saved.hints < q.hints.length ? 'Open a hint, ' : '') + (workedBtn ? 'or look at the worked solution.' : '') + '</p>';
        say(fb, 'bad', '<p><strong>Not yet.</strong></p>' + res.msg + nudge);
      }
      ctl.mark(res);
      root.setAttribute('data-status', saved.correct ? 'correct' : 'wrong');
      updateWorked();
      save();
    });
    if (hintBtn) hintBtn.addEventListener('click', function () {
      if (saved.hints < q.hints.length) { saved.hints++; renderHints(); save(); }
    });
    if (workedBtn) workedBtn.addEventListener('click', showWorked);

    // restore
    if (saved.values) ctl.restore(saved.values);
    renderHints();
    updateWorked();
    if (saved.revealed && workedBox) showWorked();
    if (saved.correct) {
      root.setAttribute('data-status', 'correct');
      say(fb, 'good', '<p><strong>✔ Answered correctly.</strong> You can change your answer and re-check any time.</p>');
    }
    return { root: root, ctl: ctl };
  };

  document.addEventListener('DOMContentLoaded', function () {
    var mounts = document.querySelectorAll('[data-question]');
    Array.prototype.forEach.call(mounts, function (m) {
      var q = Y9.BANK && Y9.BANK[m.getAttribute('data-question')];
      if (q) Y9.renderQuestion(q, m);
      else m.appendChild(el('p', { class: 'fb show bad', text: 'This question could not load (' + m.getAttribute('data-question') + '). If the site was updated recently, refresh with Ctrl+Shift+R (Cmd+Shift+R on a Mac) to get the latest files.' }));
    });
  });
})();
