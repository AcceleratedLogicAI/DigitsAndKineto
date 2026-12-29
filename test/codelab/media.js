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

    // [2026-12-18] The characters of our games, rendered by the games' own drawing code (DASH Parkour, Maze Man 2,
    // Wumpus Hunt): little PNGs, drawn onto the picture's canvas once they've loaded (DKMedia.ready)
    var SPR = {
        'dash': { w: 204, h: 205, about: "Dash, the red square from DASH Parkour", u: 'data:image/png;base64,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' },
        'dash-blue': { w: 204, h: 205, about: "A blue Dash, one of the multiplayer colours", u: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMwAAADNCAMAAADDoG9lAAAAwFBMVEUAeP/+/v4AAAAAAAAAeP8Aef9ztf9Qov+01/8Vg//U6P8Aad8AWr8Ad/8AHkAAPIAAeP8ADyAAd/84ODjY2NgAeP9Hnv8AS58ALWBUVFSGhobB3v8ykv+BvP8AgP+Uxv9sbGyYmJjm6Oq0tLQnJydjrP+jzv8AeP8ojf97e3tLS0sTExMAbf8AAP8A//8Amf8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABJERqTAAAAQHRSTlP+/wD/yCz/////////kP//bv+w//9P//////////8K//////////8V/////woBAQUAAAAAAAAAAAAAAAAAAAAAaCF3+QAAB2FJREFUeNrtneliojAUhSOLoBA2ZalV2lqt3Wbm/d9ubGsRJSE7JZTzu/XwkZtLyMIFxoAERhjtYQ52GkGYJInVkY5WEEapfZAK88eOoAV+UBaM7D8yYOwoAb1QEtliMPbPtkizhWxemDLqFcmJJyo5YEoIeipYssJEoMeKmGBSC/RaVkoN8w5B7wXf6WBsC2ggy6aBiYAmisgw2rAgaK5hINBIsB0mAlopaoPRjOWa5gImBdopxcGUln4wVomBSYCGStAwEdBSEQrmHWiqdwQM1BUGNmFsoK3sBgzUFwZew2jcMOemAfo3zLlpvmGA1rqESfWGSS9gEr1hkjpMCTRXWYNJdYdJazBQdxhYgwHa6wxj6w9jVzCp/jBpBQP1h4EVjKU/jFXBMPzTc+ZMP+Rkz6qui8/iG+ZA9+czZ+POJ2fN3Y0zk8shYHE4wVD1f+eu7lK53TnyUIQs0hMMeSZjNnUnOLlTKc0jahHRwuxvJ226nYqzTAkWe1oYQmbO3AlJrmCwORQWGTk3A9L4fzad0Egk1qRYJCeYtsfM+mlCp6c1L4scC4sMQxFiVVhnfCzZLbVFW6h9w7TE8nxCrzlXx5FmQYJhMuKjkWdBgMnYjHhoHGaLjA9m7U5YdcuYBda3zBbumgdm9jRh1xNThpZq0QoznfCIaTAg1aINJpvwiaHbOJwWGTOMy+nkUgfajNuCFWaP/p3t4+pm92a+7W5eHkUDDRdkjy8ni9XjFv0XezaYGTLNLFcL86zFCuk1p2yaGTIrb68slsikOWOCQd61h7rPp9eDQNPItsDDIMJ5e282db+kDWkaiyXSYktngYVB5JnljYnSzZIzoUm3wMLcNdsFbYS0uqOBuaNlOVpsaSxwMIi+eW/idM+VAuRb4GCaD8wHE68HnjhzBC0yaphGolkuWpwWjUDbkGE2ghZTaphGolmZbVpx5DP5FjiY63jeLlqdFo0OSoaZCFrMaWGeGwMMs12NkQ3xtWYtbPFMCZOxhYBpvjBngEb/fyFYrIgZAAPTcLohOL1SjQRbx7GvBIsb4v3CwDSS2YLgtGMenjUsdgSLBdGCFuaN4GSKw5Ac3qTBmKwwG+bHjCl8v35ly+x+vs/seGEGlc3EnzPEOfSss+fMoEYAjbEZ4UHTeAZwjM1YLea/c9S8YRrTdvE+syVb4GCc/r9pOr9zDoBp6qSD2ZmlyOzMsObN6KcbO5jRXArOaA5rrpluFWApfxVgqWAVALc+c1w8ef0Y4O5eVa7PkCz2v3nlbFhrmpxLwRvAoE1Xq818i/Qu2z4At6t9AIPaoTGsvTPD2tU0rP1mRyv6oL7l3HQqy4IMQ7+B0uXfo+lK2QZKAUO7tXUjsnt2I2ODLg0M3abjDvY1O+STDRQwx8Yh7TgX3kAvwYISRouzAPQwGpzSYIL5OtxyMX+l5vzMxXwdgwUbzOnY0f7z2NE+WwNFWlcWz4yHG8EgTmmOMCPMCDPCjDAjzAgzwowwI8wIM8KMMCPMCDPCjDAjzO+A8bqB8ULTjENPKcmnRQcw3tcWnVghDZ8FD0xw2nAUq4P5tghUw/jV9ilfFQunBQdMXjmFqmDyIcGElUU+wvAEdKAKpugMxquclKWzuLLwOoNRls7ODp09ZxiDgKdXxsphQtWd5ny3CuUwvuI4q/1+3tXYTFnTBJxdhm/UHChtmlrDFB3A1OxilXmZ9VbxvZwF3DeP6bfjTt4089rJg1BZkDFnfj4Yr377fFUscUdzABeevhoW9uTCO6FR1GlyJSxFZ7MzXlynCRWwxB1ONV0Yy8kCoSkUZCLzZpfW4lM19aTCeXsEJgGvaEKZzcI3TqL4KjDlrRTKahddkJfFEoBp0JiFLyXCeMevFs3Hp+kvggvHK0wpLNXHpxP+GeErMfYdL4xNSSwVDJTUbz9xCuqHqI/4d/40D6k/pU/3vDnz+OQ2CZD/6guVCARiRU68AH3qvQXI88MCc1Y+8MTKnADB8jNeiP++QhwURZ77vvclPw/DImj5HkMoWoAGCJef8gpTigKxYcQ/SSVb/FgcRfRV4lyyRbTKmZcL4oiPvJMKRrzGqZcHP4lyqncqrwAVb9+Rs9Z7LkAlqQAdR/PIerP7KkEH5JYGZOKJQ8nFAYH0wsBeXgQ0IL78EsFASZ3T4wMSSxTHReirqXV6KkGppDjYESkPiyI4qSjCMPfVFQarYDQtQH1ViBoMoJ5uVVEXGAModZpcFdRNB1CC9lyE2tK8LuAFTKp/w9QKtye695g6TKp9w9RgdC0RCg0UzEFPmAMSRs9ASw00jI6BBg0cjH4ZLTHwMH81o0n+tsAYB60GAtbBaIPRiuaapQFjlNpEWlIaJBhtchpsXjkCRo/nTWrQwRiH3odacjBoYY6N0+s8YKXoq8bAHKc4eotjRbhrxsL0FQeP0gpznLPpXWKDdtv1tsJ8dB7Ym/axYEq4WBLMR/tEPw9kwcgmXykFzOe4wE4jmPwAk5XAKLVLuqukhDlTlXZnKkvGi2OF6bVGmL7qPzwVqsyA11R+AAAAAElFTkSuQmCC' },
        'dash-hurt': { w: 204, h: 205, about: "Dash, hurt", u: 'data:image/png;base64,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' },
        'ech0': { w: 204, h: 205, about: "ECH0, the racer in blue with red eyes (DASH Parkour)", u: 'data:image/png;base64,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' },
        'parkour-master': { w: 346, h: 177, about: "The Parkour Master, the pink diamond with a cape (DASH Parkour)", u: 'data:image/png;base64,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' },
        'larry': { w: 285, h: 317, about: "Larry, the stitched-up monster (Maze Man 2)", u: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAR0AAAE9CAMAAAABGEZ/AAACQFBMVEUAAABQBApuBw4wAQUVAAGKCxOYEhulGiSyJjBmFRfMOUSZFyBSFAXXx6Hu5cuSIyx1JAGzRgDOVwCVNADCMj3+hwj6dwD+lxPnaAATAAATAAKFLAATAAESERETAAL+tygTAAIUAAGjPAD/xzL/1k7/pBy6MTt3GiKMd2nQspG3qJb+rCF3d3dQNzLV1dXcYQCYlZJsVk7+3GgyKCZpaGcrFRP/0TvBTgCWhneHh4d1ZFpPSUfGuqW3t7aml4Y5NzKmpqbMiXXIqYquUkvHeWq4g21UQzq2ZFn/4XhXV1fk28L/5YqFZFJKJyXFxcW1R0fc07u4O0FiS0Srl1KSODekj4CaVkszIhjJSU3HmH2Fek8gAACvlnmCbmPHWFZrSz7FY1zNnoO9sJ1SOgxzZjiudxisdGSThFHIaWFcUzCTbBnwy0tvIyiwlTmNejfg1r1/ckPKrk95UA7UsDfStU9iSRKGTkPTlyBfSxSnZg7Zv2VEIB+mcF/jx2cAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADPjcdNAAAAwHRSTlMA/////v//////////////////////////LdD/TP9x/46w////////////////////////////////////////////////////////////////////////////CP////////////////////////////////////////////8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADThyMAAAe0ElEQVR42u2diZvTRpqHXZIst5APrgRsjLEb6As60DRHAx3ICYFMEiYhIZlMZnJMstnZ2Z297/3ftw5VqU5VlSTbctMfTx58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' },
        'wumpus': { w: 366, h: 316, about: "The Wumpus, the orange monster you hunt (Wumpus Hunt)", u: 'data:image/png;base64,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' },
        'wumpus-hunter': { w: 242, h: 397, about: "The hunter from Wumpus Hunt, a cyan stick figure", u: 'data:image/png;base64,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' },
        'guard': { w: 408, h: 270, about: "A guard, a blue diamond with a stern face (DASH Parkour)", u: 'data:image/png;base64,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' },
        'zapp': { w: 190, h: 277, about: "Zapp, a spark-topped crawler (DASH Parkour)", u: 'data:image/png;base64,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' },
        'boing': { w: 323, h: 281, about: "A Boing, the blue bouncer on springy arms (DASH Parkour)", u: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAUMAAAEZCAMAAAA6+LekAAAAwFBMVEUAAAAyZLQAlQD+/gBZgsMAlgAAlQAxZLQAlwAxY7MAlgAyZLQyZLQAlwAyZLMxY7QAlgBIdbcwZLTN2SuIpWh0lnlbg4+as1hkiocwW6ixxEMNiDEUgUgobZJVf8GmvE0kcYRPepoHjhnj6hgdeGna4yBskIGUrl2+zjjf5xxAbqdAYL8YflchdXYzZswdeWkAgIBAQL9VVaopbZKAn3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAXWpxsAAAAQHRSTlMA/v7//3HdUUAuv7DPIG+Pnv8T////////DP//////////////////////CP//BcwCBAOi/wAAAAAAAAAAAAAAe83WPQAAC1lJREFUeNrtXdli3DYMlHZNiqLOvX3FjnM2Se/2/7+tTmvX3l2JIsETCvCUhzBLTgDMgCLBLCMjIyPzauuyLIsne/zjmhDRt6uy6Kq6zs+srquuKK8IITV8RVsNgHcCZdUWBORw6BbdJHyvgOwKCu5jK9sqN7aqLQm5/wGsc6DVBOOjfYN44LE3fvvBXbDLHVj3AztjUeWOrCp+TAThWXA4MxKChKJxFDtH8F8UC0KQUNQuSLrco3U/QvnS5p5t9mmxrHLvVpXkhOSKkZ1w5q5Y5AFtngTd5UGtm6GiqfLAVq0pjimeE4BwXiC2eSRriU2IWRKAcC4gqgh5tfJPz/OGcHVxcXG3IhDhEH5H8LsRiOBcePFsd5QTYRCuLl6MiAWkC+9eQeg/mDHrxELDCYP4Id6KRRPCVU4gju7UpARhnq9npGou4kCIUuF0OhAGQxAlORcaEN6FhBBfSiw1IAyL4KOVc0iGcSFElhLbSQjv8py2ZM0jOTqEqKK5moJwFQdCRNHcpgohnmheT1Un8SBEU650CUOIRGkXKUOIRGnX6mQYGcK8xu+GsSFE4Yi1EsK76BAicMRWHcl5AtYidMO7tCBM3hHbxJMhBkesVZGcCISJO2KhdMM8FStwbTakCGHSWw+lyg1X6WCY8h5Yp8qGCUGYcNX8TXUqJCU3zPNvmPT1Kp0CBYW8UW1fpwVhsqyi+B6amBemyyrt6KHrVXIQphrMdY7IakyhnKqVdBlqnsFc4cKwQnRkM1lb09XQOW7edNgw7EjZzFDdXOXo7IrS4fwSYosPw5bU4fwUYo0Pw5ooZXakUmLEsCRanhsxdxgx7IiW50bMNUYMa8JwbhjmKI02YGe2DVvixLAkDAlDwnAGZUpihQphSBgShoQhYUgYEoaE4ZwwJI1NGBKG88CQ9r5oD5a+BdD3FMKQvo3SN3oqVGZ1VoTOLGV0do6IeR4XA+gsMdwawVgvpfwNH4a/PU677xkTUfFjcvFsN1bL2W+3+xBjjuzmee5cRsKxYXzx2iwWc7lZPtrm0veYEzuaPmdNeAQXJ/YGvJbt8sl2+mN2z2O24J99c7IA3gd1xqZfnNkHawiXy0+6Yz69jAGD+OF8DX0TzwdtEuL+BY7le91B718N2tumw6OIDgPhIILwhLh5BcfyXm/M/esxGxfpMCiKjRyBcPEWtJLd8sj2pq5rlkZf2duxdUjfAS0Wo3YLWsrHYzyudcZcH4/5CPrh29GFcBEljr/bOwduuFw+TI95OB0DcsR34yvxGs/9QmUQdfPTKR6H6TGH0zE/OVA2x+YPRKn83cXP5itZncKx/DI96MvZIEAvrJ/Va5FxIIQE8/YMjmlW2Z+P2ToN5f/iOSwhWzDz5hyPg3EoQ+TN28nF8Ca8F4KYeQnAYwD3pUNW9uiJGhCay+yBsJzGY2jM3o3A9guiFoTGNfN2CI+JrZjLoTFb+1p5wPqAogZcM18D8BjE/Tq3r5U9g8gmnJ5LzjmAVYZS21TNfL9cWpPK26etV8n5IpBOFAtdu7GmlEk8BnFfenFDh2Vfs9C3N3YKW2MD7P3goJW7GsWLwpEGGN5a0/KUTw2P2TsWNo7JmS0Wnhzx09Lcp4Z9V38H3MwNHfGKMPpFI0fcDePxYLRpY751c2u2IgcpkZv9ookjbgFxORL/W19u6CKapeEvmjjiCIaXxhLbCMNb0xX1YSPZTCMeAHE5Ev8Hh7sNrlUiN//Fm7QxvDFfEQ9R4wGr5hgYfoCsqA8bySbbN5/d5cPPLjdsnJYrEobhbbqccgtbEQ+krs1pZetOH/7tjVAsaYVDf/GNlcaG1Ck7P9rQ2hHBbqhLzZfu6uVLb6RsRysLuP2itaIHdxg+aP3gL/AVwTZwegsM36W5f/jOYkm9311DzvnphvBfxkfgdPf1rwF7jsPf5c9n7VrfaLohfz7K/Hi4Xb783p816KSIhtQbFJV6p0X6iWm7dkQ9Nzw5C/54yF0+HRAvwIXKDkDmB72rZU/nDE7PXje9H0fU+WeVR28rqLhZAT4g7HSvozRCCO2jvZaO2Fj/v5TADypfzI8s6X1OUd/Oa7hzR+ztlXsH+zh6D/govXFw0VbDFXvH2lA46ZNxAITlDpYO1/Y7LGYasXfh1i3oyx5EVe7dPJYyGc+9Qzfkzu6SfgSc+jgL5o+u7ohOgcjdVcrS3eX6LaDwvQRsfBVuDlkyVxs20uGF3K+QgzOnTPTV3TXbCRC5IzfkTjsUHAB7WDtjRtHvOjARzsLJ9jV3227kK+T81sbQDU0aiKhBlE4YRThu87AFbANeGmbDK2flha7OZg5PTrRGNHsAfBG8dv4IHHPAKtzld4XaIDKvASdoNx56XzDrVMacXn0p9K+B6n9nf/HEex+tgJTkLGxrlMZPF6v9/WZzb3i2X3sMoCOVilekJaMIjO0l124/x3G74T3Gl0hb14dkmJU4zBC2YAI2U1JEs7QJZYGxJ13h/uO6gI+VGPtYVR7OGjG4OGwwNvYrPdwo4eC9XIaxS2fn5T6EgPJRhrF9tk0D7HFaYcBQZhhfWm/9XMzhsCQgMbaYrH11DhAg6AXGnruFr0sRDBLKEmOfzsrb5RwOEdgCY+Pi0t89O2EeyhJjF/LO45VZZq5sBMLOxbXP2+/SOJQ5xlbuhc+729w4lBnC9s+V304WwjSUM4T98B31sR8rVnpDZcMQPm7ReW6pwg3TYYPw1SlnL0U1ZsHMvDfKaXEUyjqswozSocD3MkPtv3urNEmHEuFTNYX/VmfcBHCG73mLKkQPXGHwdxt87/24fZ+nMfCtPkD/uiD6pgvSt1Dqp0PXvaJ/9Y/hr1mInuBcPx1mrq1FpGuUwSx002GfYXs1qQrVWZ3ppkOB7hm5MlSDf6mbDrMM2ZuQXbDO4FyzWO4zbI81r8M9k9Do/TU/Lzi0iAhFEcxCLx1mGa4HDeuQbf6ZVjrsM2QvvBYh3zyRWulQIHsVsgr69A7XivgM2TO53h6ybXRcjIUMZV/6xuOb1DoJsQ/7mo2ft4avAr+j1WtQis8HvlosukYRzHKaUjyGsg994/c5ZTlJKiI8hgWu1+XZJKmwoMrGi76pIjwsyCYpxe+kXOub0u9sGxCGvWcM3dJK63u2copUeFhl455W6izGU7V8ipb9v0VcYCGU0YTYTFBK5t8qJIQymhCFGsM+AIYlEkIZTYhMTSlBXsTuki+U1Y7GtCFOvmy+CjFXoSZmHoVSnOmbNshUGzUxR6IUR/qmDjRVqUJJRKIUR/qmiIih0MyWieubKtRMlTCxaOnQhb4pQ81UqDDs46VDe33TBZtoo0p5PNx77AP2uxWt1L+Hm6lU4MTjUYo1rRQBJ9orcIpJKZa0UoWcJzPDUIScW4mAUEZIhSkwbELODU4rXdBpNmYYBp0b/DTdOuw8uUks92HnBi2b28DTlOO8HB9DWNlch54lM/FDFnp2Req6ZoRU+vFUKULPDqJvquCTbEw4pQk+vTJxXTOSEBWpMvzszPVNF2GSYjTnsejpEKJv1hEmeQKVVDR+aGJMr01b1wy8mCQVLiqiTM9M39RZJGN8JFpZ7Eg21jdFLAy/PyLIH9+IPEdJ8JcXEKPNrkubUHTQjYygEa2sszStaUTkGbRpEwoOqxMnFAxWpE4oGKxKs1BGZWWihTIq65DqmpRsjVfXpGMt6Rrv+oZ0jb2+IV1jrW9I19jrG9I11rRChGJNK0Qo9rRChGJNK0Qo9rRChGJdNlOhnFlfQrsiXGz1Dekaa31DusZe35CusdY3pGvs9Q3pGmt9Q7oGZH+8xvAPwsNW35CusaYVIhR7WiFCsaYVIpTM+mszfVG2phUiFOuymQpl+7KZCmVrfUO6xl7fkK4hIyMLYv8ALwIROfx9pkEAAAAASUVORK5CYII=' },
        'bat': { w: 357, h: 158, about: "A bat, from Wumpus Hunt", u: 'data:image/png;base64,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' },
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
        if (!im.complete || !im.naturalWidth) { g.canvas.__waiting = true; im.addEventListener('load', function () { g.canvas.__redraw && g.canvas.__redraw(); }, { once: true }); return; }
        var f = Math.min(W / s.w, H / s.h) * 0.96;
        g.drawImage(im, (W - s.w * f) / 2, (H - s.h * f) / 2, s.w * f, s.h * f);
    }
    var IMAGES = [
        // the characters of our games (their look comes from the games' own drawing)
        ['characters/dash', 200, 200, 'Dash, the red square from DASH Parkour', function (g) { spr(g, 'dash'); }],
        ['characters/dash-blue', 200, 200, 'A blue Dash, one of the multiplayer colours', function (g) { spr(g, 'dash-blue'); }],
        ['characters/dash-hurt', 200, 200, 'Dash, hurt', function (g) { spr(g, 'dash-hurt'); }],
        // [2026-12-28] ECH0 is spelled with a zero: characters/ech0 in code, ECH0 in the picker (characters/echo still works)
        ['characters/ech0', 200, 200, 'ECH0, the racer in blue with red eyes (DASH Parkour)', function (g) { spr(g, 'ech0'); }],
        ['characters/parkour-master', 240, 200, 'The Parkour Master, the pink diamond with a cape (DASH Parkour)', function (g) { spr(g, 'parkour-master'); }],
        ['characters/larry', 240, 200, 'Larry, the stitched-up monster (Maze Man 2)', function (g) { spr(g, 'larry'); }],
        ['characters/wumpus', 240, 200, 'The Wumpus, the orange monster you hunt (Wumpus Hunt)', function (g) { spr(g, 'wumpus'); }],
        ['characters/wumpus-hunter', 240, 200, 'The hunter from Wumpus Hunt, a cyan stick figure', function (g) { spr(g, 'wumpus-hunter'); }],
        ['characters/guard', 240, 200, 'A guard, a blue diamond with a stern face (DASH Parkour)', function (g) { spr(g, 'guard'); }],
        ['characters/zapp', 240, 200, 'Zapp, a spark-topped crawler (DASH Parkour)', function (g) { spr(g, 'zapp'); }],
        ['characters/boing', 240, 200, 'A Boing, the blue bouncer on springy arms (DASH Parkour)', function (g) { spr(g, 'boing'); }],
        ['characters/bat', 240, 200, 'A bat, from Wumpus Hunt', function (g) { spr(g, 'bat'); }],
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
    // the ghost as Path of Light draws it (its drawSkull and drawEye): a white head and a wavy hem, a black face
    function ghost(g) {
        var s = 175, x = 100, y = 98, k, t;
        g.save();
        g.fillStyle = '#fff';
        g.beginPath();
        for (var a = PI; a <= TAU + 0.001; a += PI / 24) g.lineTo(x + Math.cos(a) * s * 0.55, y - s * 0.08 + Math.sin(a) * s * 0.55);
        g.lineTo(x + s * 0.55, y + s * 0.62);
        for (k = 0; k <= 30; k++) { t = k / 30; g.lineTo(x + s * 0.55 - t * s * 1.1, y + s * 0.62 + Math.sin(t * TAU * 2.5) * s * 0.07); }
        g.closePath(); g.fill();
        g.fillStyle = '#000';
        [[x - s * 0.2, y - s * 0.12, s * 0.13, s * 0.22], [x + s * 0.2, y - s * 0.12, s * 0.13, s * 0.22], [x, y + s * 0.2, s * 0.13, s * 0.17]].forEach(function (e) {
            g.beginPath(); g.ellipse(e[0], e[1], e[2] / 2, e[3] / 2, 0, 0, TAU); g.fill();
        });
        g.restore();
    }

    // a Khan Academy name, or any other, to one of ours: a word in it first, then its folder
    var WORDS = [['grass', 'tiles/grass'], ['stone', 'tiles/stone'], ['rock', 'nature/rock'], ['water', 'tiles/water'], ['dirt', 'tiles/dirt'], ['brick', 'tiles/brick'], ['wall', 'tiles/brick'], ['wood', 'tiles/dirt'], ['plain', 'tiles/grass'],
        ['error', 'characters/error-guy'], ['buddy', 'characters/error-guy'], ['larry', 'characters/larry'], ['wumpus', 'characters/wumpus'], ['hunter', 'characters/wumpus-hunter'], ['ech0', 'characters/ech0'], ['echo', 'characters/ech0'], ['master', 'characters/parkour-master'], ['parkour', 'characters/parkour-master'],
        ['dash', 'characters/dash'], ['guard', 'characters/guard'], ['zapp', 'characters/zapp'], ['boing', 'characters/boing'], ['ghost', 'characters/ghost'],
        ['star', 'items/star'], ['heart', 'items/heart'], ['coin', 'items/coin'], ['gem', 'items/gem'], ['key', 'items/key'], ['chest', 'items/chest'],
        ['tree', 'nature/tree'], ['seed', 'nature/sprout'], ['sprout', 'nature/sprout'], ['leaf', 'nature/sprout'], ['plant', 'nature/sprout'], ['flower', 'nature/flower'], ['cloud', 'nature/cloud'], ['sun', 'nature/sun'], ['moon', 'space/moon'], ['planet', 'space/planet'], ['rocket', 'space/rocket'], ['ship', 'space/rocket'], ['ufo', 'space/ufo'],
        ['cat', 'animals/cat'], ['fish', 'animals/fish'], ['bird', 'animals/bird'], ['bug', 'animals/bug'], ['beetle', 'animals/bug'], ['bat', 'characters/bat'], ['robot', 'people/robot'], ['sad', 'people/sad'], ['character', 'characters/dash'],
        ['night', 'scenes/night'], ['space', 'scenes/space'], ['sea', 'scenes/sea'], ['ocean', 'scenes/sea'], ['beach', 'scenes/sea'], ['apple', 'food/apple'], ['cookie', 'food/cookie']];
    // a folder's name alone gives one of ours, or (avatars, creatures) one of a few picked by the name so different ones differ
    var FOLDERS = { avatars: 'people/happy', creatures: 'animals/blob', cute: 'tiles/grass', space: 'space/planet', landscapes: 'scenes/hills', animals: 'animals/cat', seasonal: 'nature/tree', food: 'food/apple', pixar: 'people/happy', insidethebox: 'people/happy', scratchpads: 'shapes/question' };
    var LABEL = { 'characters/ech0': 'ECH0' };
    var SOME = {
        avatars: ['characters/dash', 'characters/wumpus-hunter', 'people/happy', 'characters/ech0', 'nature/sprout', 'characters/ghost', 'characters/parkour-master', 'people/robot'],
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
        // (label: what the picker shows under a picture, when it isn't the end of its name)
        images: IMAGES.map(function (x) { return { name: x[0], w: x[1], h: x[2], about: x[3], label: LABEL[x[0]] || '' }; }),
        sounds: SOUNDS.map(function (x) { return { name: x[0], about: x[1] }; }),
        imageName: imageName,
        soundName: soundName,
        canvas: canvas,
        ready: Promise.all(sprReady), // (the pictures of the owner's own art, decoded: a program waits for it)
        play: play
    };
})();
