/* home.js - fills the progress bars on the home page from saved progress. */
(function () {
  'use strict';
  var Y9 = window.Y9;

  document.addEventListener('DOMContentLoaded', function () {
    var quizIds = [];
    (Y9.QUIZ || []).forEach(function (s) {
      s.items.forEach(function (it) {
        if (typeof it === 'string' && !Y9.BANK[it].display) quizIds.push(it);
      });
    });
    var basicsIds = ['b1', 'm1', 'b10', 'b2', 'b3', 'b4', 'e1', 'b5', 'b6', 'tr2', 'b9', 'tr4', 'v1', 't1', 'b7', 'b8'];
    var montyIds =['e2', 'e3', 'mh1', 'mh2', 'mh3', 'mh4', 'mh6', 'mh7', 'mh8'];

    var yzIds = ['yp', 'y1', 'y2', 'y3', 'y4', 'y5', 'y6', 'y7', 'y8', 'y9', 'y10'];

    function paint(prefix, ids, extra) {
      var p = Y9.progressFor(ids);
      var bar = document.getElementById(prefix + '-bar');
      var txt = document.getElementById(prefix + '-txt');
      if (bar) bar.style.width = Math.round(100 * p.done / p.total) + '%';
      if (txt) txt.textContent = p.done + ' of ' + p.total + ' questions correct' + (extra || '');
    }
    function refresh() {
      var predicted = !!Y9.store.get('mh.prediction', null);
      var t = Y9.store.get('mh.trials', null);
      var games = t ? t.keep.n + t.sw.n : 0;
      var extra = (predicted ? ' · prediction locked in' : ' · prediction not made yet') + (games ? ' · ' + games + ' games played' : '');
      paint('basics', basicsIds, '');
      paint('monty', montyIds, extra);
      paint('yz', yzIds, '');
      paint('quiz', quizIds, '');
    }
    refresh();
  });
})();
