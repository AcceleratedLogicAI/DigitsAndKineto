/* ==========================================================================
   ADMIN PAGE (digitsandkineto.com/admin): Digits and Kineto, and the helpers they
   appoint, signed in to their D&K accounts (no admin keys).

   Everyone here (Digitsofpi, Kineto and the helpers):
     Runs       the runs waiting for review, by game (the game with the most first,
                each game's oldest run first): watch the run right here (DASH Parkour
                plays it inside the page), then Approve or Deny
     Online     the party server's status and every party with its players: Kick
     Stats      [2026-12-09] every number, only to look at: right now, players by day and
                hour (what dash-party stats shows), accounts and the boards, playtime by
                game, and the Cloudflare relay's usage
   Digitsofpi and Kineto only:
     Players    find an account: ban, make helper (5 clicks), hide, rename, erase its
                DASH runs, [2026-12-14] put a DASH time back (a run denied or removed by
                mistake); the helpers; the banned usernames (unban); [2026-12-14] the
                accounts their players deleted (kept 30 days: Restore). [2026-12-09] Click a
                name: its email, playtime and top games, and its last internet addresses
                (90 days) with where they are and who else used them; the map of where
                everyone is, and the addresses several accounts share
     Resets     password reset requests: approve or deny
     Reports    [2026-12-09] a helper's /report in DASH: the player and their chat lines; ban,
                [2026-12-12] temp ban (seconds) or dismiss
     Bugs       [2026-12-12] /bugreport in DASH: what the player wrote, where they were and their
                browser; Fixed, Not a bug (temp ban or ban the sender), or back to open
     Performance [2026-12-16] Report lag in each game's pause menu (anyone): where the lag is
                (by game, browser and system, graphics), and each report: its frame times,
                frames each second, slowdowns with where they happened, the browser's long
                frames and their code, the device; Fixed, Open again, Delete
     Scores     the scores server: counts, a board (remove a
                score), and wiping every board
     Pi         the Pi's commands (dash-party status, update, restart, log...), and
                setting up the Cloudflare relay (its usage: on Stats)

   ?run=ID     opens that run (the link in the phone notice)
   ?reset=ID   opens the Resets tab with that request
   ?report=ID  opens the Reports tab with that report
   ?bug=ID     opens the Bugs tab with that bug report
   ?perf=ID    opens the Performance tab with that report's details
   Everything is checked on the Pi: this page only shows what the account may do.
   (Testing on this computer: localStorage "dk.party.api" = "http://127.0.0.1:8787")
   ========================================================================== */
(function () {
    'use strict';

    var host = document.getElementById('adm');
    var S = window.DKScores;
    if (!S || !S.call) {
        host.innerHTML = '<p class="adm-wait">The D&amp;K accounts can&rsquo;t be reached right now.</p>';
        return;
    }
    var PARTY = 'https://party.digitsandkineto.com';
    try { PARTY = localStorage.getItem('dk.party.api') || PARTY; } catch (e) {}
    var qs = new URLSearchParams(location.search);
    var want = { run: qs.get('run') || '', reset: qs.get('reset') || '', report: qs.get('report') || '', bug: qs.get('bug') || '', perf: qs.get('perf') || '' };

    var me = null;       // { name, role }
    var tab = '';
    var timers = [];

    // ---------------- little helpers ----------------
    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function el(tag, cls, html) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (html != null) e.innerHTML = html;
        return e;
    }
    function ago(t) {
        var s = Math.max(0, (Date.now() - t) / 1000);
        if (s < 60) return 'just now';
        if (s < 3600) return Math.floor(s / 60) + ' min ago';
        if (s < 86400) return Math.floor(s / 3600) + ' h ago';
        return Math.floor(s / 86400) + ' d ago';
    }
    function when(t) {
        return t ? new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '?';
    }
    function day(t) {
        return t ? new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '?';
    }
    function dur(s) {
        s = Math.round(s || 0);
        var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
        return d ? d + 'd ' + h + 'h' : h ? h + 'h ' + m + 'm' : m + 'm';
    }
    function key() {
        try { return localStorage.getItem('dk.scores.key') || ''; } catch (e) { return ''; }
    }
    // the scores server's admin commands (as the signed-in account)
    function adm(path, body) {
        return S.call('/admin' + path, body || {});
    }
    // the party server (the account's key goes with it)
    function party(path, body, timeout) {
        var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        var timer = ctl && setTimeout(function () { ctl.abort(); }, timeout || 10000);
        return fetch(PARTY + path, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(Object.assign({ key: key() }, body || {})),
            cache: 'no-store',
            signal: ctl ? ctl.signal : undefined
        }).then(function (r) {
            if (timer) clearTimeout(timer);
            return r.json().catch(function () { return {}; }).then(function (j) {
                if (!r.ok) throw { code: r.status, error: j.error || 'The party server said ' + r.status + '.', data: j };
                return j;
            });
        }, function () {
            if (timer) clearTimeout(timer);
            throw { code: 0, error: 'Can’t reach the party server.' };
        });
    }
    function errText(e) {
        return (e && e.error) || 'That didn’t work.';
    }
    // a button that asks before it does something ("Ban: sure?"). checks: how many
    // more clicks it takes after the first (1 unless said: Make helper 5, Wipe 20);
    // 4 seconds without one and it starts over
    function sureButton(label, cls, go, checks) {
        var b = el('button', 'adm-btn ' + (cls || ''), esc(label));
        b.type = 'button';
        checks = checks || 1;
        var left = 0, t = 0;
        var reset = function () { left = 0; b.textContent = label; b.classList.remove('armed'); };
        b.onclick = function () {
            clearTimeout(t);
            if (!left) left = checks + 1;
            left--;
            if (left) {
                b.textContent = label + ': sure?' + (checks > 1 ? ' (' + left + ' more click' + (left === 1 ? '' : 's') + ')' : '');
                b.classList.add('armed');
                t = setTimeout(reset, 4000);
                return;
            }
            reset();
            go(b);
        };
        return b;
    }
    function button(label, cls, go) {
        var b = el('button', 'adm-btn ' + (cls || ''), esc(label));
        b.type = 'button';
        b.onclick = function () { go(b); };
        return b;
    }
    function note(box, text, bad) {
        var n = box.querySelector('.adm-note') || box.appendChild(el('p', 'adm-note'));
        n.textContent = text;
        n.classList.toggle('bad', !!bad);
    }
    function stopTimers() {
        timers.forEach(function (t) { clearInterval(t); clearTimeout(t); });
        timers = [];
    }

    // ---------------- signing in ----------------
    function start() {
        stopTimers();
        host.innerHTML = '<p class="adm-wait">Checking your account&hellip;</p>';
        if (!S.player) return signIn('');
        adm('/me').then(function (j) {
            if (!j.player) return signIn('');
            if (!j.role) return signIn('This page is for Digits, Kineto and their helpers. ' + esc(j.player.name) + ' isn’t one of them.');
            me = { name: j.player.name, role: j.role };
            dash();
        }, function (e) {
            host.innerHTML = '<p class="adm-wait">' + esc(errText(e)) + '</p>';
            var again = button('Try again', '', start);
            host.appendChild(again);
        });
    }
    function signIn(why) {
        me = null;
        host.innerHTML = '';
        var w = el('div', 'adm-signin');
        w.appendChild(el('p', 'adm-lead', why || 'Sign in with your D&amp;K account: Digitsofpi, Kineto or a helper.'));
        var box = el('div', 'adm-acct');
        w.appendChild(box);
        host.appendChild(w);
        S.accountForm(box);
    }
    var lastName = S.player ? S.player.name + '|' + (S.player.role || '') : '';
    S.on(function (p) {
        var n = p ? p.name + '|' + (p.role || '') : '';
        if (n === lastName) return;
        lastName = n;
        start();
    });

    // ---------------- the dashboard ----------------
    var TABS = [
        ['runs', 'Runs', ''],
        ['stats', 'Stats', ''], // ([2026-12-09] Online's parties and Kick are here now)
        ['players', 'Players', 'dev'],
        ['resets', 'Resets', 'dev'],
        ['reports', 'Reports', 'dev'],
        ['bugs', 'Bugs', 'dev'], // [2026-12-12]
        ['perf', 'Performance', 'dev'], // [2026-12-16]
        ['pi', 'Pi', 'dev'] // ([2026-12-09] Scores went: a score's Remove is in a player's dropdown, Wipe on the Pi tab)
    ];
    var bar, pane;
    function dash() {
        host.innerHTML = '';
        var top = el('div', 'adm-top');
        top.appendChild(el('div', 'adm-who', 'Signed in as <b>' + esc(me.name) + '</b>' + (me.role === 'helper' ? ' <span class="adm-tag helper">helper</span>' : ' <span class="adm-tag dev">developer</span>')));
        var out = button('Sign out', 'ghost', function () {
            S.call('/signout', {}).catch(function () {}).then(function () {
                try { localStorage.removeItem('dk.scores.key'); localStorage.removeItem('dk.scores.me'); } catch (e) {}
                location.reload();
            });
        });
        top.appendChild(out);
        host.appendChild(top);
        bar = el('nav', 'adm-tabs');
        bar.setAttribute('role', 'tablist');
        TABS.forEach(function (t) {
            if (t[2] === 'dev' && me.role !== 'dev') return;
            var b = el('button', 'adm-tab', esc(t[1]));
            b.type = 'button';
            b.dataset.tab = t[0];
            b.setAttribute('role', 'tab');
            b.onclick = function () { show(t[0]); };
            bar.appendChild(b);
        });
        host.appendChild(bar);
        pane = el('div', 'adm-pane');
        host.appendChild(pane);
        show(want.reset && me.role === 'dev' ? 'resets' : want.report && me.role === 'dev' ? 'reports' : want.bug && me.role === 'dev' ? 'bugs' : want.perf && me.role === 'dev' ? 'perf' : 'runs');
    }
    function show(name) {
        stopTimers();
        tab = name;
        [].forEach.call(bar.children, function (b) {
            var on = b.dataset.tab === name;
            b.classList.toggle('on', on);
            b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        pane.innerHTML = '';
        var pg = document.querySelector('.adm-page');
        if (pg) pg.classList.toggle('is-wide', name === 'runs'); // (the runs: as big as the window allows)
        ({ runs: runsTab, stats: statsTab, players: playersTab, resets: resetsTab, reports: reportsTab, bugs: bugsTab, perf: perfTab, pi: piTab })[name]();
    }

    // ---------------- Runs: watch, approve, deny ----------------
    // The run plays in ONE DASH Parkour kept in the page (R.ifr): the next run goes to it
    // as a message, so the game starts up only once (moving or replacing the frame would
    // start it all over again).
    var R = { games: [], sel: '', busy: false };
    function runsTab() {
        var wrap = el('div', 'adm-runs');
        var list = el('div', 'adm-runlist');
        var view = el('div', 'adm-runview');
        wrap.appendChild(list);
        wrap.appendChild(view);
        pane.appendChild(wrap);
        R.list = list;
        R.view = view;
        R.head = el('div', 'adm-runhead-box');
        view.appendChild(R.head);
        R.frameBox = null;
        R.ifr = null;
        R.ifrId = '';
        R.ifrReady = false;
        if (want.run) { R.sel = want.run; want.run = ''; }
        loadRuns(true);
        timers.push(setInterval(function () { if (tab === 'runs' && !document.hidden) loadRuns(false); }, 60000));
    }
    function allRuns() {
        var a = [];
        R.games.forEach(function (g) { g.runs.forEach(function (r) { r.game = g.game; a.push(r); }); });
        return a;
    }
    // [2026-12-08] the player fetches the runs waiting ahead of time, so switching is quick
    function prefetch() {
        if (!R.ifrReady || !R.ifr || !R.games) return;
        var ids = allRuns().filter(function (r) { return /^dash-/.test(r.board); }).map(function (r) { return r.id; });
        if (ids.length) R.ifr.contentWindow.postMessage({ dkv: 'prefetch', ids: ids }, location.origin);
    }
    function loadRuns(first) {
        adm('/pending').then(function (j) {
            R.games = j.games || [];
            drawRunList();
            var all = allRuns();
            prefetch();
            var has = all.some(function (r) { return r.id === R.sel; });
            if (!has && R.sel && first) {
                // (a link to a run that isn't waiting any more)
                viewMsg('That run has been dealt with already (or is too old).');
                R.sel = '';
            } else if (!has && all.length) {
                openRun(all[0].id);
            } else if (has && first) {
                openRun(R.sel);
            } else if (!all.length) {
                R.sel = '';
                viewMsg('Nothing to review right now.');
            }
        }, function (e) {
            R.list.innerHTML = '';
            R.list.appendChild(el('p', 'adm-note bad', esc(errText(e))));
        });
    }
    function drawRunList() {
        var L = R.list;
        L.innerHTML = '';
        var n = allRuns().length;
        L.appendChild(el('p', 'adm-count', n ? n + ' run' + (n === 1 ? '' : 's') + ' waiting' : 'No runs waiting'));
        R.games.forEach(function (g) {
            var sec = el('section', 'adm-game');
            sec.appendChild(el('h2', '', esc(g.game) + ' <span>' + g.runs.length + '</span>'));
            g.runs.forEach(function (r) {
                var b = el('button', 'adm-run' + (r.id === R.sel ? ' on' : ''));
                b.type = 'button';
                b.dataset.id = r.id;
                b.innerHTML = '<b>' + esc(r.what) + '</b> <span class="t">' + esc(S.time(r.ms)) + '</span><br><span class="n">' + esc(r.name) + '</span> <span class="a">' + esc(ago(r.at)) + '</span>';
                b.onclick = function () { openRun(r.id); };
                sec.appendChild(b);
            });
            L.appendChild(sec);
        });
    }
    // a line instead of a run (the player stays, hidden)
    function viewMsg(text) {
        R.head.innerHTML = '';
        R.head.appendChild(el('p', 'adm-empty', esc(text)));
        if (R.frameBox) R.frameBox.hidden = true;
    }
    // the run in the player: started with it the first time, then sent to it
    function showFrame(id) {
        if (!R.frameBox) {
            var box = R.frameBox = el('div', 'adm-framebox');
            var fr = el('div', 'adm-frame');
            var ifr = R.ifr = document.createElement('iframe');
            ifr.title = 'The run, played back in DASH Parkour';
            ifr.allow = 'autoplay; fullscreen';
            ifr.src = '../dash-parkour/?review=' + encodeURIComponent(id) + '&embed=1' + (/audiotest/.test(location.search) ? '&audiotest' : '');
            R.ifrId = id;
            fr.appendChild(ifr);
            box.appendChild(fr);
            var tools = el('div', 'adm-frametools');
            tools.appendChild(el('p', 'adm-tip', 'Space: play or pause. Left and right: 2 seconds back or on. The slider on the bar sets the speed (0.25x to 6x).'));
            var big = el('button', 'adm-btn ghost small', 'Full screen');
            big.type = 'button';
            big.onclick = function () {
                var go = fr.requestFullscreen || fr.webkitRequestFullscreen;
                if (go) go.call(fr);
                try { ifr.focus(); } catch (e) {}
            };
            tools.appendChild(big);
            box.appendChild(tools);
            R.view.appendChild(box);
            return;
        }
        R.frameBox.hidden = false;
        if (R.ifrId === id) return;
        R.ifrId = id;
        if (R.ifrReady) R.ifr.contentWindow.postMessage({ dkv: 'run', id: id }, location.origin);
        // (not listening yet: it asks for the run once it is, see the message below)
    }
    window.addEventListener('message', function (e) {
        if (!R.ifr || e.source !== R.ifr.contentWindow || e.origin !== location.origin || !e.data) return;
        if (e.data.dkv === 'hello') {
            R.ifrReady = true;
            prefetch();
            if (R.ifrId && e.data.id !== R.ifrId) R.ifr.contentWindow.postMessage({ dkv: 'run', id: R.ifrId }, location.origin);
        }
    });
    function openRun(id) {
        R.sel = id;
        [].forEach.call(R.list.querySelectorAll('.adm-run'), function (b) { b.classList.toggle('on', b.dataset.id === id); });
        var V = R.head;
        V.innerHTML = '<p class="adm-wait">Getting the run&hellip;</p>';
        var run = allRuns().filter(function (r) { return r.id === id; })[0];
        adm('/run', { id: id, nodata: true }).then(function (v) {
            if (R.sel !== id) return;
            drawRun(v, run);
        }, function (e) {
            if (R.sel !== id) return;
            V.innerHTML = '';
            V.appendChild(el('p', 'adm-note bad', esc(errText(e))));
            if (R.frameBox) R.frameBox.hidden = true;
            if (e && e.data && e.data.gone) loadRuns(false);
        });
    }
    function drawRun(v, run) {
        var V = R.head;
        V.innerHTML = '';
        var head = el('div', 'adm-runhead');
        var place = 1;
        (v.top || []).forEach(function (t) { if (t.name !== v.name && t.s < v.ms) place++; });
        var bits = [S.time(v.ms) + (v.gt ? ' (their game said ' + gameClock(v.gt) + ')' : ''), 'would be #' + place];
        if (v.best) bits.push('their best on the board: ' + S.time(v.best));
        if (v.mode && v.mode !== 'solo') bits.push('multiplayer ' + v.mode);
        head.appendChild(el('h2', '', esc(v.what || v.board) + ' by ' + esc(v.name || '?')));
        head.appendChild(el('p', 'adm-runinfo', esc(bits.join(' · ')) + '<br>Sent ' + esc(when(v.at))));
        var warn = [];
        if (v.first) warn.push('Would be #1.');
        if (v.lag) warn.push("Their game's clock fell " + (v.lag / 1000).toFixed(2) + "s behind the server's: the game ran slow or stopped for a moment, so the run took longer than its time (sent here for that). Approve puts it on the board as " + ((v.ms + v.lag) / 1000).toFixed(2) + "s, with that added.");
        if (warn.length) head.appendChild(el('p', 'adm-warn', warn.map(esc).join('<br>')));
        V.appendChild(head);
        var act = el('div', 'adm-act');
        var msg = el('p', 'adm-note');
        head.appendChild(act);
        head.appendChild(msg);
        // the run itself: DASH Parkour plays it (the speed slider is on its bar)
        if (/^dash-/.test(v.board)) {
            showFrame(v.id);
        } else {
            V.appendChild(el('p', 'adm-empty', 'There’s no replay for this game.'));
            if (R.frameBox) R.frameBox.hidden = true;
        }
        var decide = function (ok) {
            return function (b) {
                if (R.busy) return;
                R.busy = true;
                b.disabled = true;
                msg.textContent = 'Sending…';
                S.call('/dash/review', { id: v.id, ok: ok }).then(function (j) {
                    R.busy = false;
                    msg.textContent = j.done === 'approved' ? (j.recorded ? 'Approved: it’s on the board now.' : 'Approved (they already have a better time on the board).') : j.done === 'denied' ? 'Denied: they’ll see this time was denied (for a day).' : 'That player isn’t there any more.';
                    next(v.id);
                }, function (e) {
                    R.busy = false;
                    b.disabled = false;
                    msg.textContent = errText(e);
                    msg.classList.add('bad');
                    if (e && e.data && e.data.gone) next(v.id);
                });
            };
        };
        // ([2026-12-08] a helper's own run: another helper, Digits or Kineto approves it)
        if (v.own) act.appendChild(el('p', 'adm-small', 'This is your own run: another helper, Digits or Kineto can approve it.'));
        else act.appendChild(sureButton('Approve', 'ok', decide(true)));
        act.appendChild(sureButton('Deny', 'no', decide(false)));
    }
    // the next run to watch: the next one of the same game (or the first of all)
    function next(doneId) {
        var all = allRuns();
        var i = -1;
        all.forEach(function (r, k) { if (r.id === doneId) i = k; });
        var cur = all[i];
        var rest = all.filter(function (r) { return r.id !== doneId; });
        var same = cur ? rest.filter(function (r) { return r.game === cur.game; }) : [];
        var pick = same[0] || rest[0];
        R.games.forEach(function (g) { g.runs = g.runs.filter(function (r) { return r.id !== doneId; }); });
        R.games = R.games.filter(function (g) { return g.runs.length; });
        setTimeout(function () {
            if (tab !== 'runs') return;
            R.sel = pick ? pick.id : '';
            drawRunList();
            if (pick) openRun(pick.id);
            else viewMsg('All done: nothing else to review.');
            loadRuns(false);
        }, 1400);
    }
    function gameClock(frames) {
        // DASH's own clock: 60 frames a second
        var s = frames / 60, m = Math.floor(s / 60);
        s -= m * 60;
        return (m ? m + ':' + (s < 10 ? '0' : '') : '') + s.toFixed(2) + (m ? '' : 's');
    }

    // ---------------- the parties open now, with Kick (on the Stats tab) ----------------
    function partyCards(into, parties, box, reload) {
        var list = el('div', 'adm-parties');
        into.appendChild(list);
        if (!parties.length) { list.appendChild(el('p', 'adm-empty', 'No parties open.')); return; }
        parties.forEach(function (p) {
            var card = el('div', 'adm-party');
            card.appendChild(el('h3', '', esc(p.name) + ' <span>' + p.n + '/' + p.max + (p.priv ? ' · private' : '') + (p.playing ? ' · playing' : '') + '</span>'));
            var ul = el('ul');
            (p.players || []).forEach(function (pl) {
                var li = el('li', '', esc(pl.name) + (pl.host ? ' <i>host</i>' : '') + (pl.admin ? ' <i class="dev">developer</i>' : '') + (pl.helper ? ' <i class="helper">helper</i>' : ''));
                if (!pl.admin) {
                    li.appendChild(sureButton('Kick', 'no small', function (b) {
                        b.disabled = true;
                        party('/api/admin', { action: 'kick', party: p.id, name: pl.name }).then(function (r) {
                            note(box, r.text || 'Kicked.');
                            setTimeout(reload, 1500);
                        }, function (e) {
                            b.disabled = false;
                            note(box, errText(e), true);
                        });
                    }));
                }
                ul.appendChild(li);
            });
            card.appendChild(ul);
            list.appendChild(card);
        });
    }

    // ---------------- [2026-12-09] Stats: every number, only to look at ----------------
    // (the party server: right now, and players by day and hour, as dash-party stats; the
    // scores server: accounts, boards, playtime; the Cloudflare relay's usage)
    function statsTab() {
        var box = el('div', 'adm-box adm-statspage');
        pane.appendChild(box);
        var sec = function (title, sub) {
            var d = el('div', 'adm-sub', '<h2>' + esc(title) + '</h2>' + (sub ? '<p class="adm-small">' + sub + '</p>' : ''));
            var body = el('div', '', '<p class="adm-wait">Loading&hellip;</p>');
            d.appendChild(body);
            box.appendChild(d);
            return body;
        };
        var tiles = function (into, rows) {
            var t = el('div', 'adm-stats');
            rows.forEach(function (r) { if (r) t.appendChild(el('div', 'adm-stat', '<span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b>' + (r[2] ? '<i>' + esc(r[2]) + '</i>' : ''))); });
            into.appendChild(t);
        };
        var table = function (into, head, rows) {
            var t = el('table', 'adm-stable');
            t.innerHTML = '<thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
                rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody>';
            var w = el('div', 'adm-stablewrap');
            w.appendChild(t);
            into.appendChild(w);
        };
        var when2 = function (t) { return t ? when(t) : 'never'; };
        var bad = function (into) { return function (e) { into.innerHTML = ''; into.appendChild(el('p', 'adm-note bad', esc(errText(e)))); }; };
        var nowB = sec('Right now', 'The parties open, with Kick (helpers too: the only thing that can be changed on this tab).'), daysB = sec('Players by day', 'A player counts after a minute of play that day (quick visits are left out). From the party server (what <b>dash-party stats</b> shows).'),
            hoursB = sec('Busiest hours', 'Players online on average, by hour (the Pi&rsquo;s time).'),
            acctB = sec('Accounts and leaderboards'), gamesB = sec('Playtime by game', 'A player counts with a minute or more.'),
            relayB = sec('Cloudflare relay', 'For players whose networks block direct links (1,000 GB a month free; setting it up: the Pi tab).');
        var load = function () {
            party('/api/staff').then(function (j) {
                var st = j.status || {};
                nowB.innerHTML = '';
                tiles(nowB, [['Players online', st.online], ['In parties', st.inParties], ['Parties open', st.parties], ['Playing a level', st.playing], ['Parties since start', st.made], ['Server up', dur(st.up)], ['Pi up', dur(st.piUp)], ['Pi load', st.load || '?'], ['Server memory', (st.mem || '?') + ' MB']]);
                if (st.maint) nowB.appendChild(el('p', 'adm-warn', 'Maintenance: ' + esc(st.maint)));
                partyCards(nowB, j.parties || [], box, load);
            }, bad(nowB));
            party('/api/stats').then(function (j) {
                daysB.innerHTML = '';
                tiles(daysB, [['Most at once ever', j.peak && j.peak.n, when2(j.peak && j.peak.at)], ['Most in multiplayer at once', j.mpPeak && j.mpPeak.n, when2(j.mpPeak && j.mpPeak.at)], ['Different players', j.totalPlayers, 'since ' + day(j.since)]]);
                table(daysB, ['Day', 'Players', 'New', 'Multiplayer', 'Most at once', 'Parties', 'Joins', 'Links that failed'], (j.days || []).slice().reverse().slice(0, 14).map(function (d) {
                    return [d.day, d.players, d.newPlayers, d.mpPlayers, d.peak, d.parties, d.joins, d.linkFails];
                }));
                hoursB.innerHTML = '';
                var hrs = j.hours || [], most = Math.max.apply(null, hrs.concat([0.1]));
                var bars = el('div', 'adm-hours');
                hrs.forEach(function (v, h) {
                    bars.appendChild(el('div', 'adm-hour', '<i style="height:' + Math.round(v / most * 100) + '%" title="' + esc(v) + ' on average"></i><span>' + (h % 3 === 0 ? (h < 10 ? '0' : '') + h : '') + '</span>'));
                });
                hoursB.appendChild(bars);
            }, function (e) { bad(daysB)(e); bad(hoursB)(e); });
            adm('/stats').then(function (j) {
                acctB.innerHTML = '';
                tiles(acctB, [['Accounts', j.accounts], ['With an email', j.withEmail], ['Beat DASH', j.beatDash], ['Helpers', j.helpers], ['Hidden from boards', j.hidden], ['Banned names', j.banned], ['Temp banned now', j.tempBanned || 0], ['Runs waiting', j.waiting], ['Reports open', j.reportsOpen], ['Bugs open', j.bugsOpen || 0], ['Lag reports open', j.perfOpen || 0], ['Games going', j.going.wumpus + j.going.maze + j.going.timed], ['Game errors (since restart)', j.oops]]);
                table(acctB, ['Day', 'Accounts used', 'New accounts'], j.days.slice().reverse().map(function (d) { return [d.day, d.used === undefined ? '' : d.used, d.accounts]; }));
                acctB.appendChild(el('p', 'adm-small', 'Accounts used: the different accounts that played a game signed in that day.'));
                // [2026-12-12] the game errors themselves (Digits and Kineto): what went wrong in a
                // frame, where the game was, and on whose account (the last 50 since the restart)
                if (me.role === 'dev' && j.oops) {
                    var oopsBox = el('details', 'adm-oops');
                    oopsBox.appendChild(el('summary', '', 'Game errors (' + j.oops + ')'));
                    acctB.appendChild(oopsBox);
                    oopsBox.addEventListener('toggle', function () {
                        if (!oopsBox.open || oopsBox.dataset.got) return;
                        oopsBox.dataset.got = '1';
                        adm('/oops').then(function (o) {
                            table(oopsBox, ['When', 'Game', 'Error', 'Where', 'Who'], (o.oops || []).map(function (x) { return [when(x.at), x.game, x.msg + (x.n > 1 ? ' (frame ' + x.n + ')' : ''), x.where, x.who || 'guest']; }));
                            var st = (o.oops || []).map(function (x) { return x.msg + '\n' + x.where + '\n' + x.stack; }).join('\n\n');
                            if (st) oopsBox.appendChild(el('pre', 'adm-out', esc(st)));
                        }, function (e) { oopsBox.appendChild(el('p', 'adm-note bad', esc(errText(e)))); });
                    });
                }
                var bd = j.boards.slice().sort(function (a, b) { return b.n - a.n; });
                if (bd.length) table(acctB, ['Board', 'Players on it'], bd.map(function (b) { return [b.game + ' · ' + b.what, b.n]; }));
                gamesB.innerHTML = '';
                table(gamesB, ['Game', 'Playtime', 'Last 7 days', 'Players', 'Last 7 days', 'Deaths'], j.games.slice().sort(function (a, b) { return b.playMs - a.playMs; }).map(function (g) {
                    return [g.name, durMs(g.playMs), durMs(g.play7Ms), g.players, g.players7, g.deaths];
                }));
            }, function (e) { bad(acctB)(e); bad(gamesB)(e); });
            party('/api/cfstatus', {}).then(function (j) { relayB.innerHTML = ''; relayB.appendChild(el('p', 'adm-line2', esc(j.text || 'OK.'))); }, bad(relayB));
        };
        load();
        timers.push(setInterval(function () { if (tab === 'stats' && !document.hidden) load(); }, 30000));
    }

    // ---------------- Players (Digitsofpi and Kineto) ----------------
    function playersTab() {
        var box = el('div', 'adm-box');
        pane.appendChild(box);
        var f = el('form', 'adm-row', '<input id="adm-q" type="search" placeholder="Find a username (or leave empty for the newest)" autocomplete="off" spellcheck="false"><button class="adm-btn" type="submit">Find</button>');
        box.appendChild(f);
        var detail = el('div', 'adm-pdetail');
        detail.hidden = true;
        box.appendChild(detail);
        var table = el('div', 'adm-table adm-players');
        box.appendChild(table);
        // [2026-12-09] a player's details open as a dropdown under their row (toggle: the name
        // again closes it); a player not in the list (another account on an address) opens above
        box.openPlayer = function (name, toggle) {
            var lc = String(name).toLowerCase(), row = null;
            [].forEach.call(table.querySelectorAll('.adm-player'), function (r) { if (r.dataset.lc === lc) row = r; });
            if (!row) { playerDetail(name, detail, box); return; }
            var d = row.nextElementSibling;
            if (d && d.classList.contains('adm-pdrop')) {
                if (toggle) { d.remove(); row.classList.remove('open'); }
                else d.scrollIntoView({ block: 'nearest' });
                return;
            }
            d = el('div', 'adm-pdetail adm-pdrop');
            row.parentNode.insertBefore(d, row.nextSibling);
            row.classList.add('open');
            playerDetail(name, d, box);
        };
        var mapBox = el('div', 'adm-sub');
        box.appendChild(mapBox);
        playersMap(mapBox, box);
        var helpersBox = el('div', 'adm-sub');
        box.appendChild(helpersBox);
        var bannedBox = el('div', 'adm-sub');
        box.appendChild(bannedBox);
        var find = function () {
            var q = f.querySelector('input').value.trim();
            adm('/players', { q: q }).then(function (j) {
                var rows = (j.players || []).slice().sort(function (a, b) { return b.at - a.at; });
                table.innerHTML = '';
                table.style.maxHeight = '';
                if (!rows.length) { table.appendChild(el('p', 'adm-empty', 'Nobody found.')); return; }
                rows.forEach(function (p) { table.appendChild(playerRow(p, box, find)); });
                // [2026-12-08] 20 players show; the rest scroll (so Helpers and Banned stay in sight)
                var kids = table.children;
                if (kids.length > 20) table.style.maxHeight = (kids[20].offsetTop - kids[0].offsetTop) + 'px';
            }, function (e) { note(box, errText(e), true); });
        };
        f.onsubmit = function (e) { e.preventDefault(); find(); };
        find();
        var banned = function () {
            adm('/banned').then(function (j) {
                bannedBox.innerHTML = '<h2>Banned usernames</h2><p class="adm-small">A temp ban shows when it ends; Unban ends it now.</p>';
                var b = j.banned || [];
                if (!b.length) { bannedBox.appendChild(el('p', 'adm-empty', 'None.')); return; }
                b.forEach(function (x) {
                    var row = el('div', 'adm-line', '<b>' + esc(x.name) + '</b> <span>' + (x.until ? 'temp ban until ' + esc(when(x.until)) + ', from ' : '') + esc(day(x.at)) + (x.by ? ' by ' + esc(x.by) : '') + '</span>');
                    row.appendChild(sureButton('Unban', '', function () {
                        adm('/unban', { name: x.name }).then(function () { note(box, x.until ? x.name + '\u2019s temp ban is over.' : x.name + ' can be used as a username again.'); banned(); find(); }, function (e) { note(box, errText(e), true); });
                    }));
                    bannedBox.appendChild(row);
                });
            }, function () {});
        };
        banned();
        box.reloadBanned = banned;
        // [2026-12-14] accounts their players deleted (the Account page): kept 30 days, then gone
        var deletedBox = el('div', 'adm-sub');
        box.appendChild(deletedBox);
        var deleted = function () {
            adm('/deleted').then(function (j) {
                deletedBox.innerHTML = '<h2>Deleted accounts</h2><p class="adm-small">Players deleted these themselves (the Account page). Each is kept 30 days, then gone for good. Restore puts it back with its scores and progress, if the player asks; they sign in again with their password.</p>';
                var d = j.deleted || [];
                if (!d.length) { deletedBox.appendChild(el('p', 'adm-empty', 'None.')); return; }
                d.forEach(function (x) {
                    var row = el('div', 'adm-line', '<b>' + esc(x.name) + '</b> <span>deleted ' + esc(day(x.at)) + ', gone for good ' + esc(day(x.until)) + '</span>');
                    row.appendChild(sureButton('Restore', '', function () {
                        adm('/undelete', { name: x.name }).then(function (r) { note(box, r.text || x.name + '’s account is back.'); deleted(); find(); }, function (e) { note(box, errText(e), true); });
                    }));
                    deletedBox.appendChild(row);
                });
            }, function () {});
        };
        deleted();
        // who the helpers are (Make helper / Remove helper are on each player above)
        var helpers = function () {
            adm('/helpers').then(function (j) {
                helpersBox.innerHTML = '<h2>Helpers</h2><p class="adm-small">Helpers can watch runs and approve or deny them, kick players (on the Stats tab, or with /kick in DASH Parkour, where their name shows ADMIN), and /report a player to you (the Reports tab). They can&rsquo;t ban, and they don&rsquo;t get the developer tools.</p>';
                var h = j.helpers || [];
                if (!h.length) { helpersBox.appendChild(el('p', 'adm-empty', 'No helpers yet. Find a player above and click Make helper.')); return; }
                h.forEach(function (x) {
                    var row = el('div', 'adm-line', '<b>' + esc(x.name) + '</b> <span>since ' + esc(day(x.since)) + '</span>');
                    row.appendChild(sureButton('Remove helper', 'no', function () {
                        adm('/helper', { name: x.name, on: false }).then(function (r) { note(box, r.text); helpers(); find(); }, function (e) { note(box, errText(e), true); });
                    }));
                    helpersBox.appendChild(row);
                });
            }, function () {});
        };
        helpers();
        box.reloadHelpers = helpers;
    }
    // [2026-12-12] a temp ban: how many seconds (asked), then go(secs)
    function tempBanAsk(name, go) {
        var t = prompt('Temp ban ' + name + ' for how many seconds? (600 = 10 minutes, 3600 = an hour, 86400 = a day) Their account can\u2019t sign in, play multiplayer, post times or save until then; its times and progress are kept.', '3600');
        if (t === null) return;
        var secs = Math.floor(Number(String(t).trim()));
        if (!(secs >= 1)) { alert('Type the seconds as a number, like 3600.'); return; }
        go(secs);
    }
    function playerRow(p, box, reload) {
        var row = el('div', 'adm-player');
        row.dataset.lc = String(p.name).toLowerCase();
        var tag = p.role === 'dev' ? ' <span class="adm-tag dev">developer</span>' : p.role === 'helper' ? ' <span class="adm-tag helper">helper</span>' : '';
        row.appendChild(el('div', 'adm-pname', '<button type="button" class="adm-plink" title="Email, playtime, scores, addresses (click again to close)">' + esc(p.name) + ' <span class="adm-caret" aria-hidden="true">&#9662;</span></button>' + tag + (p.hide ? ' <span class="adm-tag">hidden</span>' : '') + (p.locked > Date.now() ? ' <span class="adm-tag">temp banned until ' + esc(when(p.locked)) + '</span>' : '') + '<br><span>joined ' + esc(day(p.at)) + ' · ' + p.devices + ' device' + (p.devices === 1 ? '' : 's') + (p.won ? ' · beat DASH' : '') + '</span>'));
        row.querySelector('.adm-plink').onclick = function () { box.openPlayer(p.name, true); };
        var act = el('div', 'adm-pact');
        var done = function (text) { return function () { note(box, text); reload(); }; };
        var bad = function (e) { note(box, errText(e), true); };
        if (p.role !== 'dev') {
            act.appendChild(sureButton(p.role === 'helper' ? 'Remove helper' : 'Make helper', '', function () {
                adm('/helper', { name: p.name, on: p.role !== 'helper' }).then(function (j) { note(box, j.text); reload(); box.reloadHelpers(); }, bad);
            }, p.role === 'helper' ? 1 : 5));
            act.appendChild(sureButton(p.hide ? 'Show on boards' : 'Hide from boards', '', function () {
                adm('/hide', { name: p.name, on: !p.hide }).then(done(p.hide ? p.name + ' shows on the boards again.' : p.name + ' is hidden from the boards.'), bad);
            }));
            act.appendChild(button('Rename', '', function () {
                var to = prompt('A new username for ' + p.name + ' (3 to 16 letters, numbers or _):', p.name);
                if (!to || to === p.name) return;
                adm('/rename', { name: p.name, to: to.trim() }).then(done(p.name + ' is ' + to.trim() + ' now.'), bad);
            }));
            act.appendChild(sureButton('Erase DASH runs', '', function () {
                adm('/erase', { name: p.name }).then(function (j) { note(box, 'Erased ' + j.n + ' DASH time' + (j.n === 1 ? '' : 's') + ' of ' + p.name + '.'); reload(); }, bad);
            }));
            act.appendChild(button('Temp ban', 'no', function () {
                tempBanAsk(p.name, function (secs) {
                    adm('/tempban', { name: p.name, secs: secs }).then(function (j) { note(box, j.text); reload(); if (box.reloadBanned) box.reloadBanned(); }, bad);
                });
            }));
            act.appendChild(sureButton('Ban', 'no', function () {
                adm('/ban', { name: p.name }).then(function () {
                    note(box, 'Banned ' + p.name + ': the account and all its times are gone, and nobody can use that username again.');
                    reload();
                    if (box.reloadBanned) box.reloadBanned();
                }, bad);
            }));
        }
        row.appendChild(act);
        return row;
    }

    // [2026-12-09] one player in full: email, playtime by game, the last addresses (where,
    // and the other accounts on them), and a small map of them
    function durMs(ms) {
        var m = Math.round(ms / 60000);
        if (ms < 60000) return Math.floor(ms / 1000) + 's';
        return m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60 < 10 ? '0' : '') + (m % 60) + 'm' : m + 'm';
    }
    function place(g) {
        if (!g) return 'unknown place';
        return [g.city, g.region, g.country].filter(function (x, i, a) { return x && a.indexOf(x) === i; }).join(', ') || 'unknown place';
    }
    // the world (admin/world.svg, kept here: nothing is asked of a map website) with circles
    function worldMap(spots, big) {
        var m = el('div', 'adm-map' + (big ? ' big' : ''));
        var most = 1;
        spots.forEach(function (p) { most = Math.max(most, p.n || 1); });
        var dots = spots.filter(function (p) { return p.lat != null && p.lon != null; }).map(function (p) {
            var r = (big ? 1.4 : 2.2) + Math.sqrt((p.n || 1) / most) * (big ? 6 : 3);
            return '<circle cx="' + (p.lon + 180).toFixed(2) + '" cy="' + (90 - p.lat).toFixed(2) + '" r="' + r.toFixed(2) + '"><title>' + esc(p.title || '') + '</title></circle>';
        }).join('');
        m.innerHTML = '<svg viewBox="0 0 360 180" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><image href="world.svg" x="0" y="0" width="360" height="180"/>' + dots + '</svg>';
        return m;
    }
    function playerDetail(name, detail, box) {
        detail.hidden = false;
        detail.innerHTML = '<p class="adm-wait">Loading ' + esc(name) + '&hellip;</p>';
        detail.scrollIntoView({ block: 'nearest' });
        adm('/player', { name: name }).then(function (j) {
            detail.innerHTML = '';
            var head = el('div', 'adm-pd-head', '<h2>' + esc(j.name) + '</h2>');
            head.appendChild(button('Close', 'ghost', function () {
                if (detail.classList.contains('adm-pdrop')) {
                    if (detail.previousElementSibling) detail.previousElementSibling.classList.remove('open');
                    detail.remove();
                } else { detail.hidden = true; detail.innerHTML = ''; }
            }));
            detail.appendChild(head);
            var facts = [
                ['Email', j.email ? esc(j.email) : '<i>none</i>'],
                ['Joined', esc(day(j.at))],
                ['Playtime', esc(durMs(j.playMs)) + (j.games.length ? '' : ' (none yet)')],
                ['Board scores', esc(j.boards)],
                ['Devices', esc(j.devices) + (j.won ? ' · beat DASH' : '')]
            ];
            var dl = el('div', 'adm-pd-facts');
            facts.forEach(function (f) { dl.appendChild(el('div', '', '<span>' + f[0] + '</span><b>' + f[1] + '</b>')); });
            detail.appendChild(dl);
            if (j.games.length) {
                detail.appendChild(el('h3', '', 'Top games'));
                var gl = el('div', 'adm-pd-games');
                j.games.forEach(function (g) {
                    var pct = j.playMs ? Math.round(g.ms / j.playMs * 100) : 0;
                    gl.appendChild(el('div', 'adm-pd-game', '<span>' + esc(g.name) + '</span><i style="--w:' + pct + '%"></i><b>' + esc(durMs(g.ms)) + '</b>'));
                });
                detail.appendChild(gl);
            }
            // [2026-12-09] their scores, each with Remove (from the old Scores tab)
            var sc = (j.scores || []).slice().sort(function (a, b) { return (a.game + a.board).localeCompare(b.game + b.board, undefined, { numeric: true }); });
            if (sc.length) {
                detail.appendChild(el('h3', '', 'Board scores'));
                var sl = el('div', 'adm-pd-scores');
                sc.forEach(function (x) {
                    var line = el('div', 'adm-line', '<b>' + esc(x.game) + ' · ' + esc(x.what) + '</b> <span>' + esc(x.time ? S.time(x.s) : x.dur ? S.dur(x.s) : x.wave ? 'Wave ' + Math.floor(x.s / 1e9) + ' · ' + (x.s % 1e9) : x.s) + ' · ' + esc(day(x.at)) + '</span>');
                    line.appendChild(sureButton('Remove', 'no small', function (b) {
                        b.disabled = true;
                        adm('/remove', { name: j.name, board: x.board }).then(function () {
                            note(box, 'Removed ' + j.name + ' from ' + x.what + ' (' + x.game + ').');
                            line.remove();
                        }, function (e) { b.disabled = false; note(box, errText(e), true); });
                    }));
                    sl.appendChild(line);
                });
                detail.appendChild(sl);
            }
            // [2026-12-14] a DASH time back on its board (a run denied or removed by mistake):
            // it goes on if it's their best there
            detail.appendChild(el('h3', '', 'Put a DASH time back'));
            var rs = el('div', 'adm-line');
            var rsLv = document.createElement('select');
            for (var li = 0; li < 16; li++) {
                var o = document.createElement('option');
                o.value = 'dash-' + (li + 1);
                o.textContent = ['1', '2', '3', 'X'][li >> 2] + '-' + (li % 4 + 1);
                rsLv.appendChild(o);
            }
            var rsT = document.createElement('input');
            rsT.type = 'text';
            rsT.inputMode = 'decimal';
            rsT.placeholder = 'seconds, e.g. 41.35';
            rsT.size = 14;
            rs.appendChild(rsLv);
            rs.appendChild(document.createTextNode(' '));
            rs.appendChild(rsT);
            rs.appendChild(document.createTextNode(' '));
            rs.appendChild(sureButton('Put back', 'ok small', function (b) {
                var secs = Number(String(rsT.value).replace(',', '.').replace(/s$/i, ''));
                if (!(secs > 0)) { note(box, 'Type the time in seconds, like 41.35.', true); return; }
                b.disabled = true;
                adm('/restore', { name: j.name, board: rsLv.value, ms: Math.round(secs * 1000) }).then(function (r) {
                    b.disabled = false;
                    note(box, 'Put ' + S.time(r.ms) + ' back on ' + r.what + ' for ' + j.name + '.');
                }, function (e) { b.disabled = false; note(box, errText(e), true); });
            }));
            detail.appendChild(rs);
            detail.appendChild(el('h3', '', 'Internet addresses <span class="adm-small">(the last ' + 5 + ', 90 days)</span>'));
            if (!j.ips.length) detail.appendChild(el('p', 'adm-empty', 'None yet (addresses are kept from Dec 9, 2026 on, as the account is used).'));
            j.ips.forEach(function (x) {
                var line = el('div', 'adm-pd-ip', '<code>' + esc(x.ip) + '</code> <span>' + esc(place(x.geo)) + '</span><span class="adm-small">' + esc(x.n) + ' visit' + (x.n === 1 ? '' : 's') + ' · first ' + esc(day(x.first)) + ' · last ' + esc(when(x.last)) + '</span>');
                if (x.others.length) {
                    var o = el('div', 'adm-pd-others', '<b>' + x.others.length + ' other account' + (x.others.length === 1 ? '' : 's') + ' here:</b> ');
                    x.others.forEach(function (n) {
                        var b = el('button', 'adm-plink', esc(n));
                        b.type = 'button';
                        b.onclick = function () { box.openPlayer(n); };
                        o.appendChild(b);
                    });
                    line.appendChild(o);
                }
                detail.appendChild(line);
            });
            var spots = j.ips.filter(function (x) { return x.geo; }).map(function (x) { return { lat: x.geo.lat, lon: x.geo.lon, n: x.n, title: x.ip + ': ' + place(x.geo) }; });
            if (spots.length) detail.appendChild(worldMap(spots, false));
            if (!j.geoDb) detail.appendChild(el('p', 'adm-small', 'No GeoIP database on the Pi yet, so no places (dk-geoip downloads it).'));
        }, function (e) { detail.innerHTML = ''; note(box, errText(e), true); detail.hidden = true; });
    }
    // where everyone is: a circle per place (bigger: more accounts), and the addresses
    // several accounts used (spam accounts, or a family or school)
    function playersMap(mapBox, box) {
        mapBox.innerHTML = '<h2>Where players are</h2><p class="adm-wait">Loading&hellip;</p>';
        adm('/geo').then(function (j) {
            mapBox.innerHTML = '<h2>Where players are</h2>';
            mapBox.appendChild(el('p', 'adm-small', j.accounts + ' account' + (j.accounts === 1 ? '' : 's') + ' with an address in the last 90 days. ' +
                (j.geoDb ? 'Places are rough (the city), from DB-IP\'s free database on the Pi (<a href="https://db-ip.com" target="_blank" rel="noopener">IP Geolocation by DB-IP</a>, ' + esc(j.geoDb.built) + ').' : 'No GeoIP database on the Pi yet (dk-geoip downloads it), so no places.')));
            mapBox.appendChild(worldMap(j.places.map(function (p) {
                return { lat: p.lat, lon: p.lon, n: p.n, title: place(p) + ': ' + p.n + ' account' + (p.n === 1 ? '' : 's') + ' (' + p.names.join(', ') + (p.n > p.names.length ? '...' : '') + ')' };
            }), true));
            if (j.places.length) {
                var top = el('div', 'adm-places');
                j.places.slice(0, 12).forEach(function (p) { top.appendChild(el('div', '', '<span>' + esc(place(p)) + '</span><b>' + p.n + '</b>')); });
                mapBox.appendChild(top);
            }
            mapBox.appendChild(el('h3', '', 'Addresses several accounts used'));
            if (!j.shared.length) mapBox.appendChild(el('p', 'adm-empty', 'None.'));
            j.shared.forEach(function (x) {
                var line = el('div', 'adm-pd-ip', '<code>' + esc(x.ip) + '</code> <span>' + esc(place(x.geo)) + '</span> <b>' + x.names.length + ' accounts:</b> ');
                x.names.forEach(function (n) {
                    var b = el('button', 'adm-plink', esc(n));
                    b.type = 'button';
                    b.onclick = function () { box.openPlayer(n); };
                    line.appendChild(b);
                });
                mapBox.appendChild(line);
            });
        }, function (e) { mapBox.innerHTML = '<h2>Where players are</h2>'; note(box, errText(e), true); });
    }

    // ---------------- Resets (Digitsofpi and Kineto) ----------------
    function resetsTab() {
        var box = el('div', 'adm-box');
        pane.appendChild(box);
        var list = el('div', '');
        box.appendChild(list);
        var load = function () {
            adm('/resets').then(function (j) {
                list.innerHTML = '';
                var r = j.resets || [];
                if (!r.length) { list.appendChild(el('p', 'adm-empty', 'No password reset requests.')); return; }
                r.forEach(function (v) {
                    var card = el('div', 'adm-reset' + (v.id === want.reset ? ' on' : ''));
                    card.appendChild(el('h3', '', esc(v.name) + ' <span class="adm-tag">' + esc(v.state) + '</span>'));
                    card.appendChild(el('p', 'adm-line2', esc(v.line)));
                    card.appendChild(el('p', 'adm-small', 'Asked ' + esc(when(v.at)) + ' · account made ' + esc(day(v.created)) + (v.by ? ' · ' + esc(v.state) + ' by ' + esc(v.by) + ' ' + esc(when(v.decidedAt)) : '')));
                    if (v.state === 'open') {
                        var act = el('div', 'adm-act');
                        var go = function (ok) {
                            return function () {
                                S.call('/reset/decide', { id: v.id, ok: ok }).then(function () { note(box, ok ? 'Approved: that device can choose a new password now.' : 'Denied.'); load(); }, function (e) { note(box, errText(e), true); });
                            };
                        };
                        act.appendChild(sureButton('Approve', 'ok', go(true)));
                        act.appendChild(sureButton('Deny', 'no', go(false)));
                        card.appendChild(act);
                    }
                    list.appendChild(card);
                });
            }, function (e) { note(box, errText(e), true); });
        };
        load();
        timers.push(setInterval(function () { if (tab === 'resets' && !document.hidden) load(); }, 30000));
    }

    // ---------------- Reports (Digitsofpi and Kineto) ----------------
    function reportsTab() {
        var box = el('div', 'adm-box');
        pane.appendChild(box);
        box.appendChild(el('p', 'adm-small', 'A player typed <b>/report NAME</b> in DASH Parkour: the chat as the reporter saw it, everyone&rsquo;s lines in order, as typed (no ###). The reported player&rsquo;s lines are highlighted: tap the ones that break the rules to mark them, and a Temp ban or Ban shows the marked lines to that player in their ban box (nothing marked: it just says an admin banned them). Either one also takes them out of the party they&rsquo;re in. Temp ban locks their account for the seconds you give (times kept). Ban takes their D&amp;K account and its times, and nobody can use that username again.'));
        var list = el('div', '');
        box.appendChild(list);
        var load = function () {
            adm('/reports').then(function (j) {
                list.innerHTML = '';
                var r = j.reports || [];
                if (!r.length) { list.appendChild(el('p', 'adm-empty', 'No reports.')); return; }
                r.forEach(function (v) {
                    var card = el('div', 'adm-reset' + (v.id === want.report ? ' on' : ''));
                    card.appendChild(el('h3', '', esc(v.name) + ' <span class="adm-tag">' + esc(v.state) + '</span>' + (v.account ? '' : ' <span class="adm-tag">no account</span>')));
                    // ([2026-12-15] { n, x }: the whole chat; older reports: their own lines as text)
                    var said = el('div', 'adm-said');
                    var flag = (v.flag || []).slice(), lc = String(v.name).toLowerCase(), theirs = 0;
                    var open = v.state === 'open';
                    var marked = el('p', 'adm-small', '');
                    var showMarked = function () { marked.textContent = open && theirs ? (flag.length ? flag.length + ' marked: the ban box shows ' + (flag.length === 1 ? 'it' : 'them') + ' to ' + v.name + '.' : 'Tap ' + v.name + '\u2019s lines that break the rules to mark them.') : ''; };
                    if (!v.lines.length) said.appendChild(el('p', 'adm-empty', 'No chat came with this report.'));
                    v.lines.forEach(function (x, i) {
                        var line = typeof x === 'string' ? { n: v.name, x: x } : x;
                        var mine = String(line.n).toLowerCase() === lc;
                        var p = el('p', mine ? 'adm-them' + (flag.indexOf(i) >= 0 ? ' on' : '') : '', '<b>' + esc(line.n) + ':</b> ' + esc(line.x));
                        if (mine) {
                            theirs++;
                            if (open) {
                                p.className += ' adm-pick';
                                p.title = 'Mark or unmark this line';
                                p.onclick = function () {
                                    var k = flag.indexOf(i);
                                    if (k >= 0) flag.splice(k, 1); else flag.push(i);
                                    p.classList.toggle('on', k < 0);
                                    showMarked();
                                };
                            }
                        }
                        said.appendChild(p);
                    });
                    if (v.lines.length && !theirs) said.appendChild(el('p', 'adm-empty', v.name + ' wrote nothing in this chat.'));
                    card.appendChild(said);
                    showMarked();
                    card.appendChild(marked);
                    card.appendChild(el('p', 'adm-small', 'Reported by ' + esc(v.by) + (v.byRole === 'player' ? ' (a player)' : v.byRole === 'helper' ? ' (helper)' : v.byRole === 'dev' ? ' (developer)' : '') + ' ' + esc(when(v.at)) + (v.party ? ' · party ' + esc(v.party) : '') + (v.decidedBy ? ' · ' + esc(v.state) + ' by ' + esc(v.decidedBy) + ' ' + esc(when(v.decidedAt)) : '')));
                    if (v.state === 'open') {
                        var act = el('div', 'adm-act');
                        var go = function (ban) {
                            return function () {
                                adm('/report', { id: v.id, ban: ban, flag: ban ? flag : [] }).then(function (k) { note(box, k.text); load(); }, function (e) { note(box, errText(e), true); });
                            };
                        };
                        if (v.account) act.appendChild(button('Temp ban', 'no', function () {
                            tempBanAsk(v.name, function (secs) {
                                adm('/report', { id: v.id, tempban: secs, flag: flag }).then(function (k) { note(box, k.text); load(); }, function (e) { note(box, errText(e), true); });
                            });
                        }));
                        if (v.account) act.appendChild(sureButton('Ban', 'no', go(true)));
                        act.appendChild(sureButton('Dismiss', '', go(false)));
                        card.appendChild(act);
                    }
                    list.appendChild(card);
                });
                var on = list.querySelector('.adm-reset.on');
                if (on) { on.scrollIntoView({ block: 'center' }); want.report = ''; }
            }, function (e) { note(box, errText(e), true); });
        };
        load();
        timers.push(setInterval(function () { if (tab === 'reports' && !document.hidden) load(); }, 30000));
    }

    // ---------------- [2026-12-12] Bugs: /bugreport in DASH (Digitsofpi and Kineto) ----------------
    function bugsTab() {
        var box = el('div', 'adm-box');
        pane.appendChild(box);
        box.appendChild(el('p', 'adm-small', 'A signed-in player typed <b>/bugreport</b> in DASH Parkour (3 an hour, 8 a day). The box warned them that anything that isn&rsquo;t a bug, or a suggestion, gets a ban: Temp ban and Ban are on each one.'));
        var list = el('div', '');
        box.appendChild(list);
        var load = function () {
            adm('/bugs').then(function (j) {
                list.innerHTML = '';
                var r = j.bugs || [];
                if (!r.length) { list.appendChild(el('p', 'adm-empty', 'No bug reports.')); return; }
                r.forEach(function (v) {
                    var card = el('div', 'adm-reset' + (v.id === want.bug ? ' on' : ''));
                    var stName = { open: 'open', fixed: 'fixed', notbug: 'not a bug' }[v.state] || v.state;
                    card.appendChild(el('h3', '', esc(v.by) + ' <span class="adm-tag">' + esc(stName) + '</span>' + (v.byRole && v.byRole !== 'player' ? ' <span class="adm-tag">' + esc(v.byRole === 'dev' ? 'developer' : v.byRole) + '</span>' : '') + (v.account ? '' : ' <span class="adm-tag">no account now</span>')));
                    var said = el('div', 'adm-said');
                    String(v.text).split('\n').forEach(function (x) { said.appendChild(el('p', '', esc(x))); });
                    card.appendChild(said);
                    card.appendChild(el('p', 'adm-small', esc(when(v.at)) + (v.where ? ' · ' + esc(v.where) : '') + (v.decidedBy ? ' · ' + esc(stName) + ' by ' + esc(v.decidedBy) + ' ' + esc(when(v.decidedAt)) : '')));
                    if (v.ua) card.appendChild(el('p', 'adm-small', 'Browser: ' + esc(v.ua)));
                    var act = el('div', 'adm-act');
                    var set = function (st) {
                        return function () { adm('/bug', { id: v.id, state: st }).then(function () { load(); }, function (e) { note(box, errText(e), true); }); };
                    };
                    if (v.state === 'open') {
                        act.appendChild(button('Fixed', 'ok', set('fixed')));
                        act.appendChild(button('Not a bug', '', set('notbug')));
                    } else act.appendChild(button('Open again', '', set('open')));
                    if (v.account) {
                        act.appendChild(button('Temp ban', 'no', function () {
                            tempBanAsk(v.by, function (secs) {
                                adm('/tempban', { name: v.by, secs: secs }).then(function (k) { note(box, k.text); if (v.state === 'open') set('notbug')(); }, function (e) { note(box, errText(e), true); });
                            });
                        }));
                        act.appendChild(sureButton('Ban', 'no', function () {
                            adm('/ban', { name: v.by }).then(function () { note(box, 'Banned ' + v.by + ': the account and all its times are gone, and nobody can use that username again.'); if (v.state === 'open') set('notbug')(); else load(); }, function (e) { note(box, errText(e), true); });
                        }));
                    }
                    card.appendChild(act);
                    list.appendChild(card);
                });
                var on = list.querySelector('.adm-reset.on');
                if (on) { on.scrollIntoView({ block: 'center' }); want.bug = ''; }
            }, function (e) { note(box, errText(e), true); });
        };
        load();
        timers.push(setInterval(function () { if (tab === 'bugs' && !document.hidden) load(); }, 30000));
    }

    // ---------------- [2026-12-16] Performance: Report lag, in each game's pause menu (Digitsofpi and Kineto) ----------------
    var PERF_GAMES = [['dash', 'DASH Parkour'], ['aero', 'Aero 2000'], ['pol', 'Path of Light'], ['maze', 'Maze Man 2'], ['wumpus', 'Wumpus Hunt'], ['gp', 'Generic Platformer']];
    function perfGame(g) { for (var i = 0; i < PERF_GAMES.length; i++) if (PERF_GAMES[i][0] === g) return PERF_GAMES[i][1]; return g; }
    function ms(v) { return v >= 1000 ? (Math.round(v / 100) / 10) + ' s' : Math.round(v) + ' ms'; }
    // a small chart on a canvas: one series, the value under the pointer in a tip.
    // vals: numbers; o: { h, max, line (a line, else bars), guides: [[value, label]], tip(i), unit }
    function perfChart(into, vals, o) {
        var wrap = el('div', 'adm-pchart');
        var cv = document.createElement('canvas');
        var tip = el('div', 'adm-ptip');
        wrap.appendChild(cv); wrap.appendChild(tip);
        into.appendChild(wrap);
        var H = o.h || 150, PADL = 44, PADB = 4, PADT = 8;
        var draw = function (hi) {
            var W = wrap.clientWidth || 600, dpr = window.devicePixelRatio || 1;
            cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px';
            var c = cv.getContext('2d');
            c.setTransform(dpr, 0, 0, dpr, 0, 0);
            c.clearRect(0, 0, W, H);
            var pw = W - PADL - 4, ph = H - PADT - PADB, max = o.max;
            var y = function (v) { return PADT + ph - Math.min(1, v / max) * ph; };
            c.font = '11px system-ui, sans-serif';
            c.textAlign = 'right'; c.textBaseline = 'middle';
            var lastY = 1e9; // (a label too close to the one under it is left off: its line stays)
            (o.guides || []).forEach(function (g) {
                if (g[0] > max) return;
                c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 1;
                c.beginPath(); c.moveTo(PADL, Math.round(y(g[0])) + 0.5); c.lineTo(W - 4, Math.round(y(g[0])) + 0.5); c.stroke();
                if (lastY - y(g[0]) < 13) return;
                lastY = y(g[0]);
                c.fillStyle = '#8a93ab'; c.fillText(g[1], PADL - 6, y(g[0]));
            });
            var n = vals.length;
            if (!n) return;
            var col = function (i) { return PADL + i / n * pw; };
            c.fillStyle = c.strokeStyle = '#6ea8ff';
            if (o.line) {
                c.lineWidth = 2; c.lineJoin = 'round';
                c.beginPath();
                for (var i = 0; i < n; i++) { var X = col(i + 0.5), Y = y(vals[i]); if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }
                c.stroke();
            } else {
                // (a column per pixel: the slowest frame in it, so no spike is lost)
                for (var px = 0; px < pw; px++) {
                    var a = Math.floor(px / pw * n), b = Math.max(a + 1, Math.floor((px + 1) / pw * n)), m = 0;
                    for (var j = a; j < b && j < n; j++) if (vals[j] > m) m = vals[j];
                    if (m <= 0) continue;
                    c.fillRect(PADL + px, y(m), 1, PADT + ph - y(m));
                    if (m > max) { c.fillStyle = '#ffffff'; c.fillRect(PADL + px - 1, PADT, 3, 3); c.fillStyle = '#6ea8ff'; }
                }
            }
            if (hi != null) {
                var hx = col(hi + 0.5);
                c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 1;
                c.beginPath(); c.moveTo(Math.round(hx) + 0.5, PADT); c.lineTo(Math.round(hx) + 0.5, PADT + ph); c.stroke();
                if (o.line) { c.fillStyle = '#6ea8ff'; c.beginPath(); c.arc(hx, y(vals[hi]), 4, 0, 7); c.fill(); c.strokeStyle = '#10131f'; c.lineWidth = 2; c.stroke(); }
            }
        };
        var at = function (e) {
            var r = cv.getBoundingClientRect(), x = e.clientX - r.left;
            var pw = r.width - PADL - 4;
            if (x < PADL || x > PADL + pw) return null;
            var i = Math.floor((x - PADL) / pw * vals.length);
            if (!o.line) { // (the slowest frame near the pointer)
                var a = Math.floor((x - PADL - 2) / pw * vals.length), b = Math.ceil((x - PADL + 3) / pw * vals.length), best = i;
                for (var j = Math.max(0, a); j < Math.min(vals.length, b); j++) if (vals[j] > vals[best]) best = j;
                i = best;
            }
            return Math.max(0, Math.min(vals.length - 1, i));
        };
        cv.addEventListener('mousemove', function (e) {
            var i = at(e);
            if (i == null) { tip.style.display = 'none'; draw(); return; }
            draw(i);
            tip.innerHTML = o.tip(i);
            tip.style.display = 'block';
            var r = wrap.getBoundingClientRect(), x = e.clientX - r.left;
            tip.style.left = Math.max(0, Math.min(r.width - tip.offsetWidth, x + 12)) + 'px';
        });
        cv.addEventListener('mouseleave', function () { tip.style.display = 'none'; draw(); });
        draw();
        var ro = window.ResizeObserver ? new ResizeObserver(function () { draw(); }) : null;
        if (ro) ro.observe(wrap);
    }
    function perfDetail(into, j) {
        var d = j.detail;
        if (!d) { into.appendChild(el('p', 'adm-note bad', 'This report&rsquo;s numbers are gone.')); return; }
        var s = d.s, sub = function (title) { into.appendChild(el('h4', 'adm-ph', esc(title))); };
        var whereOf = function (i) { return d.wheres[i] || ''; };
        // frame times, the last ones before the report
        if (d.ft.length) {
            var ft = d.ft.map(function (v) { return v / 10; }), tot = 0, back = [];
            for (var i = ft.length - 1; i >= 0; i--) { back[i] = tot; tot += ft[i]; }
            sub('Each frame’s time, the last ' + ft.length + ' frames (' + Math.round(tot / 1000) + ' s) before the report');
            var top = Math.max(50, Math.min(250, Math.ceil(Math.max.apply(null, ft) / 25) * 25));
            perfChart(into, ft, {
                max: top, guides: [[16.7, '16.7'], [33.3, '33.3'], [50, '50 ms'], [100, '100'], [250, '250']],
                tip: function (i) { return '<b>' + (Math.round(ft[i] * 10) / 10) + ' ms</b> (' + Math.round(1000 / ft[i]) + ' fps)<br>' + (Math.round(back[i] / 100) / 10) + ' s before the report'; }
            });
            into.appendChild(el('p', 'adm-tip', 'Lower is smoother: 16.7 ms is 60 fps, 33.3 ms is 30 fps. A white dot: longer than the chart shows (hover for the time).'));
        }
        if (d.secF.length) {
            var n = d.secF.length, hz = Math.max(30, s.hz || 60);
            sub('Frames each second, the last ' + (n >= 120 ? Math.round(n / 60) + ' minutes' : n + ' seconds'));
            perfChart(into, d.secF, {
                line: true, max: Math.ceil(hz * 1.1 / 10) * 10, h: 130, guides: [[30, '30'], [60, '60 fps'], [hz > 70 ? hz : 0, hz > 70 ? String(hz) : '']].filter(function (g) { return g[0]; }),
                tip: function (i) { return '<b>' + d.secF[i] + ' fps</b> · slowest frame ' + (d.secW[i] / 10) + ' ms<br>' + (n - i) + ' s before the report'; }
            });
        }
        sub('The numbers');
        var t = el('div', 'adm-stats');
        [['Median frame', s.p50 + ' ms'], ['95% of frames under', s.p95 + ' ms'], ['99% of frames under', s.p99 + ' ms'], ['Worst 1%', s.low1 + ' fps'], ['Worst 0.1%', s.low01 + ' fps'], ['Longest frame', ms(s.worst)],
            ['Frames 33 ms+', s.over[0]], ['50 ms+', s.over[1]], ['100 ms+', s.over[2]], ['250 ms+', s.over[3]], ['1 s+', s.over[4]],
            ['Played (recorded)', dur(s.secs)], ['Page open', dur(s.open)], ['Tab hidden', dur(s.hidden)], ['Frames', s.frames],
            s.loafN ? ['Long frames (browser)', s.loafN, ms(s.loafMs) + ' in all'] : s.ltN ? ['Long tasks (browser)', s.ltN, ms(s.ltMs) + ' in all'] : null,
            s.memMax ? ['Memory (JS)', s.memMB + ' MB', 'most ' + s.memMax + ' MB' + (d.dev.memLim ? ' of ' + d.dev.memLim : '')] : null,
            s.load.length ? ['Page load', ms(s.load[2] || s.load[1]), 'first byte ' + ms(s.load[0])] : null
        ].forEach(function (r) { if (r) t.appendChild(el('div', 'adm-stat', '<span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b>' + (r[2] ? '<i>' + esc(r[2]) + '</i>' : ''))); });
        into.appendChild(t);
        var tbl = function (head, rows) {
            var w = el('div', 'adm-stablewrap');
            w.innerHTML = '<table class="adm-stable"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
                rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
            into.appendChild(w);
        };
        if (d.dips.length) {
            sub('Slowdowns (frames of 50 ms or more), newest first');
            tbl(['Before the report', 'Frame', 'Where'], d.dips.slice().reverse().slice(0, 60).map(function (x) { return [x[0] + ' s', ms(x[1]), whereOf(x[2])]; }));
        }
        if (d.loaf.length) {
            sub('The browser’s long frames, longest first, and the code that ran in them');
            tbl(['Before the report', 'Frame', 'Blocked', 'Drawing', 'Code (longest first)', 'Where'], d.loaf.slice().sort(function (a, b) { return b[1] - a[1]; }).slice(0, 40).map(function (x) {
                return [x[0] + ' s', ms(x[1]), ms(x[2]), ms(x[3]), x[4].map(function (y) { return (y[1] || '(anonymous)') + ' ' + y[2] + ' ' + y[0] + ' ms' + (y[3] ? ' [' + y[3] + ']' : ''); }).join(' · ') || '(no code: drawing, or the browser)', whereOf(x[5])];
            }));
        } else if (d.lt.length) {
            sub('The browser’s long tasks, newest first');
            tbl(['Before the report', 'Task', 'Where'], d.lt.slice().reverse().map(function (x) { return [x[0] + ' s', ms(x[1]), whereOf(x[2])]; }));
        }
        if (d.mem.length > 1) into.appendChild(el('p', 'adm-small', 'Memory every 10 s (MB): ' + esc(d.mem.join(', '))));
        var v = d.dev;
        sub('The device');
        tbl(['', ''], [
            ['Browser', v.ua], v.brands ? ['Brands', v.brands] : null, ['System', [v.plat, v.platV, v.arch].filter(Boolean).join(' ')], v.model ? ['Model', v.model] : null,
            ['Graphics', v.gpu + (v.gpuV ? ' (' + v.gpuV + ')' : '')], ['CPU cores', v.cores || '?'], ['Memory', v.ram ? v.ram + ' GB or more' : '?'],
            ['Screen', v.scr.join(' × ') + ' at ' + v.dpr + 'x'], ['Window', v.win.join(' × ') + (v.fs ? ' (full screen)' : '')],
            v.cvs.length ? ['Game canvas', v.cvs[0] + ' × ' + v.cvs[1] + ' pixels, shown at ' + v.cvs[2] + ' × ' + v.cvs[3]] : null,
            ['Touch', v.touch ? v.touch + ' points' : 'no'], ['Mobile', v.mobile ? 'yes' : 'no'], v.net ? ['Network', v.net + (v.saveData ? ', data saver on' : '')] : null,
            ['Page', d.page + (d.build ? ' · build ' + d.build : '')]
        ].filter(Boolean));
        if (d.wheres.length > 1) into.appendChild(el('p', 'adm-small', 'Where they went: ' + esc(d.wheres.filter(Boolean).join(' → '))));
    }
    function perfTab() {
        var box = el('div', 'adm-box');
        pane.appendChild(box);
        box.appendChild(el('p', 'adm-small', 'A player pressed <b>Report lag</b> in a game&rsquo;s pause menu (anyone, signed in or not; 3 every 10 minutes from one address). Each report is how that game had been running on their device: frames per second, the slowdowns (frames of 50 ms or more) and where in the game they happened, the browser&rsquo;s long frames with the code that ran in them (Chrome), and the device. Kept 90 days.'));
        var mk = function (opts) {
            var s = el('select', 'adm-sel');
            opts.forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; s.appendChild(op); });
            return s;
        };
        var fGame = mk([['', 'Every game']].concat(PERF_GAMES)), fState = mk([['open', 'Open'], ['fixed', 'Fixed'], ['', 'Open and fixed']]);
        var row = el('div', 'adm-row adm-pfilters');
        row.appendChild(fGame); row.appendChild(fState);
        box.appendChild(row);
        var groups = el('div', ''), list = el('div', '');
        box.appendChild(groups); box.appendChild(list);
        var all = [], opened = {};
        var render = function () {
            var rs = all.filter(function (v) { return (!fGame.value || v.game === fGame.value) && (!fState.value || v.state === fState.value); });
            groups.innerHTML = ''; list.innerHTML = '';
            if (!rs.length) { list.appendChild(el('p', 'adm-empty', 'No performance reports' + (fGame.value || fState.value ? ' here' : '') + '.')); return; }
            // where the lag is: by game, by browser and system, by graphics chip
            var group = function (title, keyOf) {
                var m = {};
                rs.forEach(function (v) {
                    var k = keyOf(v) || '?', g = m[k] || (m[k] = { k: k, n: 0, fps: 0, low: 0, dips: 0, secs: 0, worst: 0 });
                    g.n++; g.fps += v.fps; g.low += v.low1; g.dips += v.dips; g.secs += v.secs; g.worst = Math.max(g.worst, v.worst);
                });
                var gs = Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.n - a.n || a.fps / a.n - b.fps / b.n; }).slice(0, 8);
                var w = el('div', 'adm-stablewrap');
                w.innerHTML = '<table class="adm-stable"><thead><tr><th>' + esc(title) + '</th><th>Reports</th><th>Average fps</th><th>Worst 1%</th><th>Slowdowns a minute</th><th>Longest frame</th></tr></thead><tbody>' +
                    gs.map(function (g) { return '<tr><td>' + esc(g.k) + '</td><td>' + g.n + '</td><td>' + Math.round(g.fps / g.n) + '</td><td>' + Math.round(g.low / g.n) + '</td><td>' + (g.secs ? Math.round(g.dips / (g.secs / 60) * 10) / 10 : '–') + '</td><td>' + esc(ms(g.worst)) + '</td></tr>'; }).join('') + '</tbody></table>';
                groups.appendChild(w);
            };
            groups.appendChild(el('h4', 'adm-ph', 'Where the lag is (' + rs.length + ' report' + (rs.length === 1 ? '' : 's') + ')'));
            if (!fGame.value) group('Game', function (v) { return perfGame(v.game); });
            group('Browser and system', function (v) { return v.br + ' · ' + v.os; });
            group('Graphics', function (v) { return v.gpu; });
            if (!fGame.value) group('Game and system', function (v) { return perfGame(v.game) + ' · ' + v.os; });
            rs.slice(0, 200).forEach(function (v) {
                var card = el('div', 'adm-reset' + (v.id === want.perf ? ' on' : ''));
                card.appendChild(el('h3', '', esc(v.by || 'Guest') + ' <span class="adm-tag">' + esc(perfGame(v.game)) + '</span> <span class="adm-tag">' + esc(v.state) + '</span>' + (v.role === 'dev' || v.role === 'helper' ? ' <span class="adm-tag">' + esc(v.role === 'dev' ? 'developer' : 'helper') + '</span>' : '')));
                if (v.note) { var said = el('div', 'adm-said'); said.appendChild(el('p', '', esc(v.note))); card.appendChild(said); }
                card.appendChild(el('p', 'adm-small', esc(when(v.at)) + (v.where ? ' · ' + esc(v.where) : '') + ' · ' + esc(dur(v.secs)) + ' played' + (v.decidedBy ? ' · fixed by ' + esc(v.decidedBy) + ' ' + esc(when(v.decidedAt)) : '')));
                var t = el('div', 'adm-stats adm-pstats');
                [['Average', Math.round(v.fps) + ' fps', v.hz ? v.hz + ' Hz screen' : ''], ['Worst 1%', Math.round(v.low1) + ' fps'], ['Slowdowns', v.dips, v.secs ? Math.round(v.dips / (v.secs / 60) * 10) / 10 + ' a minute' : ''], ['Longest frame', ms(v.worst), v.freezes ? v.freezes + ' of 250 ms+' : '']].forEach(function (r) {
                    t.appendChild(el('div', 'adm-stat', '<span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b>' + (r[2] ? '<i>' + esc(r[2]) + '</i>' : '')));
                });
                card.appendChild(t);
                card.appendChild(el('p', 'adm-small', esc([v.br, v.os, v.model, v.gpu, v.cores ? v.cores + ' cores' : '', v.ram ? v.ram + ' GB' : '', v.mobile ? 'mobile' : ''].filter(Boolean).join(' · '))));
                var more = el('div', 'adm-pmore');
                var act = el('div', 'adm-act');
                var showMore = function () {
                    opened[v.id] = true;
                    more.innerHTML = '<p class="adm-wait">Loading&hellip;</p>';
                    adm('/perf', { id: v.id }).then(function (j) { more.innerHTML = ''; perfDetail(more, j); }, function (e) { more.innerHTML = ''; more.appendChild(el('p', 'adm-note bad', esc(errText(e)))); });
                };
                act.appendChild(button('Details', '', function (b) {
                    if (opened[v.id]) { delete opened[v.id]; more.innerHTML = ''; b.textContent = 'Details'; return; }
                    b.textContent = 'Hide details'; showMore();
                }));
                var set = function (st) { return function () { adm('/perf', { id: v.id, state: st }).then(function () { v.state = st; v.decidedBy = st === 'fixed' ? me.name : ''; v.decidedAt = Date.now(); render(); }, function (e) { note(box, errText(e), true); }); }; };
                act.appendChild(v.state === 'open' ? button('Fixed', 'ok', set('fixed')) : button('Open again', '', set('open')));
                act.appendChild(sureButton('Delete', 'no', function () {
                    adm('/perf', { id: v.id, del: true }).then(function () { all = all.filter(function (x) { return x !== v; }); render(); }, function (e) { note(box, errText(e), true); });
                }));
                card.appendChild(act);
                card.appendChild(more);
                list.appendChild(card);
                if (opened[v.id]) { act.firstChild.textContent = 'Hide details'; showMore(); }
            });
            if (rs.length > 200) list.appendChild(el('p', 'adm-small', 'And ' + (rs.length - 200) + ' more (the newest 200 are shown).'));
            var on = list.querySelector('.adm-reset.on');
            if (on && want.perf) { opened[want.perf] = true; want.perf = ''; on.querySelector('.adm-act .adm-btn').click(); on.scrollIntoView({ block: 'start' }); }
        };
        fGame.onchange = fState.onchange = render;
        var load = function () {
            adm('/perfs').then(function (j) { all = j.perfs || []; render(); }, function (e) { note(box, errText(e), true); });
        };
        load();
    }

    // ---------------- Pi: dash-party commands ----------------
    var QUICK = [['Status', 'status'], ['Update', 'update'], ['Restart', 'restart'], ['Fix', 'fix'], ['Errors', 'errors'], ['Log', 'log'], ['Stats', 'stats'], ['History', 'history'], ['Bans', 'bans'], ['Relay', 'turn'], ['Test notice', 'notify test']];
    function piTab() {
        var box = el('div', 'adm-box');
        pane.appendChild(box);
        box.appendChild(el('p', 'adm-lead', 'Runs <b>dash-party</b> commands on the Pi. Allowed: status, stats, errors, log, history [N], bans, unban NAME, notify [on|off|test], turn [guide|off], fix, restart, update.'));
        var quick = el('div', 'adm-quick');
        box.appendChild(quick);
        var f = el('form', 'adm-row', '<input type="text" placeholder="a command, like: history 12" autocomplete="off" spellcheck="false" autocapitalize="off"><button class="adm-btn ok" type="submit">Run</button>');
        box.appendChild(f);
        var st = el('p', 'adm-small');
        box.appendChild(st);
        var out = el('pre', 'adm-out');
        box.appendChild(out);
        var busy = false, id = '', from = 0, fails = 0, cls = [];
        var lock = function (on) { busy = on; [].forEach.call(box.querySelectorAll('button'), function (b) { b.disabled = on; }); };
        var addText = function (t) {
            t = t.replace(/\r(?!\n)/g, '\n');
            var parts = t.split(/\x1b\[([0-9;?]*)([A-Za-z])/);
            for (var i = 0; i < parts.length; i++) {
                if (i % 3 === 0) {
                    if (parts[i]) { var s = document.createElement('span'); s.className = cls.join(' '); s.textContent = parts[i]; out.appendChild(s); }
                } else if (i % 3 === 1) {
                    if (parts[i + 1] === 'm') {
                        (parts[i] || '0').split(';').forEach(function (n) {
                            n = +n;
                            if (n === 0) cls = [];
                            else { var m = { 1: 'b', 2: 'd', 31: 'r', 32: 'g', 33: 'y', 36: 'c' }[n]; if (m && cls.indexOf(m) < 0) cls.push(m); }
                        });
                    }
                    i++;
                }
            }
            out.scrollTop = out.scrollHeight;
        };
        var poll = function () {
            if (tab !== 'pi') { lock(false); return; }
            party('/api/cmdout', { id: id, from: from }).then(function (j) {
                fails = 0;
                if (j.text) { addText(j.text); from = j.next; }
                if (j.done) { lock(false); cls = []; st.textContent = j.code === '0' ? 'Done.' : 'Finished with a problem (code ' + j.code + ').'; return; }
                st.textContent = j.waiting ? 'Waiting for the Pi to start it…' : 'Running…';
                timers.push(setTimeout(poll, j.text ? 400 : 1200));
            }, function (e) {
                if (e && e.code) { lock(false); st.textContent = errText(e); return; }
                fails++;
                st.textContent = 'The server is restarting (normal during an update or restart). Still waiting… (' + fails + ')';
                if (fails > 150) { lock(false); st.textContent = 'The server didn’t come back. Check the Pi.'; return; }
                timers.push(setTimeout(poll, 2000));
            });
        };
        var go = function (line) {
            if (busy) return;
            if (/^\s*update/.test(line) && !confirm('Update the server now? Parties playing right now get cut off for a few seconds while it restarts.')) return;
            if (/^\s*restart/.test(line) && !confirm('Restart the server and the tunnel? Parties get cut off for a few seconds.')) return;
            lock(true);
            out.textContent = '';
            st.textContent = 'Sending…';
            party('/api/cmd', { line: line }).then(function (j) {
                id = j.id; from = 0; fails = 0; cls = [];
                addText('$ dash-party ' + line + '\n');
                poll();
            }, function (e) { lock(false); st.textContent = errText(e); });
        };
        QUICK.forEach(function (q) { quick.appendChild(button(q[0], '', function () { go(q[1]); })); });
        f.onsubmit = function (e) { e.preventDefault(); var v = f.querySelector('input').value; if (!v.trim()) return; go(v.trim()); f.querySelector('input').value = ''; };
        relaySetup();
        // [2026-12-09] (from the old Scores tab) every board, for everyone
        var wsec = el('div', 'adm-sub adm-danger', '<h2>Wipe every board</h2><p class="adm-small">Every score and playtime on every board goes, for everyone (accounts and saved progress stay). This can&rsquo;t be undone.</p>');
        wsec.appendChild(sureButton('Wipe every board', 'no', function () {
            var t = prompt('Type WIPE to wipe every board.');
            if (t !== 'WIPE') return;
            adm('/wipe', { sure: 'WIPE' }).then(function (j) { note(wsec, 'Wiped (' + j.n + ' scores).'); }, function (e) { note(wsec, errText(e), true); });
        }, 20));
        var wbox = el('div', 'adm-box');
        wbox.appendChild(wsec);
        pane.appendChild(wbox);
    }

    // ---------------- the Cloudflare relay: setting it up (under the Pi tab) ----------------
    // ([2026-12-09] its own box: running a command above locks that box's buttons. The
    // usage is on the Stats tab.)
    function relaySetup() {
        var box = el('div', 'adm-box');
        pane.appendChild(box);
        box.appendChild(el('h2', '', 'Cloudflare relay'));
        box.appendChild(el('p', 'adm-lead', 'For players whose networks block direct links. Cloudflare relays <b>1,000 GB a month for free</b>; the server watches Cloudflare&rsquo;s meter every minute and hard-stops the relay well before that. How much it has used: the Stats tab.'));
        var check = function () {};
        var setup = el('div', 'adm-sub', '<h2>Set it up</h2>' +
            '<ol class="adm-small"><li>Open <a href="https://dash.cloudflare.com/profile/api-tokens" target="_blank" rel="noopener">Cloudflare: My Profile, API Tokens</a>.</li>' +
            '<li>Next to <b>Global API Key</b>, press <b>View</b>, type your password, and copy the key.</li>' +
            '<li>Paste it below with the email you log into Cloudflare with.</li></ol>' +
            '<p class="adm-small">The server uses the Global API Key once, to make its own token that can only make relay keys and read the usage meter, and then forgets it.</p>');
        var f = el('form', 'adm-form',
            '<label>Cloudflare email<input name="e" type="email" autocomplete="off" spellcheck="false"></label>' +
            '<label>Global API Key<input name="gk" type="password" autocomplete="off" spellcheck="false"></label>' +
            '<details><summary>Or use an API token you made yourself</summary><p class="adm-small">A custom token with two Account permissions: <b>Calls</b> (or Realtime) Edit and <b>Account Analytics</b> Read.</p>' +
            '<label>Account ID<input name="a" autocomplete="off" spellcheck="false" placeholder="32 letters and numbers"></label>' +
            '<label>API token<input name="t" type="password" autocomplete="off" spellcheck="false"></label></details>' +
            '<label>Limit for any 30 days, in GB (900 if empty; at most 950)<input name="g" inputmode="numeric" autocomplete="off" placeholder="900"></label>' +
            '<button class="adm-btn ok" type="submit">Set up the relay</button>');
        setup.appendChild(f);
        box.appendChild(setup);
        var v = function (n) { return f.elements[n].value.replace(/\s+/g, ''); };
        f.onsubmit = function (e) {
            e.preventDefault();
            var mine = v('t');
            if (!mine && (!f.elements.e.value.trim() || !v('gk'))) { note(box, 'Fill in your Cloudflare email and Global API Key.', true); return; }
            note(box, 'Setting it up with Cloudflare… (this takes up to half a minute)');
            party('/api/cfset', mine ? { account: v('a'), token: mine, budget: v('g') } : { email: f.elements.e.value.trim(), gkey: v('gk'), budget: v('g') }, 60000).then(function (j) {
                note(box, j.text || 'Done.');
                f.reset();
                check();
            }, function (er) { note(box, errText(er), true); });
        };
    }

    start();
})();
