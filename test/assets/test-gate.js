/* ==========================================================================
   TEST SITE GATE (/test only)
   The test site is for Digitsofpi, Kineto and the helpers. Every page here loads
   this first: the page stays hidden until the D&K account signed in on this
   browser is a developer or a helper (the scores server says so); anyone else
   gets a box to log in. (The site's files are public on GitHub like the rest of
   the website: this keeps visitors out of the pages, it doesn't hide the files.)
   ========================================================================== */
(function () {
    'use strict';
    var me = document.currentScript;
    var base = me ? new URL('./', me.src).href : '';   // .../test/assets/
    var root = document.documentElement;
    root.classList.add('tg-locked');
    var css = document.createElement('style');
    css.textContent =
        'html.tg-locked body>*:not(.tg-gate):not(.dkn-back){display:none!important}' +
        'html.tg-locked body{background:#06070d!important}' +
        '.tg-gate{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:16px;background:#06070d;z-index:2147482000;font-family:"Plus Jakarta Sans",system-ui,sans-serif;color:#f4f6fb}' +
        '.tg-box{width:min(400px,100%);background:linear-gradient(180deg,rgba(28,32,52,.98),#10131f 70%);border:1.5px solid rgba(255,255,255,.18);border-radius:18px;padding:26px 24px 22px;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,.55)}' +
        '.tg-box h1{margin:0 0 8px;font:400 28px/1.1 "Luckiest Guy",Impact,sans-serif;letter-spacing:.04em;color:#fff}' +
        '.tg-box p{margin:0 0 16px;font-size:14px;line-height:1.5;color:#a9b1c6}' +
        '.tg-box button{padding:12px 22px;border-radius:12px;border:0;background:#3f2fa6;color:#fff;font:700 14px system-ui,sans-serif;letter-spacing:.06em;cursor:pointer;box-shadow:0 4px 0 #241a6b}' +
        '.tg-box a{color:#a9a2f7}';
    (document.head || root).appendChild(css);

    var gate = null;
    function staff(p) { return !!p && (p.role === 'dev' || p.role === 'helper'); }
    function unlock() {
        root.classList.remove('tg-locked');
        if (gate) { gate.remove(); gate = null; }
    }
    function lock(p) {
        root.classList.add('tg-locked');
        if (gate || !document.body) return;
        gate = document.createElement('div');
        gate.className = 'tg-gate';
        gate.innerHTML = '<div class="tg-box"><h1>Test site</h1><p>' +
            (p ? 'You’re signed in as <b></b>. Only Digitsofpi, Kineto and helpers can open the test site.'
               : 'Only Digitsofpi, Kineto and helpers can open the test site. Log in with your D&amp;K account.') +
            '</p><button type="button">' + (p ? 'SWITCH ACCOUNT' : 'LOG IN') + '</button>' +
            '<p style="margin:16px 0 0"><a href="https://digitsandkineto.com/">Go to digitsandkineto.com</a></p></div>';
        if (p) gate.querySelector('b').textContent = p.name;
        gate.querySelector('button').onclick = function () {
            if (window.DKScores) window.DKScores.openNameBox({ onDone: check });
        };
        document.body.appendChild(gate);
    }
    function check() {
        var S = window.DKScores;
        if (!S) return;
        var p = S.player;
        if (staff(p)) unlock(); else lock(p);
        // (the server is the truth: a role taken away, or another tab signing out)
        S.refresh().then(function (q) { if (staff(q)) unlock(); else lock(q); });
    }
    function start() {
        if (window.DKScores) {
            window.DKScores.on(function () { check(); });
            check();
            return;
        }
        var s = document.createElement('script');
        s.src = base + 'dk-scores.js';
        s.onload = start;
        document.head.appendChild(s);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
