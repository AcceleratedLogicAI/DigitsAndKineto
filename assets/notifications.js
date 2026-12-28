/* ==========================================================================
   NOTIFICATIONS (/notifications/) [2026-12-28]
   The same list as Code Lab's bell, on the site's own pages: friend requests
   first (answered right here), what's waiting for staff, then everything else,
   20 at a time. Only a notification about something in Code Lab goes there.
   ========================================================================== */
(function () {
    'use strict';
    var S = window.DKScores, box = document.getElementById('notif-box');
    if (!S || !box) return;
    var SITE = '../', LAB = SITE + 'codelab/';
    var turn = 0;

    function el(tag, attrs, kids) {
        var n = document.createElement(tag);
        Object.keys(attrs || {}).forEach(function (k) {
            if (attrs[k] === null || attrs[k] === undefined) return;
            if (k === 'text') n.textContent = attrs[k];
            else if (k === 'onclick') n.onclick = attrs[k];
            else n.setAttribute(k, attrs[k]);
        });
        [].concat(kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
        return n;
    }
    function errText(e) { return (e && e.error) || 'The server can’t be reached right now.'; }
    function ago(t) {
        var s = Math.max(0, (Date.now() - t) / 1000);
        if (s < 60) return 'just now';
        var m = s / 60, h = m / 60, d = h / 24;
        if (m < 60) return Math.floor(m) + ' min ago';
        if (h < 24) return Math.floor(h) + ' h ago';
        if (d < 30) return Math.floor(d) + (Math.floor(d) === 1 ? ' day ago' : ' days ago');
        return new Date(t).toLocaleDateString();
    }
    function shown(a) { return String((a && (a.display || a.name)) || '').replace(/[\u202a-\u202e\u2066-\u2069]/g, ''); }
    function profile(name) { return SITE + 'account/?u=' + encodeURIComponent(name); }
    function picture(name, team) {
        var img = el('img', { 'class': 'np', alt: '', loading: 'lazy', src: team ? SITE + 'logo.svg' : S.api + '/api/lab/avatar?name=' + encodeURIComponent(name) });
        img.addEventListener('error', function () { img.replaceWith(el('span', { 'class': 'np', text: String(name || '?').charAt(0).toUpperCase() })); });
        return img;
    }
    function button(text, cls, go) { return el('button', { type: 'button', 'class': 'nbtn ' + cls, text: text, onclick: go }); }

    // ---------------- friend requests ----------------
    function requests(host, mine) {
        var err = el('p', { 'class': 'nerr', role: 'status' });
        function draw(names) {
            host.innerHTML = '';
            window.dispatchEvent(new CustomEvent('dk-waiting', { detail: names.length }));
            if (!names.length) return;
            host.appendChild(el('h2', { text: 'Friend requests' }));
            names.forEach(function (n) {
                var act = function (path) {
                    return function () {
                        err.textContent = '';
                        S.call('/social/' + path, { name: n }).then(function (j) { if (mine === turn) draw(j.incoming || []); }, function (e) { err.textContent = errText(e); });
                    };
                };
                host.appendChild(el('div', { 'class': 'nrow' }, [picture(n), el('div', { 'class': 'nb' }, [el('a', { 'class': 'h', href: profile(n), text: n }), el('div', { 'class': 'x', text: 'wants to be friends' })]),
                    el('span', { 'class': 'nbtns' }, [button('Accept', 'go', act('accept')), button('Ignore', '', act('decline'))])]));
            });
            host.appendChild(err);
        }
        S.call('/social/me').then(function (j) { if (mine === turn) draw(j.incoming || []); }, function () {});
    }

    // ---------------- what's waiting for staff ----------------
    function tasks(host, mine) {
        var role = S.player && S.player.role;
        if (role !== 'dev' && role !== 'helper') return;
        S.call('/admin/tasks', { brief: true }).then(function (j) {
            if (mine !== turn) return;
            (j.tasks || []).forEach(function (t) {
                var where = t.kind === 'staffchat' ? '?tab=chat' : '?task=' + encodeURIComponent(t.kind + ':' + t.id);
                host.appendChild(el('a', { 'class': 'nrow unread', href: SITE + 'admin/' + where }, [el('div', { 'class': 'nb' }, [el('div', { 'class': 'h' }, [el('b', { text: 'To do: ' }), t.title]), el('div', { 'class': 'when', text: ago(t.at) })])]));
            });
        }, function () {});
    }

    // ---------------- everything else ----------------
    function words(n) {
        var from = shown(n.from);
        if (n.kind === 'av') return ['Your profile picture'];
        if (n.kind === 'mod') return [from];
        if (n.kind === 'sub') return [from + ' posted an update on ', el('b', { text: n.sub })];
        if (n.kind === 'docs') return [n.text || 'Your documentation was checked.'];
        if (n.kind === 'contest') return [from + ' ' + (n.text || 'did something in') + ' ', el('b', { text: n.ctitle || 'a contest' })];
        if (n.kind === 'collab') return [from + ' asked you to edit ', el('b', { text: n.title || 'a program' }), ' with them: open it to accept or say no'];
        if (n.kind === 'collabok') return [from + ' said yes to editing ', el('b', { text: n.title || 'a program' }), ' with you'];
        var on = [' on ', el('b', { text: n.title || 'a program' })];
        if (n.kind === 'comment') return [from + (n.q ? ' asked a question' : ' commented')].concat(on);
        if (n.kind === 'reply') return [from + (n.q ? ' answered your question' : ' replied to your comment')].concat(on);
        return [from + ' replied in a thread you’re in'].concat(on);
    }
    // where one goes (null: nowhere, it says it all)
    function href(n) {
        if (n.kind === 'contest') return LAB + '?contest=' + n.con;
        if (n.kind === 'docs' && !n.pid) return LAB + '?docs=1';
        if (n.kind === 'av') return SITE + 'account/';
        if (n.kind === 'mod' && !n.pid) return null;
        if (n.kind === 'sub') return n.pid ? LAB + '?p=' + n.pid + '#updates' : SITE + 'profile/' + encodeURIComponent(n.owner) + '#sub';
        return LAB + '?p=' + n.pid + (n.cid ? '#c-' + n.cid : '');
    }
    function item(n) {
        var to = href(n);
        var a = el(to ? 'a' : 'div', { 'class': 'nrow' + (n.unread ? ' unread' : ''), href: to }, [
            picture(n.from && n.from.name, n.kind === 'mod'),
            el('div', { 'class': 'nb' }, [el('div', { 'class': 'h' }, words(n)), n.text ? el('div', { 'class': 'x', text: n.text }) : null, el('div', { 'class': 'when', text: ago(n.at) })])
        ]);
        a.addEventListener('click', function () {
            if (!n.unread) return;
            n.unread = false;
            a.classList.remove('unread');
            S.call('/lab/notes/read', { id: n.id }).catch(function () {});
        });
        return a;
    }
    function notes(host, mine) {
        var list = el('div'), foot = el('p', { 'class': 'nwait' }), last = '', busy = false, more = true, first = true, io = null;
        var all = button('Mark all as read', 'link', function () {
            S.call('/lab/notes/read', { all: true }).then(function () { [].forEach.call(list.querySelectorAll('.unread'), function (a) { a.classList.remove('unread'); }); }, function () {});
        });
        host.appendChild(el('div', { 'class': 'nhead' }, [el('h2', { text: 'Latest' }), all]));
        host.appendChild(list);
        host.appendChild(foot);
        var near = function () { if (foot.isConnected && foot.getBoundingClientRect().top < window.innerHeight + 200) load(); };
        function load() {
            if (busy || !more || mine !== turn) return;
            busy = true;
            foot.textContent = 'Loading…';
            S.call('/lab/notes' + (last ? '?before=' + encodeURIComponent(last) : '')).then(function (j) {
                if (mine !== turn) return;
                busy = false;
                foot.textContent = '';
                more = !!j.more;
                if (first && !j.notes.length) foot.textContent = 'Nothing yet. Comments, replies, updates and messages from the D&K team show here.';
                if (first && j.unseen) S.call('/lab/notes/seen', {}).then(function () { window.dispatchEvent(new CustomEvent('dk-notes', { detail: 0 })); }, function () {});
                first = false;
                j.notes.forEach(function (n) { list.appendChild(item(n)); last = n.id; });
                if (!more) { if (io) io.disconnect(); return; }
                setTimeout(near, 0);
            }, function (e) {
                busy = false;
                foot.textContent = errText(e) + ' ';
                foot.appendChild(button('Try again', '', load));
            });
        }
        if (window.IntersectionObserver) { io = new IntersectionObserver(function (es) { if (es.some(function (x) { return x.isIntersecting; })) load(); }, { rootMargin: '200px' }); io.observe(foot); }
        window.addEventListener('scroll', near, { passive: true });
        load();
    }

    var who = null;
    function draw() {
        var p = S.player, name = p ? p.name : '';
        if (name === who) return;
        who = name;
        var mine = ++turn;
        box.innerHTML = '';
        if (!p) {
            box.appendChild(el('p', { 'class': 'nwait', text: 'Sign in to see your notifications.' }));
            box.appendChild(el('p', { 'class': 'nwait' }, [button('Sign in', 'go', function () { S.openNameBox(); })]));
            return;
        }
        var req = el('div'), todo = el('div'), rest = el('div');
        box.appendChild(req);
        box.appendChild(todo);
        box.appendChild(rest);
        requests(req, mine);
        tasks(todo, mine);
        notes(rest, mine);
    }
    S.on(draw);
    draw();
}());
