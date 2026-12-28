// [2026-12-28] "Wanna learn to make games like we do?": shown once, on the home page, to
// someone signed in who has played our games a while. Add ?invite=1 to the address to see it.
(function () {
    'use strict';

    var SEEN = 'dk.codelab.invite';
    var ENOUGH = 30 * 60000; // half an hour of play, over their three most played games
    var API0 = 'https://party.digitsandkineto.com/scores';

    function saved(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

    function show() {
        var d = document.createElement('dialog');
        d.className = 'cl-invite';
        d.setAttribute('aria-labelledby', 'cl-invite-title');
        d.innerHTML = '<img src="assets/img/codelab-cover.svg" alt="" width="96" height="96">' +
            '<h2 id="cl-invite-title">Hey! Wanna learn to make games like we do?</h2>' +
            '<p>We made DK Code Lab. Write some code, watch it run right away, and share your games with everyone. ' +
            'It all happens in your browser, with nothing to download.</p>' +
            '<div class="row"><a class="go" href="codelab/">Take me there</a><button type="button" class="no">Dismiss</button></div>';
        document.body.appendChild(d);
        d.querySelector('.no').addEventListener('click', function () { d.close(); });
        d.addEventListener('close', function () { d.remove(); });
        d.showModal();
    }

    if (/[?&]invite=1(&|$)/.test(window.location.search)) { show(); return; }

    var key = saved('dk.scores.key'), me = null;
    try { me = JSON.parse(saved('dk.scores.me') || 'null'); } catch (e) {}
    if (!key || !me || !me.name || saved(SEEN)) return;

    var api = saved('dk.scores.api') || API0;
    fetch(api + '/api/profile?name=' + encodeURIComponent(me.name), { headers: { 'X-DK-Key': key }, cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
            var p = j && j.profile;
            if (!p || !p.mine) return; // (mine: the key really is this account's)
            var ms = (p.games || []).reduce(function (sum, g) { return sum + (Number(g.ms) || 0); }, 0);
            if (ms < ENOUGH) return;
            try { window.localStorage.setItem(SEEN, '1'); } catch (e) { return; }
            show();
        })
        .catch(function () {});
})();
