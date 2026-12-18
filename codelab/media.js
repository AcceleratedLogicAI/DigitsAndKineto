// [2026-12-17] DK CODE LAB'S PICTURES AND SOUNDS, for getImage("...") and getSound("...") in
// ProcessingJS programs. All our own and all tiny: every picture is drawn here with a canvas,
// every sound is made here with Web Audio, so nothing is downloaded (the program runner can't
// download anything anyway). Used in two places:
//   - the program runner (runner.html): codelab.js and full.html put this file into the frame's
//     page as an inline script, as the frame can't load scripts from this site;
//   - the editor's picker (codelab.js), which draws the same pictures and plays the same sounds.
// Khan Academy's names (getImage("cute/GrassBlock"), getSound("rpg/coin-jingle")) give one of
// ours that's close, so programs from there still run.
// To add one: a line in IMAGES (name, width, height, what it is, how to draw it) or SOUNDS.
(function () {
    'use strict';
    var TAU = Math.PI * 2;
    function circle(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = fill; g.fill(); }
    function poly(g, pts, fill) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fillStyle = fill; g.fill(); }
    function rrect(g, x, y, w, h, r, fill) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fillStyle = fill; g.fill(); }
    function starPts(cx, cy, r1, r2, n) { var p = []; for (var i = 0; i < n * 2; i++) { var r = i % 2 ? r2 : r1, a = -Math.PI / 2 + i * Math.PI / n; p.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } return p; }
    function eyes(g, x1, x2, y, r) { circle(g, x1, y, r, '#fff'); circle(g, x2, y, r, '#fff'); circle(g, x1 + r * 0.25, y + r * 0.1, r * 0.5, '#222'); circle(g, x2 + r * 0.25, y + r * 0.1, r * 0.5, '#222'); }
    function smile(g, x, y, r, sad) { g.beginPath(); if (sad) g.arc(x, y + r, r, Math.PI * 1.15, Math.PI * 1.85); else g.arc(x, y - r * 0.4, r, Math.PI * 0.15, Math.PI * 0.85); g.lineWidth = Math.max(3, r * 0.18); g.lineCap = 'round'; g.strokeStyle = '#222'; g.stroke(); }
    // a block like a game's tile: a top face and a front, 101 x 171 (Khan Academy's "cute" size)
    function block(g, top, side, dark) {
        rrect(g, 0, 50, 101, 121, 8, side);
        g.fillStyle = dark; g.fillRect(0, 140, 101, 31);
        rrect(g, 0, 50, 101, 60, 8, top);
    }

    var IMAGES = [
        // shapes and things to collect
        ['items/star', 200, 200, 'A yellow star', function (g) { poly(g, starPts(100, 106, 94, 40, 5), '#f7c531'); poly(g, starPts(100, 106, 60, 26, 5), '#ffe066'); }],
        ['items/heart', 200, 200, 'A red heart', function (g) { g.beginPath(); g.moveTo(100, 180); g.bezierCurveTo(-40, 90, 40, -10, 100, 55); g.bezierCurveTo(160, -10, 240, 90, 100, 180); g.fillStyle = '#e8384f'; g.fill(); circle(g, 62, 62, 14, 'rgba(255,255,255,.5)'); }],
        ['items/coin', 200, 200, 'A gold coin', function (g) { circle(g, 100, 100, 92, '#c98f12'); circle(g, 100, 100, 78, '#f2b829'); g.fillStyle = '#c98f12'; g.font = 'bold 90px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 100, 106); }],
        ['items/gem', 200, 200, 'A blue gem', function (g) { poly(g, [40, 60, 160, 60, 190, 95, 100, 190, 10, 95], '#2a7de1'); poly(g, [40, 60, 160, 60, 140, 95, 60, 95], '#7fc0ff'); poly(g, [60, 95, 140, 95, 100, 190], '#4d9cf0'); }],
        ['items/key', 200, 200, 'A golden key', function (g) { circle(g, 60, 100, 42, '#e0a91c'); circle(g, 60, 100, 18, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-out'; circle(g, 60, 100, 18, '#000'); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#e0a91c'; g.fillRect(95, 90, 95, 20); g.fillRect(150, 110, 14, 26); g.fillRect(172, 110, 14, 36); }],
        ['items/chest', 200, 200, 'A treasure chest', function (g) { rrect(g, 20, 70, 160, 110, 10, '#8a5a2b'); rrect(g, 20, 40, 160, 50, 20, '#a86d35'); g.fillStyle = '#e0a91c'; g.fillRect(20, 86, 160, 10); g.fillRect(88, 80, 24, 34); }],
        ['shapes/question', 200, 200, 'A question block (shown for a picture Code Lab doesn’t have)', function (g) { rrect(g, 10, 10, 180, 180, 18, '#f2b829'); rrect(g, 22, 22, 156, 156, 12, '#ffd34d'); g.fillStyle = '#9a6b00'; g.font = 'bold 120px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 100, 108); }],
        // people (Khan Academy's "avatars")
        ['people/happy', 200, 200, 'A happy face', function (g) { circle(g, 100, 100, 92, '#ffcf5c'); eyes(g, 70, 130, 82, 14); smile(g, 100, 118, 40); }],
        ['people/sad', 200, 200, 'A sad face', function (g) { circle(g, 100, 100, 92, '#8fc7ff'); eyes(g, 70, 130, 82, 14); smile(g, 100, 128, 40, true); }],
        ['people/robot', 200, 200, 'A robot head', function (g) { g.fillStyle = '#888'; g.fillRect(96, 4, 8, 30); circle(g, 100, 8, 10, '#e8384f'); rrect(g, 25, 34, 150, 140, 22, '#b9c3cf'); rrect(g, 45, 64, 110, 50, 12, '#2b3440'); circle(g, 75, 89, 12, '#5ef0ff'); circle(g, 125, 89, 12, '#5ef0ff'); g.fillStyle = '#2b3440'; for (var i = 0; i < 5; i++) g.fillRect(55 + i * 20, 134, 12, 18); }],
        // animals and creatures
        ['animals/cat', 200, 200, 'A cat', function (g) { poly(g, [30, 70, 45, 10, 85, 50], '#f39c3d'); poly(g, [170, 70, 155, 10, 115, 50], '#f39c3d'); circle(g, 100, 110, 80, '#f39c3d'); eyes(g, 72, 128, 98, 13); poly(g, [92, 124, 108, 124, 100, 134], '#e8687a'); g.strokeStyle = '#7a4a14'; g.lineWidth = 3; [[40, 128, 80, 132], [40, 145, 80, 140], [160, 128, 120, 132], [160, 145, 120, 140]].forEach(function (l) { g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(l[2], l[3]); g.stroke(); }); }],
        ['animals/fish', 200, 120, 'A fish', function (g) { poly(g, [150, 60, 198, 15, 198, 105], '#ff8a3d'); g.beginPath(); g.ellipse(85, 60, 80, 50, 0, 0, TAU); g.fillStyle = '#ff9f43'; g.fill(); circle(g, 45, 50, 12, '#fff'); circle(g, 42, 50, 6, '#222'); }],
        ['animals/bird', 200, 200, 'A bird', function (g) { circle(g, 100, 110, 75, '#3aa0e8'); circle(g, 100, 135, 45, '#bfe4ff'); eyes(g, 78, 122, 88, 12); poly(g, [88, 112, 112, 112, 100, 132], '#f7a531'); poly(g, [70, 40, 95, 45, 80, 20], '#3aa0e8'); }],
        ['animals/blob', 200, 200, 'A friendly green creature', function (g) { g.beginPath(); g.moveTo(20, 190); g.bezierCurveTo(0, 60, 60, 10, 100, 10); g.bezierCurveTo(140, 10, 200, 60, 180, 190); g.closePath(); g.fillStyle = '#4cc26a'; g.fill(); eyes(g, 72, 128, 80, 18); smile(g, 100, 120, 30); }],
        ['animals/bug', 200, 200, 'A ladybug', function (g) { circle(g, 100, 45, 30, '#222'); circle(g, 100, 115, 75, '#e8384f'); g.fillStyle = '#222'; g.fillRect(97, 42, 6, 148); [[70, 95], [130, 95], [65, 145], [135, 145]].forEach(function (d) { circle(g, d[0], d[1], 14, '#222'); }); }],
        // nature
        ['nature/tree', 200, 260, 'A tree', function (g) { rrect(g, 85, 150, 30, 110, 6, '#8a5a2b'); circle(g, 100, 95, 70, '#2f9e4f'); circle(g, 55, 125, 45, '#2f9e4f'); circle(g, 145, 125, 45, '#2f9e4f'); circle(g, 80, 70, 25, '#4cc26a'); }],
        ['nature/flower', 200, 200, 'A flower', function (g) { g.fillStyle = '#2f9e4f'; g.fillRect(96, 100, 8, 100); for (var i = 0; i < 6; i++) { var a = i * TAU / 6; circle(g, 100 + Math.cos(a) * 38, 80 + Math.sin(a) * 38, 28, '#ff7eb6'); } circle(g, 100, 80, 26, '#ffd34d'); }],
        ['nature/cloud', 240, 140, 'A cloud', function (g) { circle(g, 70, 85, 45, '#fff'); circle(g, 125, 65, 55, '#fff'); circle(g, 180, 90, 40, '#fff'); g.fillStyle = '#fff'; g.fillRect(70, 85, 110, 45); }],
        ['nature/sun', 200, 200, 'The sun', function (g) { g.strokeStyle = '#ffb627'; g.lineWidth = 10; g.lineCap = 'round'; for (var i = 0; i < 12; i++) { var a = i * TAU / 12; g.beginPath(); g.moveTo(100 + Math.cos(a) * 66, 100 + Math.sin(a) * 66); g.lineTo(100 + Math.cos(a) * 92, 100 + Math.sin(a) * 92); g.stroke(); } circle(g, 100, 100, 55, '#ffd34d'); }],
        ['nature/rock', 200, 140, 'A rock', function (g) { poly(g, [10, 130, 30, 60, 80, 20, 150, 30, 190, 80, 195, 130], '#8a8f98'); poly(g, [80, 20, 150, 30, 120, 60, 60, 55], '#a9aeb6'); }],
        // space
        ['space/planet', 200, 200, 'A planet with a ring', function (g) { circle(g, 100, 100, 60, '#9b6bff'); circle(g, 80, 80, 14, 'rgba(255,255,255,.25)'); g.beginPath(); g.ellipse(100, 105, 95, 22, -0.3, 0, TAU); g.lineWidth = 9; g.strokeStyle = '#ffd34d'; g.stroke(); }],
        ['space/moon', 200, 200, 'The moon', function (g) { circle(g, 100, 100, 85, '#d9dce3'); circle(g, 70, 75, 16, '#b9bdc7'); circle(g, 125, 120, 22, '#b9bdc7'); circle(g, 80, 140, 10, '#b9bdc7'); }],
        ['space/rocket', 160, 240, 'A rocket', function (g) { poly(g, [80, 0, 125, 60, 125, 170, 35, 170, 35, 60], '#e8ecf2'); poly(g, [35, 120, 0, 190, 35, 170], '#e8384f'); poly(g, [125, 120, 160, 190, 125, 170], '#e8384f'); circle(g, 80, 90, 20, '#3aa0e8'); poly(g, [50, 170, 110, 170, 80, 238], '#ffb627'); }],
        ['space/ufo', 220, 140, 'A flying saucer', function (g) { circle(g, 110, 60, 40, 'rgba(120,220,255,.8)'); g.beginPath(); g.ellipse(110, 85, 105, 32, 0, 0, TAU); g.fillStyle = '#9aa3b2'; g.fill(); [50, 90, 130, 170].forEach(function (x) { circle(g, x, 90, 7, '#ffd34d'); }); }],
        // tiles, 101 x 171
        ['tiles/grass', 101, 171, 'A grass block', function (g) { block(g, '#5cc04a', '#a2703f', '#8a5a2b'); }],
        ['tiles/stone', 101, 171, 'A stone block', function (g) { block(g, '#b0b5bd', '#8a8f98', '#71767f'); }],
        ['tiles/water', 101, 171, 'A water block', function (g) { block(g, '#5ab8f0', '#2a7de1', '#2165b8'); }],
        ['tiles/dirt', 101, 171, 'A dirt block', function (g) { block(g, '#b68250', '#a2703f', '#8a5a2b'); }],
        ['tiles/brick', 101, 171, 'A brick block', function (g) { block(g, '#d0674a', '#b5523a', '#9a4230'); g.fillStyle = 'rgba(255,255,255,.35)'; for (var y = 0; y < 3; y++) g.fillRect(0, 75 + y * 20, 101, 2); }],
        // whole scenes (backgrounds), 400 x 400
        ['scenes/hills', 400, 400, 'Green hills under a blue sky', function (g) { var s = g.createLinearGradient(0, 0, 0, 400); s.addColorStop(0, '#8fd3ff'); s.addColorStop(1, '#dff3ff'); g.fillStyle = s; g.fillRect(0, 0, 400, 400); circle(g, 320, 80, 40, '#ffd34d'); circle(g, 80, 420, 200, '#4cc26a'); circle(g, 330, 440, 210, '#2f9e4f'); }],
        ['scenes/night', 400, 400, 'A night sky with stars', function (g) { g.fillStyle = '#0d1440'; g.fillRect(0, 0, 400, 400); var seed = 7; function r() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; } for (var i = 0; i < 80; i++) circle(g, r() * 400, r() * 400, r() * 2 + 0.5, '#fff'); circle(g, 300, 90, 40, '#f4f1d0'); circle(g, 285, 80, 36, '#0d1440'); }],
        ['scenes/sea', 400, 400, 'The sea under the sky', function (g) { g.fillStyle = '#9fdcff'; g.fillRect(0, 0, 400, 220); g.fillStyle = '#2a7de1'; g.fillRect(0, 220, 400, 180); g.fillStyle = '#5ab8f0'; for (var i = 0; i < 6; i++) g.fillRect(20 + i * 70, 260 + (i % 2) * 40, 40, 5); }],
        ['scenes/space', 400, 400, 'Outer space', function (g) { g.fillStyle = '#05060f'; g.fillRect(0, 0, 400, 400); var seed = 3; function r() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; } for (var i = 0; i < 120; i++) circle(g, r() * 400, r() * 400, r() * 1.8 + 0.4, '#fff'); circle(g, 90, 300, 50, '#9b6bff'); }],
        // food
        ['food/apple', 200, 200, 'An apple', function (g) { circle(g, 75, 115, 60, '#e8384f'); circle(g, 125, 115, 60, '#e8384f'); g.fillStyle = '#6b4220'; g.fillRect(96, 30, 8, 35); g.beginPath(); g.ellipse(125, 45, 25, 12, -0.5, 0, TAU); g.fillStyle = '#4cc26a'; g.fill(); }],
        ['food/cookie', 200, 200, 'A cookie', function (g) { circle(g, 100, 100, 88, '#d39a5a'); [[70, 70], [130, 80], [90, 130], [140, 135], [60, 120]].forEach(function (d) { circle(g, d[0], d[1], 10, '#5a3416'); }); }]
    ];
    var IMG = {};
    IMAGES.forEach(function (x) { IMG[x[0]] = { name: x[0], w: x[1], h: x[2], about: x[3], draw: x[4] }; });

    // a Khan Academy name, or any other, to one of ours: a word in it first, then its folder
    var WORDS = [['grass', 'tiles/grass'], ['stone', 'tiles/stone'], ['rock', 'tiles/stone'], ['water', 'tiles/water'], ['dirt', 'tiles/dirt'], ['brick', 'tiles/brick'], ['wall', 'tiles/brick'], ['wood', 'tiles/dirt'], ['plain', 'tiles/grass'],
        ['star', 'items/star'], ['heart', 'items/heart'], ['coin', 'items/coin'], ['gem', 'items/gem'], ['key', 'items/key'], ['chest', 'items/chest'],
        ['tree', 'nature/tree'], ['flower', 'nature/flower'], ['cloud', 'nature/cloud'], ['sun', 'nature/sun'], ['moon', 'space/moon'], ['planet', 'space/planet'], ['rocket', 'space/rocket'], ['ship', 'space/rocket'], ['ufo', 'space/ufo'],
        ['cat', 'animals/cat'], ['fish', 'animals/fish'], ['bird', 'animals/bird'], ['bug', 'animals/bug'], ['beetle', 'animals/bug'], ['robot', 'people/robot'], ['sad', 'people/sad'], ['character', 'people/happy'],
        ['night', 'scenes/night'], ['space', 'scenes/space'], ['sea', 'scenes/sea'], ['ocean', 'scenes/sea'], ['beach', 'scenes/sea'], ['apple', 'food/apple'], ['cookie', 'food/cookie']];
    var FOLDERS = { avatars: 'people/happy', creatures: 'animals/blob', cute: 'tiles/grass', space: 'space/planet', landscapes: 'scenes/hills', animals: 'animals/cat', seasonal: 'nature/tree', food: 'food/apple', pixar: 'people/happy', insidethebox: 'people/happy', scratchpads: 'shapes/question' };
    function imageName(name) {
        name = String(name || '');
        if (IMG[name]) return name;
        var low = name.toLowerCase(), last = low.split('/').pop();
        for (var i = 0; i < WORDS.length; i++) if (last.indexOf(WORDS[i][0]) >= 0) return WORDS[i][1];
        var folder = low.split('/')[0];
        return FOLDERS[folder] || 'shapes/question';
    }
    // a picture as a canvas
    function canvas(name) {
        var d = IMG[imageName(name)];
        var c = document.createElement('canvas');
        c.width = d.w; c.height = d.h;
        try { d.draw(c.getContext('2d')); } catch (e) {}
        return c;
    }

    // ---- sounds: each a little Web Audio recipe ----
    var AC = null;
    function ac() {
        var A = window.AudioContext || window.webkitAudioContext;
        if (!A) return null;
        if (!AC) try { AC = new A(); } catch (e) { return null; }
        if (AC.state === 'suspended') try { AC.resume(); } catch (e) {}
        return AC;
    }
    // a tone from f0 to f1 (Hz) over dur seconds
    function tone(a, out, at, type, f0, f1, dur, vol) {
        var o = a.createOscillator(), g = a.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f0, at);
        if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), at + dur);
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(vol, at + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        o.connect(g); g.connect(out);
        o.start(at); o.stop(at + dur + 0.02);
    }
    // noise through a low-pass filter (booms, hits)
    function noise(a, out, at, dur, vol, freq) {
        var n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
        for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        var s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
        s.buffer = b; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, at); f.frequency.exponentialRampToValueAtTime(60, at + dur);
        g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        s.connect(f); f.connect(g); g.connect(out);
        s.start(at); s.stop(at + dur);
    }
    function notes(a, out, at, list, type, len, vol) { list.forEach(function (f, i) { tone(a, out, at + i * len, type, f, f, len * 1.6, vol); }); }
    var SOUNDS = [
        ['retro/coin', 'A coin', function (a, o, t) { tone(a, o, t, 'square', 988, 988, 0.08, 0.15); tone(a, o, t + 0.08, 'square', 1319, 1319, 0.25, 0.15); }],
        ['retro/jump', 'A jump', function (a, o, t) { tone(a, o, t, 'square', 300, 900, 0.2, 0.15); }],
        ['retro/laser', 'A laser', function (a, o, t) { tone(a, o, t, 'sawtooth', 1600, 200, 0.22, 0.12); }],
        ['retro/hit', 'A hit', function (a, o, t) { noise(a, o, t, 0.15, 0.5, 2500); tone(a, o, t, 'square', 200, 80, 0.12, 0.12); }],
        ['retro/explosion', 'An explosion', function (a, o, t) { noise(a, o, t, 0.9, 0.7, 1200); }],
        ['retro/powerup', 'A power-up', function (a, o, t) { notes(a, o, t, [523, 659, 784, 1047, 1319], 'square', 0.07, 0.12); }],
        ['retro/click', 'A click', function (a, o, t) { tone(a, o, t, 'square', 1800, 1200, 0.04, 0.12); }],
        ['retro/blip', 'A blip', function (a, o, t) { tone(a, o, t, 'sine', 880, 880, 0.12, 0.2); }],
        ['retro/win', 'You win', function (a, o, t) { notes(a, o, t, [523, 659, 784, 1047, 784, 1047], 'triangle', 0.11, 0.2); }],
        ['retro/lose', 'You lose', function (a, o, t) { notes(a, o, t, [494, 466, 440, 415], 'triangle', 0.18, 0.2); tone(a, o, t + 0.72, 'triangle', 415, 300, 0.5, 0.18); }],
        ['retro/thrust', 'Engines', function (a, o, t) { noise(a, o, t, 0.5, 0.35, 600); }],
        ['music/note-c', 'A note: C', function (a, o, t) { tone(a, o, t, 'triangle', 523, 523, 0.6, 0.25); }],
        ['music/note-e', 'A note: E', function (a, o, t) { tone(a, o, t, 'triangle', 659, 659, 0.6, 0.25); }],
        ['music/note-g', 'A note: G', function (a, o, t) { tone(a, o, t, 'triangle', 784, 784, 0.6, 0.25); }],
        ['music/chord', 'A happy chord', function (a, o, t) { [523, 659, 784].forEach(function (f) { tone(a, o, t, 'triangle', f, f, 0.9, 0.12); }); }],
        ['music/drum', 'A drum', function (a, o, t) { tone(a, o, t, 'sine', 160, 50, 0.3, 0.6); }]
    ];
    var SND = {};
    SOUNDS.forEach(function (x) { SND[x[0]] = { name: x[0], about: x[1], play: x[2] }; });
    var SWORDS = [['coin', 'retro/coin'], ['jingle', 'retro/coin'], ['chime', 'retro/coin'], ['jump', 'retro/jump'], ['laser', 'retro/laser'], ['shoot', 'retro/laser'], ['zap', 'retro/laser'],
        ['boom', 'retro/explosion'], ['explo', 'retro/explosion'], ['rumble', 'retro/explosion'], ['thrust', 'retro/thrust'], ['hit', 'retro/hit'], ['whack', 'retro/hit'], ['splat', 'retro/hit'], ['punch', 'retro/hit'], ['hyah', 'retro/hit'],
        ['magic', 'retro/powerup'], ['power', 'retro/powerup'], ['spell', 'retro/powerup'], ['door', 'retro/click'], ['click', 'retro/click'], ['clink', 'retro/click'], ['step', 'retro/click'],
        ['lose', 'retro/lose'], ['death', 'retro/lose'], ['over', 'retro/lose'], ['win', 'retro/win'], ['victory', 'retro/win'], ['drum', 'music/drum'], ['chord', 'music/chord']];
    function soundName(name) {
        name = String(name || '');
        if (SND[name]) return name;
        var low = name.toLowerCase().split('/').pop();
        for (var i = 0; i < SWORDS.length; i++) if (low.indexOf(SWORDS[i][0]) >= 0) return SWORDS[i][1];
        return 'retro/blip';
    }
    var playing = 0;
    function play(name, volume) {
        var a = ac();
        if (!a || playing > 24) return; // (a program playing a sound every frame: not a pile-up)
        var out = a.createGain();
        out.gain.value = Math.max(0, Math.min(1, volume == null ? 1 : Number(volume) || 0));
        out.connect(a.destination);
        playing++;
        setTimeout(function () { playing--; try { out.disconnect(); } catch (e) {} }, 1500);
        try { SND[soundName(name)].play(a, out, a.currentTime + 0.01); } catch (e) {}
    }

    window.DKMedia = {
        images: IMAGES.map(function (x) { return { name: x[0], w: x[1], h: x[2], about: x[3] }; }),
        sounds: SOUNDS.map(function (x) { return { name: x[0], about: x[1] }; }),
        imageName: imageName,
        soundName: soundName,
        canvas: canvas,
        play: play
    };
})();
