/* Copy / download the offline worksheet so it opens in Word as real tables on A4. */
(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', function () {
    var ws = document.getElementById('ws'), note = document.getElementById('ws-note');
    function html() { return ws.outerHTML; }
    function legacyCopy() {
      var r = document.createRange(); r.selectNode(ws);
      var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      sel.removeAllRanges(); return ok;
    }
    function done() { note.textContent = '\u2714 Copied. Paste into Word with Ctrl+V. The tables are set to the page width.'; }
    function fail() { note.textContent = 'This browser blocked copying. Use "Download for Word" instead.'; }
    document.getElementById('ws-copy').addEventListener('click', function () {
      var fallback = function () { if (legacyCopy()) done(); else fail(); };
      if (navigator.clipboard && window.ClipboardItem && navigator.clipboard.write) {
        try {
          navigator.clipboard.write([new ClipboardItem({
            'text/html': new Blob([html()], { type: 'text/html' }),
            'text/plain': new Blob([ws.innerText], { type: 'text/plain' })
          })]).then(done, fallback);
        } catch (e) { fallback(); }
      } else fallback();
    });
    document.getElementById('ws-word').addEventListener('click', function () {
      var doc = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>Yahtzee worksheet</title>' +
        '<style>@page{size:21cm 29.7cm;margin:2cm}body{font-family:Calibri,Arial,sans-serif}</style></head><body>' + html() + '</body></html>';
      var url = URL.createObjectURL(new Blob(['\ufeff', doc], { type: 'application/msword' }));
      var a = document.createElement('a'); a.href = url; a.download = 'Yahtzee worksheet.doc';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      note.textContent = '\u2714 Downloaded "Yahtzee worksheet.doc". Open it in Word.';
    });
  });
})();
