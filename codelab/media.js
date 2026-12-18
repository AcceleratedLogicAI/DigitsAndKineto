// [2026-12-17] DK CODE LAB'S PICTURES AND SOUNDS, for getImage("...") and getSound("...") in
// ProcessingJS programs. All our own and all tiny: every picture is drawn here with a canvas,
// every sound is made here with Web Audio, so nothing is downloaded (the program runner can't
// download anything anyway). Used in two places:
//   - the program runner (runner.html): codelab.js and full.html put this file into the frame's
//     page as an inline script, as the frame can't load scripts from this site;
//   - the editor's picker (codelab.js), which draws the same pictures and plays the same sounds.
// Khan Academy's names (getImage("cute/GrassBlock"), getSound("rpg/coin-jingle")) give one of
// ours that's close, so programs from there still run.
// Every picture is drawn with the helpers at the top (shape, ink, circle...), so the outlines match: one
// colour, round caps and joins, rounded corners. The characters (characters/...) are the owner's, drawn from
// how the games draw them. To add one: a line in IMAGES (name, width, height, what it is, how to draw it)
// or SOUNDS; keep a folder's pictures together (the picker groups by folder).
(function () {
    'use strict';
    var TAU = Math.PI * 2, PI = Math.PI;
    // ---- one way of drawing, so every picture has the same kind of outline ----
    // OUT is the outline colour, LW its width on a 200-wide picture (tiles use a thinner one).
    // Lines have round caps and joins, corners are rounded with arcTo, and an outline is stroked
    // double-width then covered by the fill, so it sits outside the shape and never doubles up
    // where two parts of one shape overlap (shape() takes a list of parts for that).
    var OUT = '#1d1a2b', LW = 6;
    function pen(g, w, col) { g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; g.miterLimit = 2; g.strokeStyle = col || OUT; }
    // parts: each one adds a closed subpath
    function pc(x, y, r) { return function (g) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); g.closePath(); }; }
    function po(x, y, rx, ry, rot) { rot = rot || 0; return function (g) { g.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot)); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.closePath(); }; }
    function pp(pts, r) {
        return function (g) {
            var n = pts.length / 2, i, j;
            if (!r) { g.moveTo(pts[0], pts[1]); for (i = 1; i < n; i++) g.lineTo(pts[i * 2], pts[i * 2 + 1]); g.closePath(); return; }
            g.moveTo((pts[0] + pts[n * 2 - 2]) / 2, (pts[1] + pts[n * 2 - 1]) / 2);
            for (i = 0; i < n; i++) { j = (i + 1) % n; g.arcTo(pts[i * 2], pts[i * 2 + 1], pts[j * 2], pts[j * 2 + 1], r); }
            g.closePath();
        };
    }
    function pr(x, y, w, h, r) { return pp([x, y, x + w, y, x + w, y + h, x, y + h], r); }
    function pf(fn) { return function (g) { fn(g); g.closePath(); }; }   // a free path (curves) as a part
    // fill the parts as one shape with the outline around it; nl: true for no outline, or an outline width
    function shape(g, fill, parts, nl) {
        var w = nl === true ? 0 : (typeof nl === 'number' ? nl : LW);
        if (w) { pen(g, w * 2); parts.forEach(function (p) { g.beginPath(); p(g); g.stroke(); }); }
        g.fillStyle = fill;
        parts.forEach(function (p) { g.beginPath(); p(g); g.fill(); });
    }
    function circle(g, x, y, r, fill, nl) { shape(g, fill, [pc(x, y, r)], nl); }
    function oval(g, x, y, rx, ry, fill, rot, nl) { shape(g, fill, [po(x, y, rx, ry, rot)], nl); }
    function poly(g, pts, fill, nl, r) { shape(g, fill, [pp(pts, r)], nl); }
    function rrect(g, x, y, w, h, r, fill, nl) { shape(g, fill, [pr(x, y, w, h, r)], nl); }
    // a thick line (a limb, a stem): fn adds its path; the outline goes round it
    function ink(g, fn, col, w, nl) {
        g.beginPath(); fn(g);
        if (nl !== true) { pen(g, w + (typeof nl === 'number' ? nl : LW) * 2); g.stroke(); }
        pen(g, w, col); g.stroke();
    }
    function seg(pts) { return function (g) { g.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); }; }
    function starPts(cx, cy, r1, r2, n) { var p = []; for (var i = 0; i < n * 2; i++) { var r = i % 2 ? r2 : r1, a = -PI / 2 + i * PI / n; p.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } return p; }
    function hash(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
    // a pair of cartoon eyes: white, a pupil looking a little to one side, and a glint
    function eyes(g, x1, x2, y, r, look) {
        look = look == null ? 0.2 : look;
        [x1, x2].forEach(function (x) {
            circle(g, x, y, r, '#fff', Math.max(3, r * 0.28));
            circle(g, x + r * look, y + r * 0.08, r * 0.55, '#1d1a2b', true);
            circle(g, x + r * look - r * 0.16, y - r * 0.18, r * 0.17, '#fff', true);
        });
    }
    function smile(g, x, y, r, sad) {
        g.beginPath();
        if (sad) g.arc(x, y + r * 0.9, r, PI * 1.2, PI * 1.8); else g.arc(x, y - r * 0.9, r, PI * 0.2, PI * 0.8);
        pen(g, Math.max(4, r * 0.2), OUT); g.stroke();
    }
    function glint(g, x, y, rx, ry, rot) { oval(g, x, y, rx, ry, 'rgba(255,255,255,.55)', rot, true); }
    // a block like a game's tile: a top face and a front, 101 x 171 (Khan Academy's "cute" size)
    function block(g, top, side, dark) {
        shape(g, side, [pr(3, 52, 95, 115, 9)], 3);
        g.save(); g.beginPath(); pr(3, 52, 95, 115, 9)(g); g.clip(); g.fillStyle = dark; g.fillRect(0, 138, 101, 33); g.restore();
        shape(g, top, [pr(3, 52, 95, 62, 9)], 3);
    }

    var IMAGES = [
        // the characters of our games (their look comes from the games' own drawing)
        ['characters/dash', 200, 200, 'Dash, the red square from DASH Parkour', function (g) { dash(g, false); }],
        ['characters/dash-hurt', 200, 200, 'Dash, hurt', function (g) { dash(g, true); }],
        ['characters/echo', 200, 200, 'ECH0, the racer in blue with red eyes (DASH Parkour)', function (g) {
            [[0, 62, 0.10], [14, 84, 0.16], [26, 104, 0.22], [38, 120, 0.3]].forEach(function (b, i) { rrect(g, b[0], 40 + i * 6 + (120 - b[1]) / 2 + 20, 60 + i * 4, b[1] - 20 - i * 6 + 6, 12, 'rgba(160,100,255,' + b[2] + ')', true); });
            [[18, 52, 5], [34, 150, 4], [8, 120, 3], [48, 30, 3.5]].forEach(function (s) { circle(g, s[0] + 6, s[1], s[2], 'rgba(200,160,255,.7)', true); });
            rrect(g, 56, 38, 128, 128, 32, '#1f1fb5');
            glint(g, 88, 56, 22, 8, -0.5);
            circle(g, 100, 92, 22, '#fff', 4); circle(g, 158, 92, 22, '#fff', 4);
            circle(g, 105, 92, 12, '#e8101a', true); circle(g, 163, 92, 12, '#e8101a', true);
            circle(g, 101, 87, 3.5, '#fff', true); circle(g, 159, 87, 3.5, '#fff', true);
        }],
        ['characters/parkour-master', 240, 200, 'The Parkour Master, the pink diamond with a cape', function (g) { master(g); }],
        ['characters/larry', 200, 200, 'Larry, the stitched-up monster from Maze Man 2', function (g) { larry(g); }],
        ['characters/wumpus', 200, 200, 'The Wumpus, the orange monster you hunt', function (g) { wumpus(g); }],
        ['characters/wumpus-hunter', 200, 200, 'The hunter from Wumpus Hunt, a cyan stick figure', function (g) { hunter(g); }],
        ['characters/guard', 200, 200, 'A guard, a blue diamond with a stern face (DASH Parkour)', function (g) {
            [[24, 118], [176, 118]].forEach(function (h) { circle(g, h[0], h[1], 17, '#1fa0ff'); });
            poly(g, [100, 14, 184, 100, 100, 186, 16, 100], '#1fa0ff', LW, 8);
            glint(g, 62, 74, 24, 7, -0.78);
            [-1, 1].forEach(function (s) {
                g.beginPath(); g.moveTo(100 + s * 62, 62); g.bezierCurveTo(100 + s * 66, 112, 100 + s * 26, 104, 100 + s * 12, 86); g.bezierCurveTo(100 + s * 8, 78, 100 + s * 12, 70, 100 + s * 20, 70); g.closePath();
                g.fillStyle = OUT; g.fill(); pen(g, 4); g.stroke();
                circle(g, 100 + s * 22, 86, 5, '#fff', true);
            });
            g.beginPath(); g.moveTo(76, 132); g.bezierCurveTo(88, 120, 112, 120, 124, 132); pen(g, 6); g.stroke();
        }],
        ['characters/zapp', 200, 200, 'Zapp, a spark-topped crawler (DASH Parkour)', function (g) {
            [[62, 164], [104, 168], [140, 164]].forEach(function (l, i) { ink(g, seg([l[0], 148, l[0] - 4, l[1] + 12]), '#d8c200', 13); });
            rrect(g, 24, 70, 152, 92, 38, '#c4c8d2');
            glint(g, 64, 86, 26, 6, -0.1);
            poly(g, [92, 80, 124, 80, 106, 154, 74, 154], '#ff6a1f', true, 4);
            [[132, 108], [158, 108]].forEach(function (e) { circle(g, e[0], e[1], 12, '#ffe600', 4); circle(g, e[0] + 1, e[1] + 2, 4.5, OUT, true); g.beginPath(); g.arc(e[0], e[1], 12, PI * 1.05, PI * 1.95); g.closePath(); g.fillStyle = '#ff4a1a'; g.fill(); pen(g, 3.5); g.stroke(); });
            [[48, 140], [90, 144], [128, 140]].forEach(function (l) { ink(g, seg([l[0], 138, l[0] + 4, l[1] + 40]), '#ffee22', 13); });
            oval(g, 100, 66, 56, 9, '#ffee22');
            poly(g, [92, 62, 112, 10, 128, 62], '#ffee22', LW, 3);
            poly(g, [118, 62, 150, 22, 140, 62], '#ffee22', LW, 3);
        }],
        ['characters/boing', 200, 200, 'A Boing, the blue bouncer on springy arms (DASH Parkour)', function (g) {
            ink(g, function (g) { g.moveTo(54, 142); g.quadraticCurveTo(8, 130, 22, 56); }, '#1b9a2a', 14);
            ink(g, function (g) { g.moveTo(146, 142); g.quadraticCurveTo(192, 130, 178, 56); }, '#1b9a2a', 14);
            ink(g, function (g) { g.moveTo(80, 160); g.quadraticCurveTo(52, 190, 36, 176); }, '#1b9a2a', 14);
            ink(g, function (g) { g.moveTo(120, 160); g.quadraticCurveTo(148, 190, 164, 176); }, '#1b9a2a', 14);
            shape(g, '#3a78d0', [pc(100, 88, 66), pp([54, 128, 146, 128, 100, 178], 8)]);
            glint(g, 68, 56, 20, 7, -0.7);
            oval(g, 78, 94, 7, 17, '#ffe600'); oval(g, 122, 94, 7, 17, '#ffe600');
        }],
        ['characters/bat', 220, 140, 'A bat, from Wumpus Hunt', function (g) {
            var wing = function (s) {
                return pf(function (g) {
                    g.moveTo(110 + s * 10, 62);
                    g.bezierCurveTo(110 + s * 36, 16, 110 + s * 80, 14, 110 + s * 100, 30);
                    g.quadraticCurveTo(110 + s * 90, 44, 110 + s * 94, 66);
                    g.quadraticCurveTo(110 + s * 80, 54, 110 + s * 70, 74);
                    g.quadraticCurveTo(110 + s * 58, 58, 110 + s * 46, 80);
                    g.quadraticCurveTo(110 + s * 34, 66, 110 + s * 12, 84);
                });
            };
            shape(g, '#38334f', [wing(-1), wing(1), po(110, 76, 24, 34), pc(110, 46, 22), pp([92, 36, 94, 8, 110, 28], 3), pp([128, 36, 126, 8, 110, 28], 3)]);
            circle(g, 100, 46, 6.5, '#fff', 3); circle(g, 120, 46, 6.5, '#fff', 3);
            circle(g, 101, 47, 3, '#e8384f', true); circle(g, 121, 47, 3, '#e8384f', true);
            poly(g, [105, 58, 115, 58, 110, 68], '#fff', 3, 1);
        }],
        // [2026-12-18] Error Guy / Error Buddy, who tells you what's wrong in the editor
        ['characters/error-guy', 200, 200, 'Error Guy, the red buddy with a spark on top who finds your mistakes', function (g) {
            poly(g, [84, 44, 97, 6, 106, 31, 125, 3, 122, 47], '#ffd166', LW, 3);
            circle(g, 100, 119, 75, '#fd3a40');
            glint(g, 62, 84, 22, 7, -0.6);
            oval(g, 72, 106, 23, 27, '#fff'); oval(g, 128, 106, 23, 27, '#fff');
            circle(g, 78, 112, 11, '#1b1b2f', true); circle(g, 134, 112, 11, '#1b1b2f', true);
            circle(g, 75, 107, 3, '#fff', true); circle(g, 131, 107, 3, '#fff', true);
            ink(g, seg([47, 78, 84, 66]), OUT, 9, true); ink(g, seg([153, 78, 116, 66]), OUT, 9, true);
            oval(g, 100, 159, 16, 13, OUT, 0, true);
        }],
        ['characters/ghost', 200, 200, 'The ghost from Path of Light', function (g) { ghost(g); }],
        // shapes and things to collect
        ['items/star', 200, 200, 'A yellow star', function (g) { poly(g, starPts(100, 108, 90, 40, 5), '#ffcf33', LW, 7); poly(g, starPts(100, 108, 52, 24, 5), '#ffe680', true, 4); glint(g, 82, 70, 14, 5, -0.9); }],
        ['items/heart', 200, 200, 'A red heart', function (g) {
            shape(g, '#e8384f', [pf(function (g) { g.moveTo(100, 176); g.bezierCurveTo(100, 176, 12, 120, 12, 66); g.bezierCurveTo(12, 36, 36, 20, 60, 20); g.bezierCurveTo(80, 20, 94, 32, 100, 48); g.bezierCurveTo(106, 32, 120, 20, 140, 20); g.bezierCurveTo(164, 20, 188, 36, 188, 66); g.bezierCurveTo(188, 120, 100, 176, 100, 176); })]);
            glint(g, 52, 56, 18, 8, -0.8);
        }],
        ['items/coin', 200, 200, 'A gold coin', function (g) {
            circle(g, 100, 100, 90, '#f2a90e'); circle(g, 100, 100, 68, '#ffcc3a', 4);
            poly(g, starPts(100, 104, 40, 18, 5), '#f2a90e', 4, 4); glint(g, 70, 64, 18, 6, -0.8);
        }],
        ['items/gem', 200, 200, 'A blue gem', function (g) {
            var F = function (pts, c) { poly(g, pts, c, 3); };
            F([46, 50, 62, 96, 10, 96], '#4a9ef0'); F([46, 50, 154, 50, 138, 96, 62, 96], '#a6dcff'); F([154, 50, 190, 96, 138, 96], '#4a9ef0');
            F([10, 96, 62, 96, 100, 186], '#2a78d6'); F([62, 96, 138, 96, 100, 186], '#3d92ea'); F([138, 96, 190, 96, 100, 186], '#1f62b8');
            g.beginPath(); pp([46, 50, 154, 50, 190, 96, 100, 186, 10, 96], 6)(g); pen(g, LW); g.stroke();
        }],
        ['items/key', 200, 200, 'A golden key', function (g) {
            var parts = [pc(56, 100, 44), pr(88, 90, 100, 20, 6), pr(148, 106, 16, 34, 4), pr(170, 106, 16, 44, 4)];
            shape(g, '#f0b81e', parts);
            g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); pc(56, 100, 18)(g); g.fillStyle = '#000'; g.fill(); g.restore();
            g.beginPath(); pc(56, 100, 18)(g); pen(g, 5); g.stroke();
            glint(g, 44, 80, 14, 5, -0.7);
        }],
        ['items/chest', 200, 200, 'A treasure chest', function (g) {
            rrect(g, 20, 78, 160, 100, 12, '#a8662b');
            g.beginPath(); pf(function (g) { g.moveTo(20, 84); g.quadraticCurveTo(100, 14, 180, 84); })(g); g.fillStyle = '#c47d38'; g.fill(); pen(g, LW); g.stroke();
            [56, 144].forEach(function (x) { rrect(g, x - 8, 52, 16, 126, 3, '#f0b81e', 3); });
            rrect(g, 20, 100, 160, 12, 2, '#f0b81e', 3);
            rrect(g, 84, 94, 32, 36, 8, '#ffd34d', 4); circle(g, 100, 110, 5, OUT, true);
        }],
        ['shapes/question', 200, 200, 'A question block (shown for a picture Code Lab doesn’t have)', function (g) {
            rrect(g, 12, 12, 176, 176, 22, '#ffc83d'); rrect(g, 28, 28, 144, 144, 12, '#ffe07a', true);
            [[28, 28], [172, 28], [28, 172], [172, 172]].forEach(function (p) { circle(g, p[0], p[1], 5, '#c98a12', 3); });
            ink(g, function (g) { g.arc(100, 82, 26, PI * 1.05, PI * 2.45); g.lineTo(100, 118); }, '#a35f00', 16, 4);
            circle(g, 100, 146, 10, '#a35f00', 4);
        }],
        // people (Khan Academy's "avatars")
        ['people/happy', 200, 200, 'A happy face', function (g) { circle(g, 100, 100, 90, '#ffd24d'); glint(g, 62, 46, 24, 8, -0.7); circle(g, 52, 118, 13, 'rgba(255,120,120,.45)', true); circle(g, 148, 118, 13, 'rgba(255,120,120,.45)', true); eyes(g, 68, 132, 84, 15); smile(g, 100, 128, 40); }],
        ['people/sad', 200, 200, 'A sad face', function (g) { circle(g, 100, 100, 90, '#8fc7ff'); glint(g, 62, 46, 24, 8, -0.7); eyes(g, 68, 132, 84, 15, 0); smile(g, 100, 138, 36, true); oval(g, 148, 116, 6, 10, '#d8f0ff', 0, 3); }],
        ['people/robot', 200, 200, 'A robot head', function (g) {
            ink(g, seg([100, 36, 100, 14]), '#8a94a3', 8); circle(g, 100, 14, 10, '#e8384f');
            rrect(g, 24, 34, 152, 144, 26, '#bcc6d3'); glint(g, 56, 52, 22, 6, -0.2);
            rrect(g, 44, 62, 112, 56, 14, '#2b3440', LW * 0.7);
            circle(g, 76, 90, 13, '#5ef0ff', true); circle(g, 124, 90, 13, '#5ef0ff', true); circle(g, 72, 85, 4, '#fff', true); circle(g, 120, 85, 4, '#fff', true);
            rrect(g, 56, 134, 88, 24, 8, '#2b3440', LW * 0.7);
            [70, 90, 110, 130].forEach(function (x) { g.fillStyle = '#bcc6d3'; g.fillRect(x - 1.5, 136, 3, 20); });
            circle(g, 24, 106, 9, '#8a94a3'); circle(g, 176, 106, 9, '#8a94a3');
        }],
        // animals and creatures
        ['animals/cat', 200, 200, 'A cat', function (g) {
            shape(g, '#f39c3d', [pc(100, 116, 78), pp([30, 84, 38, 18, 86, 52], 6), pp([170, 84, 162, 18, 114, 52], 6)]);
            poly(g, [44, 74, 46, 36, 70, 54], '#f7b3a0', true, 3); poly(g, [156, 74, 154, 36, 130, 54], '#f7b3a0', true, 3);
            glint(g, 76, 66, 24, 7, -0.4);
            eyes(g, 70, 130, 104, 14); poly(g, [92, 124, 108, 124, 100, 134], '#e8687a', 3.5, 2);
            g.beginPath(); g.moveTo(100, 134); g.lineTo(100, 142); g.moveTo(84, 148); g.quadraticCurveTo(100, 156, 100, 142); g.quadraticCurveTo(100, 156, 116, 148); pen(g, 4); g.stroke();
            [[34, 126, 66, 130], [34, 146, 66, 140], [166, 126, 134, 130], [166, 146, 134, 140]].forEach(function (l) { g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(l[2], l[3]); pen(g, 3.5, '#6a3a0c'); g.stroke(); });
        }],
        ['animals/fish', 200, 120, 'A fish', function (g) {
            shape(g, '#ff9f43', [po(84, 60, 78, 46), pp([140, 60, 192, 18, 192, 102], 8)]);
            oval(g, 80, 80, 50, 20, '#ffd9a8', 0, true);
            ink(g, function (g) { g.moveTo(112, 24); g.quadraticCurveTo(124, 6, 140, 18); }, '#ff7a2e', 8, 3);
            g.beginPath(); g.moveTo(40, 40); g.quadraticCurveTo(30, 60, 40, 80); pen(g, 4); g.stroke();
            circle(g, 46, 52, 11, '#fff', 3.5); circle(g, 44, 53, 5, OUT, true);
        }],
        ['animals/bird', 200, 200, 'A bird', function (g) {
            shape(g, '#3aa0e8', [pc(100, 112, 74), pp([70, 52, 84, 12, 98, 44], 4), pp([92, 44, 108, 6, 118, 44], 4)]);
            oval(g, 100, 144, 48, 32, '#d4ecff', 0, true); glint(g, 70, 74, 22, 7, -0.6);
            eyes(g, 76, 124, 92, 13); poly(g, [86, 112, 114, 112, 100, 134], '#ffb12e', LW * 0.8, 3);
            oval(g, 164, 124, 22, 36, '#2b87cf', -0.5, 4);
        }],
        ['animals/blob', 200, 200, 'A friendly green creature', function (g) {
            shape(g, '#4cc26a', [pf(function (g) { g.moveTo(22, 184); g.bezierCurveTo(6, 70, 56, 14, 100, 14); g.bezierCurveTo(144, 14, 194, 70, 178, 184); g.quadraticCurveTo(100, 196, 22, 184); })]);
            glint(g, 66, 54, 22, 8, -0.7); eyes(g, 70, 130, 90, 17); smile(g, 100, 138, 28);
        }],
        ['animals/bug', 200, 200, 'A ladybug', function (g) {
            [-1, 1].forEach(function (s) { ink(g, function (g) { g.moveTo(100 + s * 12, 36); g.quadraticCurveTo(100 + s * 20, 14, 100 + s * 40, 18); }, OUT, 4, true); });
            circle(g, 100, 48, 30, '#2a2638');
            circle(g, 100, 118, 72, '#e8384f');
            g.beginPath(); g.moveTo(100, 50); g.lineTo(100, 188); pen(g, 5); g.stroke();
            [[68, 100], [132, 100], [62, 148], [138, 148], [100, 170]].forEach(function (d) { circle(g, d[0], d[1], 12, '#2a2638', true); });
            glint(g, 72, 76, 16, 6, -0.7);
        }],
        // nature
        ['nature/tree', 200, 260, 'A tree', function (g) {
            shape(g, '#8a5a2b', [pp([84, 150, 116, 150, 124, 250, 76, 250], 6)]);
            shape(g, '#35a853', [pc(100, 96, 72), pc(52, 128, 46), pc(148, 128, 46)]);
            circle(g, 76, 66, 22, '#5fcb7a', true); circle(g, 126, 90, 12, '#5fcb7a', true);
        }],
        ['nature/flower', 200, 200, 'A flower', function (g) {
            ink(g, function (g) { g.moveTo(100, 100); g.quadraticCurveTo(96, 150, 100, 192); }, '#2f9e4f', 8);
            shape(g, '#2f9e4f', [po(130, 156, 24, 11, -0.5)]);
            var P = []; for (var i = 0; i < 6; i++) { var a = i * TAU / 6; P.push(pc(100 + Math.cos(a) * 40, 80 + Math.sin(a) * 40, 28)); }
            shape(g, '#ff7eb6', P); circle(g, 100, 80, 24, '#ffd34d');
        }],
        ['nature/cloud', 240, 140, 'A cloud', function (g) {
            shape(g, '#fff', [pc(72, 88, 44), pc(124, 66, 54), pc(180, 92, 40), pr(72, 88, 108, 44, 0)]);
            g.save(); g.beginPath(); pc(72, 88, 44)(g); pc(124, 66, 54)(g); pc(180, 92, 40)(g); pr(72, 88, 108, 44, 0)(g); g.clip(); g.fillStyle = 'rgba(150,190,235,.3)'; g.fillRect(0, 108, 240, 40); g.restore();
        }],
        ['nature/sun', 200, 200, 'The sun', function (g) {
            for (var i = 0; i < 12; i++) { var a = i * TAU / 12; ink(g, seg([100 + Math.cos(a) * 66, 100 + Math.sin(a) * 66, 100 + Math.cos(a) * 88, 100 + Math.sin(a) * 88]), '#ffb627', 10, 4); }
            circle(g, 100, 100, 54, '#ffd34d'); glint(g, 80, 78, 20, 7, -0.7);
        }],
        ['nature/rock', 200, 140, 'A rock', function (g) {
            poly(g, [12, 128, 28, 62, 72, 18, 142, 22, 188, 72, 190, 128], '#8a8f98', LW, 12);
            poly(g, [72, 18, 142, 22, 120, 56, 56, 56], '#a9aeb6', true, 6); poly(g, [120, 56, 188, 72, 190, 128, 140, 128], '#767b85', true, 6);
        }],
        ['nature/sprout', 200, 200, 'A little sprout in a pot', function (g) {
            shape(g, '#c9743c', [pp([54, 128, 146, 128, 134, 188, 66, 188], 8)]); rrect(g, 46, 112, 108, 28, 8, '#d98a4f');
            ink(g, function (g) { g.moveTo(100, 114); g.quadraticCurveTo(98, 84, 100, 58); }, '#2f9e4f', 9);
            shape(g, '#4cc26a', [pf(function (g) { g.moveTo(100, 70); g.quadraticCurveTo(100, 14, 18, 24); g.quadraticCurveTo(14, 78, 100, 70); }), pf(function (g) { g.moveTo(100, 70); g.quadraticCurveTo(100, 14, 182, 24); g.quadraticCurveTo(186, 78, 100, 70); })]);
            eyes(g, 88, 112, 156, 7, 0); smile(g, 100, 170, 8);
        }],
        // space
        ['space/planet', 200, 200, 'A planet with a ring', function (g) {
            var ring = function (a0, a1) { g.beginPath(); g.ellipse(100, 108, 92, 24, -0.3, a0, a1); };
            ring(PI, TAU); pen(g, 9 + LW * 2); g.stroke(); ring(PI, TAU); pen(g, 9, '#ffd34d'); g.stroke();
            circle(g, 100, 100, 62, '#9b6bff'); glint(g, 76, 72, 20, 8, -0.7);
            g.save(); g.beginPath(); pc(100, 100, 62)(g); g.clip(); g.fillStyle = 'rgba(60,20,140,.25)'; g.fillRect(100, 40, 80, 130); g.restore();
            ring(0, PI); pen(g, 9 + LW * 2); g.stroke(); ring(0, PI); pen(g, 9, '#ffd34d'); g.stroke();
        }],
        ['space/moon', 200, 200, 'The moon', function (g) { circle(g, 100, 100, 88, '#dcdfe8'); [[68, 72, 17], [128, 116, 22], [78, 142, 11], [138, 62, 9]].forEach(function (d) { circle(g, d[0], d[1], d[2], '#b7bcc9', 3.5); }); glint(g, 60, 52, 18, 7, -0.7); }],
        ['space/rocket', 160, 240, 'A rocket', function (g) {
            poly(g, [58, 176, 102, 176, 80, 230], '#ffb627', LW, 4); poly(g, [66, 176, 94, 176, 80, 208], '#fff0a0', true, 3);
            shape(g, '#e8384f', [pp([40, 110, 6, 188, 46, 172], 4), pp([120, 110, 154, 188, 114, 172], 4)]);
            shape(g, '#eef1f7', [pf(function (g) { g.moveTo(80, 8); g.bezierCurveTo(116, 36, 124, 80, 122, 176); g.lineTo(38, 176); g.bezierCurveTo(36, 80, 44, 36, 80, 8); })]);
            circle(g, 80, 90, 22, '#3aa0e8', LW); glint(g, 72, 82, 8, 4, -0.7);
            g.fillStyle = '#e8384f'; g.beginPath(); g.moveTo(80, 8); g.bezierCurveTo(96, 20, 106, 34, 110, 48); g.lineTo(50, 48); g.bezierCurveTo(54, 34, 64, 20, 80, 8); g.fill();
            g.beginPath(); g.moveTo(80, 8); g.bezierCurveTo(116, 36, 124, 80, 122, 176); g.lineTo(38, 176); g.bezierCurveTo(36, 80, 44, 36, 80, 8); pen(g, LW); g.stroke();
        }],
        ['space/ufo', 220, 140, 'A flying saucer', function (g) {
            shape(g, 'rgba(140,225,255,.9)', [pf(function (g) { g.moveTo(66, 66); g.bezierCurveTo(66, 4, 154, 4, 154, 66); })]); glint(g, 90, 36, 14, 6, -0.6);
            shape(g, '#a5aebd', [po(110, 82, 102, 34)]); g.save(); g.beginPath(); po(110, 82, 102, 34)(g); g.clip(); g.fillStyle = 'rgba(40,50,80,.25)'; g.fillRect(0, 92, 220, 60); g.restore();
            [38, 74, 110, 146, 182].forEach(function (x, i) { circle(g, x, 84 + Math.abs(i - 2) * -0 + (i % 2 ? 4 : 2), 6, '#ffd34d', 3); });
        }],
        // tiles, 101 x 171
        ['tiles/grass', 101, 171, 'A grass block', function (g) { block(g, '#5cc04a', '#a2703f', '#8a5a2b'); g.fillStyle = '#7ad86a'; [[14, 62], [44, 70], [70, 60], [28, 92], [62, 96]].forEach(function (b) { g.fillRect(b[0], b[1], 8, 4); }); }],
        ['tiles/stone', 101, 171, 'A stone block', function (g) { block(g, '#b6bbc4', '#8a8f98', '#71767f'); g.strokeStyle = 'rgba(29,26,43,.55)'; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(20, 80); g.lineTo(34, 92); g.lineTo(30, 104); g.moveTo(66, 126); g.lineTo(76, 140); g.lineTo(70, 152); g.stroke(); }],
        ['tiles/water', 101, 171, 'A water block', function (g) { block(g, '#6cc4f5', '#2a7de1', '#2165b8'); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 4; g.lineCap = 'round'; [[16, 74], [52, 92]].forEach(function (w) { g.beginPath(); g.moveTo(w[0], w[1]); g.quadraticCurveTo(w[0] + 8, w[1] - 7, w[0] + 16, w[1]); g.quadraticCurveTo(w[0] + 24, w[1] + 7, w[0] + 32, w[1]); g.stroke(); }); }],
        ['tiles/dirt', 101, 171, 'A dirt block', function (g) { block(g, '#b98650', '#a2703f', '#8a5a2b'); g.fillStyle = '#7a4d26'; [[16, 70], [58, 82], [34, 98], [70, 66], [20, 120], [62, 128], [40, 152]].forEach(function (d) { circle(g, d[0], d[1], 3.5, '#7a4d26', true); }); }],
        ['tiles/brick', 101, 171, 'A brick block', function (g) { block(g, '#d9735a', '#b5523a', '#9a4230'); g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); [78, 104, 130, 156].forEach(function (y, i) { g.moveTo(6, y); g.lineTo(95, y); var o = i % 2 ? 26 : 50; g.moveTo(o, y - (i ? 26 : 0)); g.lineTo(o, y); }); g.stroke(); }],
        // whole scenes (backgrounds), 400 x 400
        ['scenes/hills', 400, 400, 'Green hills under a blue sky', function (g) {
            var s = g.createLinearGradient(0, 0, 0, 400); s.addColorStop(0, '#7cc8ff'); s.addColorStop(1, '#e4f6ff'); g.fillStyle = s; g.fillRect(0, 0, 400, 400);
            var sun = g.createRadialGradient(320, 80, 10, 320, 80, 80); sun.addColorStop(0, 'rgba(255,240,170,1)'); sun.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = sun; g.fillRect(200, 0, 200, 200);
            circle(g, 320, 80, 34, '#ffd34d', true);
            [[90, 70, 1], [230, 130, 0.7]].forEach(function (c) { g.fillStyle = 'rgba(255,255,255,.9)'; [[0, 0, 22], [24, -10, 28], [52, 2, 20]].forEach(function (b) { g.beginPath(); g.arc(c[0] + b[0] * c[2], c[1] + b[1] * c[2], b[2] * c[2], 0, TAU); g.fill(); }); });
            circle(g, 70, 450, 220, '#58c667', true); circle(g, 330, 470, 230, '#2f9e4f', true); circle(g, 200, 520, 200, '#43b25a', true);
        }],
        ['scenes/night', 400, 400, 'A night sky with stars', function (g) {
            var s = g.createLinearGradient(0, 0, 0, 400); s.addColorStop(0, '#0a0f35'); s.addColorStop(1, '#27346b'); g.fillStyle = s; g.fillRect(0, 0, 400, 400);
            var seed = 7; function r() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
            for (var i = 0; i < 70; i++) circle(g, r() * 400, r() * 400, r() * 1.8 + 0.6, '#fff', true);
            circle(g, 300, 90, 40, '#f6f2d0', true); circle(g, 316, 80, 34, '#142057', true);
            g.fillStyle = '#0b1230'; g.beginPath(); g.moveTo(0, 400); g.lineTo(0, 330); g.quadraticCurveTo(100, 280, 200, 340); g.quadraticCurveTo(300, 290, 400, 340); g.lineTo(400, 400); g.fill();
        }],
        ['scenes/sea', 400, 400, 'The sea under the sky', function (g) {
            var s = g.createLinearGradient(0, 0, 0, 220); s.addColorStop(0, '#8fd0ff'); s.addColorStop(1, '#d8f1ff'); g.fillStyle = s; g.fillRect(0, 0, 400, 220);
            var w = g.createLinearGradient(0, 220, 0, 400); w.addColorStop(0, '#3a97ee'); w.addColorStop(1, '#1d5db0'); g.fillStyle = w; g.fillRect(0, 220, 400, 180);
            g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 5; g.lineCap = 'round';
            for (var i = 0; i < 6; i++) { var x = 20 + i * 66, y = 262 + (i % 2) * 46; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 10, x + 28, y); g.quadraticCurveTo(x + 42, y + 10, x + 56, y); g.stroke(); }
        }],
        ['scenes/space', 400, 400, 'Outer space', function (g) {
            g.fillStyle = '#05060f'; g.fillRect(0, 0, 400, 400);
            var seed = 3; function r() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
            for (var i = 0; i < 110; i++) circle(g, r() * 400, r() * 400, r() * 1.6 + 0.4, 'rgba(255,255,255,' + (0.5 + r() * 0.5) + ')', true);
            var p = g.createRadialGradient(80, 280, 6, 90, 300, 56); p.addColorStop(0, '#c4a4ff'); p.addColorStop(1, '#6a3fd0'); g.fillStyle = p; g.beginPath(); g.arc(90, 300, 52, 0, TAU); g.fill();
        }],
        // food
        ['food/apple', 200, 200, 'An apple', function (g) {
            ink(g, function (g) { g.moveTo(100, 62); g.quadraticCurveTo(100, 36, 112, 22); }, '#6b4220', 9);
            shape(g, '#e8384f', [pc(70, 118, 58), pc(130, 118, 58), pr(70, 62, 60, 110, 20)]);
            shape(g, '#4cc26a', [po(134, 42, 28, 13, -0.4)]); glint(g, 56, 96, 14, 22, 0.3);
        }],
        ['food/cookie', 200, 200, 'A cookie', function (g) { circle(g, 100, 100, 88, '#d9a05e'); [[68, 70], [132, 80], [88, 130], [140, 138], [58, 120], [104, 52]].forEach(function (d) { circle(g, d[0], d[1], 11, '#5a3416', 3.5); }); glint(g, 58, 56, 22, 7, -0.7); }]
    ];
    var IMG = {};
    IMAGES.forEach(function (x) { IMG[x[0]] = { name: x[0], w: x[1], h: x[2], about: x[3], draw: x[4] }; });

    // ---- the characters (each is drawn from how its game draws it, then cleaned up) ----
    // Dash: a red rounded square, white eyes with big pupils, a smile (DASH Parkour's Player.drawBase)
    function dash(g, hurt) {
        rrect(g, 24, 24, 152, 152, 38, '#eb0000');
        glint(g, 62, 50, 26, 8, -0.55);
        if (hurt) {
            [-1, 1].forEach(function (s) {
                ink(g, seg([100 + s * 58, 80, 100 + s * 30, 90]), OUT, 9, true);
                ink(g, seg([100 + s * 50, 62, 100 + s * 30, 90]), OUT, 9, true);
                ink(g, seg([100 + s * 50, 118, 100 + s * 30, 90]), OUT, 9, true);
            });
            oval(g, 100, 130, 13, 16, OUT, 0, true);
        } else {
            circle(g, 64, 80, 24, '#fff', 4); circle(g, 136, 80, 24, '#fff', 4);
            circle(g, 70, 84, 12, '#000', true); circle(g, 142, 84, 12, '#000', true);
            circle(g, 66, 78, 3.5, '#fff', true); circle(g, 138, 78, 3.5, '#fff', true);
            g.beginPath(); g.ellipse(100, 112, 36, 26, 0, 0.12, PI - 0.12); pen(g, 9, '#000'); g.stroke();
        }
    }
    // the Parkour Master (DASH Parkour's pink costume)
    function master(g) {
        var s = 160, cx = 120, cy = 92;
        g.save(); g.translate(cx, cy);
        shape(g, '#2c2aab', [pf(function (g) { g.moveTo(-s / 3, -s / 12); g.lineTo(s / 3, -s / 12); g.lineTo(s / 2.1, s * 0.6); g.quadraticCurveTo(s / 4, s * 0.52, 0, s * 0.6); g.quadraticCurveTo(-s / 4, s * 0.68, -s / 2.1, s * 0.6); })]);
        var hand = function (sx) {
            shape(g, '#fd93ff', [pp([sx * s / 1.68, -s / 13.3, sx * s / 1.45, s / 33, sx * s / 1.68, s / 8, sx * s / 2, s / 40], 3)], 4);
            shape(g, '#2c2aab', [pf(function (g) { g.moveTo(sx * s / 2, s / 40); g.lineTo(sx * s / 1.68, -s / 13.3); g.lineTo(sx * s / 1.46, s / 40); g.bezierCurveTo(sx * s / 1.54, s / 66, sx * s / 1.72, s / 200, sx * s / 2, s / 40); })], 4);
        };
        hand(-1); hand(1);
        poly(g, [0, -s / 2.67, -s / 2.85, -s / 100, 0, s / 3.07, s / 2.85, -s / 40], '#fd93ff', LW, 7);
        g.save(); g.beginPath(); pp([0, -s / 2.67, -s / 2.85, -s / 100, 0, s / 3.07, s / 2.85, -s / 40], 7)(g); g.clip(); g.fillStyle = 'rgba(160,60,200,.22)'; g.fillRect(0, -s, s, s * 2); g.restore();
        var eye = function (a, b, c1, c2, d, white) {
            g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], a[0], a[1]); g.closePath();
            g.fillStyle = white; g.fill(); pen(g, 3.5); g.stroke();
        };
        var k = s;
        eye([-k / 29.6, -k / 8], [-k / 5.56, -k / 5.9], [-k / 6.25, k / 13.3], [-k / 15.4, k / 15.4], 0, '#fff');
        eye([k / 16.7, -k / 8], [k / 5.18, -k / 5.9], [k / 5.26, k / 13.3], [k / 15.4, k / 15.4], 0, '#fff');
        g.fillStyle = '#000';
        g.beginPath(); g.moveTo(-k / 7.7, -k / 6.9); g.lineTo(-k / 13.3, -k / 7.4); g.bezierCurveTo(-k / 11, k / 20, -k / 7.1, -k / 22, -k / 7.7, -k / 6.9); g.fill();
        g.beginPath(); g.moveTo(k / 10.5, -k / 7.1); g.lineTo(k / 6.45, -k / 6.45); g.bezierCurveTo(k / 6.45, -k / 100, k / 10, k / 28.6, k / 10.5, -k / 7.1); g.fill();
        circle(g, -k / 10.5, -k / 8, 2.6, '#fff', true); circle(g, k / 7.4, -k / 7.4, 2.6, '#fff', true);
        g.beginPath(); g.moveTo(-k / 9.5, k / 7.4); g.bezierCurveTo(-k / 14, k / 11, k / 14, k / 11, k / 9.5, k / 7.4); pen(g, 4, '#000'); g.stroke();
        g.restore();
    }
    // Larry (Maze Man 2's v1.1 design): a stitched-up red monster with a bolt, glowing eyes and needle teeth
    function larry(g) {
        var cx = 100, cy = 96, R = 78;
        var head = function (g) {
            for (var i = 0; i <= 120; i++) {
                var th = i / 120 * TAU, sn = Math.sin(th);
                var r = R * (1 + 0.045 * Math.sin(3 * th + 0.7) + 0.03 * Math.sin(5 * th + 2.1));
                var x = Math.cos(th) * r * 0.93, y = sn * r * (sn > 0 ? 1.08 : 1.0);
                if (sn > 0) { x *= 1 - 0.3 * sn * sn; x += sn * sn * R * 0.04; }
                if (i === 0) g.moveTo(cx + x, cy + y); else g.lineTo(cx + x, cy + y);
            }
        };
        var D = '#140002';
        pen(g, 12, D); g.beginPath(); head(g); g.closePath(); g.stroke();
        var sg = g.createRadialGradient(cx - 0.3 * R, cy - 0.45 * R, R * 0.05, cx, cy, R * 1.15);
        sg.addColorStop(0, '#d23c47'); sg.addColorStop(0.45, '#9a0f19'); sg.addColorStop(1, '#4a0008');
        g.fillStyle = sg; g.beginPath(); head(g); g.closePath(); g.fill();
        g.save(); g.beginPath(); head(g); g.closePath(); g.clip();
        for (var i = 0; i < 6; i++) { g.fillStyle = 'rgba(55,0,6,' + (0.2 + hash(i) * 0.2) + ')'; g.beginPath(); g.ellipse(cx + (hash(i + 10) - 0.5) * 1.5 * R, cy + (hash(i + 20) - 0.7) * 1.3 * R, R * (0.07 + hash(i + 30) * 0.1), R * (0.04 + hash(i + 40) * 0.07), hash(i + 50) * 3, 0, TAU); g.fill(); }
        glint(g, cx - 0.22 * R, cy - 0.6 * R, 0.34 * R, 0.12 * R, -0.2);
        var sh = g.createLinearGradient(0, cy + 0.2 * R, 0, cy + 1.1 * R); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.4)'); g.fillStyle = sh; g.fillRect(0, cy + 0.2 * R, 200, R);
        g.restore();
        // stitches over the forehead
        var sp = []; for (i = 0; i <= 12; i++) { var t = i / 12; sp.push([cx + (-0.5 + 0.9 * t) * R, cy + (-0.56 - 0.14 * t + Math.sin(t * 9) * 0.025) * R]); }
        g.beginPath(); g.moveTo(sp[0][0], sp[0][1]); for (i = 1; i < sp.length; i++) g.lineTo(sp[i][0], sp[i][1]); pen(g, R * 0.04, '#2a0004'); g.stroke();
        for (i = 1; i < 12; i += 2) { g.beginPath(); g.moveTo(sp[i][0] - R * 0.03, sp[i][1] - R * 0.08); g.lineTo(sp[i][0] + R * 0.03, sp[i][1] + R * 0.08); pen(g, R * 0.03, '#e6d8b0'); g.stroke(); }
        // the bolt at the temple
        circle(g, cx + 0.78 * R, cy - 0.3 * R, R * 0.09, '#c9c9d0', 3); g.beginPath(); g.moveTo(cx + 0.78 * R - R * 0.05, cy - 0.3 * R); g.lineTo(cx + 0.78 * R + R * 0.05, cy - 0.3 * R); pen(g, 2.5, '#222'); g.stroke();
        // brows and sockets
        g.fillStyle = 'rgba(25,0,3,.6)';
        g.beginPath(); g.ellipse(cx - 0.34 * R, cy - 0.36 * R, 0.31 * R, 0.09 * R, -0.22, 0, TAU); g.fill();
        g.beginPath(); g.ellipse(cx + 0.32 * R, cy - 0.25 * R, 0.22 * R, 0.07 * R, 0.28, 0, TAU); g.fill();
        var eL = [cx - 0.35 * R, cy - 0.16 * R], eR = [cx + 0.33 * R, cy - 0.07 * R];
        oval(g, eL[0], eL[1], 0.26 * R, 0.21 * R, '#0a0001', -0.15, 4);
        oval(g, eR[0], eR[1], 0.17 * R, 0.14 * R, '#0a0001', 0.2, 4);
        [[eL, 0.12 * R, true], [eR, 0.07 * R, false]].forEach(function (e) {
            var x = e[0][0], y = e[0][1], r = e[1], gr = g.createRadialGradient(x, y, 0, x, y, r * 1.7);
            gr.addColorStop(0, '#fffbe0'); gr.addColorStop(0.3, '#ffd23a'); gr.addColorStop(0.58, '#ff7a00'); gr.addColorStop(1, 'rgba(255,60,0,0)');
            g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 1.7, 0, TAU); g.fill();
            g.fillStyle = '#000'; g.beginPath(); if (e[2]) g.ellipse(x, y, r * 0.2, r * 0.75, 0, 0, TAU); else g.arc(x, y, r * 0.28, 0, TAU); g.fill();
        });
        g.fillStyle = '#160002';
        g.beginPath(); g.ellipse(cx - 0.06 * R, cy + 0.13 * R, 0.025 * R, 0.07 * R, 0.45, 0, TAU); g.fill();
        g.beginPath(); g.ellipse(cx + 0.07 * R, cy + 0.12 * R, 0.025 * R, 0.065 * R, -0.45, 0, TAU); g.fill();
        // the crooked mouth with needle teeth
        var m = 0.35, mL = [cx - 0.48 * R, cy + 0.42 * R], mR = [cx + 0.45 * R, cy + 0.31 * R];
        var cU = [cx - 0.02 * R, cy + 0.27 * R - 0.05 * R * m], cD = [cx + 0.02 * R, cy + 0.52 * R + 0.55 * R * m];
        var mouth = function () { g.beginPath(); g.moveTo(mL[0], mL[1]); g.quadraticCurveTo(cU[0], cU[1], mR[0], mR[1]); g.quadraticCurveTo(cD[0], cD[1], mL[0], mL[1]); g.closePath(); };
        var q = function (a, b, c, t) { var u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; };
        mouth(); g.fillStyle = '#1a0003'; g.fill();
        g.save(); mouth(); g.clip(); g.fillStyle = '#f2ead0';
        for (i = 0; i < 9; i++) { var p = q(mL, mR, cU, 0.08 + i * 0.105), len = R * (0.1 + hash(i + 80) * 0.07), tw = R * 0.04; g.beginPath(); g.moveTo(p[0] - tw, p[1] - 2); g.lineTo(p[0] + tw, p[1] - 2); g.lineTo(p[0], p[1] + len); g.closePath(); g.fill(); }
        for (i = 0; i < 7; i++) { p = q(mL, mR, cD, 0.13 + i * 0.115); len = R * (0.09 + hash(i + 100) * 0.07); tw = R * 0.038; g.beginPath(); g.moveTo(p[0] - tw, p[1] + 2); g.lineTo(p[0] + tw, p[1] + 2); g.lineTo(p[0], p[1] - len); g.closePath(); g.fill(); }
        g.restore();
        mouth(); pen(g, R * 0.05, '#2a0004'); g.stroke();
        g.beginPath(); head(g); g.closePath(); pen(g, 6, D); g.stroke();
    }
    // the Wumpus (Wumpus Hunt): a chunky orange monster with a wide toothy mouth and angry brows
    function wumpus(g) {
        var O = '#f58a18';
        shape(g, O, [pp([62, 14, 138, 14, 178, 62, 182, 128, 166, 150, 146, 122, 136, 184, 64, 184, 54, 122, 34, 150, 18, 128, 22, 62], 12)]);
        glint(g, 82, 28, 22, 5, -0.1);
        [[18, 150], [34, 160], [166, 160], [182, 150]].forEach(function (c, i) { poly(g, [c[0] - 7, c[1] - 12, c[0] + 7, c[1] - 12, c[0], c[1] + 8], '#fff', 3, 1.5); });
        circle(g, 80, 66, 16, '#fff', 4); circle(g, 120, 66, 16, '#fff', 4);
        circle(g, 82, 70, 7.5, '#000', true); circle(g, 118, 70, 7.5, '#000', true);
        ink(g, seg([60, 38, 94, 60]), O, 13, true); ink(g, seg([140, 38, 106, 60]), O, 13, true);
        rrect(g, 54, 96, 92, 62, 16, '#fff', 5);
        g.fillStyle = '#000';
        [[60, 98], [80, 98], [100, 98], [120, 98]].forEach(function (t) { g.beginPath(); g.moveTo(t[0] + 2, t[1]); g.lineTo(t[0] + 18, t[1]); g.lineTo(t[0] + 10, t[1] + 20); g.closePath(); g.fill(); });
        [[60, 156], [80, 156], [100, 156], [120, 156]].forEach(function (t) { g.beginPath(); g.moveTo(t[0] + 2, t[1]); g.lineTo(t[0] + 18, t[1]); g.lineTo(t[0] + 10, t[1] - 20); g.closePath(); g.fill(); });
        g.save(); g.beginPath(); pr(54, 96, 92, 62, 16)(g); g.clip(); g.fillStyle = 'rgba(0,0,0,.9)'; g.fillRect(50, 120, 100, 14); g.restore();
        rrect(g, 54, 96, 92, 62, 16, 'rgba(0,0,0,0)', 5);
    }
    // the hunter from Wumpus Hunt: a cyan stick figure
    function hunter(g) {
        var C = '#00c8c8', hx = 100, hy = 52;
        var limbs = [[hx, hy, hx, hy + 80], [hx + 24, hy + 120, hx, hy + 80], [hx - 24, hy + 120, hx, hy + 80], [hx, hy + 30, hx - 40, hy + 60], [hx, hy + 30, hx + 40, hy + 60]];
        g.beginPath(); limbs.forEach(function (l) { g.moveTo(l[0], l[1]); g.lineTo(l[2], l[3]); }); pen(g, 24 + LW * 2); g.stroke();
        g.beginPath(); limbs.forEach(function (l) { g.moveTo(l[0], l[1]); g.lineTo(l[2], l[3]); }); pen(g, 24, C); g.stroke();
        circle(g, hx, hy, 34, C);
        glint(g, hx - 12, hy - 20, 14, 5, -0.6);
        circle(g, hx - 13, hy - 4, 5.5, '#000', true); circle(g, hx + 13, hy - 4, 5.5, '#000', true);
        g.beginPath(); g.ellipse(hx, hy + 6, 12, 10, 0, 0.2, PI - 0.2); pen(g, 5, '#000'); g.stroke();
    }
    // the ghost from Path of Light: a round head, a wavy hem, tall oval eyes and a small round mouth
    function ghost(g) {
        shape(g, '#f2f5ff', [pf(function (g) {
            g.moveTo(26, 100); g.bezierCurveTo(26, 40, 62, 14, 100, 14); g.bezierCurveTo(138, 14, 174, 40, 174, 100); g.lineTo(174, 168);
            g.quadraticCurveTo(158, 190, 142, 168); g.quadraticCurveTo(121, 148, 100, 168); g.quadraticCurveTo(79, 188, 58, 168); g.quadraticCurveTo(42, 148, 26, 168);
        })]);
        g.save(); g.beginPath(); pf(function (g) { g.moveTo(26, 100); g.bezierCurveTo(26, 40, 62, 14, 100, 14); g.bezierCurveTo(138, 14, 174, 40, 174, 100); g.lineTo(174, 168); g.lineTo(26, 168); })(g); g.clip();
        g.fillStyle = 'rgba(140,150,220,.28)'; g.fillRect(132, 0, 80, 200); g.restore();
        glint(g, 64, 44, 18, 7, -0.7);
        oval(g, 76, 86, 8, 15, OUT, 0, true); oval(g, 124, 86, 8, 15, OUT, 0, true);
        oval(g, 100, 124, 8, 11, OUT, 0, true);
        oval(g, 56, 112, 10, 6, 'rgba(255,140,170,.5)', 0, true); oval(g, 144, 112, 10, 6, 'rgba(255,140,170,.5)', 0, true);
    }

    // a Khan Academy name, or any other, to one of ours: a word in it first, then its folder
    var WORDS = [['grass', 'tiles/grass'], ['stone', 'tiles/stone'], ['rock', 'nature/rock'], ['water', 'tiles/water'], ['dirt', 'tiles/dirt'], ['brick', 'tiles/brick'], ['wall', 'tiles/brick'], ['wood', 'tiles/dirt'], ['plain', 'tiles/grass'],
        ['error', 'characters/error-guy'], ['buddy', 'characters/error-guy'], ['larry', 'characters/larry'], ['wumpus', 'characters/wumpus'], ['hunter', 'characters/wumpus-hunter'], ['ech0', 'characters/echo'], ['echo', 'characters/echo'], ['master', 'characters/parkour-master'], ['parkour', 'characters/parkour-master'],
        ['dash', 'characters/dash'], ['guard', 'characters/guard'], ['zapp', 'characters/zapp'], ['boing', 'characters/boing'], ['ghost', 'characters/ghost'],
        ['star', 'items/star'], ['heart', 'items/heart'], ['coin', 'items/coin'], ['gem', 'items/gem'], ['key', 'items/key'], ['chest', 'items/chest'],
        ['tree', 'nature/tree'], ['seed', 'nature/sprout'], ['sprout', 'nature/sprout'], ['leaf', 'nature/sprout'], ['plant', 'nature/sprout'], ['flower', 'nature/flower'], ['cloud', 'nature/cloud'], ['sun', 'nature/sun'], ['moon', 'space/moon'], ['planet', 'space/planet'], ['rocket', 'space/rocket'], ['ship', 'space/rocket'], ['ufo', 'space/ufo'],
        ['cat', 'animals/cat'], ['fish', 'animals/fish'], ['bird', 'animals/bird'], ['bug', 'animals/bug'], ['beetle', 'animals/bug'], ['bat', 'characters/bat'], ['robot', 'people/robot'], ['sad', 'people/sad'], ['character', 'characters/dash'],
        ['night', 'scenes/night'], ['space', 'scenes/space'], ['sea', 'scenes/sea'], ['ocean', 'scenes/sea'], ['beach', 'scenes/sea'], ['apple', 'food/apple'], ['cookie', 'food/cookie']];
    // a folder's name alone gives one of ours, or (avatars, creatures) one of a few picked by the name so different ones differ
    var FOLDERS = { avatars: 'people/happy', creatures: 'animals/blob', cute: 'tiles/grass', space: 'space/planet', landscapes: 'scenes/hills', animals: 'animals/cat', seasonal: 'nature/tree', food: 'food/apple', pixar: 'people/happy', insidethebox: 'people/happy', scratchpads: 'shapes/question' };
    var SOME = {
        avatars: ['characters/dash', 'characters/wumpus-hunter', 'people/happy', 'characters/echo', 'nature/sprout', 'characters/ghost', 'characters/parkour-master', 'people/robot'],
        creatures: ['animals/blob', 'characters/wumpus', 'characters/boing', 'characters/zapp', 'animals/bug', 'characters/larry', 'characters/guard', 'characters/bat']
    };
    function imageName(name) {
        name = String(name || '');
        if (IMG[name]) return name;
        var low = name.toLowerCase(), last = low.split('/').pop();
        for (var i = 0; i < WORDS.length; i++) if (last.indexOf(WORDS[i][0]) >= 0) return WORDS[i][1];
        var folder = low.split('/')[0];
        if (SOME[folder] && last) { var h = 0; for (i = 0; i < last.length; i++) h = (h * 31 + last.charCodeAt(i)) >>> 0; return SOME[folder][h % SOME[folder].length]; }
        return FOLDERS[folder] || 'shapes/question';
    }
    // a picture as a canvas
    function canvas(name) {
        var d = IMG[imageName(name)];
        var c = document.createElement('canvas');
        c.width = d.w; c.height = d.h;
        var g = c.getContext('2d');
        LW = d.w > 150 ? 6 : 4.5;
        try { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; d.draw(g); } catch (e) { if (window.console) console.warn('DKMedia', d.name, e); }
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
