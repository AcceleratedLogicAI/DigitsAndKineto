/* ==========================================================================
   DK PERF: performance reports ("Report lag", in each game's pause menu)
   [2026-12-16]

   While a game is open this keeps, on this device only, how smoothly it runs: every
   frame's time (the last 4096), each second's frame rate (the last 10 minutes), the
   slowdowns (a frame of 50 ms or more) and what the game was showing then, the browser's
   long frames and what code ran in them (Chrome), and the memory used (Chrome).
   Nothing is sent unless the player presses Report lag in a pause menu and then SEND:
   then one report goes to the scores server, for the admin page's Performance tab.
   Measuring costs one tiny callback a frame (no drawing, no allocations).

   In a game:
     DKPerf.where('World 2, wave 5')   what the game is showing now (optional: the
                                       slowdowns are labelled with it)
     DKPerf.open({ game: 'aero', where: 'World 2, wave 5', build: '...', onClose: fn })
                                       the Report lag box (game: dash, pol, maze,
                                       wumpus, gp, aero)
     DKPerf.isOpen()                   the box is showing (the game stays paused)
   ========================================================================== */
(function () {
    'use strict';
    if (window.DKPerf) return;
    var API = 'https://party.digitsandkineto.com/scores';
    try { API = localStorage.getItem('dk.scores.api') || API; } catch (e) {}
    var now = function () { return performance.now(); };

    // ---------------- recording ----------------
    var RING = 4096;                       // the last frames, each one's time
    var ftMs = new Float32Array(RING), ftAt = new Float64Array(RING), ftN = 0;
    var HB = 400, hist = new Uint32Array(HB + 1); // frame times in half-ms bins, 0-200 ms (+ over)
    var over = [0, 0, 0, 0, 0];            // frames of 33, 50, 100, 250, 1000 ms or more
    var OVER_AT = [33.4, 50, 100, 250, 1000];
    var frames = 0, playMs = 0, worst = 0, hiddenMs = 0, hiddenAt = 0, bigN = 0, bigSum = 0; // (big: frames of 200 ms or more)
    var SECS = 600, secF = new Uint16Array(SECS), secW = new Uint16Array(SECS), secAt = 0, secN = 0, secT = 0, secFrames = 0, secWorst = 0;
    var dips = [], DIPS = 150;             // [at, ms, where index]
    var wheres = [''], whereI = 0;
    var mem = [], memMax = 0, memAt = 0;
    var last = 0, hidSeen = 0;

    function frame(t) {
        requestAnimationFrame(frame);
        if (!last) { last = t; secT = t; return; }
        var d = t - last, was = last;
        last = t;
        if (d <= 0) return;
        if (hidSeen >= was) { secT = t; return; } // (the tab was hidden in this gap: not lag)
        if (d > 60000) { secT = t; return; } // (asleep, not a freeze)
        frames++;
        playMs += d;
        var i = ftN % RING;
        ftMs[i] = d; ftAt[i] = t; ftN++;
        hist[Math.min(HB, (d * 2) | 0)]++;
        for (var k = 0; k < 5; k++) if (d >= OVER_AT[k]) over[k]++;
        if (d > worst) worst = d;
        if (d >= 200) { bigN++; bigSum += d; }
        if (d >= 50) {
            dips.push([t, d, whereI]);
            if (dips.length > DIPS) dips.shift();
        }
        secFrames++;
        if (d > secWorst) secWorst = d;
        if (t - secT >= 1000) {
            secF[secAt] = secFrames;
            secW[secAt] = Math.min(65535, Math.round(secWorst * 10));
            secAt = (secAt + 1) % SECS; secN++;
            secT = t; secFrames = 0; secWorst = 0;
        }
        if (t - memAt >= 10000) {
            memAt = t;
            var m = performance.memory;
            if (m && m.usedJSHeapSize) {
                var mb = Math.round(m.usedJSHeapSize / 1048576);
                mem.push(mb);
                if (mem.length > 60) mem.shift();
                if (mb > memMax) memMax = mb;
            }
        }
    }
    requestAnimationFrame(frame);
    // (a hidden tab draws nothing: its gap isn't lag. Looked at twice a second too: a game
    // that rewrites its page (Generic Platformer) takes the page's listeners away)
    function vis() {
        var t = now();
        if (document.hidden) { hidSeen = t; if (!hiddenAt) hiddenAt = t; }
        else if (hiddenAt) { hiddenMs += t - hiddenAt; hiddenAt = 0; hidSeen = t; }
    }
    document.addEventListener('visibilitychange', vis);
    setInterval(vis, 500);

    // the browser's own view: long animation frames with the code that ran in them
    // (Chrome 123+), or else long tasks (older Chrome)
    var loaf = [], loafN = 0, loafMs = 0, lt = [], ltN = 0, ltMs = 0;
    function shortSrc(u) {
        u = String(u || '');
        var q = u.indexOf('?');
        if (q >= 0) u = u.slice(0, q);
        var p = u.split('/');
        return p.slice(-2).join('/').slice(0, 80);
    }
    try {
        var types = (window.PerformanceObserver && PerformanceObserver.supportedEntryTypes) || [];
        if (types.indexOf('long-animation-frame') >= 0) {
            new PerformanceObserver(function (l) {
                l.getEntries().forEach(function (e) {
                    loafN++; loafMs += e.duration;
                    var s = (e.scripts || []).slice().sort(function (a, b) { return b.duration - a.duration; }).slice(0, 3).map(function (x) {
                        return [Math.round(x.duration), String(x.sourceFunctionName || '').slice(0, 60), shortSrc(x.sourceURL) + (x.sourceCharPosition > 0 ? ':' + x.sourceCharPosition : ''), String(x.invokerType || '').slice(0, 30) + (x.invoker ? ' ' + String(x.invoker).slice(0, 60) : '')];
                    });
                    var render = e.renderStart ? Math.round(e.startTime + e.duration - e.renderStart) : 0;
                    loaf.push([e.startTime, Math.round(e.duration), Math.round(e.blockingDuration || 0), render, s, whereI]);
                    // (keep the 25 worst and the 25 latest)
                    if (loaf.length > 60) {
                        var keep = loaf.slice().sort(function (a, b) { return b[1] - a[1]; }).slice(0, 25);
                        loaf = loaf.filter(function (x, j) { return keep.indexOf(x) >= 0 || j >= loaf.length - 25; });
                    }
                });
            }).observe({ type: 'long-animation-frame', buffered: true });
        } else if (types.indexOf('longtask') >= 0) {
            new PerformanceObserver(function (l) {
                l.getEntries().forEach(function (e) {
                    ltN++; ltMs += e.duration;
                    lt.push([e.startTime, Math.round(e.duration), whereI]);
                    if (lt.length > 40) lt.shift();
                });
            }).observe({ type: 'longtask', buffered: true });
        }
    } catch (e) {}

    function where(s) {
        s = String(s == null ? '' : s).slice(0, 120);
        if (wheres[whereI] === s) return;
        var i = wheres.indexOf(s);
        if (i < 0) {
            if (wheres.length >= 60) { whereI = 0; return; }
            wheres.push(s); i = wheres.length - 1;
        }
        whereI = i;
    }

    // ---------------- the report ----------------
    function pct(p) { // (the frame time that p of the frames are at or under)
        var want = frames * p, n = 0;
        for (var i = 0; i <= HB; i++) { n += hist[i]; if (n >= want) return i >= HB ? Math.round(worst) : (i + 1) / 2; }
        return 0;
    }
    function lowFps(p) { // (the average frame rate of the slowest p of the frames)
        if (!frames) return 0;
        var want = Math.max(1, Math.round(frames * p)), n = 0, sum = 0;
        var take = Math.min(bigN, want);
        if (take) { sum += bigSum / bigN * take; n += take; }
        for (var i = HB - 1; i >= 0 && n < want; i--) {
            var c = Math.min(hist[i], want - n);
            sum += c * (i + 0.5) / 2; n += c;
        }
        return sum ? Math.round(1000 * n / sum * 10) / 10 : 0;
    }
    function gpu() {
        try {
            var c = document.createElement('canvas');
            var g = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
            if (!g) return ['', ''];
            var x = g.getExtension('WEBGL_debug_renderer_info');
            var r = [String(x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)).slice(0, 160), String(x ? g.getParameter(x.UNMASKED_VENDOR_WEBGL) : g.getParameter(g.VENDOR)).slice(0, 80)];
            var lose = g.getExtension('WEBGL_lose_context');
            if (lose) lose.loseContext();
            return r;
        } catch (e) { return ['', '']; }
    }
    function bigCanvas() {
        var best = null, a = 0;
        [].forEach.call(document.querySelectorAll('canvas'), function (c) {
            if (c.width * c.height > a) { a = c.width * c.height; best = c; }
        });
        if (!best) return [];
        var r = best.getBoundingClientRect();
        return [best.width, best.height, Math.round(r.width), Math.round(r.height)];
    }
    function loadTimes() {
        try {
            var n = performance.getEntriesByType('navigation')[0];
            if (n) return [Math.round(n.responseStart), Math.round(n.domContentLoadedEventEnd), Math.round(n.loadEventEnd)];
        } catch (e) {}
        return [];
    }
    function device(extra) {
        var ud = navigator.userAgentData, c = navigator.connection || {};
        var g = gpu();
        return {
            ua: navigator.userAgent.slice(0, 300),
            brands: ud && ud.brands ? ud.brands.map(function (b) { return b.brand + ' ' + b.version; }).join(', ').slice(0, 160) : '',
            plat: (ud && ud.platform) || navigator.platform || '',
            platV: extra.platformVersion || '', model: extra.model || '', arch: extra.architecture || '',
            mobile: !!(ud ? ud.mobile : /Mobi|Android|iPhone|iPad/.test(navigator.userAgent)),
            cores: navigator.hardwareConcurrency || 0,
            ram: navigator.deviceMemory || 0,
            scr: [screen.width, screen.height], dpr: Math.round((window.devicePixelRatio || 1) * 100) / 100,
            win: [innerWidth, innerHeight], cvs: bigCanvas(),
            gpu: g[0], gpuV: g[1],
            fs: !!(document.fullscreenElement || document.webkitFullscreenElement),
            touch: navigator.maxTouchPoints || 0,
            net: c.effectiveType || '', saveData: !!c.saveData,
            memLim: performance.memory ? Math.round(performance.memory.jsHeapSizeLimit / 1048576) : 0
        };
    }
    // everything kept so far, as it was when the box opened (the play before the pause)
    function snapshot(o) {
        var t = now();
        var hz = 0, med = pct(0.5);
        if (med) hz = Math.round(1000 / med);
        var n = Math.min(ftN, RING), ft = [];
        for (var j = ftN - n; j < ftN; j++) ft.push(Math.round(ftMs[j % RING] * 10));
        var sf = [], sw = [], sn = Math.min(secN, SECS);
        for (var k = secN - sn; k < secN; k++) { sf.push(secF[k % SECS]); sw.push(secW[k % SECS]); }
        var ago = function (at) { return Math.round((t - at) / 100) / 10; };
        var openSecs = t / 1000;
        return {
            game: o.game || '', where: String(o.where || wheres[whereI] || '').slice(0, 120), build: String(o.build || '').slice(0, 60),
            page: location.pathname.slice(0, 120),
            s: {
                secs: Math.round(playMs / 1000), open: Math.round(openSecs), hidden: Math.round((hiddenMs + (hiddenAt ? t - hiddenAt : 0)) / 1000),
                frames: frames, fps: playMs ? Math.round(frames / playMs * 10000) / 10 : 0, hz: hz,
                p50: med, p95: pct(0.95), p99: pct(0.99), low1: lowFps(0.01), low01: lowFps(0.001), worst: Math.round(worst * 10) / 10,
                over: over.slice(), loafN: loafN, loafMs: Math.round(loafMs), ltN: ltN, ltMs: Math.round(ltMs),
                memMB: mem.length ? mem[mem.length - 1] : 0, memMax: memMax, load: loadTimes()
            },
            ft: ft,
            secF: sf, secW: sw,
            dips: dips.map(function (d) { return [ago(d[0]), Math.round(d[1]), d[2]]; }),
            wheres: wheres.slice(),
            loaf: loaf.map(function (x) { return [ago(x[0]), x[1], x[2], x[3], x[4], x[5]]; }),
            lt: lt.map(function (x) { return [ago(x[0]), x[1], x[2]]; }),
            mem: mem.slice()
        };
    }

    // ---------------- the box ----------------
    var box = null, sentAt = 0;
    function css() {
        if (document.getElementById('dk-perf-css')) return;
        if (!document.querySelector('link[href*="Luckiest+Guy"]')) {
            var fl = document.createElement('link');
            fl.rel = 'stylesheet';
            fl.href = 'https://fonts.googleapis.com/css2?family=Luckiest+Guy&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Bricolage+Grotesque:wght@500;700&display=swap';
            document.head.appendChild(fl);
        }
        var s = document.createElement('style');
        s.id = 'dk-perf-css';
        // (the account box's look, see dk-scores.js)
        s.textContent =
            '.dkp-back{position:fixed;inset:0;z-index:2147483001;background:rgba(6,7,13,.72);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;overflow-y:auto;font-family:"Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",sans-serif}' +
            '.dkp{position:relative;width:min(400px,100%);margin:auto;background:linear-gradient(180deg,rgba(28,32,52,.98),#10131f 70%);color:#f4f6fb;border:1.5px solid rgba(255,255,255,.18);border-radius:18px;padding:24px 22px 18px;box-shadow:-6px 0 28px rgba(253,58,64,.18),6px 0 28px rgba(44,138,255,.18),0 18px 50px rgba(0,0,0,.55);text-align:left;box-sizing:border-box}' +
            '.dkp:before{content:"";position:absolute;left:0;right:0;top:0;height:4px;border-radius:18px 18px 0 0;background:linear-gradient(90deg,#fd3a40,#b828a0,#2c8aff)}' +
            '.dkp h2{margin:0 0 6px;font:400 27px/1.1 "Luckiest Guy","Lilita One",Impact,sans-serif;letter-spacing:.04em;color:#fff;-webkit-text-stroke:1px #000;paint-order:stroke fill;text-shadow:-2px 2px 0 #fd3a40,2px 2px 0 #2c8aff;padding-right:26px}' +
            '.dkp p{margin:0 0 12px;font-size:13.5px;line-height:1.45;color:#a9b1c6}' +
            '.dkp .dkp-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:0 0 12px}' +
            '.dkp .dkp-stat{padding:8px 6px;border-radius:10px;background:rgba(8,10,18,.8);border:1px solid rgba(255,255,255,.1);text-align:center}' +
            '.dkp .dkp-stat b{display:block;font:700 18px "Bricolage Grotesque","Plus Jakarta Sans",sans-serif;color:#fff}' +
            '.dkp .dkp-stat span{font-size:11px;color:#a9b1c6}' +
            '.dkp label{display:block;font-size:12.5px;font-weight:700;margin:4px 0 5px;color:#dfe3ee}' +
            '.dkp textarea{width:100%;box-sizing:border-box;min-height:74px;padding:10px 12px;border-radius:12px;border:1.5px solid rgba(255,255,255,.18);background:rgba(8,10,18,.8);color:#f4f6fb;font:15px/1.4 "Plus Jakarta Sans",system-ui,sans-serif;outline:none;resize:vertical}' +
            '.dkp textarea::placeholder{color:#6f7891}' +
            '.dkp textarea:focus{border-color:rgba(255,255,255,.55);box-shadow:-4px 0 16px rgba(253,58,64,.3),4px 0 16px rgba(44,138,255,.3)}' +
            '@media (pointer:coarse){.dkp textarea{font-size:16px}}' +
            '.dkp .dkp-row{display:flex;gap:8px;margin-top:14px}' +
            '.dkp button{flex:1;padding:11px 12px;border-radius:12px;border:0;font:700 14px "Bricolage Grotesque","Plus Jakarta Sans",system-ui,sans-serif;letter-spacing:.06em;cursor:pointer;transition:filter .2s,transform .15s}' +
            '.dkp button:hover:not(:disabled){filter:brightness(1.15)}' +
            '.dkp button:active:not(:disabled){transform:scale(.97)}' +
            '.dkp button:disabled{opacity:.6;cursor:default}' +
            '.dkp .dkp-go{background:#3f2fa6;color:#fff;box-shadow:0 4px 0 #241a6b}' +
            '.dkp .dkp-plain{background:transparent;color:#dfe3ee;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.18)}' +
            '.dkp .dkp-x{position:absolute;top:12px;right:10px;flex:none;width:32px;height:32px;padding:0;background:transparent;color:#a9b1c6;font:400 22px/32px system-ui,sans-serif}' +
            '.dkp .dkp-x:hover{color:#fff}' +
            '.dkp .dkp-msg{min-height:18px;margin:10px 0 0;font-size:13px;color:#ff8a7a}' +
            '.dkp .dkp-msg.ok{color:#8be59a}' +
            '.dkp p.dkp-small{margin:10px 0 0;font-size:11px;line-height:1.4;color:#6f7891}' +
            '.dkp p.dkp-small a{color:#a9a2f7}';
        document.head.appendChild(s);
    }
    function el(tag, cls, html) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (html != null) e.innerHTML = html;
        return e;
    }
    function close() {
        if (!box) return;
        var b = box;
        box = null;
        b.back.remove();
        if (b.onClose) try { b.onClose(); } catch (e) {}
    }
    function send(body) {
        var S = window.DKScores;
        if (S && S.call) return S.call('/perf', body, 15000);
        // (no accounts script here, e.g. the launcher's DASH: as a guest)
        return fetch(API + '/api/perf', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store' }).then(function (r) {
            return r.json().catch(function () { return {}; }).then(function (j) {
                if (!r.ok) throw { error: j.error || 'The scores server said ' + r.status + '.' };
                return j;
            });
        }, function () { throw { error: "Can't reach the scores server (offline?)." }; });
    }
    function fmtSecs(s) { return s < 90 ? s + ' s' : s < 5400 ? Math.round(s / 60) + ' min' : (Math.round(s / 360) / 10) + ' h'; }
    function open(o) {
        o = o || {};
        if (box) close();
        css();
        var snap = snapshot(o);
        var extra = {};
        // (the phone's model and system version: Chrome on Android and others ask for them)
        var hi = navigator.userAgentData && navigator.userAgentData.getHighEntropyValues ? navigator.userAgentData.getHighEntropyValues(['model', 'platformVersion', 'architecture']).then(function (v) { extra = v || {}; }, function () {}) : null;
        var s = snap.s;
        var card = el('div', 'dkp');
        card.setAttribute('role', 'dialog');
        card.setAttribute('aria-label', 'Report lag');
        var x = el('button', 'dkp-x', '&times;');
        x.type = 'button'; x.setAttribute('aria-label', 'Close');
        x.onclick = close;
        card.appendChild(x);
        card.appendChild(el('h2', '', 'REPORT LAG'));
        card.appendChild(el('p', '', 'Sends Digits and Kineto how this game has been running on your device, so they can find the lag and fix it.'));
        var dipsN = s.over[1];
        var stats = el('div', 'dkp-stats');
        [[s.frames ? Math.round(s.fps) : '–', 'fps on average'], [s.frames ? Math.round(s.low1) : '–', 'fps at the worst 1%'], [dipsN, dipsN === 1 ? 'slowdown' : 'slowdowns']].forEach(function (v) {
            stats.appendChild(el('div', 'dkp-stat', '<b>' + v[0] + '</b><span>' + v[1] + '</span>'));
        });
        card.appendChild(stats);
        card.appendChild(el('p', 'dkp-small', 'In the ' + fmtSecs(s.secs) + ' of play recorded' + (s.worst >= 50 ? ' · longest freeze ' + (s.worst >= 1000 ? (Math.round(s.worst / 100) / 10) + ' s' : Math.round(s.worst) + ' ms') : '') + '.'));
        var lab = el('label', '', 'What happened? (optional)');
        var ta = el('textarea');
        ta.id = 'dkp-note'; lab.htmlFor = 'dkp-note';
        ta.maxLength = 500;
        ta.placeholder = 'Like: it got choppy at the boss';
        card.appendChild(lab);
        card.appendChild(ta);
        var msg = el('p', 'dkp-msg');
        var row = el('div', 'dkp-row');
        var go = el('button', 'dkp-go', 'SEND');
        go.type = 'button';
        var no = el('button', 'dkp-plain', 'CANCEL');
        no.type = 'button';
        no.onclick = close;
        row.appendChild(go); row.appendChild(no);
        card.appendChild(row);
        card.appendChild(msg);
        card.appendChild(el('p', 'dkp-small', 'Sent with it: the frame times and slowdowns, what the game was showing, and this device&rsquo;s details (browser, system, screen, graphics chip, memory). Your name too, if you&rsquo;re signed in. Kept 90 days. <a href="https://digitsandkineto.com/privacy/" target="_blank" rel="noopener">Privacy</a>'));
        if (sentAt && now() - sentAt < 60000) { go.disabled = true; msg.className = 'dkp-msg ok'; msg.textContent = 'You sent one a moment ago. Thanks!'; }
        go.onclick = function () {
            go.disabled = true;
            msg.className = 'dkp-msg'; msg.textContent = 'Sending…';
            Promise.resolve(hi).then(function () {
                var body = snap;
                body.note = ta.value.trim().slice(0, 500);
                body.dev = device(extra);
                return send(body);
            }).then(function (j) {
                sentAt = now();
                msg.className = 'dkp-msg ok';
                msg.textContent = (j && j.text) || 'Thanks! Your report went to Digits and Kineto.';
                no.textContent = 'CLOSE';
                setTimeout(function () { if (box && box.card === card) close(); }, 2500);
            }, function (e) {
                go.disabled = false;
                msg.className = 'dkp-msg';
                msg.textContent = (e && e.error) || 'That didn’t send. Try again.';
            });
        };
        var back = el('div', 'dkp-back');
        back.appendChild(card);
        // the game must not see the keys typed here (or the clicks)
        ['keydown', 'keyup', 'keypress'].forEach(function (t) {
            back.addEventListener(t, function (e) {
                e.stopPropagation();
                if (t === 'keydown' && e.key === 'Escape') close();
            });
        });
        ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'touchstart', 'touchend', 'wheel', 'contextmenu'].forEach(function (t) {
            back.addEventListener(t, function (e) { e.stopPropagation(); if (t === 'mousedown' && e.target === back) close(); });
        });
        box = { back: back, card: card, onClose: o.onClose };
        // (in full screen the box goes in what's full screen; a canvas can't hold it: out of full screen first)
        var fsEl = document.fullscreenElement || document.webkitFullscreenElement;
        if (fsEl && fsEl.tagName === 'CANVAS') { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {} fsEl = null; }
        (fsEl && fsEl !== document.documentElement ? fsEl : document.body).appendChild(back);
        try { ta.focus({ preventScroll: true }); } catch (e) {}
    }

    window.DKPerf = { where: where, open: open, close: close, isOpen: function () { return !!box; }, snapshot: snapshot };
})();
