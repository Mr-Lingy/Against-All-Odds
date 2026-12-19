/* quiz.js - assembles the practice quiz from Y9.QUIZ, tracks progress, builds the results summary. */
(function () {
  'use strict';
  var Y9 = window.Y9, el = Y9.el;

  function status(id) {
    var s = Y9.store.get('q.' + id, null);
    if (!s || !s.correct) return 'open';
    return (s.attempts === 1 && !s.hints && !s.revealed) ? 'clean' : 'help';
  }

  document.addEventListener('DOMContentLoaded', function () {
    var mount = document.getElementById('quiz');
    var pills = document.getElementById('pills');
    var summary = document.getElementById('summary');
    if (!mount) return;

    var sections = [];   // { id, qids, bar, count, pill }
    var allIds = [];

    Y9.QUIZ.forEach(function (sec, si) {
      var card = el('section', { class: 'card', id: 'sec-' + sec.id, 'aria-labelledby': 'h-' + sec.id });
      card.appendChild(el('h2', { id: 'h-' + sec.id, text: (si + 1) + '. ' + sec.title }));
      var chips = el('div', { class: 'chips' });
      if (sec.tag) chips.appendChild(el('span', { class: 'chip', text: sec.tag }));
      (sec.codes || []).forEach(function (c) { chips.appendChild(el('span', { class: 'chip', title: Y9.DESCRIPTORS[c] || '', text: c })); });
      card.appendChild(chips);
      if (sec.intro) card.appendChild(el('p', { class: 'muted', text: sec.intro }));
      var bar = el('span');
      var count = el('span', { class: 'small muted' });
      card.appendChild(el('div', null, [el('div', { class: 'progress', 'aria-hidden': 'true' }, [bar]), count]));

      var qids = [];
      sec.items.forEach(function (it) {
        var slot = el('div');
        card.appendChild(slot);
        if (typeof it === 'object' && it.example) {
          slot.appendChild(el('div', { class: 'q example' }, [
            el('div', { class: 'q-head' }, [el('span', { class: 'badge example', text: it.title || 'Worked example' })]),
            el('div', { html: it.html })
          ]));
          return;
        }
        var q = Y9.BANK[it];
        Y9.renderQuestion(q, slot);
        if (!q.display) { qids.push(it); allIds.push(it); }
      });
      mount.appendChild(card);

      var pill = el('a', { href: '#sec-' + sec.id, text: (si + 1) + '. ' + sec.title.split(':')[0] });
      pills.appendChild(pill);
      sections.push({ id: sec.id, qids: qids, bar: bar, count: count, pill: pill });
    });

    /* ----- summary ----- */
    var profile = Y9.store.get('profile', { name: '', cls: '' });
    var nameIn = el('input', { type: 'text', id: 'p-name', value: profile.name || '', placeholder: 'e.g. Alex Smith', autocomplete: 'off' });
    var clsIn = el('input', { type: 'text', id: 'p-class', value: profile.cls || '', placeholder: 'e.g. 9B', autocomplete: 'off' });
    function saveProfile() { Y9.store.set('profile', { name: nameIn.value, cls: clsIn.value }); }
    nameIn.addEventListener('input', saveProfile);
    clsIn.addEventListener('input', saveProfile);
    var stats = el('div', { id: 'stats' });
    var calib = el('div', { id: 'calib' });
    var revisit = el('div', { id: 'revisit' });
    summary.appendChild(el('h2', { text: 'My results' }));
    summary.appendChild(el('div', { class: 'row' }, [
      el('label', { for: 'p-name', text: 'Name:' }), nameIn,
      el('label', { for: 'p-class', text: 'Class:' }), clsIn
    ]));
    summary.appendChild(stats);
    summary.appendChild(calib);
    summary.appendChild(revisit);
    summary.appendChild(el('div', { class: 'btn-row no-print' }, [
      el('button', { type: 'button', class: 'btn gold', text: 'Print or save my results as PDF', onclick: function () {
        document.body.classList.add('printing-summary');
        window.print();
        setTimeout(function () { document.body.classList.remove('printing-summary'); }, 500);
      } }),
      el('button', { type: 'button', class: 'btn alt', text: 'Reset all my progress', onclick: function () {
        if (window.confirm('Clear all saved answers and progress on this device?')) { Y9.store.clearAll(); window.location.reload(); }
      } })
    ]));

    function labelFor(id) {
      var q = Y9.BANK[id];
      var t = q.prompt.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      return t.length > 90 ? t.slice(0, 87) + '…' : t;
    }

    function refresh() {
      var clean = 0, help = 0, open = 0;
      sections.forEach(function (s) {
        var done = 0;
        s.qids.forEach(function (id) { var st = status(id); if (st !== 'open') done++; });
        s.bar.style.width = (s.qids.length ? Math.round(100 * done / s.qids.length) : 0) + '%';
        s.count.textContent = done + ' of ' + s.qids.length + ' correct';
        s.pill.classList.toggle('done', s.qids.length > 0 && done === s.qids.length);
      });
      allIds.forEach(function (id) { var st = status(id); if (st === 'clean') clean++; else if (st === 'help') help++; else open++; });
      stats.innerHTML = '';
      stats.appendChild(el('div', { class: 'stat-row' }, [
        el('div', { class: 'stat', html: '<b>' + clean + '</b>correct first try, no help' }),
        el('div', { class: 'stat', html: '<b>' + help + '</b>correct with tries or help' }),
        el('div', { class: 'stat', html: '<b>' + open + '</b>still to do' })
      ]));

      // calibration: does confidence match accuracy?
      var cert = [0, 0], guess = [0, 0], certWrong = [];
      allIds.forEach(function (id) {
        var s = Y9.store.get('q.' + id, null);
        if (!s || !s.attempts) return;
        if (s.firstConf === 'certain') { cert[1]++; if (s.firstCorrect) cert[0]++; else certWrong.push(id); }
        if (s.firstConf === 'guess') { guess[1]++; if (s.firstCorrect) guess[0]++; }
      });
      calib.innerHTML = '';
      if (cert[1] || guess[1]) {
        var bits = [];
        if (cert[1]) bits.push('When you said <b>Certain</b>, your first answer was right <b>' + cert[0] + ' of ' + cert[1] + '</b> times.');
        if (guess[1]) bits.push('When you said <b>Just a guess</b>, it was right <b>' + guess[0] + ' of ' + guess[1] + '</b> times.');
        calib.appendChild(el('div', { class: 'card soft', html: '<h3>Does your confidence match your results?</h3><p>' + bits.join(' ') + '</p>' +
          (certWrong.length ? '<p class="small">Questions where you were certain but wrong are the most valuable to revisit: they point to an idea that feels right but isn\'t.</p>' : '') }));
      }

      // revisit list
      revisit.innerHTML = '';
      var todo = allIds.filter(function (id) { return status(id) !== 'clean'; });
      if (todo.length && todo.length < allIds.length) {
        var ul = el('ul');
        todo.forEach(function (id) {
          var st = status(id);
          ul.appendChild(el('li', null, [el('a', { href: '#q-' + id, text: labelFor(id) }), ' ', el('span', { class: 'small muted', text: st === 'open' ? '(not yet correct)' : '(needed tries or help)' })]));
        });
        revisit.appendChild(el('div', null, [el('h3', { text: 'Worth revisiting' }), ul]));
      }
    }

    document.addEventListener('y9:answered', refresh);
    refresh();
  });
})();
