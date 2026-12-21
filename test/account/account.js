/* ==========================================================================
   ACCOUNT PAGE: signed out, the account box (assets/dk-scores.js): log in or
   create an account. Signed in: who you are, your best leaderboard places (only
   if you have good ones), friends and messages (assets/dk-friends.js) and the
   account settings (the same box). It stays on the site: Code Lab has its own.
   ?reset=ID (the link in older password reset phone notices): password resets are
   approved or denied on the admin page now, so it goes there.
   ========================================================================== */
(function () {
    'use strict';

    var rid = '';
    try { rid = new URLSearchParams(location.search).get('reset') || ''; } catch (e) {}
    if (/^[A-Za-z0-9_-]{8,40}$/.test(rid)) { location.replace('../admin/?reset=' + encodeURIComponent(rid)); return; }

    var host = document.getElementById('acct-box');
    var soon = document.getElementById('acct-soon');
    var S = window.DKScores;
    if (!S || !S.accountForm) {
        host.innerHTML = '<p class="acct-wait">Accounts can&rsquo;t be reached right now.</p>';
        return;
    }

    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined) e.textContent = text;
        return e;
    }
    function profileUrl(n) { return '../profile/' + encodeURIComponent(n); }
    function score(p) {
        if (p.wave) return 'Wave ' + Math.floor(p.s / 1e9);
        if (p.time) {
            var m = Math.floor(p.s / 60000), s = ((p.s % 60000) / 1000).toFixed(3);
            return m ? m + ':' + (s < 10 ? '0' : '') + s : s + ' s';
        }
        return Number(p.s).toLocaleString();
    }

    // the sign-in box is made once, and moved to where it belongs
    var form = el('div');
    S.accountForm(form);
    var shown = null, friends = null;

    function draw() {
        var p = S.player && !(S.ban && S.ban()) ? S.player : null;
        var name = p ? p.name : '';
        if (name === shown) return;
        shown = name;
        if (friends) { friends.destroy(); friends = null; }
        host.innerHTML = '';
        host.classList.toggle('is-in', !!p);
        if (soon) soon.hidden = !!p;
        if (!p) { host.appendChild(form); return; }

        var me = el('div', 'acct-card acct-me');
        me.appendChild(el('h2', '', p.name));
        var prof = el('a', '', 'My profile');
        prof.href = profileUrl(p.name);
        me.appendChild(prof);
        host.appendChild(me);

        // (nothing at all for someone who hasn't played, or has no good places)
        var best = el('div', 'acct-card');
        best.hidden = true;
        host.appendChild(best);

        var fr = el('section', 'acct-card');
        fr.id = 'friends';
        fr.appendChild(el('h2', '', 'Friends and messages'));
        var frBox = el('div');
        fr.appendChild(frBox);
        host.appendChild(fr);

        var set = el('details', 'acct-card acct-set');
        set.id = 'settings';
        set.appendChild(el('summary', '', 'Account settings'));
        set.appendChild(form);
        set.open = !p.email || location.hash === '#settings';
        host.appendChild(set);

        var chat = /^#chat=([A-Za-z0-9_%]+)$/.exec(location.hash);
        if (window.DKFriends) friends = window.DKFriends.panel(frBox, { profileUrl: profileUrl, chat: chat ? decodeURIComponent(chat[1]) : '' });
        if (location.hash === '#friends') fr.scrollIntoView();

        S.call('/social/me').then(function (j) {
            if (shown !== name || !j.places || !j.places.length) return;
            best.appendChild(el('h3', '', 'Your best places'));
            var ul = el('ul', 'acct-places');
            j.places.forEach(function (x) {
                var li = el('li');
                li.appendChild(el('b', '', '#' + x.r));
                var what = el('a', '', x.game + ' \u00b7 ' + x.what);
                what.href = '../leaderboard/';
                li.appendChild(what);
                li.appendChild(el('span', '', score(x) + ' \u00b7 of ' + x.of));
                ul.appendChild(li);
            });
            best.appendChild(ul);
            best.hidden = false;
        }, function () {});
    }

    S.on(draw);
    draw();
    window.addEventListener('hashchange', function () {
        if (location.hash === '#friends' && document.getElementById('friends')) document.getElementById('friends').scrollIntoView();
        if (location.hash === '#settings' && document.getElementById('settings')) document.getElementById('settings').open = true;
    });
})();
