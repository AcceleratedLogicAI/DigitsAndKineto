// [2026-12-17] DK CODE LAB: each program's own localStorage. A program runs in a sandbox with no
// storage of its own (its origin is "null"), so the runner gives it a localStorage that
// Code Lab keeps here, in this website's storage, under "dk-codelab-ls:" and the program's id
// ("new-pjs" and so on for one not saved yet). Only strings, at most 100 KB a program and
// 1 MB for all programs together (the oldest go first), so programs can't fill the website's
// storage. The program never sees anything else in it (the D&K key is there).
// Used by codelab.js and full.html.
(function () {
    'use strict';
    var PSTORE = 'dk-codelab-ls:', PSTORE_MAX = 100 * 1024, PSTORE_ALL = 1024 * 1024;
    var storeKeyOk = function (k) { return /^([a-z0-9]{12}|new-(pjs|p5|html))$/.test(String(k)); };
    function storeGet(k) {
        if (!storeKeyOk(k)) return {};
        try { var o = JSON.parse(localStorage.getItem(PSTORE + k)); return o && o.d && typeof o.d === 'object' ? o.d : {}; } catch (e) { return {}; }
    }
    function storeClean(d) {
        if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
        var out = {}, n = 0;
        for (var k in d) {
            if (!Object.prototype.hasOwnProperty.call(d, k)) continue;
            if (typeof d[k] !== 'string') return null;
            n += k.length + d[k].length;
            if (n > PSTORE_MAX) return null;
            out[k] = d[k];
        }
        return out;
    }
    function storePut(k, d) {
        d = storeClean(d);
        if (!d || !storeKeyOk(k)) return;
        try {
            var mine = PSTORE + k, txt = JSON.stringify({ t: Date.now(), d: d }), others = [], total = txt.length;
            for (var i = 0; i < localStorage.length; i++) {
                var lk = localStorage.key(i);
                if (!lk || lk.indexOf(PSTORE) !== 0 || lk === mine) continue;
                var v = localStorage.getItem(lk) || '', t = 0;
                try { t = JSON.parse(v).t || 0; } catch (e) {}
                others.push({ k: lk, n: v.length + lk.length, t: t });
                total += v.length + lk.length;
            }
            others.sort(function (a, b) { return a.t - b.t; });
            while (total > PSTORE_ALL && others.length) { var o = others.shift(); localStorage.removeItem(o.k); total -= o.n; }
            if (Object.keys(d).length) localStorage.setItem(mine, txt); else localStorage.removeItem(mine);
        } catch (e) {}
    }

    window.DKProgramStore = { get: storeGet, put: storePut };
})();
