/* ==========================================================================
   FUNNY PHYSICS 3D: the page around the Unity build (see index.html)
   ========================================================================== */
(function () {
    'use strict';

    var BUILD = 'Build/FPH3DFullGame';
    var canvas = document.getElementById('unity-canvas');
    var loadEl = document.getElementById('fph-load');
    var fill = document.getElementById('fph-fill');
    var pct = document.getElementById('fph-pct');
    var errEl = document.getElementById('fph-err');
    var IS_TOUCH = window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : ('ontouchstart' in window);
    var unity = null;

    // ---------------------------------------------------------------- sound unlock
    // Browsers keep every AudioContext silent until the player presses something on the page.
    // The game makes its context while it loads, long before that, and (under our touch layer)
    // its own unlock doesn't always see the press. So: remember every AudioContext made on this
    // page (the game's and ours) and resume them all on the first real click, tap or key, and
    // on every press after, in case the browser suspends them again.
    var ctxs = [];
    (function () {
        var Orig = window.AudioContext || window.webkitAudioContext;
        if (!Orig) return;
        function Wrapped(a, b) {
            var c = (this instanceof Wrapped) ? Reflect.construct(Orig, arguments, Wrapped) : new Orig(a, b);
            ctxs.push(c);
            return c;
        }
        Wrapped.prototype = Orig.prototype;
        Object.setPrototypeOf(Wrapped, Orig);
        window.AudioContext = Wrapped;
        if (window.webkitAudioContext) window.webkitAudioContext = Wrapped;
    })();
    window.FPH_audio = ctxs;   // (to check it from the console)
    function unlockSound() {
        var list = ctxs.slice();
        try { var w = unity && unity.Module && unity.Module.WEBAudio; if (w && w.audioContext && list.indexOf(w.audioContext) < 0) list.push(w.audioContext); } catch (e) { /* fine */ }
        for (var i = 0; i < list.length; i++) {
            var c = list[i];
            if (c && c.state !== 'running' && c.state !== 'closed') { try { var p = c.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) { /* fine */ } }
        }
    }
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'keydown', 'keyup'].forEach(function (t) {
        document.addEventListener(t, function (e) { if (e.isTrusted) unlockSound(); }, true);
    });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) unlockSound(); });

    // [2026-12-20] The game captures the mouse; when the browser says no (the page isn't the
    // one in front, or Escape was just pressed) Unity showed an "error occurred" popup.
    var lock = Element.prototype.requestPointerLock;
    if (lock) Element.prototype.requestPointerLock = function () {
        try { var p = lock.apply(this, arguments); if (p && p.catch) p.catch(function () {}); return p; } catch (e) { /* not now */ }
    };

    // ---------------------------------------------------------------- what the game tells us
    // The DK Web Bridge (in the Unity project) calls FPH.event(name, value). Builds without it
    // never call it: the game still plays, just without sounds and the leaderboard.
    var state = { bridge: false, scene: '', playing: false, paused: false, sfxVol: 1, timerOn: false };
    var listeners = [];
    var FPH = window.FPH = {
        state: state,
        on: function (fn) { listeners.push(fn); },
        event: function (name, value) {
            if (!state.bridge) { state.bridge = true; document.body.classList.add('bridge'); fitDpr(); showTurn(); }
            var v = value;
            if (typeof v === 'string' && /^[\[{]/.test(v)) { try { v = JSON.parse(v); } catch (e) { /* keep the text */ } }
            if (name === 'scene') state.scene = v;
            if (name === 'state') { state.playing = !!(v && v.playing); state.paused = !!(v && v.paused); state.timerOn = !!(v && v.timer); document.body.classList.toggle('playing', state.playing && !state.paused); }
            if (name === 'sfxvol') state.sfxVol = Math.max(0, Math.min(1, +v || 0));
            for (var i = 0; i < listeners.length; i++) { try { listeners[i](name, v); } catch (e) { /* never break the game */ } }
            if (window.FPH_DEBUG) console.log('[FPH]', name, v);
        },
        // the page talking back to the game (the bridge's GameObject is called DKWebBridge)
        send: function (method, arg) {
            if (!unity || !state.bridge) return;
            try { unity.SendMessage('DKWebBridge', method, arg === undefined ? '' : String(arg)); } catch (e) { /* not there */ }
        }
    };
    window.FPH_DEBUG = /[?&]debug\b/.test(location.search);

    // ---------------------------------------------------------------- loading the build
    function showError(msg) {
        errEl.style.display = 'inline'; errEl.textContent = msg;
        document.getElementById('fph-first').textContent = '';
    }
    var config = {
        dataUrl: BUILD + '.data.unityweb',
        frameworkUrl: BUILD + '.framework.js.unityweb',
        codeUrl: BUILD + '.wasm.unityweb',
        streamingAssetsUrl: 'StreamingAssets',
        companyName: 'Digits & Kineto',
        productName: 'Funny Physics 3D',
        productVersion: '1.0',
        showBanner: function (msg, type) { if (type === 'error') showError(msg); else console.warn('[Unity]', msg); }
    };
    // The picture's sharpness. Phones: a lighter picture so it runs smoothly (the game draws
    // in 3D every frame). A build without the bridge laid out its timer and menus for a
    // 2560x1440 screen at a fixed size, so a smaller screen cut them off: it's drawn at
    // least 2560x1440 and scaled to the window. (The bridge fits them to any screen itself.)
    var NORMAL_DPR = IS_TOUCH ? Math.min(window.devicePixelRatio || 1, 1.5) : Math.min(window.devicePixelRatio || 1, 2);
    // (a phone held upright would need a 2560 x 5500 picture for that: more than its graphics
    // chip can draw, so the picture's size is capped at about 4.8 million pixels)
    var MAX_PIXELS = 4.8e6;
    // A build without the bridge has menus and a timer laid out for a wide screen, which a phone
    // held upright cuts off: ask for the phone to be turned sideways (cheap picture meanwhile).
    function turnNeeded() { return IS_TOUCH && !state.bridge && window.innerHeight > window.innerWidth * 1.05; }
    var turnEl = document.createElement('div');
    turnEl.id = 'fph-turn';
    turnEl.innerHTML = '<svg viewBox="0 0 64 64" width="72" height="72" fill="none" stroke="#76ff5c" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><rect x="20" y="8" width="24" height="42" rx="4"/><path d="M26 56h12"/><path d="M50 22c6 3 8 9 5 15M55 37l-1-6M55 37l6-2" /></svg><b>Turn your phone sideways</b><span>Funny Physics 3D plays in landscape.</span>';
    turnEl.style.cssText = 'position:fixed;inset:0;z-index:55;display:none;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center;background:rgba(6,7,13,.94);color:#f4f6fb;font:15px/1.4 "Plus Jakarta Sans",system-ui,sans-serif;pointer-events:auto';
    document.body.appendChild(turnEl);
    function showTurn() { turnEl.style.display = turnNeeded() ? 'flex' : 'none'; }
    function fitDpr() {
        var d = state.bridge ? NORMAL_DPR : Math.max(NORMAL_DPR, 2560 / Math.max(1, window.innerWidth), 1440 / Math.max(1, window.innerHeight));
        if (IS_TOUCH) d = turnNeeded() ? NORMAL_DPR : Math.max(NORMAL_DPR, Math.min(d, Math.sqrt(MAX_PIXELS / Math.max(1, window.innerWidth * window.innerHeight))));
        config.devicePixelRatio = d;
        if (unity && unity.Module) unity.Module.devicePixelRatio = d;
    }
    fitDpr(); showTurn();
    window.addEventListener('resize', function () { fitDpr(); showTurn(); });
    window.addEventListener('orientationchange', function () { setTimeout(function () { fitDpr(); showTurn(); }, 250); });
    var s = document.createElement('script');
    s.src = BUILD + '.loader.js';
    s.onerror = function () { showError('The game couldn’t load. Check your internet and reload the page.'); };
    s.onload = function () {
        window.createUnityInstance(canvas, config, function (p) {
            var n = Math.round(p * 100);
            fill.style.width = n + '%'; pct.textContent = n + '%';
        }).then(function (inst) {
            unity = window.unityInstance = inst;
            fitDpr();
            setTimeout(toTitle, 300);
        }).catch(function (e) {
            showError('The game couldn’t start on this device: ' + (e && e.message || e) + '. Try another browser (Chrome, Edge, Safari or Firefox).');
        });
    };
    document.body.appendChild(s);

    // The build starts in the level (it's first in the build's list of scenes), so the page
    // takes it to the title screen the way the game's own pause menu does: Pause, then the
    // pause menu's Back button (a SceneLoader that loads "MainMenu"). Behind the loading
    // screen, so the level never shows. (A build with the bridge does this itself.)
    function toTitle() {
        if (state.bridge || state.scene) return loaded();
        try { unity.SendMessage('Canvas', 'PauseGame'); } catch (e) { /* not there */ }
        setTimeout(function () {
            try { unity.SendMessage('BackButton', 'LoadScene'); } catch (e) { /* not there */ }
            setTimeout(loaded, 800);
        }, 150);
    }
    function loaded() {
        document.body.classList.add('game-on');
        loadEl.classList.add('done');
        setTimeout(function () { loadEl.style.display = 'none'; }, 600);
        canvas.focus();
    }

    // keys go to the game: keep the canvas focused after any tap or click on the page
    document.addEventListener('pointerdown', function (e) {
        if (window.DKScores && DKScores.boxOpen && DKScores.boxOpen()) return;
        if (!e.target.closest || !e.target.closest('a, button, input, .dkn-back, #fph-toast')) canvas.focus();
    });

    // ---------------------------------------------------------------- keys and mouse for the game
    // The game reads WASD and Space from the keyboard and turns the camera with the mouse.
    // Phone controls are passed to it as those same keys and mouse movements.
    var KEYS = {
        w: { key: 'w', code: 'KeyW', keyCode: 87 }, a: { key: 'a', code: 'KeyA', keyCode: 65 },
        s: { key: 's', code: 'KeyS', keyCode: 83 }, d: { key: 'd', code: 'KeyD', keyCode: 68 },
        space: { key: ' ', code: 'Space', keyCode: 32 },
        escape: { key: 'Escape', code: 'Escape', keyCode: 27 }
    };
    var down = {};
    function key(name, on) {
        if (!!down[name] === on) return;
        down[name] = on;
        var k = KEYS[name];
        var e = new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k.key, code: k.code, keyCode: k.keyCode, which: k.keyCode, bubbles: true, cancelable: true });
        // (older browsers ignore keyCode in the constructor)
        if (e.keyCode !== k.keyCode) {
            try { Object.defineProperty(e, 'keyCode', { get: function () { return k.keyCode; } }); Object.defineProperty(e, 'which', { get: function () { return k.keyCode; } }); } catch (x) { /* fine */ }
        }
        canvas.dispatchEvent(e);
    }
    FPH.key = key;
    var mouse = { x: 0, y: 0 };
    function mouseEvent(type, x, y, dx, dy, buttons) {
        canvas.dispatchEvent(new MouseEvent(type, {
            clientX: x, clientY: y, screenX: x, screenY: y, movementX: dx || 0, movementY: dy || 0,
            button: 0, buttons: buttons || 0, bubbles: true, cancelable: true, view: window
        }));
    }
    FPH.mouse = mouseEvent;

    // ---------------------------------------------------------------- sound effects
    // Generic Platformer's sounds (assets/game-audio.js) when the game says what happened.
    // (The music is the game's own.) The game's Sound Effects slider sets their volume.
    var audio = window.DKAudio ? window.DKAudio.init('fph') : null;
    function sfx(name, vol) { if (audio && state.sfxVol > 0) audio.sfx(name, (vol === undefined ? 1 : vol) * state.sfxVol); }
    FPH.on(function (name, v) {
        if (name === 'jump') sfx('jump');
        else if (name === 'hit') sfx('land', 0.3 + 0.7 * (+v || 0));
        else if (name === 'bounce') sfx('boing');
        else if (name === 'respawn') sfx('fall');
        else if (name === 'click') sfx('click');
        else if (name === 'finish') sfx('win');
    });

    // ---------------------------------------------------------------- the leaderboard
    // The scores server times each run itself, from the game's timer starting to the portal,
    // and checks where the cube was each second (assets/dk-scores.js). The board shows the
    // game's own timer when the two agree. A pause stops the server's clock only if it stops
    // the game's timer too, so the two stay the same.
    var SC = window.DKScores;
    var tm = null, run = false, srvPaused = false, lastPos = null;
    function ticket() {
        if (!SC) return null;
        if (!tm || tm.off) { tm = SC.timed('fph'); tm.start().catch(function () { /* plays on, not counted */ }); }
        return tm;
    }
    var pt = SC ? SC.playtime('fph', function () { return !!unity && (!state.bridge || (state.playing && !state.paused)); }) : null;
    function xyz(v) { return v && isFinite(v.x) ? [+v.x, +v.y, +v.z] : null; }
    FPH.on(function (name, v) {
        if (!SC) return;
        if (name === 'scene') { ticket(); if (v !== 'SampleScene') run = false; }
        else if (name === 'info') { lastPos = xyz(v && v.start) || lastPos; }
        else if (name === 'start') {
            hideToast();
            run = true; srvPaused = false;
            ticket().ev('go', null, { level: 1 }).catch(function () {});
        } else if (name === 'pos' && run) {
            lastPos = xyz(v) || lastPos;
            if (!srvPaused) tm.ev('cp', lastPos).catch(function () {});
        } else if (name === 'state' && run) {
            var stop = state.paused && !state.timerOn;
            if (stop !== srvPaused && lastPos) { srvPaused = stop; tm.ev(stop ? 'pause' : 'resume', lastPos).catch(function () {}); }
        } else if (name === 'respawn') {
            if (pt) pt.count('deaths');
            if (run) { lastPos = xyz(v) || lastPos; tm.ev('spawn').catch(function () {}); }
        } else if (name === 'finish' && run) {
            run = false;
            var at = xyz(v) || lastPos;
            tm.ev('goal', at, { level: 1, gameMs: Math.round(+(v && v.ms) || 0) }).then(result, function (e) {
                toast(e && e.off ? 'This run wasn’t counted (no connection to the leaderboard).' : 'Couldn’t reach the leaderboard.');
            });
        }
    });
    function result(j) {
        if (!j || j.denied) { toast('This run wasn’t counted' + (j && j.why ? ' (' + j.why + ')' : '') + '.'); return; }
        var t = SC.time(j.ms);
        if (j.counted) toast(j.recorded ? '<b>' + t + '</b> · New best on the leaderboard!' : '<b>' + t + '</b> · Your best: ' + SC.time(j.best));
        else toast('<b>' + t + '</b> · Log in to put it on the leaderboard', 'Log in', function () {
            SC.openNameBox({ color: '#76ff5c', onDone: function () {
                tm.claim().then(function () { toast('<b>' + t + '</b> · On the leaderboard!'); }, function () { toast('Couldn’t put it on the leaderboard.'); });
            } });
        });
    }
    // the message at the bottom after a run
    var toastEl = document.createElement('div');
    toastEl.id = 'fph-toast';
    document.body.appendChild(toastEl);
    var toastTimer = 0;
    function toast(html, btn, onBtn) {
        toastEl.innerHTML = '<span>' + html + '</span>' + (btn ? '<button type="button">' + btn + '</button>' : '');
        if (btn) toastEl.querySelector('button').onclick = function () { onBtn(); };
        toastEl.classList.add('on');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(hideToast, btn ? 20000 : 8000);
    }
    function hideToast() { toastEl.classList.remove('on'); }
    // while the account box is open, typing goes to it, not the game
    ['keydown', 'keyup', 'keypress'].forEach(function (t) {
        document.addEventListener(t, function (e) {
            if (SC && SC.boxOpen && SC.boxOpen() && e.target !== canvas) e.stopImmediatePropagation();
        });
    });

    // the phone pause button: Escape for the game (it pauses and resumes with Escape)
    var pauseBtn = document.getElementById('fph-pause');
    if (pauseBtn) {
        var pressPause = function (e) {
            e.preventDefault();
            key('escape', true);
            setTimeout(function () { key('escape', false); }, 80);
        };
        pauseBtn.addEventListener('touchstart', pressPause, { passive: false });
        pauseBtn.addEventListener('click', pressPause);   // (a touch's click never comes: its touchstart was taken)
    }

    // ---------------------------------------------------------------- phone controls
    // The shared joystick (bottom left) and jump button (bottom right) from the other 3D
    // games (assets/touch-controls.js). A touch anywhere else drags to look around, and a
    // quick tap there is a click (the game's menus and buttons).
    if (IS_TOUCH && window.DKTouch) {
        // touches must reach the page's controls, never the game directly (or a joystick
        // drag would also spin the camera): a clear layer over the game catches them
        var shield = document.createElement('div');
        shield.id = 'fph-shield';
        shield.style.cssText = 'position:fixed;inset:0;z-index:30;touch-action:none;-webkit-tap-highlight-color:transparent';
        document.body.appendChild(shield);
        var DEAD = 0.35;
        (function tick() {
            var m = window.DKTouch.move;
            key('d', m.x > DEAD); key('a', m.x < -DEAD);
            key('s', m.y > DEAD); key('w', m.y < -DEAD);
            requestAnimationFrame(tick);
        })();
        // Every touch that isn't on the joystick or the jump button is the mouse for the game:
        // pressed where the finger goes down, dragged with it, let go where it lifts. So a tap
        // is a click (the pause button, every menu button), a drag moves a slider, and a drag
        // over the level turns the camera.
        function controlsOn() { var r = document.getElementById('dk-touch'); return !!(r && r.classList.contains('on')); }
        function onControl(x, y) {
            if (!controlsOn()) return false;
            var j = document.getElementById('dk-joy'), b = document.getElementById('dk-jump');
            if (j) { var r = j.getBoundingClientRect(), g = r.width / 2 * 2.1, dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2); if (dx * dx + dy * dy <= g * g) return true; }
            if (b) { var q = b.getBoundingClientRect(), h = q.width / 2 * 1.35, ex = x - (q.left + q.width / 2), ey = y - (q.top + q.height / 2); if (ex * ex + ey * ey <= h * h) return true; }
            return false;
        }
        var finger = null;   // the touch that is the mouse
        window.DKTouch.init({
            // controls show once the game is loaded; with the bridge, only while playing
            active: function () { return !!unity && (!state.bridge || (state.playing && !state.paused)); },
            ignore: function (el) { return !!(el && el.closest && el.closest('a, button, .dkn-back')); },
            onJump: function (isDown) { key('space', isDown); }
        });
        shield.addEventListener('touchstart', function (e) {
            e.preventDefault();
            if (finger) return;
            for (var i = 0; i < e.changedTouches.length; i++) {
                var t = e.changedTouches[i];
                if (onControl(t.clientX, t.clientY)) continue;
                finger = t.identifier;
                mouse.x = t.clientX; mouse.y = t.clientY;
                mouseEvent('mousemove', t.clientX, t.clientY, 0, 0, 0);
                mouseEvent('mousedown', t.clientX, t.clientY, 0, 0, 1);
                return;
            }
        }, { passive: false });
        shield.addEventListener('touchmove', function (e) {
            e.preventDefault();
            for (var i = 0; i < e.changedTouches.length; i++) {
                var t = e.changedTouches[i];
                if (t.identifier !== finger) continue;
                var dx = t.clientX - mouse.x, dy = t.clientY - mouse.y;
                mouse.x = t.clientX; mouse.y = t.clientY;
                // (the camera turns a little faster than the finger, like the other 3D games)
                mouseEvent('mousemove', t.clientX, t.clientY, Math.round(dx * 1.6), Math.round(dy * 1.6), 1);
            }
        }, { passive: false });
        function lift(e) {
            for (var i = 0; i < e.changedTouches.length; i++) {
                var t = e.changedTouches[i];
                if (t.identifier !== finger) continue;
                finger = null;
                mouseEvent('mouseup', t.clientX, t.clientY, 0, 0, 0);
                canvas.dispatchEvent(new MouseEvent('click', { clientX: t.clientX, clientY: t.clientY, bubbles: true }));
            }
        }
        shield.addEventListener('touchend', lift);
        shield.addEventListener('touchcancel', lift);
    }
})();
