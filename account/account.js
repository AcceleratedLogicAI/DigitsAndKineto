/* ==========================================================================
   ACCOUNT PAGE, in the site's own look (Code Lab's profiles show the same in
   Code Lab's). [2026-12-21] [2026-12-27] The new layout:
     the account: picture, name, @username, online, joined, bio; on your own the
       pen (edit profile), Account settings (a pop-up: password, email, delete)
       and Sign out; on someone else's Add friend (or where that stands) and Report
     then four parts that open and close: Friends and Stats open, Code Lab and
       Privacy & Notifications closed (Privacy only on your own)
     [2026-12-28] "Show when I'm online" off (Privacy): everyone sees "Not showing".
     Code Lab's profiles show no friend things and no online status: only Report.
   ./          your own account. Signed out: log in or create an account.
   ./?u=NAME   someone else's profile, when you came from the site.
   What anyone may see is decided by the server (assets/dk-profile.js has the
   badges and the games). ?reset=ID (the link in older password reset phone
   notices): password resets are approved or denied on the admin page now.
   ========================================================================== */
// V is null on the Account page. Code Lab's profile shows the same account at its top
// (window.DKAccountEmbed set first), then only Code Lab things. It passes
// V: { host, name, profileUrl, lab, shut } ([2026-12-27] lab draws Programs, Subpage and Profile History,
// or the profile's programs or chat page)
(function () {
'use strict';
var DKAccountStart = function (V) {
    var params = new URLSearchParams(location.search);
    var rid = V ? '' : params.get('reset') || '';
    if (/^[A-Za-z0-9_-]{8,40}$/.test(rid)) { location.replace('../admin/?reset=' + encodeURIComponent(rid)); return; }
    var other = V ? V.name : (params.get('u') || '').trim().slice(0, 30);

    var host = V ? V.host : document.getElementById('acct-box');
    var soon = V ? null : document.getElementById('acct-soon');
    var S = window.DKScores, P = window.DKProfile;
    if (soon) soon.hidden = true;
    if (!S || !S.accountForm || !P || !P.dash) {
        host.innerHTML = '<p class="acct-wait">Accounts can&rsquo;t be reached right now.</p>';
        return;
    }

    // ---- small helpers (everything from the server goes in as text) ----
    function el(tag, attrs, kids) {
        var e = document.createElement(tag);
        if (typeof attrs === 'string') attrs = { 'class': attrs };
        for (var k in attrs || {}) {
            if (k === 'text') e.textContent = attrs[k];
            else if (k === 'html') e.innerHTML = attrs[k]; // (only for our own icons and DKNames' escaped names)
            else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
            else if (attrs[k] !== undefined && attrs[k] !== false && attrs[k] !== null) e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
        }
        (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
        return e;
    }
    function btn(label, cls, fn, icon) {
        var b = el('button', { type: 'button', 'class': 'ac-btn' + (cls ? ' ' + cls : ''), onclick: fn });
        if (icon) b.innerHTML = ICON[icon];
        if (label) b.appendChild(document.createTextNode(label));
        return b;
    }
    // a button pressed twice to be sure (Remove, Block)
    function sure(label, cls, fn) {
        var armed = 0;
        var b = btn(label, cls, function () {
            if (!armed) {
                b.textContent = 'Sure?';
                armed = setTimeout(function () { armed = 0; b.textContent = label; }, 4000);
                return;
            }
            clearTimeout(armed); armed = 0; b.textContent = label;
            fn();
        });
        return b;
    }
    function profileUrl(n) { return V ? V.profileUrl(n) : './?u=' + encodeURIComponent(n); }
    function labUrl(n) { return V ? V.profileUrl(n) : '../profile/' + encodeURIComponent(n); }
    function api(path) { return S.api + '/api/lab/' + path; }
    function errText(e) { return (e && e.error) || 'The server can’t be reached right now.'; }
    function nameHtml(row) {
        if (!window.DKNames) return '';
        var r = { name: row.name, key: row.key || row.name, role: row.role, dev: row.dev || (row.role === 'dev' ? row.key || row.name : undefined) };
        return window.DKNames.html(r) + (row.noTag ? '' : ' ' + window.DKNames.tag(r));
    }
    function nameEl(tag, cls, row) {
        var e = el(tag, cls);
        if (window.DKNames) e.innerHTML = nameHtml(row); else e.textContent = row.name;
        return e;
    }
    function gameSpan(key, text, cls) {
        var c = P.games.color(key);
        var s = el('span', { 'class': (cls || '') + (c && P.games.tooDark(c) ? ' dk-dark' : ''), text: text || P.games.name(key) });
        if (c) s.style.color = c;
        return s;
    }

    var ICON = {
        pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>',
        gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
        out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg>',
        chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
        plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 8v8M8 12h8"/></svg>',
        block: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M5.5 5.5l13 13"/></svg>',
        arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
        pin: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16 3l5 5-3 1-4 4 1 5-2 2-4-4-5 5-1-1 5-5-4-4 2-2 5 1 4-4z"/></svg>',
        talk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>',
        flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4h11l-2 4 2 4H5"/></svg>',
        check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>'
    };

    // ---- the sign-in box (signed out), and the same box in the Account settings pop-up ----
    var form = el('div');
    var account = S.accountForm(form, { noSignOut: true });
    var modal = null;
    function settingsBox() {
        if (!modal) {
            var x = btn('', 'ac-x', close);
            x.setAttribute('aria-label', 'Close');
            x.textContent = '×';
            var box = el('div', { 'class': 'ac-mbox', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Account settings' }, [x, el('h2', { text: 'Account settings' })]);
            modal = el('div', { 'class': 'ac-modal', id: 'settings', onclick: function (e) { if (e.target === modal) close(); } }, [box]);
            modal.box = box;
            document.body.appendChild(modal);
            document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('open')) close(); });
        }
        function close() { modal.classList.remove('open'); document.body.classList.remove('ac-noscroll'); if (location.hash === '#settings') history.replaceState(null, '', location.pathname + location.search); }
        return { open: function () { modal.box.appendChild(form); modal.classList.add('open'); document.body.classList.add('ac-noscroll'); }, close: close };
    }

    var shown = null, timers = [], drawn = 0;
    function stop() { timers.forEach(clearTimeout); timers = []; }

    function draw() {
        if (V && !V.host.isConnected) return; // (Code Lab drew the page again, or left it)
        var p = S.player && !(S.ban && S.ban()) ? S.player : null;
        var name = p ? p.name : '';
        if (name === shown) return;
        shown = name;
        stop();
        if (modal) settingsBox().close();
        host.innerHTML = '';
        var who = other || name;
        host.classList.toggle('is-in', !!who);
        if (!who) { host.appendChild(form); return; }
        host.appendChild(el('p', { 'class': 'acct-wait', text: 'Loading…' }));
        var n = ++drawn;
        P.load(who).then(function (acct) {
            if (n !== drawn) return;
            host.innerHTML = '';
            document.title = acct.name + (V ? ' · Code Lab' : ' | Digits & Kineto');
            if (acct.banned || acct['private']) { P.shut(host, acct); if (V) V.shut(host); return; }
            page(acct, n);
        }, function (e) {
            if (n !== drawn) return;
            host.innerHTML = '';
            var c = el('section', 'acct-card');
            c.appendChild(el('h2', { text: e && e.code === 404 ? 'Not found' : 'Can’t load that' }));
            c.appendChild(el('p', { text: errText(e) }));
            host.appendChild(c);
            if (!other) host.appendChild(form);
        });
    }

    // one of the four parts: a slanted heading, a line, and the open / close button
    function part(id, title, open, extra) {
        var tog = el('button', { type: 'button', 'class': 'ac-tog', 'aria-expanded': String(open), 'aria-controls': id + '-body', 'aria-label': (open ? 'Close ' : 'Open ') + title.toLowerCase(), html: ICON.chev });
        var bar = el('div', { 'class': 'ac-bar' }, [el('span', { 'class': 'ac-pill' }, [el('span', { text: title })]), extra || null, el('span', { 'class': 'ac-line' }), tog]);
        var body = el('div', { 'class': 'ac-body', id: id + '-body' });
        var sec = el('section', { 'class': 'ac-card ac-sec' + (open ? ' open' : ''), id: id }, [bar, body]);
        // drops down and rolls back up
        var anim = null;
        function slide(on) {
            var from = body.offsetHeight; // (0 when closed, or how far a running one got)
            if (anim) { anim.cancel(); anim = null; }
            body.style.display = body.style.overflow = '';
            sec.classList.toggle('open', on);
            if (on && sec.onOpen) sec.onOpen();
            if (!body.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            body.style.display = 'flow-root';
            body.style.overflow = 'hidden'; // (only while it moves: badge pop-ups stick out of it)
            var to = on ? body.offsetHeight : 0;
            anim = body.animate([
                { height: from + 'px', marginTop: from ? '16px' : '0px', opacity: from ? 1 : 0 },
                { height: to + 'px', marginTop: on ? '16px' : '0px', opacity: on ? 1 : 0 }
            ], { duration: 320, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'forwards' });
            anim.onfinish = function () { body.style.display = body.style.overflow = ''; anim.cancel(); anim = null; };
        }
        function set(on) {
            slide(on);
            tog.setAttribute('aria-expanded', String(on));
            tog.setAttribute('aria-label', (on ? 'Close ' : 'Open ') + title.toLowerCase());
        }
        bar.addEventListener('click', function (e) { if (e.target.closest('a, input')) return; set(!sec.classList.contains('open')); });
        sec.isOpen = function () { return sec.classList.contains('open'); };
        sec.setOpen = set;
        if (open) setTimeout(function () { if (sec.onOpen) sec.onOpen(); }, 0);
        return { sec: sec, body: body, bar: bar };
    }
    function sub(text, count) { return el('h3', { 'class': 'ac-h' }, [text, count !== undefined ? el('small', { text: String(count) }) : null]); }
    function none(text) { return el('p', { 'class': 'ac-none', text: text }); }

    function page(acct, n) {
        var mine = !!acct.mine, signed = !!(S.player && !(S.ban && S.ban()));
        var head = el('section', 'ac-card ac-head');
        host.appendChild(head);
        var social = null; // (your own: /social/me, shared by Friends and Privacy)

        // ---------------- the account ----------------
        var avBox = el('span', { 'class': 'ac-av', text: String(acct.name).charAt(0).toUpperCase() });
        var nameH = nameEl('h2', '', { name: acct.name, role: acct.role, dev: acct.dev });
        var bio = el('div');
        // online, last online, or "Not showing" (the owner turned it off). [2026-12-28] none in Code Lab
        var onBox = V ? null : el('span');
        function drawStatus() {
            if (!onBox) return;
            var hid = acct.status === 'hidden' || !!(acct.mine && acct.mine.showOnline === false);
            onBox.innerHTML = '';
            onBox.appendChild(el('i', { 'class': 'ac-dot' + (hid ? ' off' : acct.online ? ' on' : '') }));
            onBox.appendChild(document.createTextNode(hid ? 'Not showing' : acct.online ? 'Online' : 'Last online ' + P.ago(acct.last)));
            onBox.title = hid ? (mine ? 'You turned off Show when I’m online (Privacy & Notifications)' : acct.name + ' doesn’t show when they’re online') : '';
        }
        drawStatus();
        var who = el('div', 'ac-who', [nameH, el('p', { 'class': 'ac-user', text: '@' + acct.name }),
            el('div', { 'class': 'ac-status' }, [onBox, el('span', { text: 'Joined ' + P.day(acct.joined) })]),
            bio]);
        var acts = el('div', 'ac-acts');
        head.appendChild(avBox);
        head.appendChild(who);
        head.appendChild(acts);
        var lab = null;
        function drawLab(pr) {
            lab = pr;
            if (pr.av) {
                var img = el('img', { 'class': 'ac-av', alt: '', src: api('avatar?id=' + encodeURIComponent(pr.id) + '&v=' + pr.av) });
                head.replaceChild(img, head.firstChild);
            }
            if (pr.display && pr.display !== acct.name) {
                var nh = nameEl('h2', '', { name: pr.display, key: acct.name, role: acct.role, dev: acct.dev });
                who.replaceChild(nh, who.firstChild);
            }
            bio.innerHTML = '';
            if (pr.bio) bio.appendChild(el('p', { 'class': 'ac-bio', text: pr.bio }));
            if (pr.avPending && mine) bio.appendChild(el('p', { 'class': 'acct-note', text: 'Your new picture is waiting for a moderator.' }));
            if (window.DKNames) window.DKNames.find(head);
        }
        if (mine) {
            var pen = btn('', 'icon', function () { pen.hidden = true; edit(head, lab || { name: acct.name }, function () { pen.hidden = false; loadLab(); }); }, 'pen');
            pen.title = 'Edit profile';
            pen.setAttribute('aria-label', 'Edit profile');
            acts.appendChild(el('div', 'row', [pen, btn('Account settings', '', function () { settingsBox().open(); }, 'gear')]));
            acts.appendChild(btn('Sign out', 'small out', function () { S.signOut(); draw(); }, 'out'));
        } else if (signed && V) reportOnly(acts, acct.name, head); // (no friend things in Code Lab)
        else if (signed) friendActs(acts, acct.name, head);
        if (window.DKNames) window.DKNames.find(head);

        // ---------------- the four parts ----------------
        var count = el('span', { 'class': 'ac-count', hidden: true });
        var fr = V ? null : part('friends', 'FRIENDS', true, mine ? count : null);
        var st = V ? null : part('stats', 'STATS', true); // (no game things in Code Lab)
        var cl = V ? null : part('codelab', 'CODE LAB', false);
        // (in Code Lab: its own parts straight on the page)
        var codeBox = V ? el('div', { id: 'codelab' }) : cl.body;
        var pv = null;
        if (V) host.appendChild(codeBox);
        else {
            host.appendChild(fr.sec);
            host.appendChild(st.sec);
            host.appendChild(cl.sec);
            if (mine) { pv = part('privacy', 'PRIVACY & NOTIFICATIONS', false); host.appendChild(pv.sec); }
            if (mine) myFriends(fr.body, count, function (j) { social = j; if (pv) privacy(pv.body, acct, social, drawStatus); });
            else theirFriends(fr.body, acct.name, signed);
            stats(st.body, acct, mine);
            if (pv) privacy(pv.body, acct, null, drawStatus);
        }

        function loadLab() {
            S.call('/lab/profile?name=' + encodeURIComponent(acct.name)).then(function (j) {
                if (n !== drawn) return;
                drawLab(j.profile);
                if (V) V.lab(codeBox, j.profile); else codeLab(codeBox, j.profile, mine, n);
                if (V && !loadLab.done) { loadLab.done = true; hash(); }
            }, function (e) {
                if (n !== drawn) return;
                codeBox.innerHTML = '';
                codeBox.appendChild(none(errText(e)));
            });
        }
        loadLab();
        codeBox.appendChild(none('Loading…'));

        // (#friends, #stats, #codelab, #privacy open that part; #settings opens the pop-up)
        function hash() {
            var h = location.hash.slice(1);
            if ((h === 'settings' || (V && h === 'account')) && mine) { settingsBox().open(); return; }
            var s = h && document.getElementById(h);
            if (!s || !host.contains(s)) return;
            if (s.setOpen && !s.isOpen()) s.setOpen(true);
            s.scrollIntoView();
        }
        hash();
        page.hash = hash;
    }

    // ---------------- on someone else's profile: where you stand with them ----------------
    function friendActs(box, name, head) {
        var row = el('div', 'row'), small = el('div', 'row'), rep = el('div', 'ac-report-box');
        box.appendChild(row);
        box.appendChild(small);
        head.appendChild(rep);
        var msg = el('p', { 'class': 'ac-err', role: 'status' });
        box.appendChild(msg);
        function act(path) {
            msg.textContent = '';
            S.call('/social/' + path, { name: name }).then(function () { load(); }, function (e) { msg.textContent = errText(e); load(); });
        }
        function load() {
            S.call('/social/friends?name=' + encodeURIComponent(name)).then(function (j) {
                row.innerHTML = '';
                small.innerHTML = '';
                if (j.me === 'none') row.appendChild(btn('Add friend', 'go', function () { act('request'); }, 'plus'));
                else if (j.me === 'sent') { row.appendChild(el('span', { 'class': 'ac-state', text: 'Request sent' })); row.appendChild(btn('Cancel', '', function () { act('cancel'); })); }
                else if (j.me === 'asked') { row.appendChild(btn('Accept', 'go', function () { act('accept'); })); row.appendChild(btn('Ignore', '', function () { act('decline'); })); }
                else if (j.me === 'blocked') { row.appendChild(el('span', { 'class': 'ac-state bad', text: 'Blocked' })); row.appendChild(btn('Unblock', '', function () { act('unblock'); })); }
                else if (j.me === 'friend') row.appendChild(el('span', { 'class': 'ac-state ok', html: ICON.check }, ['Friends']));
                if (j.me === 'none' || j.me === 'asked') small.appendChild(sure('Block', 'small bad', function () { act('block'); }));
                small.appendChild(btn('Report profile', 'small quiet', function () { report(rep, name, act); }, 'flag'));
            }, function () {});
        }
        load();
    }
    // [2026-12-28] Code Lab's profiles: Report only (friends and blocking are on the Account page)
    function reportOnly(box, name, head) {
        var rep = el('div', 'ac-report-box');
        head.appendChild(rep);
        box.appendChild(el('div', 'row', [btn('Report profile', 'small quiet', function () { report(rep, name, null); }, 'flag')]));
    }
    // report just this person's profile (staff look at it): the same as before, from dk-friends.js.
    // act null (Code Lab): no Block button in it
    function report(box, name, act) {
        if (box.firstChild) { box.innerHTML = ''; return; }
        S.call('/social/me').then(function (d) {
            var why = el('select', { 'aria-label': 'What is wrong?' });
            Object.keys(d.reasons || {}).forEach(function (k) { why.appendChild(el('option', { value: k, text: d.reasons[k] })); });
            var err = el('p', { 'class': 'ac-err' });
            var go = btn('Send report', 'bad', function () {
                go.disabled = true;
                S.call('/social/report', { name: name, profile: true, reason: why.value }).then(function () {
                    box.innerHTML = '';
                    box.appendChild(el('div', 'ac-report', [el('p', { text: 'Thanks. Digits and Kineto will look at this profile. Reporting never bans anyone by itself.' + (act ? ' You can also block this account.' : '') + ' If you’re in danger, tell an adult you trust now.' }),
                        el('div', 'row', [act ? sure('Block ' + name, 'small bad', function () { act('block'); box.innerHTML = ''; }) : null, btn('Close', 'small', function () { box.innerHTML = ''; })])]));
                }, function (e) { go.disabled = false; err.textContent = errText(e); });
            });
            box.appendChild(el('div', 'ac-report', [el('p', { text: 'Report ' + name + '’s profile: what they show about themselves (their name, picture, words or programs).' }),
                el('div', 'row', [why, go, btn('Cancel', '', function () { box.innerHTML = ''; })]), err]));
            why.focus();
        }, function (e) { box.appendChild(el('p', { 'class': 'ac-err', text: errText(e) })); });
    }

    // ---------------- Friends: your own ----------------
    function friendPic(f) {
        var on = !!f.online, pic;
        if (f.av && f.id) {
            pic = el('img', { 'class': 'pic' + (on ? ' on' : ''), alt: '', loading: 'lazy', src: api('avatar?id=' + encodeURIComponent(f.id) + '&v=' + f.av) });
            pic.addEventListener('error', function () { pic.replaceWith(el('span', { 'class': 'pic' + (on ? ' on' : ''), text: f.name.charAt(0).toUpperCase() })); });
            return pic;
        }
        return el('span', { 'class': 'pic' + (on ? ' on' : ''), text: String(f.name).charAt(0).toUpperCase() });
    }
    // (a request or a block is only a name: their picture by name, or their first letter)
    function namePic(n) {
        var pic = el('img', { 'class': 'pic', alt: '', loading: 'lazy', src: api('avatar?name=' + encodeURIComponent(n)) });
        pic.addEventListener('error', function () { pic.replaceWith(el('span', { 'class': 'pic', text: String(n).charAt(0).toUpperCase() })); });
        return pic;
    }
    function myFriends(box, count, told) {
        var data = null, more = '', err = el('p', { 'class': 'ac-err', role: 'status', 'aria-live': 'polite' });
        function say(t, ok) { err.className = 'ac-err' + (ok ? ' ok' : ''); err.textContent = t || ''; }
        function act(path, name, okText) {
            say('');
            return S.call('/social/' + path, { name: name }).then(function (j) { data = j; told(j); home(); if (okText) say(okText, true); }, function (e) { say(errText(e)); });
        }
        // [2026-12-28] Add: type part of a name and pick them from the list
        function peopleFound(input) {
            var list = el('div', 'ac-frs'), seq = 0, timer = 0;
            var has = function (names, n) { return (names || []).some(function (x) { return String(x.name || x).toLowerCase() === n; }); };
            input.addEventListener('input', function () {
                var q = input.value.trim(), turn = ++seq;
                clearTimeout(timer);
                if (!q) { list.innerHTML = ''; return; }
                timer = setTimeout(function () {
                    S.call('/lab/people?q=' + encodeURIComponent(q)).then(function (j) {
                        if (turn !== seq || !list.isConnected) return;
                        var mine = String((S.player || {}).name || '').toLowerCase();
                        var found = (j.people || []).filter(function (p) { return p.name.toLowerCase() !== mine; });
                        list.innerHTML = '';
                        if (!found.length) list.appendChild(none('No one by that name.'));
                        found.forEach(function (p) {
                            var n = p.name.toLowerCase(), nm = el('a', { href: profileUrl(p.name), 'class': 'fn' }), what;
                            nm.innerHTML = nameHtml({ name: p.name, role: p.role });
                            if (has(data.friends, n)) what = el('small', { text: 'Friends' });
                            else if (has(data.outgoing, n)) what = el('small', { text: 'Request sent' });
                            else if (has(data.blocked, n)) what = el('small', { text: 'Blocked' });
                            else if (has(data.incoming, n)) what = btn('Accept', 'small go', function () { act('accept', p.name); });
                            else what = btn('Add', 'small go', function () { act('request', p.name, 'Friend request sent to ' + p.name + '.'); });
                            list.appendChild(el('div', 'ac-fr', [friendPic(p), el('span', 'nm-box', [nm, p.display ? el('small', { text: p.display }) : null]), el('span', 'btns', [what])]));
                        });
                        if (window.DKNames) window.DKNames.find(list);
                    }, function (e) { say(errText(e)); });
                }, 200);
            });
            return list;
        }
        function home() {
            stop();
            box.innerHTML = '';
            box.appendChild(el('div', { 'class': 'ac-safe', role: 'note' }, [el('b', { text: 'Stay safe. ' }), 'Only add people you know or trust. Never share your real name, age, school, address, phone number, photos or passwords, and don’t agree to meet anyone. If someone makes you uncomfortable, block them, report their profile and tell an adult you trust.']));
            var on = data.friends.filter(function (f) { return f.online; }).length;
            count.hidden = !data.friends.length;
            count.className = 'ac-count' + (on ? '' : ' none');
            count.innerHTML = '';
            count.appendChild(el('i'));
            count.appendChild(document.createTextNode(on + ' online'));

            if (data.incoming.length) {
                box.appendChild(sub('Friend requests', data.incoming.length));
                var req = el('div', 'ac-req');
                data.incoming.forEach(function (n) {
                    req.appendChild(el('div', 'ac-fr', [namePic(n),
                        el('span', 'nm-box', [el('a', { href: profileUrl(n), text: n }), el('small', { text: 'wants to be friends' })]),
                        el('span', 'btns', [btn('Accept', 'small go', function () { act('accept', n); }), btn('Ignore', 'small', function () { act('decline', n); }), sure('Block', 'small bad', function () { act('block', n); })])]));
                });
                box.appendChild(req);
            }

            box.appendChild(sub('Your friends', data.friends.length));
            if (!data.friends.length) box.appendChild(none('No friends yet. Press Add to send someone a friend request.'));
            var list = el('div', 'ac-frs');
            // (online first, then the most recently online)
            data.friends.slice().sort(function (a, z) { return (z.online ? 1 : 0) - (a.online ? 1 : 0) || (z.last || 0) - (a.last || 0); }).forEach(function (f) {
                var nm = el('a', { href: profileUrl(f.name), 'class': 'fn' });
                nm.innerHTML = nameHtml({ name: f.name, role: f.role });
                list.appendChild(el('div', 'ac-fr', [friendPic(f),
                    el('span', 'nm-box', [nm, f.online ? el('small', { 'class': 'on', text: 'Online' }) : f.hideOn ? el('small', { text: 'Not showing' }) : f.last ? el('small', { text: 'Last online ' + P.ago(f.last) }) : null]),
                    el('span', 'btns', [el('a', { 'class': 'ac-btn small', href: profileUrl(f.name), text: 'View profile' }), sure('Remove', 'small bad', function () { act('remove', f.name); })])]));
            });
            box.appendChild(list);

            if (data.outgoing.length) {
                box.appendChild(sub('Waiting for an answer', data.outgoing.length));
                data.outgoing.forEach(function (n) {
                    box.appendChild(el('div', 'ac-fr', [namePic(n), el('span', 'nm-box', [el('span', { text: n })]),
                        el('span', 'btns', [btn('Cancel', 'small', function () { act('cancel', n); })])]));
                });
            }

            // Add and Block (a box opens under them)
            var addB = btn('Add', 'ac-link' + (more === 'add' ? ' on' : ''), function () { more = more === 'add' ? '' : 'add'; home(); }, 'plus');
            var blockB = btn('Block', 'ac-link bad' + (more === 'block' ? ' on' : ''), function () { more = more === 'block' ? '' : 'block'; home(); }, 'block');
            addB.className = addB.className.replace('ac-btn ', '');
            blockB.className = blockB.className.replace('ac-btn ', '');
            addB.setAttribute('aria-expanded', String(more === 'add'));
            blockB.setAttribute('aria-expanded', String(more === 'block'));
            box.appendChild(el('div', 'ac-more', [addB, blockB]));
            if (more) {
                var input = el('input', { type: 'text', placeholder: more === 'add' ? 'Search by name' : 'Username to block', 'aria-label': more === 'add' ? 'Username to add' : 'Username to block', maxlength: 20, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' });
                var go = el('button', { type: 'submit', 'class': 'ac-btn' + (more === 'block' ? ' bad' : ' go'), text: more === 'add' ? 'Send friend request' : 'Block' });
                box.appendChild(el('form', { 'class': 'ac-addrow', onsubmit: function (e) {
                    e.preventDefault();
                    var nme = input.value.trim();
                    if (!nme) { input.focus(); return; }
                    var kind = more;
                    act(kind === 'add' ? 'request' : 'block', nme, kind === 'add' ? 'Friend request sent to ' + nme + '.' : nme + ' is blocked.');
                } }, [input, go]));
                if (more === 'add') box.appendChild(peopleFound(input));
                if (more === 'block' && data.blocked.length) {
                    box.appendChild(sub('Blocked', data.blocked.length));
                    data.blocked.forEach(function (nme) {
                        box.appendChild(el('div', 'ac-fr', [namePic(nme), el('span', 'nm-box', [el('span', { text: nme })]),
                            el('span', 'btns', [btn('Unblock', 'small', function () { act('unblock', nme); })])]));
                    });
                }
                setTimeout(function () { input.focus(); }, 0);
            }
            box.appendChild(err);
            if (window.DKNames) window.DKNames.find(box);
            timers.push(setTimeout(refresh, 20000));
        }
        // (new requests and who's online, while you're looking and not typing)
        function refresh() {
            if (!box.isConnected) return;
            var f = document.activeElement;
            if (document.hidden || more || (f && box.contains(f) && f.tagName === 'INPUT')) { timers.push(setTimeout(refresh, 20000)); return; }
            S.call('/social/me').then(function (j) {
                if (!box.isConnected) return;
                if (JSON.stringify(j) !== JSON.stringify(data)) { var keep = err.textContent, ok = err.classList.contains('ok'); data = j; told(j); home(); say(keep, ok); }
                else timers.push(setTimeout(refresh, 20000));
            }, function () { timers.push(setTimeout(refresh, 40000)); });
        }
        box.appendChild(none('Loading…'));
        S.call('/social/me').then(function (j) { data = j; told(j); home(); }, function (e) { box.innerHTML = ''; box.appendChild(none(errText(e) || 'Friends can’t be reached right now.')); });
    }

    // ---------------- Friends: someone else's (when they show them) ----------------
    function theirFriends(box, name, signed) {
        if (!signed) { box.appendChild(none('Sign in to see ' + name + '’s friends.')); return; }
        box.appendChild(none('Loading…'));
        S.call('/social/friends?name=' + encodeURIComponent(name)).then(function (j) {
            box.innerHTML = '';
            if (!j.shown) { box.appendChild(none(name + ' keeps their friends list to themselves.')); return; }
            box.appendChild(sub(name + '’s friends', j.friends.length));
            if (!j.friends.length) { box.appendChild(none('No friends yet.')); return; }
            var list = el('div', 'ac-frs');
            j.friends.forEach(function (f) {
                list.appendChild(el('div', 'ac-fr', [el('span', { 'class': 'pic', text: f.charAt(0).toUpperCase() }), el('span', 'nm-box', [el('a', { href: profileUrl(f), text: f })]),
                    el('span', 'btns', [el('a', { 'class': 'ac-btn small', href: profileUrl(f), text: 'View profile' })])]));
            });
            box.appendChild(list);
        }, function (e) { box.innerHTML = ''; box.appendChild(none(errText(e))); });
    }

    // ---------------- Stats: badges, games, leaderboards ----------------
    var D = P.dash;
    function badgeDisc(key, small) {
        var b = D.badges[key];
        var d = el('span', { 'class': 'bdg' + (small ? ' sm' : '') + (b[1] === 'Secret' ? ' secret' : '') });
        d.style.setProperty('--r', D.ring[b[1]] || '#888');
        d.appendChild(el('img', { src: D.img(key), alt: '', loading: 'lazy' }));
        return d;
    }
    function stats(box, acct, mine) {
        box.appendChild(sub('Badges'));
        var row = el('div', 'ac-badrow'), shownRow = el('div', 'ac-badges');
        row.appendChild(shownRow);
        box.appendChild(row);
        var chosen = (acct.badges || []).filter(function (k) { return D.badges[k]; });
        var got = mine ? (acct.mine.got || []).filter(function (k) { return D.badges[k]; }) : [];
        function drawShown() {
            shownRow.innerHTML = '';
            if (!chosen.length) { shownRow.appendChild(none(mine ? (got.length ? 'Press Edit to show up to three of your badges here.' : 'No badges yet. Earn them in DASH Parkour.') : 'No badges shown.')); return; }
            chosen.forEach(function (k) {
                var b = D.badges[k];
                var rar = el('span', { 'class': 'rar', text: b[1] + ' · DASH Parkour' });
                rar.style.color = D.rarity[b[1]] || '';
                shownRow.appendChild(el('div', { 'class': 'ac-badge', tabindex: '0', 'aria-label': b[0] + '. ' + b[2] }, [badgeDisc(k), el('b', { text: b[0] }),
                    el('div', { 'class': 'ac-tip', role: 'tooltip' }, [el('strong', { text: b[0] }), rar, el('p', { 'class': 'how', text: b[2] }), b[3] ? el('p', { 'class': 'line', text: '“' + b[3] + '”' }) : null])]));
            });
        }
        drawShown();
        if (mine && got.length) {
            var pop = el('div', { 'class': 'ac-pop', id: 'badge-pop', role: 'dialog', 'aria-label': 'Badges on your profile' });
            var editB = btn('Edit', 'small', function (e) { e.stopPropagation(); toggle(!pop.classList.contains('open')); }, 'pen');
            editB.setAttribute('aria-expanded', 'false');
            editB.setAttribute('aria-controls', 'badge-pop');
            row.appendChild(el('div', 'ac-badges-foot', [editB]));
            row.appendChild(pop);
            var nOf = el('small', { text: chosen.length + ' of 3' }), note = el('p', { 'class': 'ac-err', role: 'status' });
            var x = btn('', 'ac-x', function () { toggle(false); });
            x.textContent = '×';
            x.setAttribute('aria-label', 'Close');
            pop.appendChild(el('div', 'ac-pop-top', [el('b', { text: 'Badges on your profile' }), nOf, x]));
            pop.appendChild(el('p', { 'class': 'ac-pop-lead', text: 'Pick up to three. Every badge you’ve earned is here, from all your save files.' }));
            var title = gameSpan('dash', 'DASH Parkour', 'ac-game-t');
            pop.appendChild(title);
            var boxes = [];
            D.sections.forEach(function (sec) {
                var ks = Object.keys(D.badges).filter(function (k) { return D.badges[k][4] === sec[0] && got.indexOf(k) >= 0; });
                if (!ks.length) return;
                var tab = el('div', { 'class': 'ac-tab', text: sec[0] });
                tab.style.background = sec[1];
                pop.appendChild(tab);
                pop.appendChild(el('div', 'ac-picks', ks.map(function (k) {
                    var c = el('input', { type: 'checkbox', 'data-k': k });
                    c.checked = chosen.indexOf(k) >= 0;
                    boxes.push(c);
                    c.addEventListener('change', function () {
                        if (c.checked && chosen.length >= 3) { c.checked = false; note.textContent = 'Three at most: take one off first.'; return; }
                        var before = chosen.slice();
                        if (c.checked) chosen.push(k); else chosen.splice(chosen.indexOf(k), 1);
                        sync();
                        note.textContent = 'Saving…';
                        S.call('/profile/settings', { badges: chosen }).then(function (j) {
                            note.textContent = 'Saved.';
                            if (j && j.badges) { chosen = j.badges.filter(function (q) { return D.badges[q]; }); sync(); }
                        }, function (e) { chosen = before; boxes.forEach(function (q) { q.checked = chosen.indexOf(q.getAttribute('data-k')) >= 0; }); sync(); note.textContent = errText(e); });
                    });
                    return el('label', { 'class': 'ac-pick', title: D.badges[k][2] }, [c, badgeDisc(k, true), el('span', { text: D.badges[k][0] })]);
                })));
            });
            pop.appendChild(note);
            function sync() {
                nOf.textContent = chosen.length + ' of 3';
                boxes.forEach(function (q) { q.parentNode.classList.toggle('dim', chosen.length >= 3 && !q.checked); });
                drawShown();
            }
            sync();
            function toggle(on) {
                pop.classList.toggle('open', on);
                editB.setAttribute('aria-expanded', String(on));
                if (on) note.textContent = '';
            }
            document.addEventListener('click', function (e) { if (pop.classList.contains('open') && !pop.contains(e.target) && e.target !== editB) toggle(false); });
            document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pop.classList.contains('open')) { toggle(false); editB.focus(); } });
        }

        // games: the most recent first, then the three most played (one line when it's both)
        box.appendChild(sub('Games'));
        var rows = [], top = acct.games || [], rec = acct.recent;
        if (rec) {
            var i = -1;
            top.forEach(function (g, k) { if (g.key === rec.key) i = k; });
            rows.push({ key: rec.key, name: rec.game, label: 'Most recent' + (i >= 0 ? ' · #' + (i + 1) + ' most played' : ''), when: i >= 0 ? P.playtime(top[i].ms) : P.ago(rec.at) });
        }
        top.forEach(function (g, k) { if (!rec || g.key !== rec.key) rows.push({ key: g.key, name: g.game, label: '#' + (k + 1) + ' most played', when: P.playtime(g.ms) }); });
        if (!rows.length) box.appendChild(none('No games played yet.'));
        else box.appendChild(el('div', 'ac-games', rows.map(function (r) {
            var c = P.games.color(r.key) || '#888', url = P.games.url(r.key);
            // (white, and the game's colour on hover: see .ac-game:hover)
            var a = el(url ? 'a' : 'div', { 'class': 'ac-game', href: url || undefined }, [el('span', { 'class': 'gn' + (P.games.tooDark(c) ? ' dk-dark' : ''), text: r.name }),el('span', 'gl', [r.label + ' ', el('em', { text: '· ' + r.when })]), el('span', { 'class': 'go', html: ICON.arrow })]);
            a.style.setProperty('--g', c);
            return a;
        })));

        // leaderboards: place, the game and board, the score or time (top 10 places, not this week's).
        // [2026-12-27] A row opens that board on the leaderboard page, with this player's place lit up
        box.appendChild(sub('Leaderboards'));
        var pl = acct.places || [];
        if (!pl.length) { box.appendChild(none('No top 10 places yet.')); return; }
        var keyOf = function (x) { var b = String(x.board || '').split('-')[0]; return P.games.name(b) ? b : ''; };
        var tb = el('tbody');
        pl.forEach(function (x) {
            var what = /^dash-\d+$/.test(x.board) ? 'Level ' + x.what : x.what;
            var to = '../leaderboard/?board=' + encodeURIComponent(x.board) + '&name=' + encodeURIComponent(acct.name);
            tb.appendChild(el('tr', { 'class': 'go', onclick: function (e) { if (!e.target.closest('a')) location.href = to; } }, [el('td', { 'class': 'pl p' + x.r, text: '#' + x.r }),
                el('td', {}, [el('a', { 'class': 'lb-to', href: to }, [gameSpan(keyOf(x), x.game, 'gm'), el('span', { 'class': 'sep', text: ' · ' }), el('span', { 'class': 'bd', text: what })])]),
                el('td', { 'class': 'sc', text: P.score(x) })]));
        });
        box.appendChild(el('table', 'ac-lb', [el('thead', {}, [el('tr', {}, [el('th', { text: 'Place' }), el('th', { text: 'Game & board' }), el('th', { text: 'Score / time' })])]), tb]));
    }

    // ---------------- Code Lab: two pinned programs, then all of them (in Code Lab) ----------------
    function codeLab(box, lab, mine, n) {
        box.innerHTML = '';
        var total = lab.programs || 0;
        box.appendChild(sub('Programs', total));
        function thumb(x) {
            var th = el('div', 'th');
            if (x.thumb) th.appendChild(el('img', { src: api('thumb?id=' + encodeURIComponent(x.id) + '&v=' + x.thumb), alt: '', loading: 'lazy' }));
            else th.appendChild(el('span', { text: String(x.format || '').toUpperCase() }));
            return th;
        }
        function card(x) {
            return el('a', { 'class': 'ac-prog', href: '../codelab/program/' + encodeURIComponent(x.id) }, [thumb(x), el('div', 'tt', [el('b', { text: x.title }), el('small', { text: '▲ ' + (x.votes || 0) })])]);
        }
        var pins = (lab.pins || []).slice(0, 2);
        if (!total && !pins.length) {
            box.appendChild(none(mine ? 'No programs yet. Make one in Code Lab.' : 'No programs yet.'));
        } else {
            var nopins = !pins.length && !mine;
            var grid = el('div', 'ac-progs' + (nopins ? ' nopins' : ''));
            if (!nopins) for (var i = 0; i < 2; i++) {
                grid.appendChild(el('div', {}, [el('p', { 'class': 'ac-col-l', html: i === 0 ? ICON.pin + 'Pinned' : '&nbsp;' }),
                    pins[i] ? card(pins[i]) : el('a', { 'class': 'ac-prog empty', href: labUrl(lab.name) }, [el('div', { 'class': 'th', text: 'Pin a program on your Code Lab profile' }), el('div', 'tt', [el('b', { text: ' ' }), el('small', { text: ' ' })])])]));
            }
            var mosaic = el('div', 'th');
            for (var t = 0; t < 4; t++) mosaic.appendChild(el('span', 'empty'));
            mosaic.appendChild(el('div', 'see', [el('b', { text: 'SEE ALL' }), el('small', { text: total + (total === 1 ? ' program' : ' programs') })]));
            grid.appendChild(el('div', {}, [el('p', { 'class': 'ac-col-l', text: 'All' }),
                el('a', { 'class': 'ac-prog ac-all', href: labUrl(lab.name) + '/programs' }, [mosaic, el('div', 'tt', [el('b', { text: 'All of ' + lab.name + '’s programs in Code Lab' }), el('small', { text: 'Opens Code Lab' })])])]));
            box.appendChild(grid);
            // the rest of their programs, greyed, in the All card
            if (total) S.call('/lab/by?id=' + encodeURIComponent(lab.id)).then(function (j) {
                if (n !== drawn) return;
                var pinned = pins.map(function (p) { return p.id; });
                var rest = (j.programs || []).filter(function (x) { return pinned.indexOf(x.id) < 0; }).slice(0, 4);
                rest.forEach(function (x, k) {
                    var s = el('span', x.thumb ? {} : { text: String(x.format || '').toUpperCase() });
                    if (x.thumb) s.style.backgroundImage = 'url("' + api('thumb?id=' + encodeURIComponent(x.id) + '&v=' + x.thumb) + '")';
                    mosaic.replaceChild(s, mosaic.children[k]);
                });
            }, function () {});
        }
        if (mine) box.appendChild(el('a', { 'class': 'ac-hist', href: labUrl(lab.name) + '/chat' }, [el('span', { 'class': 'ic', html: ICON.talk }), el('span', { 'class': 'tx', text: 'Chat activity' }), el('small', { text: 'Opens Code Lab' }), el('span', { 'class': 'ic', html: ICON.arrow })]));
    }

    // ---------------- Privacy & Notifications (your own) ----------------
    function privacy(box, acct, social, shown) {
        box.innerHTML = '';
        var note = el('p', { 'class': 'ac-err ok', role: 'status' });
        function tick(text, small, on, send, disabled) {
            var c = el('input', { type: 'checkbox' });
            c.checked = !!on;
            c.disabled = !!disabled;
            c.addEventListener('change', function () {
                note.className = 'ac-err ok';
                note.textContent = 'Saving…';
                send(c.checked).then(function () { note.textContent = 'Saved.'; }, function (e) { c.checked = !c.checked; note.className = 'ac-err'; note.textContent = errText(e); });
            });
            return el('label', { 'class': 'ac-check' }, [c, el('span', {}, [text, small ? el('small', { text: small }) : null])]);
        }
        function prof(k) { return function (v) { var b = {}; b[k] = v; return S.call('/profile/settings', b).then(function (j) { acct.mine[k] = j[k]; }); }; }
        function soc(k) { return function (v) { var b = {}; b[k] = v; return S.call('/social/settings', b).then(function (j) { if (social && j.settings) social.settings = j.settings; }); }; }
        var ss = social ? social.settings : null;
        box.appendChild(tick('Hide my profile from the public', 'Friends can still see it.', acct.mine['private'], prof('private')));
        // [2026-12-28] off: "Not showing" instead of online or last online, for everyone (friends too)
        box.appendChild(tick('Show when I’m online', 'Off: everyone, friends too, sees “Not showing” instead of Online or Last online.', acct.mine.showOnline !== false,
            function (v) { return prof('showOnline')(v).then(function () { if (shown) shown(); }); }));
        box.appendChild(tick('Notifications for friend requests', 'And game invites from friends, as pop-ups on the site.', acct.mine.notify, prof('notify')));
        box.appendChild(tick('Allow friend requests', 'Off: nobody can send you one.', ss ? ss.requests : true, soc('requests'), !ss));
        box.appendChild(tick('Show my friends list on my profile', '', ss ? ss.showFriends : false, soc('showFriends'), !ss));
        box.appendChild(note);
    }

    // ---------------- Edit profile (the pen): picture, display name, bio ----------------
    // the picture, as a 256 x 256 JPEG (the middle square of it), 60 KB at most
    function squareJpeg(file) {
        return new Promise(function (ok, no) {
            if (!/^image\//.test(file.type)) return no({ error: 'That isn’t a picture.' });
            if (file.size > 15 * 1024 * 1024) return no({ error: 'That picture is too big (15 MB at most).' });
            var url = URL.createObjectURL(file), img = new Image();
            img.onload = function () {
                URL.revokeObjectURL(url);
                var side = Math.min(img.naturalWidth, img.naturalHeight);
                if (!side) return no({ error: 'That picture couldn’t be read.' });
                var c = document.createElement('canvas');
                c.width = c.height = 256;
                var g = c.getContext('2d');
                g.fillStyle = '#fff';
                g.fillRect(0, 0, 256, 256);
                g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 256, 256);
                for (var q = 0.88; q > 0.3; q -= 0.12) {
                    var d = c.toDataURL('image/jpeg', q);
                    if (d.length * 0.75 < 58 * 1024) return ok(d);
                }
                no({ error: 'That picture couldn’t be made small enough. Try another one.' });
            };
            img.onerror = function () { URL.revokeObjectURL(url); no({ error: 'That picture couldn’t be read.' }); };
            img.src = url;
        });
    }
    function edit(head, lab, done) {
        var box = el('form', 'acct-edit');
        function field(label, input) {
            var l = el('label', { text: label });
            l.appendChild(input);
            box.appendChild(l);
            return input;
        }
        var file = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/gif,image/webp' });
        field('Picture (a moderator checks it before it shows)', file);
        var name = field('Display name', el('input', { maxlength: 30, placeholder: lab.name || '' }));
        name.value = lab.display || '';
        var bio = field('Bio', el('textarea', { maxlength: 500 }));
        bio.value = lab.bio || '';
        var msg = el('p', { 'class': 'acct-note', role: 'status' });
        var save = el('button', { type: 'submit', 'class': 'ac-btn go', text: 'Save' });
        var cancel = btn('Cancel', '', function () { box.remove(); done(); });
        box.appendChild(msg);
        var row = el('div', 'acct-row', [save, cancel]);
        if (V && lab.av) row.appendChild(sure('Remove picture', 'bad', function () {
            S.call('/lab/avatar', { remove: true }).then(function () { lab.av = 0; msg.textContent = 'Your picture is removed.'; V.redraw(); }, function (e) { msg.textContent = errText(e); });
        }));
        box.appendChild(row);
        file.addEventListener('change', function () {
            var f = file.files && file.files[0];
            if (!f) return;
            msg.textContent = 'Sending…';
            squareJpeg(f).then(function (d) { return S.call('/lab/avatar', { image: d }, 30000); })
                .then(function (j) { msg.textContent = j.text; }, function (e) { msg.textContent = errText(e); });
            file.value = '';
        });
        box.addEventListener('submit', function (e) {
            e.preventDefault();
            save.disabled = true;
            S.call('/lab/profile', { display: name.value, bio: bio.value }).then(function () { box.remove(); done(); }, function (x) { save.disabled = false; msg.textContent = errText(x); });
        });
        head.appendChild(box);
        name.focus();
    }

    S.on(draw);
    draw();
    window.addEventListener('hashchange', function () { if (page.hash && host.isConnected) page.hash(); });
    if (V) V.destroy = function () { stop(); if (account) account.destroy(); if (modal) { modal.remove(); document.body.classList.remove('ac-noscroll'); } };
};
if (window.DKAccountEmbed) window.DKAccountPage = DKAccountStart; else DKAccountStart(null);
})();
