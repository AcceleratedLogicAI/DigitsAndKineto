// [2026-12-16] DK CODE LAB (/test/codelab): write programs in the browser (ProcessingJS, p5.js,
// or HTML with CSS and JS), share them, vote, spin off and comment. The scores server keeps
// them (/api/lab/..., scores-lab.js in Dash-Parkour), and decides everything: who owns what,
// one vote each, the limits, the filter. This page only shows what it says.
//
// The programs themselves never run on this page: runner.html runs them, in an
// <iframe sandbox="allow-scripts"> (an origin of its own, matching nothing: no D&K key, no
// cookies, nothing of this page's). A new frame for every run. Messages from it count only if
// they come from that frame's window and carry that run's nonce.
//
// Pages (?...):  (none) the lists   ?p=ID a program   ?new=pjs|p5|html a new one   ?by=ID a creator
(function () {
    'use strict';
    var S = window.DKScores;
    var root = document.getElementById('cl');
    var page = document.querySelector('.cl-page');
    var ACE = 'https://cdnjs.cloudflare.com/ajax/libs/ace/1.36.5/';
    var FMT = { pjs: 'ProcessingJS', p5: 'p5.js', html: 'HTML' };
    var FILES = { pjs: ['js'], p5: ['js'], html: ['html', 'css', 'js'] };
    var FILE_NAMES = { html: 'index.html', css: 'style.css', js: 'script.js' };
    var MAX = 1024 * 1024;
    var config = { reasons: {}, titleMax: 80, descMax: 2000, commentMax: 1000 };
    var leave = null; // (the open program: what to do before leaving it)
    var onWho = null; // (the open program: signed in or out meanwhile)

    // ---- small things ----
    function el(tag, attrs, kids) {
        var e = document.createElement(tag);
        if (attrs) Object.keys(attrs).forEach(function (k) {
            var v = attrs[k];
            if (v == null || v === false) return;
            if (k === 'text') e.textContent = v;
            else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
            else e.setAttribute(k, v === true ? '' : v);
        });
        (kids || []).forEach(function (k) { if (k != null && k !== false) e.appendChild(typeof k === 'string' ? document.createTextNode(k) : k); });
        return e;
    }
    function btn(label, cls, fn) { return el('button', { type: 'button', 'class': 'cl-btn ' + (cls || ''), onclick: fn, text: label }); }
    function ago(t) {
        var s = Math.max(0, (Date.now() - t) / 1000);
        if (s < 60) return 'just now';
        var m = s / 60, h = m / 60, d = h / 24;
        if (m < 60) return Math.floor(m) + ' min ago';
        if (h < 24) return Math.floor(h) + ' h ago';
        if (d < 30) return Math.floor(d) + (Math.floor(d) === 1 ? ' day ago' : ' days ago');
        return new Date(t).toLocaleDateString();
    }
    function errText(e) { return (e && e.error) || 'Something went wrong.'; }
    var toastTimer = null;
    function toast(text, bad) {
        var old = document.querySelector('.cl-toast');
        if (old) old.remove();
        var t = el('div', { 'class': 'cl-toast' + (bad ? ' bad' : ''), role: 'status', text: text });
        document.body.appendChild(t);
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { t.remove(); }, bad ? 6000 : 3500);
    }
    // a box over the page: build(box, close) fills it
    function dialog(title, build) {
        var back = el('div', { 'class': 'cl-back' });
        var box = el('div', { 'class': 'cl-box', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, [el('h2', { text: title })]);
        back.appendChild(box);
        var close = function () { back.remove(); document.removeEventListener('keydown', esc); };
        var esc = function (e) { if (e.key === 'Escape') close(); };
        document.addEventListener('keydown', esc);
        back.addEventListener('mousedown', function (e) { if (e.target === back) close(); });
        build(box, close);
        document.body.appendChild(back);
        var f = box.querySelector('input, textarea, select, button');
        if (f) f.focus();
        return close;
    }
    function signedIn() { return !!(S && S.player); }
    function needSignIn(why) {
        if (signedIn()) return false;
        toast(why || 'Sign in to your D&K account first.');
        if (S && S.openNameBox) S.openNameBox({ note: why });
        return true;
    }
    function go(q) {
        if (leave && !leave()) return;
        history.pushState(null, '', location.pathname + q);
        route();
        window.scrollTo(0, 0);
    }
    function link(q, text, cls) {
        return el('a', { href: location.pathname + q, 'class': cls || 'cl-link', text: text, onclick: function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); go(q); } });
    }
    function bytes(files) { var n = 0; Object.keys(files).forEach(function (k) { n += new Blob([files[k]]).size; }); return n; }
    function kb(n) { return n < 1024 ? n + ' bytes' : n < 1024 * 1024 ? (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB' : (n / 1048576).toFixed(2) + ' MB'; }

    // ---- the lists ----
    function card(p) {
        return el('a', { 'class': 'cl-card', href: location.pathname + '?p=' + p.id, onclick: function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); go('?p=' + p.id); } }, [
            el('div', { 'class': 'art ' + p.format, text: FMT[p.format] || p.format }),
            el('div', { 'class': 'body' }, [
                el('p', { 'class': 't', text: p.title }),
                el('div', { 'class': 'm' }, [
                    el('span', { text: p.author.name }),
                    el('span', { text: '▲ ' + p.votes }),
                    el('span', { text: ago(p.at) }),
                    p.spinoff ? el('span', { 'class': 'cl-tag', text: 'spin-off' }) : null,
                    p.hidden ? el('span', { 'class': 'cl-tag warn', text: 'hidden' }) : null
                ])
            ])
        ]);
    }
    // a list that loads more on request: path gives the address for a page
    function listInto(box, path, empty) {
        var grid = el('div', { 'class': 'cl-grid' }), more = btn('More', 'cl-more', function () { load(n + 1); });
        var n = 0;
        box.appendChild(grid);
        function load(pg) {
            more.disabled = true;
            S.call(path(pg)).then(function (j) {
                n = pg;
                if (!pg && !j.programs.length) box.replaceChild(el('p', { 'class': 'cl-empty', text: empty }), grid);
                j.programs.forEach(function (p) { grid.appendChild(card(p)); });
                if (j.more) { more.disabled = false; if (!more.parentNode) box.appendChild(more); } else more.remove();
            }, function (e) { box.appendChild(el('p', { 'class': 'cl-empty', text: errText(e) })); });
        }
        load(0);
    }
    function browse(q) {
        page.classList.remove('is-wide');
        var sort = q.get('sort') || 'hot', find = q.get('q') || '';
        root.innerHTML = '';
        root.appendChild(el('h1', { 'class': 'cl-h1', text: 'Code Lab' }));
        root.appendChild(el('p', { 'class': 'cl-lede', text: 'Write programs right in your browser, share them, and spin off each other’s. Everything here is under the MIT license, so anyone can learn from it and build on it.' }));
        var mine = config.me ? link('?by=' + config.me.id, 'My programs') : null;
        root.appendChild(el('div', { 'class': 'cl-row cl-new' }, [
            btn('New ProcessingJS', 'go', function () { go('?new=pjs'); }),
            btn('New p5.js', 'go', function () { go('?new=p5'); }),
            btn('New HTML', 'go', function () { go('?new=html'); }),
            mine
        ]));
        var input = el('input', { 'class': 'cl-input', type: 'search', placeholder: 'Search programs', maxlength: '60', 'aria-label': 'Search programs', value: find });
        var tabs = el('div', { 'class': 'cl-tabs', role: 'tablist' });
        [['hot', 'Hot'], ['recent', 'Recent'], ['votes', 'Votes']].forEach(function (t) {
            tabs.appendChild(el('button', { type: 'button', role: 'tab', 'aria-selected': String(!find && sort === t[0]), 'class': 'cl-tab' + (!find && sort === t[0] ? ' on' : ''), text: t[1], onclick: function () { go('?sort=' + t[0]); } }));
        });
        tabs.appendChild(el('form', { 'class': 'cl-search', onsubmit: function (e) { e.preventDefault(); var v = input.value.trim(); go(v ? '?q=' + encodeURIComponent(v) : '?sort=' + sort); } }, [input, btn('Search')]));
        root.appendChild(tabs);
        var box = el('div');
        root.appendChild(box);
        if (find) {
            box.appendChild(el('p', { 'class': 'cl-note', text: 'Programs matching “' + find + '”' }));
            listInto(box, function (pg) { return '/lab/search?q=' + encodeURIComponent(find) + '&page=' + pg; }, 'Nothing matches that yet.');
        } else listInto(box, function (pg) { return '/lab/list?sort=' + encodeURIComponent(sort) + '&page=' + pg; }, 'No programs yet. Make the first one!');
    }
    // a creator's programs (hidden ones too: their links are shared anyway)
    function creator(id) {
        page.classList.remove('is-wide');
        root.innerHTML = '';
        root.appendChild(el('p', {}, [link('', '← Code Lab')]));
        var h = el('h1', { 'class': 'cl-h1', text: '…' });
        root.appendChild(h);
        S.call('/lab/by?id=' + encodeURIComponent(id)).then(function (j) {
            h.textContent = j.author.name;
            var box = el('div');
            root.appendChild(el('p', { 'class': 'cl-lede', text: config.me && config.me.id === j.author.id ? 'Your programs, hidden ones too (only people with the link can open those).' : 'Programs by ' + j.author.name + '.' }));
            root.appendChild(box);
            listInto(box, function (pg) { return '/lab/by?id=' + encodeURIComponent(id) + '&page=' + pg; }, 'No programs yet.');
        }, function (e) { h.textContent = 'Not found'; root.appendChild(el('p', { 'class': 'cl-empty', text: errText(e) })); });
    }

    // ---- Ace, the editor (loaded the first time it's needed) ----
    var aceReady = null;
    function loadAce() {
        if (aceReady) return aceReady;
        aceReady = new Promise(function (ok, no) {
            var s = document.createElement('script');
            s.src = ACE + 'ace.js';
            s.onload = function () { window.ace.config.set('basePath', ACE); ok(window.ace); };
            s.onerror = function () { aceReady = null; no({ error: 'The code editor couldn’t load (offline?).' }); };
            document.head.appendChild(s);
        });
        return aceReady;
    }

    // ---- the program, run in the sandbox ----
    // runner.html's text, fetched once: each run's frame is made from it (srcdoc) in the sandbox,
    // so it has the same opaque origin as with src=, and no download each run
    var runnerHtml = null;
    function getRunner() {
        if (!runnerHtml) runnerHtml = fetch('runner.html', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.text(); }).catch(function () { runnerHtml = null; throw { error: 'The program runner couldn\u2019t load (offline?).' }; });
        return runnerHtml;
    }
    function runner(holder, consoleBox, format, onRestart) {
        var frame = null, nonce = '', lines = 0;
        function log(text, cls) {
            if (lines > 300) return;
            lines++;
            consoleBox.appendChild(el('div', { 'class': cls || '', text: text }));
            consoleBox.scrollTop = consoleBox.scrollHeight;
        }
        function onMsg(e) {
            if (!frame || e.source !== frame.contentWindow) return;
            var d = e.data;
            if (!d || typeof d !== 'object') return;
            if (d.type === 'ready' && !frame.sent) {
                frame.sent = true;
                frame.contentWindow.postMessage({ type: 'run', nonce: nonce, format: format, files: frame.files }, '*');
                return;
            }
            if (d.nonce !== nonce) return;
            if (d.type === 'log') log(String(d.text || ''), d.level === 'error' ? 'err' : d.level === 'warn' ? 'warn' : '');
            else if (d.type === 'error') log((d.line ? (d.file === 'html' ? 'index.html' : format === 'html' ? 'script.js' : 'Line') + ' ' + d.line + ': ' : '') + String(d.message || 'Error'), 'err');
            else if (d.type === 'restart' && Date.now() - frame.at > 1000) onRestart(); // (at most once a second)
        }
        window.addEventListener('message', onMsg);
        return {
            run: function (files) {
                if (frame) frame.remove();
                consoleBox.innerHTML = '';
                lines = 0;
                nonce = Math.random().toString(36).slice(2) + Date.now().toString(36);
                var f = frame = el('iframe', { sandbox: 'allow-scripts', title: 'The program', referrerpolicy: 'no-referrer' });
                f.files = JSON.parse(JSON.stringify(files));
                f.at = Date.now();
                holder.appendChild(f);
                getRunner().then(function (html) { if (frame === f) f.srcdoc = html; }, function (e) { log(errText(e), 'err'); });
            },
            stop: function () { if (frame) frame.remove(); frame = null; window.removeEventListener('message', onMsg); }
        };
    }

    // ---- starting code ----
    var START = {
        pjs: { js: 'var x = 200;\nvar speed = 3;\n\ndraw = function() {\n    background(255, 255, 255);\n    noStroke();\n    fill(44, 138, 255);\n    ellipse(x, 200, 80, 80);\n    x += speed;\n    if (x > 360 || x < 40) {\n        speed = -speed;\n    }\n    fill(253, 58, 64);\n    ellipse(mouseX, mouseY, 30, 30);\n};\n' },
        p5: { js: 'function setup() {\n  createCanvas(400, 400);\n}\n\nfunction draw() {\n  background(240);\n  noStroke();\n  fill(44, 138, 255);\n  circle(mouseX, mouseY, 60);\n}\n' },
        html: {
            html: '<!DOCTYPE html>\n<html>\n<head>\n    <meta charset="utf-8">\n    <title>My page</title>\n</head>\n<body>\n    <h1>Hello!</h1>\n    <button id="go">Click me</button>\n    <p id="out"></p>\n</body>\n</html>\n',
            css: 'body {\n    font-family: sans-serif;\n    padding: 20px;\n}\n\nh1 {\n    color: #2c8aff;\n}\n',
            js: 'var count = 0;\ndocument.getElementById("go").addEventListener("click", function () {\n    count++;\n    document.getElementById("out").textContent = "Clicked " + count + " times";\n});\n'
        }
    };
    var DRAFT = function (fmt) { return 'dk-codelab-draft-' + fmt; };
    function draft(fmt) { try { var d = JSON.parse(localStorage.getItem(DRAFT(fmt))); return d && typeof d === 'object' ? d : null; } catch (e) { return null; } }

    // ---- the workbench: a program (p) or a new one (fmt) ----
    function bench(p, fmt) {
        page.classList.add('is-wide');
        root.innerHTML = '';
        var format = p ? p.format : fmt;
        var saved = p ? p.files : null;
        var files = {}, start = p ? p.files : (draft(fmt) || START[fmt]);
        FILES[format].forEach(function (k) { files[k] = String(start[k] || ''); });
        var dirty = false, current = FILES[format][FILES[format].length === 1 ? 0 : 0];

        // the top: title, author, credit
        var head = el('div', { 'class': 'cl-head' });
        root.appendChild(el('p', { style: 'margin:0 0 10px' }, [link('', '← Code Lab')]));
        root.appendChild(head);
        function drawHead() {
            head.innerHTML = '';
            if (!p) {
                head.appendChild(el('h1', { 'class': 'cl-title', text: 'New ' + FMT[format] + ' program' }));
                head.appendChild(el('div', { 'class': 'cl-by', text: signedIn() ? 'Not saved yet: press Publish to save it to your account.' : 'Not saved yet. Sign in to your D&K account to publish it.' }));
                return;
            }
            head.appendChild(el('h1', { 'class': 'cl-title', text: p.title }));
            head.appendChild(el('div', { 'class': 'cl-by' }, [
                'by ', link('?by=' + p.author.id, p.author.name), ' · ' + FMT[p.format] + ' · ' + (p.up !== p.at ? 'updated ' + ago(p.up) : ago(p.at)),
                p.hidden ? el('span', { 'class': 'cl-tag warn', style: 'margin-left:8px', text: p.modHidden ? 'hidden by a moderator' : 'hidden' }) : null
            ]));
            if (p.parent) head.appendChild(el('div', { 'class': 'cl-credit' }, ['Spin-off of ', p.parent.gone ? el('b', { text: p.parent.title }) : link('?p=' + p.parent.id, p.parent.title), ' by ' + p.parent.name + (p.parent.gone ? ' (deleted)' : '')]));
            if (p.origin) head.appendChild(el('div', { 'class': 'cl-credit' }, ['Originally ', link('?p=' + p.origin.id, p.origin.title), ' by ' + p.origin.name]));
        }
        drawHead();

        // the editor and the program side by side
        var tabs = el('div', { 'class': 'cl-files' });
        var edBox = el('div', { 'class': 'cl-editor', 'aria-label': 'Code editor' });
        var holder = el('div', { 'class': 'cl-preview' + (format === 'html' ? ' html' : '') });
        var consoleBox = el('div', { 'class': 'cl-console', 'aria-live': 'polite' });
        var sizeNote = el('span', { 'class': 'cl-note' });
        var auto = el('input', { type: 'checkbox', checked: true });
        var actions = el('div', { 'class': 'cl-row' });
        var side = el('div', { 'class': 'cl-side' }, [
            holder,
            el('div', { 'class': 'cl-row space' }, [
                el('div', { 'class': 'cl-row' }, [btn('↻ Restart', 'small', function () { run(); }), el('label', { 'class': 'cl-note' }, [auto, ' Run as I type'])]),
                sizeNote
            ]),
            consoleBox,
            actions
        ]);
        root.appendChild(el('div', { 'class': 'cl-bench' }, [el('div', { 'class': 'cl-edwrap' }, [FILES[format].length > 1 ? tabs : null, edBox]), side]));
        var info = el('div');
        root.appendChild(info);

        var R = runner(holder, consoleBox, format, function () { run(); });
        function run() { R.run(files); }
        var editor = null, sessions = {};
        function showSize() {
            var n = bytes(files);
            sizeNote.textContent = kb(n) + ' of 1 MB';
            sizeNote.style.color = n > MAX ? '#ff8a8e' : '';
        }
        var timer = null;
        function changed() {
            FILES[format].forEach(function (k) { if (sessions[k]) files[k] = sessions[k].getValue(); });
            dirty = !saved || FILES[format].some(function (k) { return files[k] !== saved[k]; });
            if (!p) { try { localStorage.setItem(DRAFT(format), JSON.stringify(files)); } catch (e) {} }
            showSize();
            drawActions();
            clearTimeout(timer);
            if (auto.checked) timer = setTimeout(run, 700);
        }
        loadAce().then(function (ace) {
            if (!edBox.isConnected) return;
            editor = ace.edit(edBox, { theme: 'ace/theme/tomorrow_night', fontSize: 14, tabSize: 4, useSoftTabs: true, showPrintMargin: false, wrap: false });
            FILES[format].forEach(function (k) {
                var mode = k === 'js' ? 'javascript' : k;
                sessions[k] = ace.createEditSession(files[k], 'ace/mode/' + mode);
                sessions[k].setUseWorker(k === 'js');
                sessions[k].on('change', changed);
                if (FILES[format].length > 1) tabs.appendChild(el('button', { type: 'button', 'class': 'cl-file', 'data-k': k, text: FILE_NAMES[k], onclick: function () { pick(k); } }));
            });
            function pick(k) {
                current = k;
                editor.setSession(sessions[k]);
                [].forEach.call(tabs.children, function (b) { b.classList.toggle('on', b.getAttribute('data-k') === k); });
                editor.focus();
            }
            pick(FILES[format][0]);
        }, function (e) { edBox.textContent = errText(e); });
        showSize();
        run();

        // the buttons under the program
        function drawActions() {
            actions.innerHTML = '';
            var mine = p && p.mine;
            if (!p) actions.appendChild(btn('Publish', 'go', function () { publish(null); }));
            else if (mine) {
                var save = btn(dirty ? 'Save' : 'Saved', dirty ? 'go' : '', doSave);
                save.disabled = !dirty;
                actions.appendChild(save);
                actions.appendChild(btn('Edit title & description', '', editDetails));
                if (!p.modHidden) actions.appendChild(btn(p.hidden ? 'Show in lists' : 'Hide from lists', '', doHide));
                actions.appendChild(btn('Delete', 'bad', doDelete));
            } else {
                actions.appendChild(btn('Spin-off', 'go', function () { publish(p); }));
            }
            if (p) {
                actions.appendChild(btn('▲ ' + p.votes, p.voted ? 'on' : '', doVote));
                if (!mine) actions.appendChild(btn('Report', 'small bad', doReport));
            }
        }
        drawActions();
        // the program's page below: description, spin-offs, comments
        function drawInfo() {
            info.innerHTML = '';
            if (!p) {
                info.appendChild(el('p', { 'class': 'cl-note', style: 'margin-top:18px', text: format === 'pjs' ? 'ProcessingJS, as on Khan Academy: angles are in degrees, and draw = function() { ... } runs 60 times a second. Khan Academy’s images and sounds (getImage, getSound) aren’t here yet.' : format === 'p5' ? 'p5.js 1.11: setup() runs once, then draw() runs every frame.' : 'A web page: index.html, with style.css and script.js put in for you. It can’t load anything from the internet.' }));
                return;
            }
            if (p.description) info.appendChild(el('p', { 'class': 'cl-desc', text: p.description }));
            var so = el('section', { 'class': 'cl-sec' }, [el('h2', { text: 'Spin-offs (' + p.spinoffs + ')' })]);
            info.appendChild(so);
            if (p.spinoffs) listInto(so, function (pg) { return '/lab/spinoffs?id=' + p.id + '&page=' + pg; }, 'No spin-offs yet.');
            else so.appendChild(el('p', { 'class': 'cl-empty', text: 'No spin-offs yet. Change the code and press Spin-off to make your own version.' }));
            var cs = el('section', { 'class': 'cl-sec' });
            info.appendChild(cs);
            comments(cs, p);
        }
        drawInfo();

        // ---- what the buttons do ----
        function useProgram(np, keepFiles) {
            p = np;
            if (np.files) { saved = np.files; if (!keepFiles) FILES[format].forEach(function (k) { files[k] = np.files[k]; if (sessions[k] && sessions[k].getValue() !== files[k]) sessions[k].setValue(files[k]); }); }
            else saved = JSON.parse(JSON.stringify(files));
            dirty = FILES[format].some(function (k) { return files[k] !== saved[k]; });
            document.title = p.title + ' · Code Lab';
            drawHead();
            drawActions();
        }
        function doSave() {
            if (bytes(files) > MAX) return toast('That program is too big: a program’s code can be up to 1 MB.', true);
            var sent = JSON.parse(JSON.stringify(files));
            S.call('/lab/save', { id: p.id, v: p.v, files: sent }, 60000).then(function (j) {
                j.program.files = null;
                saved = sent;
                useProgram(j.program, true);
                toast(j.same ? 'No changes to save.' : 'Saved.');
            }, function (e) {
                if (e.data && e.data.stale) toast('This program was saved from another tab or device meanwhile. Copy your changes, then reload the page to get that version.', true);
                else toast(errText(e), true);
            });
        }
        function doHide() {
            S.call('/lab/hide', { id: p.id, hidden: !p.hidden }).then(function (j) { useProgram(j.program, true); toast(j.program.hidden ? 'Hidden from the lists: only people with the link can open it.' : 'It’s in the lists again.'); }, function (e) { toast(errText(e), true); });
        }
        function doDelete() {
            dialog('Delete “' + p.title + '”?', function (box, close) {
                box.appendChild(el('p', { 'class': 'cl-note', text: 'It goes for good, with its comments and votes. Spin-offs of it stay (they keep its name in their credit). This can’t be undone.' }));
                box.appendChild(el('div', { 'class': 'cl-row' }, [btn('Cancel', '', close), btn('Delete', 'bad', function () {
                    S.call('/lab/delete', { id: p.id }).then(function () { close(); dirty = false; toast('Deleted.'); go(config.me ? '?by=' + config.me.id : ''); }, function (e) { toast(errText(e), true); });
                })]));
            });
        }
        function doVote() {
            if (needSignIn('Sign in to vote.')) return;
            S.call('/lab/vote', { id: p.id, on: !p.voted }).then(function (j) { p.votes = j.votes; p.voted = j.voted; drawActions(); }, function (e) { toast(errText(e), true); });
        }
        function doReport() {
            if (needSignIn('Sign in to report a program.')) return;
            dialog('Report this program', function (box, close) {
                var sel = el('select', { 'class': 'cl-input' }, [el('option', { value: '', text: 'Pick a reason' })].concat(Object.keys(config.reasons).map(function (k) { return el('option', { value: k, text: config.reasons[k] }); })));
                var note = el('textarea', { 'class': 'cl-text', maxlength: '500', placeholder: 'Anything Digits and Kineto should know (a link to the original, for example)' });
                var err = el('div', { 'class': 'cl-err' });
                box.appendChild(el('label', { text: 'Reason' }));
                box.appendChild(sel);
                box.appendChild(el('label', { text: 'Details (optional)' }));
                box.appendChild(note);
                box.appendChild(err);
                box.appendChild(el('div', { 'class': 'cl-row' }, [btn('Cancel', '', close), btn('Report', 'go', function () {
                    if (!sel.value) { err.textContent = 'Pick a reason.'; return; }
                    S.call('/lab/report', { id: p.id, reason: sel.value, note: note.value }).then(function (j) { close(); toast(j.text); }, function (e) { err.textContent = errText(e); });
                })]));
            });
        }
        function editDetails() {
            dialog('Title and description', function (box, close) {
                var t = el('input', { 'class': 'cl-input', maxlength: String(config.titleMax), value: p.title });
                var d = el('textarea', { 'class': 'cl-text', maxlength: String(config.descMax) });
                d.value = p.description || '';
                var err = el('div', { 'class': 'cl-err' });
                box.appendChild(el('label', { text: 'Title' }));
                box.appendChild(t);
                box.appendChild(el('label', { text: 'Description' }));
                box.appendChild(d);
                box.appendChild(err);
                box.appendChild(el('div', { 'class': 'cl-row' }, [btn('Cancel', '', close), btn('Save', 'go', function () {
                    S.call('/lab/save', { id: p.id, v: p.v, title: t.value, description: d.value }).then(function (j) { close(); j.program.files = null; useProgram(j.program, true); drawInfo(); }, function (e) { err.textContent = errText(e); });
                })]));
            });
        }
        // publish a new program, or a spin-off of `of` (with the code as it is in the editor)
        function publish(of) {
            if (needSignIn(of ? 'Sign in to make a spin-off.' : 'Sign in to publish your program.')) return;
            if (bytes(files) > MAX) return toast('That program is too big: a program’s code can be up to 1 MB.', true);
            dialog(of ? 'Spin-off of “' + of.title + '”' : 'Publish your program', function (box, close) {
                var t = el('input', { 'class': 'cl-input', maxlength: String(config.titleMax), value: of ? ('Spin-off of ' + of.title).slice(0, config.titleMax) : '', placeholder: 'My program' });
                var d = el('textarea', { 'class': 'cl-text', maxlength: String(config.descMax), placeholder: 'What it is, how to use it (optional)' });
                var hid = el('input', { type: 'checkbox' });
                var mit = el('input', { type: 'checkbox' });
                var err = el('div', { 'class': 'cl-err' });
                var go2 = btn(of ? 'Make spin-off' : 'Publish', 'go', function () {
                    if (!mit.checked) { err.textContent = 'Tick the box to agree to the MIT license first.'; return; }
                    go2.disabled = true;
                    var body = { title: t.value, description: d.value, hidden: hid.checked, files: files };
                    if (of) body.id = of.id; else body.format = format;
                    S.call(of ? '/lab/spinoff' : '/lab/create', body, 60000).then(function (j) {
                        close();
                        if (!of) try { localStorage.removeItem(DRAFT(format)); } catch (e) {}
                        dirty = false;
                        toast(of ? 'Your spin-off is saved.' : 'Published!');
                        go('?p=' + j.program.id);
                    }, function (e) { go2.disabled = false; err.textContent = errText(e); });
                });
                box.appendChild(el('label', { text: 'Title' }));
                box.appendChild(t);
                box.appendChild(el('label', { text: 'Description' }));
                box.appendChild(d);
                box.appendChild(el('label', { 'class': 'cl-check' }, [hid, 'Hide it from the lists (people with the link can still open it)']));
                box.appendChild(el('div', { 'class': 'cl-mit' }, [
                    el('p', { text: 'This program is released under the MIT license.' }),
                    el('div', { 'class': 'cl-note' }, [
                        'Anyone can use, copy, change and share it, as long as the copyright lines stay at the top. ',
                        of ? 'Your spin-off keeps ' + of.author.name + '’s copyright line and adds yours. ' : 'The server puts a copyright line with your name at the top of each file. ',
                        el('a', { 'class': 'cl-link', href: 'https://opensource.org/licenses/MIT', target: '_blank', rel: 'noopener', text: 'Read the MIT license' })
                    ]),
                    el('label', { 'class': 'cl-check' }, [mit, 'I agree: this is my own work (or MIT-licensed work I build on), and I release it under the MIT license.'])
                ]));
                box.appendChild(err);
                box.appendChild(el('div', { 'class': 'cl-row' }, [btn('Cancel', '', close), go2]));
            });
        }
        // leaving with changes not saved
        var unload = function (e) { if (dirty && (p ? p.mine : false)) { e.preventDefault(); e.returnValue = ''; } };
        window.addEventListener('beforeunload', unload);
        leave = function () {
            if (dirty && p && p.mine && !confirm('Leave without saving your changes?')) return false;
            R.stop();
            window.removeEventListener('beforeunload', unload);
            if (editor) editor.destroy();
            leave = null;
            return true;
        };
        if (p) useProgram(p);
        // signed in or out: the same code stays in the editor, only the buttons change
        onWho = function () {
            if (!p) { drawHead(); return; }
            S.call('/lab/program?id=' + p.id, undefined, 30000).then(function (j) {
                p.mine = j.program.mine; p.voted = j.program.voted; p.votes = j.program.votes;
                drawActions(); drawInfo();
            }, function () {});
        };
    }

    // ---- comments ----
    function comments(box, p) {
        box.innerHTML = '';
        var h = el('h2', { text: 'Comments' });
        box.appendChild(h);
        var list = el('div');
        var form = el('div');
        box.appendChild(form);
        box.appendChild(list);
        function load() {
            S.call('/lab/comments?id=' + p.id).then(function (j) {
                h.textContent = 'Comments (' + j.comments.length + ')';
                form.innerHTML = '';
                if (j.mine) form.appendChild(el('div', { 'class': 'cl-row', style: 'margin-bottom:10px' }, [btn(j.locked ? 'Unlock comments' : 'Lock comments', 'small', function () {
                    S.call('/lab/comments/lock', { id: p.id, lock: !j.locked }).then(load, function (e) { toast(errText(e), true); });
                })]));
                if (j.locked) form.appendChild(el('p', { 'class': 'cl-note', text: 'Comments are locked: no new ones.' }));
                else if (!signedIn()) form.appendChild(el('p', { 'class': 'cl-note' }, ['Sign in to your D&K account to comment. ', btn('Sign in', 'small', function () { needSignIn(); })]));
                else {
                    var t = el('textarea', { 'class': 'cl-text', maxlength: String(config.commentMax), placeholder: 'Say something nice, ask a question, or give a tip' });
                    var b = btn('Comment', 'go', function () {
                        if (!t.value.trim()) return;
                        b.disabled = true;
                        S.call('/lab/comment', { id: p.id, text: t.value }).then(function () { t.value = ''; b.disabled = false; load(); }, function (e) { b.disabled = false; toast(errText(e), true); });
                    });
                    form.appendChild(t);
                    form.appendChild(el('div', { 'class': 'cl-row', style: 'margin:8px 0 16px' }, [b]));
                }
                list.innerHTML = '';
                if (!j.comments.length) list.appendChild(el('p', { 'class': 'cl-empty', text: 'No comments yet.' }));
                j.comments.forEach(function (c) { list.appendChild(comment(c, j.mine)); });
            }, function (e) { list.textContent = errText(e); });
        }
        function comment(c, owner) {
            var up = el('button', { type: 'button', 'class': c.myVote === 1 ? 'on' : '', 'aria-label': 'Vote up', text: '▲' });
            var down = el('button', { type: 'button', 'class': c.myVote === -1 ? 'on' : '', 'aria-label': 'Vote down', text: '▼' });
            var score = el('b', { text: String(c.score) });
            var vote = function (v) {
                if (needSignIn('Sign in to vote.')) return;
                v = c.myVote === v ? 0 : v;
                S.call('/lab/comment/vote', { id: p.id, cid: c.id, v: v }).then(function (j) {
                    c.myVote = j.myVote; c.score = j.score;
                    score.textContent = String(j.score);
                    up.className = j.myVote === 1 ? 'on' : ''; down.className = j.myVote === -1 ? 'on' : '';
                }, function (e) { toast(errText(e), true); });
            };
            up.onclick = function () { vote(1); };
            down.onclick = function () { vote(-1); };
            var txt = el('div', { 'class': 'txt', text: c.text });
            var acts = el('div', { 'class': 'acts' });
            if (c.mine) {
                acts.appendChild(btn('Edit', 'small', function () {
                    var t = el('textarea', { 'class': 'cl-text', maxlength: String(config.commentMax) });
                    t.value = c.text;
                    txt.replaceWith(t);
                    acts.innerHTML = '';
                    acts.appendChild(btn('Save', 'small go', function () { S.call('/lab/comment/edit', { id: p.id, cid: c.id, text: t.value }).then(load, function (e) { toast(errText(e), true); }); }));
                    acts.appendChild(btn('Cancel', 'small', load));
                    t.focus();
                }));
                acts.appendChild(btn('Delete', 'small bad', function () {
                    if (!confirm('Delete your comment?')) return;
                    S.call('/lab/comment/delete', { id: p.id, cid: c.id }).then(load, function (e) { toast(errText(e), true); });
                }));
            } else if (signedIn()) {
                acts.appendChild(btn('Report', 'small bad', function () {
                    dialog('Report this comment', function (b2, close) {
                        var note = el('textarea', { 'class': 'cl-text', maxlength: '500', placeholder: 'What’s wrong with it (optional)' });
                        var err = el('div', { 'class': 'cl-err' });
                        b2.appendChild(el('div', { 'class': 'cl-note', text: '“' + c.text.slice(0, 200) + '” by ' + c.author.name }));
                        b2.appendChild(el('label', { text: 'Details (optional)' }));
                        b2.appendChild(note);
                        b2.appendChild(err);
                        b2.appendChild(el('div', { 'class': 'cl-row' }, [btn('Cancel', '', close), btn('Report', 'go', function () {
                            S.call('/lab/comment/report', { id: p.id, cid: c.id, note: note.value }).then(function (j) { close(); toast(j.text); }, function (e) { err.textContent = errText(e); });
                        })]));
                    });
                }));
            }
            if (owner) acts.appendChild(btn(c.pin ? 'Unpin' : 'Pin', 'small', function () {
                S.call('/lab/comment/pin', { id: p.id, cid: c.id, pin: !c.pin }).then(load, function (e) { toast(errText(e), true); });
            }));
            return el('div', { 'class': 'cl-comment' + (c.pin ? ' pin' : '') }, [
                el('div', { 'class': 'cl-vote' }, [up, score, down]),
                el('div', {}, [
                    el('div', { 'class': 'who' }, [
                        link('?by=' + c.author.id, c.author.name),
                        c.owner ? el('span', { 'class': 'cl-tag', text: 'creator' }) : null,
                        c.pin ? el('span', { 'class': 'cl-tag', text: 'pinned' }) : null,
                        el('span', { text: ago(c.at) + (c.edited ? ' (edited)' : '') })
                    ]),
                    txt, acts
                ])
            ]);
        }
        load();
    }

    // ---- which page ----
    function route() {
        if (leave) { leave(); leave = null; }
        onWho = null;
        var q = new URLSearchParams(location.search);
        document.title = 'Code Lab';
        if (q.get('p')) {
            page.classList.add('is-wide');
            root.innerHTML = '<p class="cl-wait">Loading the program…</p>';
            var id = q.get('p');
            S.call('/lab/program?id=' + encodeURIComponent(id), undefined, 30000).then(function (j) {
                if (new URLSearchParams(location.search).get('p') === id) bench(j.program);
            }, function (e) {
                page.classList.remove('is-wide');
                root.innerHTML = '';
                root.appendChild(el('h1', { 'class': 'cl-h1', text: 'Not here' }));
                root.appendChild(el('p', { 'class': 'cl-lede', text: errText(e) }));
                root.appendChild(link('', '← Code Lab'));
            });
        } else if (q.get('new') && FMT[q.get('new')]) bench(null, q.get('new'));
        else if (q.get('by')) creator(q.get('by'));
        else browse(q);
    }
    window.addEventListener('popstate', function () { route(); });
    var started = false;
    function begin() {
        S.call('/lab/config').then(function (j) { config = j; MAX = j.max || MAX; }, function () {}).then(function () {
            if (!started) { started = true; route(); }
        });
    }
    if (!S) { root.textContent = 'The scores server’s script didn’t load.'; return; }
    begin();
    // signing in or out: who "me" is changes (the program's buttons with it)
    var who = S.player ? S.player.name : null;
    S.on(function (pl) {
        var now = pl ? pl.name : null;
        if (now === who) return;
        who = now;
        S.call('/lab/config').then(function (j) {
            config = j;
            if (onWho) onWho();
            else if (!new URLSearchParams(location.search).get('p')) route();
        }, function () {});
    });
})();
