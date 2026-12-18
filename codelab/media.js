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

    // [2026-12-18] The owner's own art, cut from the games' covers and the Mega Multiplayer picture:
    // little PNGs, drawn onto the picture's canvas once they've loaded (DKMedia.ready)
    var SPR = {
        'dash': { w: 200, h: 200, about: "Dash, the red square from DASH Parkour (the cover art)", u: 'data:image/png;base64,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' },
        'larry': { w: 176, h: 200, about: "Larry, the stitched-up monster from Maze Man 2", u: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAALAAAADICAMAAAB/GJvAAAACWFBMVEUnGiSaYyEmIR8hGh8MYGUeIShgUlNPIiWwm1loTlBwUhS6lTG3bmBEHR8sQUfKsmX/AABPHkwIcJAONUJALTA3Q08PNUaZZmYAVaqLi3ODOkG/v79///9fU1RMP0CfoKAAAP9BLzEPPVAA/wAAAABQBApvBw4wAgWKCxQWAQKXEhulGiSxJS9oFRhSFQqUGSIuFhbLOURzJgEsAACPNgBQNzOUJCwTAQMVAgOqSABLJyYUAgPEZgY3JyZvV04SAgOMd2u2p5XEdxG2MjoVAwS5VQEVAwSrmIjw58zCMj05OTnEmCmYhnXEhhvTxrAqJiZzGiFwKCwtFharhnN3ZFYbHBxRSUbMp4mwRUXBXAFoS0TGuKSKZ1ptaWbIh3N3dXNUQzdWVVaBLgGPNjYuJBnIeGqdQAA5NjOyWVGtd2TIlXwoFhhvNDVYWFe2aAzm3MMZExXGR0vKs5jPm4GhFB4pFhdmQz2LiYcsGhooFRjCLjq1lzfHoTOblYu0Z1p8AADIWVc4JSg1JyiTWU4sFxnd0rr79dmFbGFMSEo3Jic2JSdIJiYyHiAiDA69sZ0pFhji1r4iDQ9VAADHamFJODt/f3+4ta+0lnrFp0oqFyY4KSw2JyohDRDCjCBENTZWQhORRkUhDQ5VRUdZS01sZmb//uOtiipWSUpZTU2ZhDguHSGxmEr///9HNjlDMzXPs1NFNTfDZFxaUjl4PDxuWlqmpaVxZDiNQzuPYhSZhkq7OEG7oUhiV1dkVy5tYWFVRUcUExhJOBAaFhUxHiFkWVmkjoCIeESFdDfDSO6mAAAAyHRSTlMa/+ecDGJ28f8a////Kff/ARTPH1RAhQUDC/8EArXR/wGB2gEA/v7+//z////////9//8H//7/UI///s7//P8u/////7H/cP///wT/////Cv//Dv//Cf7/////////////B////////////63/////+/////9w//8sy///////Av8xTf9K////DsqVCv5v/4z/jAP/GAL///8Uc65N/zL//8iRtBH//00q/3P/AVRq/7X//wQP/////////zT/KsVQ/y20TP///xdwt/gAABudSURBVHjazZ2HfxNXuoYNSTab7e32fq9Goxm1wfJIQkIN25KxheSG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' },
        'wumpus': { w: 200, h: 172, about: "The Wumpus, from Wumpus Hunt (the cover art)", u: 'data:image/png;base64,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' },
        'wumpus-hunter': { w: 150, h: 200, about: "The hunter with the bow, from Wumpus Hunt (the cover art)", u: 'data:image/png;base64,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' },
        'dash-blue': { w: 200, h: 200, about: "Blue Dash skin (Mega Multiplayer)", u: 'data:image/png;base64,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' },
        'parkour-master': { w: 200, h: 172, about: "The Parkour Master, the pink diamond (Mega Multiplayer)", u: 'data:image/png;base64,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' }
    };
    var sprReady = [];
    Object.keys(SPR).forEach(function (k) {
        var im = SPR[k].img = new Image();
        im.src = SPR[k].u;
        if (im.decode) sprReady.push(im.decode().catch(function () {}));
    });
    // a sprite, as big as fits the picture and in the middle
    function spr(g, k) {
        var s = SPR[k], im = s.img, W = g.canvas.width, H = g.canvas.height;
        if (!im.complete || !im.naturalWidth) { im.addEventListener('load', function () { g.canvas.__redraw && g.canvas.__redraw(); }, { once: true }); return; }
        var f = Math.min(W / s.w, H / s.h) * 0.96;
        g.drawImage(im, (W - s.w * f) / 2, (H - s.h * f) / 2, s.w * f, s.h * f);
    }
    var IMAGES = [
        // the characters of our games (their look comes from the games' own drawing)
        ['characters/dash', 200, 200, 'Dash, the red square from DASH Parkour', function (g) { spr(g, 'dash'); }],
        ['characters/dash-blue', 200, 200, 'A blue Dash, one of the skins from Mega Multiplayer', function (g) { spr(g, 'dash-blue'); }],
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
        ['characters/parkour-master', 240, 200, 'The Parkour Master, the pink diamond with a cape', function (g) { spr(g, 'parkour-master'); }],
        ['characters/larry', 200, 200, 'Larry, the stitched-up monster from Maze Man 2', function (g) { spr(g, 'larry'); }],
        ['characters/wumpus', 200, 200, 'The Wumpus, the orange monster you hunt', function (g) { spr(g, 'wumpus'); }],
        ['characters/wumpus-hunter', 200, 200, 'The hunter from Wumpus Hunt, a cyan stick figure', function (g) { spr(g, 'wumpus-hunter'); }],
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
        c.__redraw = function () { try { d.draw(g); } catch (e) {} }; // (a picture of the owner's own art, once it has loaded)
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
        ready: Promise.all(sprReady), // (the pictures of the owner's own art, decoded: a program waits for it)
        play: play
    };
})();
