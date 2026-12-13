/* dk-multiplayer.js: Digits & Kineto multiplayer for any game (ES5, no UI).
 *
 * Taken out of DASH Parkour so other games can have the same multiplayer. It holds
 * the logic only: each game draws its own lobby, chat and lists.
 *
 *   window.DashNet   peer-to-peer links (WebRTC) with invite / reply codes
 *   window.DKMP      everything else: DKMP.session(cfg) makes a game's connection
 *
 * The words, message names and packing here are what games already out there send
 * and read: change nothing in them without a new protocol version (cv).
 * How to use it: see the notes above DKMP.session below.
 */

/* DashNet: tiny serverless WebRTC links for DASH Parkour (ES5).
 * Signalling is done by hand: the host gives an "invite code", the joiner
 * answers with a "reply code". Both codes are packed binary SDP essentials
 * (DTLS fingerprint + candidates) in Crockford base32, grouped for reading
 * aloud. Everything else in the SDP is rebuilt from a fixed template. */
(function () {
  "use strict";
  var B32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  var STUN = [{ urls: "stun:stun.l.google.com:19302" }];
  // [v1.5] + a relay (TURN) from the party server when it has one: players whose
  // networks block a direct link go through it (direct links are still tried first)
  var ICE = STUN;

  function b32encode(bytes) {
    var out = "", bits = 0, val = 0, i;
    for (i = 0; i < bytes.length; i++) {
      val = (val << 8) | bytes[i];
      bits += 8;
      while (bits >= 5) {
        out += B32.charAt((val >>> (bits - 5)) & 31);
        bits -= 5;
      }
      val &= (1 << bits) - 1;
    }
    if (bits > 0) out += B32.charAt((val << (5 - bits)) & 31);
    return out;
  }
  function b32decode(str) {
    var s = String(str).toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/[IL]/g, "1").replace(/O/g, "0").replace(/U/g, "V");
    var out = [], bits = 0, val = 0, i, c;
    for (i = 0; i < s.length; i++) {
      c = B32.indexOf(s.charAt(i));
      if (c < 0) throw new Error("bad character");
      val = (val << 5) | c;
      bits += 5;
      if (bits >= 8) {
        out.push((val >>> (bits - 8)) & 255);
        bits -= 8;
        val &= (1 << bits) - 1;
      }
    }
    return out;
  }
  function group(code) {
    return code.replace(/(.{5})(?=.)/g, "$1-");
  }
  function hex2(b) { return (b < 16 ? "0" : "") + b.toString(16).toUpperCase(); }

  // ICE credentials are derived from the fingerprint (+ an invite slot), so they
  // never have to be sent. (Older browsers that refuse SDP edits send them.)
  function deriveCreds(fp, slot) {
    var h = [], i, a = 2166136261 >>> 0;
    for (i = 0; i < 40; i++) {
      a ^= fp[i % fp.length] ^ (slot * 31 + i);
      a = Math.imul(a, 16777619) >>> 0;
      h.push(a & 255);
    }
    return { ufrag: b32encode(h.slice(0, 3)).slice(0, 4).toLowerCase(), pwd: b32encode(h.slice(3, 21)).slice(0, 26).toLowerCase() };
  }
  function parseSdp(sdp) {
    var r = { fp: null, ufrag: null, pwd: null, cands: [], relays: [] };
    sdp.split(/\r?\n/).forEach(function (line) {
      var m;
      if ((m = /^a=fingerprint:sha-256 ([0-9A-Fa-f:]+)/.exec(line))) r.fp = m[1].split(":").map(function (x) { return parseInt(x, 16); });
      else if ((m = /^a=ice-ufrag:(\S+)/.exec(line))) r.ufrag = m[1];
      else if ((m = /^a=ice-pwd:(\S+)/.exec(line))) r.pwd = m[1];
      else if ((m = /^a=candidate:\S+ 1 udp (\d+) (\S+) (\d+) typ (host|srflx|relay)/i.exec(line))) {
        var cnd = { pri: +m[1], addr: m[2], port: +m[3], type: m[4].toLowerCase() };
        if (cnd.type === "relay") r.relays.push(cnd); else r.cands.push(cnd);
      }
    });
    return r;
  }
  function ip4bytes(a) {
    var p = a.split(".");
    if (p.length !== 4) return null;
    return p.map(function (x) { return +x & 255; });
  }
  // IPv6 text <-> 16 bytes
  function ip6bytes(a) {
    if (a.indexOf(":") < 0 || /[^0-9a-f:]/i.test(a)) return null;
    var parts = a.split("::");
    if (parts.length > 2) return null;
    var head = parts[0] ? parts[0].split(":") : [], tail = parts.length === 2 && parts[1] ? parts[1].split(":") : [];
    var fill = 8 - head.length - tail.length;
    if (fill < 0 || (parts.length === 1 && fill !== 0)) return null;
    var groups = head.concat(new Array(fill + 1).join("0").split("").map(function () { return "0"; })).concat(tail);
    if (groups.length !== 8) return null;
    var out = [];
    for (var i = 0; i < 8; i++) {
      var v = parseInt(groups[i], 16);
      if (!(v >= 0 && v <= 65535)) return null;
      out.push(v >> 8, v & 255);
    }
    return out;
  }
  function ip6str(b) {
    var g = [];
    for (var i = 0; i < 16; i += 2) g.push(((b[i] << 8) | b[i + 1]).toString(16));
    return g.join(":");
  }
  // ---------------------------------------------------------------------------
  // Code format (version 2)
  // The payload is a bit stream:  version(2) kind(1) explicitCreds(1) slot(3)
  //   fingerprint(256)  [ufrag/pwd if explicit]  candidates...
  // each candidate = tag(2) + address + port(16):
  //   tag 1 = host IPv4 (32 bits), 2 = public/srflx IPv4 (32), 3 = mDNS name
  //   (a random v4 UUID: 122 bits, the 6 fixed bits are not sent).
  // The bits are cut into 10-bit symbols (= exactly two base32 characters) and
  // protected by a Reed-Solomon code over GF(1024) with 4 check symbols, so a
  // code with up to 2 wrong characters, or 1 missing/extra character (plus 1
  // wrong one), is repaired automatically.
  // ---------------------------------------------------------------------------
  var NSYM = 4;
  var GF_EXP = new Array(2046), GF_LOG = new Array(1024);
  (function () {
    var x = 1, i;
    for (i = 0; i < 1023; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 1024) x ^= 0x409; // x^10 + x^3 + 1
    }
    for (i = 1023; i < 2046; i++) GF_EXP[i] = GF_EXP[i - 1023];
  }());
  function gmul(a, b) { return a && b ? GF_EXP[GF_LOG[a] + GF_LOG[b]] : 0; }
  function gdiv(a, b) { return a ? GF_EXP[(GF_LOG[a] + 1023 - GF_LOG[b]) % 1023] : 0; }
  function gpow2(e) { return GF_EXP[((e % 1023) + 1023) % 1023]; } // alpha^e
  var GEN = (function () { // product of (x - alpha^i), i = 0..NSYM-1, highest degree first
    var g = [1], i, j;
    for (i = 0; i < NSYM; i++) {
      var r = [], a = gpow2(i);
      for (j = 0; j <= g.length; j++) r.push((j < g.length ? g[j] : 0) ^ (j > 0 ? gmul(g[j - 1], a) : 0));
      g = r;
    }
    return g;
  }());
  function rsEncode(data) {
    var buf = data.concat([0, 0, 0, 0]), i, j;
    for (i = 0; i < data.length; i++) {
      var c = buf[i];
      if (c) for (j = 1; j < GEN.length; j++) buf[i + j] ^= gmul(GEN[j], c);
    }
    return data.concat(buf.slice(data.length));
  }
  function syndromes(w) {
    var S = [], j, k;
    for (j = 0; j < NSYM; j++) {
      var a = gpow2(j), v = 0;
      for (k = 0; k < w.length; k++) v = gmul(v, a) ^ w[k];
      S.push(v);
    }
    return S;
  }
  // Correct up to 2 symbol errors. Returns {w, pos:[...]} or null.
  function rsCorrect(w0) {
    var w = w0.slice(0), n = w.length, S = syndromes(w), k;
    if (!(S[0] | S[1] | S[2] | S[3])) return { w: w, pos: [] };
    var locs = [];
    // one error: S_j = e * X^j
    if (S[0] && gmul(S[1], S[1]) === gmul(S[0], S[2]) && gmul(S[2], S[2]) === gmul(S[1], S[3])) {
      var X = gdiv(S[1], S[0]), p = n - 1 - GF_LOG[X];
      if (S[1] && p >= 0 && p < n) { w[p] ^= S[0]; locs = [p]; }
    }
    if (!locs.length) {
      // two errors (Peterson): locator 1 + L1 x + L2 x^2
      var det = gmul(S[1], S[1]) ^ gmul(S[0], S[2]);
      if (!det) return null;
      var L1 = gdiv(gmul(S[2], S[1]) ^ gmul(S[0], S[3]), det);
      var L2 = gdiv(gmul(S[1], S[3]) ^ gmul(S[2], S[2]), det);
      var Xs = [];
      for (k = 0; k < n; k++) { // position k has X = alpha^(n-1-k); root of the locator at X^-1
        var xi = gpow2(-(n - 1 - k));
        if ((1 ^ gmul(L1, xi) ^ gmul(L2, gmul(xi, xi))) === 0) { Xs.push(gpow2(n - 1 - k)); locs.push(k); }
      }
      if (locs.length !== 2) return null;
      var e1 = gdiv(S[1] ^ gmul(S[0], Xs[1]), Xs[0] ^ Xs[1]);
      w[locs[0]] ^= e1;
      w[locs[1]] ^= S[0] ^ e1;
    }
    S = syndromes(w);
    if (S[0] | S[1] | S[2] | S[3]) return null;
    return { w: w, pos: locs };
  }

  // bit helpers
  function BitW() { this.b = []; }
  BitW.prototype.put = function (v, n) { for (var i = n - 1; i >= 0; i--) this.b.push(Math.floor(v / Math.pow(2, i)) % 2); };
  BitW.prototype.bytes = function (arr) { for (var i = 0; i < arr.length; i++) this.put(arr[i], 8); };
  function BitR(b) { this.b = b; this.i = 0; }
  BitR.prototype.left = function () { return this.b.length - this.i; };
  BitR.prototype.get = function (n) { var v = 0; for (var k = 0; k < n; k++) v = v * 2 + this.b[this.i++]; return v; };

  function uuidPack(addr) { // 122 bits of a v4 uuid, as 4-bit nibble list minus fixed bits
    var m = /^([0-9a-f]{8})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{12})\.local$/i.exec(addr);
    if (!m) return null;
    var h = m.slice(1).join("").toLowerCase();
    if (h.charAt(12) !== "4" || "89ab".indexOf(h.charAt(16)) < 0) return null;
    return h;
  }
  function candOk(c) { return ip4bytes(c.addr) || uuidPack(c.addr); }
  // Pick the few candidates worth sending: one public (srflx) and one local.
  function pickCands(list) {
    var srflx = null, srflx6 = null, host4 = null, mdns = null, host6 = null;
    // best first: the browser ranks the main Wi-Fi/Ethernet adapter above VPNs etc.
    list = list.slice(0).sort(function (a, b) { return (b.pri || 0) - (a.pri || 0); });
    list.forEach(function (c) {
      if (c.type === "srflx" && !srflx && ip4bytes(c.addr)) srflx = c;
      if (c.type === "srflx" && !srflx6 && ip6bytes(c.addr)) srflx6 = c;
      if (c.type === "host" && !host4 && ip4bytes(c.addr)) host4 = c;
      if (c.type === "host" && !mdns && uuidPack(c.addr)) mdns = c;
      if (c.type === "host" && !host6 && ip6bytes(c.addr)) host6 = c;
    });
    var out = [];
    // a public address: IPv4 if there is one, else IPv6 (IPv6-only networks)
    if (srflx) out.push(srflx); else if (srflx6) out.push(srflx6);
    if (host4) out.push(host4); else if (mdns) out.push(mdns); else if (host6) out.push(host6);
    // An IPv6 address from the internet range (2000::/3) is public by itself, with
    // no NAT in the way, so it often connects where IPv4 can't. Sent as well.
    if (host6 && out.indexOf(host6) < 0 && isGlobal6(host6.addr) && out.length < 3) out.push(host6);
    return out;
  }
  function isGlobal6(a) { var b = ip6bytes(a); return !!b && (b[0] & 0xe0) === 0x20; }
  var CODE_VERSION = 2;
  // kind: 0 = invite (offer), 1 = reply (answer)
  // which: "all" (default) = a public and a local address; "noraw" = the same
  // but never a real local IPv4 (only the browser's private ".local" name);
  // "public" = only the public address (a local one only if there is no public
  // address at all). Local addresses only matter on the same network, and the
  // ".local" name alone is 25 characters, so leaving it out makes codes much shorter.
  // relay: also the relay (TURN) addresses, at the end. Only when the other game can
  // read them: older games reject a code with anything after the last address.
  function packCode(kind, slot, sdp, explicitCreds, which, no6, relay) {
    if (which === true) which = "noraw";
    var info = parseSdp(sdp);
    if (!info.fp || info.fp.length !== 32) throw new Error("no sha-256 fingerprint");
    var w = new BitW(), i;
    w.put(CODE_VERSION, 2);
    w.put(kind, 1);
    w.put(explicitCreds ? 1 : 0, 1);
    w.put(slot & 7, 3);
    w.bytes(info.fp);
    if (explicitCreds) {
      [info.ufrag, info.pwd].forEach(function (s) {
        w.put(s.length, 8);
        for (var q = 0; q < s.length; q++) w.put(s.charCodeAt(q) & 127, 7);
      });
    }
    var send = pickCands(which === "noraw" || which === "public" ? info.cands.filter(function (c) { return !(c.type === "host" && ip4bytes(c.addr)); }) : info.cands);
    if (which === "public" && send.length > 1 && send[0].type === "srflx") send = send.filter(function (c, k) { return k === 0 || (c.type === "host" && isGlobal6(c.addr)); });
    // no6: the other side has no IPv6, so ours would be no use to it
    if (no6 && send.length > 1) send = send.filter(function (c, k) { return k === 0 || !(c.type === "host" && isGlobal6(c.addr)); });
    // Replies carry the joiner's local address too: on the same Wi-Fi the host
    // can then reach the joiner directly, even when only one side can look up
    // the other's private ".local" name.
    var pubPort = -1;
    send.forEach(function (c) {
      var ip = ip4bytes(c.addr), ip6 = ip ? null : ip6bytes(c.addr);
      if (ip) {
        w.put(c.type === "srflx" ? 2 : 1, 2);
        w.bytes(ip);
      } else if (ip6) {
        w.put(0, 2); // escape: extended candidate
        w.put(c.type === "srflx" ? 1 : 2, 2); // 1 = public IPv6, 2 = local IPv6
        w.bytes(ip6);
      } else {
        var h = uuidPack(c.addr);
        w.put(3, 2);
        for (i = 0; i < 32; i++) {
          var nib = parseInt(h.charAt(i), 16);
          if (i === 12) continue; // version nibble "4"
          if (i === 16) w.put(nib & 3, 2); // variant: top bits are always 10
          else w.put(nib, 4);
        }
      }
      // most home routers keep the port, so a local candidate after the public
      // one usually just says "same port" (1 bit instead of 16)
      if (c.type === "srflx") {
        w.put(c.port, 16);
        pubPort = c.port;
      } else if (pubPort >= 0) {
        w.put(c.port === pubPort ? 1 : 0, 1);
        if (c.port !== pubPort) w.put(c.port, 16);
      } else {
        w.put(c.port, 16);
      }
    });
    if (relay) {
      var rseen = {}, rn = 0;
      info.relays.slice(0).sort(function (a, b) { return (b.pri || 0) - (a.pri || 0); }).forEach(function (c) {
        var ip = ip4bytes(c.addr), ip6 = ip ? null : ip6bytes(c.addr);
        if ((!ip && !ip6) || rseen[c.addr + ":" + c.port] || rn >= 2) return;
        rseen[c.addr + ":" + c.port] = true;
        rn++;
        w.put(0, 2); // escape: extended candidate
        w.put(3, 2); // 3 = relay
        w.put(ip6 ? 1 : 0, 1);
        w.bytes(ip || ip6);
        w.put(c.port, 16);
      });
    }
    while (w.b.length % 10) w.b.push(0);
    var data = [];
    for (i = 0; i < w.b.length; i += 10) {
      var v = 0;
      for (var k = 0; k < 10; k++) v = v * 2 + w.b[i + k];
      data.push(v);
    }
    return symbolsToCode(rsEncode(data));
  }
  function symbolsToCode(sym) {
    var out = "";
    sym.forEach(function (v) { out += B32.charAt(v >> 5) + B32.charAt(v & 31); });
    return group(out);
  }
  function normalize(code) {
    return String(code).toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/[IL]/g, "1").replace(/O/g, "0").replace(/U/g, "V");
  }
  // Parse the payload; null if it is not a well-formed code.
  function parsePayload(sym) {
    var bits = [], i, k;
    for (i = 0; i < sym.length; i++) for (k = 9; k >= 0; k--) bits.push((sym[i] >> k) & 1);
    var r = new BitR(bits);
    if (r.left() < 263) return null;
    if (r.get(2) !== CODE_VERSION) return { wrongVersion: true };
    var out = { kind: r.get(1), explicit: r.get(1), slot: r.get(3), fp: [], cands: [], relays: [] };
    for (i = 0; i < 32; i++) out.fp.push(r.get(8));
    if (out.explicit) {
      var take = function () {
        if (r.left() < 8) return null;
        var L = r.get(8), s = "";
        if (r.left() < L * 7) return null;
        for (var q = 0; q < L; q++) s += String.fromCharCode(r.get(7));
        return s;
      };
      out.ufrag = take();
      out.pwd = take();
      if (!out.ufrag || !out.pwd) return null;
    } else {
      var cr = deriveCreds(out.fp, out.slot);
      out.ufrag = cr.ufrag;
      out.pwd = cr.pwd;
    }
    var pubPort = -1;
    while (r.left() >= 2) {
      var save = r.i, tag = r.get(2), v6 = false;
      if (tag === 0) {
        // padding (fewer than 10 bits, all zero) or an extended candidate
        if (r.left() < 2) { r.i = save; break; }
        var sub = r.get(2);
        if (sub === 3) {
          // [v1.5] a relay address
          if (r.left() < 1) { r.i = save; break; }
          var r6 = r.get(1), rb = [];
          if (r.left() < (r6 ? 128 : 32) + 16) { r.i = save; break; }
          for (i = 0; i < (r6 ? 16 : 4); i++) rb.push(r.get(8));
          var rport = r.get(16);
          if (!rport) return null;
          out.relays.push({ type: "relay", addr: r6 ? ip6str(rb) : rb.join("."), port: rport });
          if (out.relays.length > 2) return null;
          continue;
        }
        if (sub !== 1 && sub !== 2 || r.left() < 128 + 1) { r.i = save; break; }
        tag = sub === 1 ? 2 : 1;
        v6 = true;
      }
      var addr;
      if (v6) {
        var bb = [];
        for (i = 0; i < 16; i++) bb.push(r.get(8));
        addr = ip6str(bb);
      } else if (tag === 3) {
        if (r.left() < 122) return null;
        var h = "";
        for (i = 0; i < 32; i++) {
          if (i === 12) h += "4";
          else if (i === 16) h += (8 + r.get(2)).toString(16);
          else h += r.get(4).toString(16);
        }
        addr = h.substr(0, 8) + "-" + h.substr(8, 4) + "-" + h.substr(12, 4) + "-" + h.substr(16, 4) + "-" + h.substr(20) + ".local";
      } else {
        if (r.left() < 32) return null;
        addr = [r.get(8), r.get(8), r.get(8), r.get(8)].join(".");
      }
      var port;
      if (tag !== 2 && pubPort >= 0) {
        if (!r.left()) return null;
        port = r.get(1) ? pubPort : r.left() >= 16 ? r.get(16) : 0;
      } else {
        if (r.left() < 16) return null;
        port = r.get(16);
      }
      if (tag === 2) pubPort = port;
      if (!port) return null;
      out.cands.push({ type: tag === 2 ? "srflx" : "host", addr: addr, port: port });
      if (out.cands.length > 3) return null;
    }
    // what is left is padding and must be zero (an extra consistency check)
    if (r.left() >= 10) return null;
    while (r.left()) if (r.get(1)) return null;
    return out;
  }
  function decodeChars(s, maxErr, mustHit) {
    if (s.length % 2 || s.length < 2 * (27 + NSYM)) return null;
    var sym = [], i;
    for (i = 0; i < s.length; i += 2) sym.push(B32.indexOf(s.charAt(i)) * 32 + B32.indexOf(s.charAt(i + 1)));
    var fixed = rsCorrect(sym);
    if (!fixed || fixed.pos.length > maxErr) return null;
    if (mustHit !== undefined && fixed.pos.length === 2 && fixed.pos.indexOf(mustHit) < 0) return null;
    var info = parsePayload(fixed.w.slice(0, fixed.w.length - NSYM));
    if (!info) return null;
    info.fixes = fixed.pos.length;
    info.pos = fixed.pos;
    info.code = symbolsToCode(fixed.w);
    return info;
  }
  function unpackCode(code) {
    var s = normalize(code), i, r;
    for (i = 0; i < s.length; i++) if (B32.indexOf(s.charAt(i)) < 0) throw new Error("That code has a character that can't be in a code.");
    if (!s.length) throw new Error("Type or paste a code first.");
    r = decodeChars(s, 2);
    if (!r) {
      // a missing or an extra character: try every position
      var found = {}, list = [], add = function (x, hit) {
        if (!x || x.wrongVersion) return;
        // the missing/extra character counts once (the filled-in gap may also
        // show up as a corrected symbol)
        x.fixes = x.pos.length + (hit !== undefined && x.pos.indexOf(hit) >= 0 ? 0 : 1);
        if (!found[x.code]) { found[x.code] = true; list.push(x); }
      };
      for (i = 0; i <= s.length; i++) add(decodeChars(s.slice(0, i) + "0" + s.slice(i), 2, i >> 1), i >> 1);
      for (i = 0; i < s.length; i++) add(decodeChars(s.slice(0, i) + s.slice(i + 1), 1));
      if (list.length === 1) r = list[0];
    }
    if (!r) throw new Error(s.length < 60 ? "That code looks too short. Check for missing parts." : "That code has too many typos to repair. Check it and try again.");
    if (r.wrongVersion) throw new Error("This code is from a different game version.");
    return r;
  }
  function buildSdp(info, setup) {
    var L = ["v=0", "o=- " + (1000 + info.slot) + " 2 IN IP4 127.0.0.1", "s=-", "t=0 0", "a=group:BUNDLE 0", "a=msid-semantic: WMS",
      "m=application 9 UDP/DTLS/SCTP webrtc-datachannel", "c=IN IP4 0.0.0.0"];
    info.cands.concat(info.relays || []).forEach(function (c, k) {
      var pri = c.type === "host" ? 2122260223 - k : c.type === "relay" ? 41885439 - k : 1686052607 - k;
      L.push("a=candidate:" + (k + 1) + " 1 udp " + pri + " " + c.addr + " " + c.port + " typ " + c.type + (c.type !== "host" ? " raddr 0.0.0.0 rport 0" : "") + " generation 0");
    });
    L.push("a=ice-ufrag:" + info.ufrag, "a=ice-pwd:" + info.pwd, "a=ice-options:trickle",
      "a=fingerprint:sha-256 " + info.fp.map(hex2).join(":"), "a=setup:" + setup, "a=mid:0", "a=sctp-port:5000", "a=max-message-size:262144");
    return L.join("\r\n") + "\r\n";
  }
  function setCreds(sdp, cr) {
    return sdp.replace(/a=ice-ufrag:\S+/g, "a=ice-ufrag:" + cr.ufrag).replace(/a=ice-pwd:\S+/g, "a=ice-pwd:" + cr.pwd);
  }
  function waitIce(pc, ms) {
    return new Promise(function (res) {
      if (pc.iceGatheringState === "complete") return res();
      var done = false, t, early = null;
      function fin() { if (done) return; done = true; clearTimeout(t); clearTimeout(early); res(); }
      pc.addEventListener("icegatheringstatechange", function () { if (pc.iceGatheringState === "complete") fin(); });
      // Once a public address AND a local one are known we have all we send; don't
      // wait for slow servers. [v1.5] On phones the local address (a ".local" name)
      // often comes AFTER the public one; finishing 0.7 s after the public one left
      // it out, and Same Wi-Fi then failed on routers that can't loop back to their
      // own public address. So wait for a local one too (2 s at most).
      // [v1.5] with a relay server, its address too (it can take a moment longer)
      var pub = false, local = false, soon = false, relay = !pc.__wantRelay;
      pc.addEventListener("icecandidate", function (e) {
        if (!e.candidate) return;
        var c = e.candidate.candidate;
        if (/ typ srflx /.test(c)) pub = true;
        if (/ typ host /.test(c)) local = true;
        if (/ typ relay /.test(c)) relay = true;
        if (pub && local && relay && !soon) { soon = true; clearTimeout(early); early = setTimeout(fin, 250); }
        else if ((pub || relay) && !early) early = setTimeout(fin, pc.__wantRelay ? 3000 : 2000);
      });
      t = setTimeout(fin, pc.__wantRelay ? Math.max(ms, 5000) : ms);
    });
  }
  // Apply our own description, trying derived credentials first.
  function setLocalWithCreds(pc, desc, slot, fpFromSdp) {
    var cr = deriveCreds(fpFromSdp, slot);
    var munged = { type: desc.type, sdp: setCreds(desc.sdp, cr) };
    return pc.setLocalDescription(munged).then(function () { return false; }, function () {
      return pc.setLocalDescription(desc).then(function () { return true; });
    });
  }

  var certPromise = null;
  function myCert() {
    if (!certPromise) {
      certPromise = RTCPeerConnection.generateCertificate ? RTCPeerConnection.generateCertificate({ name: "ECDSA", namedCurve: "P-256" }).catch(function () { return null; }) : Promise.resolve(null);
    }
    return certPromise;
  }
  function newPc(cert) {
    var cfg = { iceServers: ICE };
    if (cert) cfg.certificates = [cert];
    // [v1.6] the page opened with ?relaytest: links may ONLY go through the relay
    // (to see that the party server's relay works; does nothing without one)
    if (ICE !== STUN && typeof location !== "undefined" && /[?&]relaytest\b/.test(location.search)) cfg.iceTransportPolicy = "relay";
    var pc = new RTCPeerConnection(cfg);
    pc.__wantRelay = ICE !== STUN;
    // Connection timeline for "COPY CONNECTION DETAILS"
    var t0 = Date.now();
    pc.__log = [];
    var note = function (s) { if (pc.__log.length < 40) pc.__log.push(((Date.now() - t0) / 1000).toFixed(1) + "s " + s); };
    pc.addEventListener("iceconnectionstatechange", function () {
      note("ice " + pc.iceConnectionState);
      if (pc.iceConnectionState === "connected" || pc.iceConnectionState === "disconnected" || pc.iceConnectionState === "failed") snapStats(pc, note);
    });
    pc.addEventListener("connectionstatechange", function () { note("conn " + pc.connectionState); });
    pc.addEventListener("signalingstatechange", function () { note("sig " + pc.signalingState); });
    pc.addEventListener("datachannel", function () { note("channel offered"); });
    return pc;
  }
  function candKind(c) {
    if (!c) return "?";
    var a = c.address || c.ip || "";
    return (c.candidateType || "?") + "/" + (c.protocol || "") + (/\.local$/.test(a) ? "/mdns" : a.indexOf(":") >= 0 ? "/v6" : a ? "/v4" : "") + ":" + (c.port || "");
  }
  function snapStats(pc, note) {
    if (!pc.getStats) return;
    pc.getStats().then(function (st) {
      var cands = {}, pairs = [], dtls = "";
      st.forEach(function (v) {
        if (v.type === "local-candidate" || v.type === "remote-candidate") cands[v.id] = v;
        if (v.type === "transport") dtls = (v.dtlsState || "") + (v.selectedCandidatePairId ? " sel" : "");
      });
      st.forEach(function (v) {
        if (v.type === "candidate-pair" && pairs.length < 6) pairs.push(candKind(cands[v.localCandidateId]) + ">" + candKind(cands[v.remoteCandidateId]) + " " + v.state + (v.nominated ? "*" : "") + " q" + (v.requestsSent || 0) + "/r" + (v.responsesReceived || 0) + "/in" + (v.requestsReceived || 0));
      });
      note("dtls " + dtls + " | " + (pairs.join("; ") || "no pairs"));
    }, function () {});
  }

  // Codes are typed by hand, so the two sides start connecting minutes apart.
  // Chrome gives up 15 s after it starts, but across the internet both routers
  // only let the link through while BOTH sides are trying at the same time. So
  // the remote addresses are handed to the browser again every 9 s (as "new"
  // candidates, which restarts its checks) until the link opens or "ms" runs
  // out. pc.__trying is true meanwhile, pc.__gaveUp once it has run out.
  function keepTrying(pc, cands, ms) {
    var t0 = Date.now(), n = 0, timer = null;
    pc.__trying = true;
    pc.__gaveUp = false;
    var linked = function () { return pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed"; };
    var tick = function () {
      if (pc.signalingState === "closed" || pc.connectionState === "closed") { pc.__trying = false; return; }
      if (linked()) { pc.__trying = false; return; }
      if (Date.now() - t0 > ms) { pc.__trying = false; pc.__gaveUp = true; return; }
      n++;
      cands.forEach(function (c, k) {
        var pri = (c.type === "host" ? 2122260223 : c.type === "relay" ? 41885439 : 1686052607) - k - n * 4;
        var line = "candidate:" + (100 + n * 6 + k) + " 1 udp " + pri + " " + c.addr + " " + c.port + " typ " + c.type + (c.type !== "host" ? " raddr 0.0.0.0 rport 0" : "") + " generation 0";
        try { pc.addIceCandidate({ candidate: line, sdpMid: "0", sdpMLineIndex: 0 }).catch(function () {}); } catch (e) {}
      });
      if (pc.__log && pc.__log.length < 40 && n % 5 === 1) pc.__log.push(((Date.now() - t0) / 1000).toFixed(0) + "s retry " + n);
      timer = setTimeout(tick, 9000);
    };
    timer = setTimeout(tick, 9000);
    pc.addEventListener("iceconnectionstatechange", function () { if (linked()) { pc.__trying = false; clearTimeout(timer); } });
  }

  // Host side: create an invite for the next player.
  function createInvite(slot, opts) {
    slot = slot & 7; // 3 bits on the wire
    opts = opts || {};
    return myCert().then(function (cert) {
      var pc = newPc(cert);
      var ch = pc.createDataChannel("dash", { ordered: true });
      // messages that arrive before the game hooks the channel up are kept, not lost
      ch.__buf = [];
      ch.onmessage = function (e) { ch.__buf.push(e); };
      return pc.createOffer().then(function (offer) {
        var fp = parseSdp(offer.sdp).fp;
        return setLocalWithCreds(pc, offer, slot, fp);
      }).then(function (explicit) {
        return waitIce(pc, 4000).then(function () {
          var sdp = pc.localDescription.sdp;
          // Same Wi-Fi mode off: just the public address (the joiner adds its
          // local one if it turns out to be on the same network)
          return { pc: pc, channel: ch, code: packCode(0, slot, sdp, explicit, opts.noRawLocal ? "public" : "all", false, !!opts.relay), rawLocal: /typ host/.test(sdp) && parseSdp(sdp).cands.some(function (c) { return c.type === "host" && ip4bytes(c.addr); }) };
        });
      });
    });
  }
  // Joiner side: read an invite, return a reply code.
  function acceptInvite(code, opts) {
    opts = opts || {};
    var info;
    try { info = unpackCode(code); } catch (e) { return Promise.reject(e); }
    if (info.kind !== 0) return Promise.reject(new Error("That is a reply code. Paste the host's invite code here."));
    return myCert().then(function (cert) {
      var pc = newPc(cert);
      var chP = new Promise(function (res) {
        pc.ondatachannel = function (e) {
          var c = e.channel;
          c.__buf = [];
          c.onmessage = function (ev) { c.__buf.push(ev); }; // kept until the game hooks it up
          res(c);
        };
      });
      return pc.setRemoteDescription({ type: "offer", sdp: buildSdp(info, "actpass") }).then(function () {
        keepTrying(pc, info.cands.concat(info.relays), 15 * 60 * 1000); // until the host types the reply in
        return pc.createAnswer();
      }).then(function (ans) {
        var fp = parseSdp(ans.sdp).fp;
        return setLocalWithCreds(pc, ans, info.slot, fp);
      }).then(function (explicit) {
        return waitIce(pc, 4000).then(function () {
          // The reply carries this computer's local address only when it can
          // help: the host sent a local address, has no public one, or has the
          // same public address as us (= the same network).
          var sdp = pc.localDescription.sdp, mine = parseSdp(sdp).cands, myPub = null, theirPub = null, theirLocal = false;
          mine.forEach(function (c) { if (c.type === "srflx" && !myPub) myPub = c.addr; });
          info.cands.forEach(function (c) { if (c.type === "srflx") theirPub = c.addr; else theirLocal = true; });
          var localToo = theirLocal || !theirPub || !myPub || myPub === theirPub;
          var they6 = info.cands.some(function (c) { return c.addr.indexOf(":") >= 0; });
          // ([v1.5] relay addresses only to a game that can read them: it sent some, or
          // the party server says so)
          return { pc: pc, channelPromise: chP, slot: info.slot, fixes: info.fixes, fixedCode: info.code, code: packCode(1, info.slot, sdp, explicit, localToo ? "all" : "public", !they6, info.relays.length > 0 || !!opts.relay) };
        });
      });
    });
  }
  // Host side: finish the link with the joiner's reply.
  function acceptReply(pc, slot, code) {
    var info;
    try { info = unpackCode(code); } catch (e) { return Promise.reject(e); }
    if (info.kind !== 1) return Promise.reject(new Error("That is an invite code. Paste the other player's reply code here."));
    if (info.slot !== (slot & 7)) return Promise.reject(new Error("That reply belongs to a different invite. Use the reply made from the invite shown here."));
    if (pc.signalingState !== "have-local-offer") return Promise.reject(new Error("This invite was already used. Press NEW CODE, send the new invite, and use the reply made from it."));
    return pc.setRemoteDescription({ type: "answer", sdp: buildSdp(info, "active") }).then(function () {
      keepTrying(pc, info.cands.concat(info.relays), 50 * 1000);
      return { fixes: info.fixes, fixedCode: info.code };
    });
  }
  window.DashNet = {
    supported: typeof RTCPeerConnection !== "undefined",
    // [v1.5] the relay (TURN) logins from the party server
    setIce: function (servers) {
      ICE = servers && servers.length ? STUN.concat(servers) : STUN;
    },
    hasRelay: function () { return ICE !== STUN; },
    createInvite: createInvite,
    acceptInvite: acceptInvite,
    acceptReply: acceptReply,
    _pack: packCode,
    _unpack: unpackCode,
    // Chrome hides local network addresses behind random ".local" names unless
    // the page has camera/microphone permission. Asking once (and stopping the
    // microphone straight away) makes new invites carry the real local address,
    // which fixes same-Wi-Fi play when ".local" names can't be looked up.
    unlockLocal: function () {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.resolve(false);
      return navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) {
        st.getTracks().forEach(function (t) { t.stop(); });
        return true;
      }, function () { return false; });
    },
    // Connection details to send to whoever is debugging.
    report: function (pc, myCode, theirCode) {
      var lines = ["DASH net report", navigator.userAgent];
      var desc = function (label, code) {
        try {
          var r = unpackCode(code);
          lines.push(label + ": " + r.cands.map(function (c) { return c.type + "/" + (/\.local$/.test(c.addr) ? "mdns" : c.addr.indexOf(":") >= 0 ? "ipv6" : /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(c.addr) ? "lan4" : "ipv4") + ":" + c.port; }).join(" ") + (r.explicit ? " explicit" : ""));
        } catch (e) { lines.push(label + ": unreadable"); }
      };
      desc("mine", myCode);
      desc("theirs", theirCode);
      if (pc && pc.localDescription) {
        lines.push("all mine: " + parseSdp(pc.localDescription.sdp).cands.map(function (c) { return c.type + "/" + (/\.local$/.test(c.addr) ? "mdns" : c.addr.indexOf(":") >= 0 ? "v6" : "v4") + "@" + c.pri; }).join(" "));
      }
      if (!pc || !pc.getStats) return Promise.resolve(lines.join("\n"));
      lines.push("states: " + pc.signalingState + " " + pc.iceGatheringState + " " + pc.iceConnectionState + " " + pc.connectionState);
      if (pc.__log) lines.push("timeline: " + pc.__log.join(" | "));
      return pc.getStats().then(function (st) {
        var cands = {};
        st.forEach(function (v) { if (v.type === "local-candidate" || v.type === "remote-candidate") cands[v.id] = v; });
        st.forEach(function (v) {
          if (v.type === "candidate-pair") {
            var l = cands[v.localCandidateId] || {}, r = cands[v.remoteCandidateId] || {};
            lines.push("pair " + (l.candidateType || "?") + "/" + (l.protocol || "") + " -> " + (r.candidateType || "?") + (r.address && /\.local$/.test(r.address) ? "(mdns)" : "") + " " + v.state + " req" + (v.requestsSent || 0) + " resp" + (v.responsesReceived || 0));
          }
        });
        return lines.join("\n");
      }, function () { return lines.join("\n"); });
    },
    // What a code says about a player's network (for connection-trouble hints).
    describe: function (code) {
      try {
        var r = unpackCode(code), pub = null, local = false;
        r.cands.forEach(function (c) { if (c.type === "srflx") pub = c.addr; else local = true; });
        return { pub: pub, local: local, relay: r.relays.length > 0 };
      } catch (e) {
        return null;
      }
    },
    check: function (code) {
      try {
        var r = unpackCode(code);
        return { ok: true, fixes: r.fixes, kind: r.kind };
      } catch (e) {
        return { ok: false, msg: e.message };
      }
    },
    _sdp: buildSdp,
    _rs: { encode: rsEncode, correct: rsCorrect }
  };
}());



/* ======================================================================
 * DKMP: a game's multiplayer connection (from DASH Parkour)
 *
 *   var net = DKMP.session({
 *     state: {},                  // optional: an object of the game's own to keep the
 *                                 // connection on (links, isHost, myId, active, invite,
 *                                 // join...). DASH passes its MP object.
 *     onMessage: function (m, fromId, link) {},  // every message (m.t: its kind)
 *     onLinkLost: function (link) {},            // a link closed or went silent for 8 s
 *     onJoined: function (link, inv) {},         // host: a joiner's link opened
 *     onConnected: function (link, r) {},        // joiner: the link to the host opened
 *     toast: function (text) {},                 // something to tell the player
 *     ...the rest: see the cfg notes in the code below
 *   });
 *
 * One host; everyone else links to the host, which passes their messages on to the
 * others (its own game decides what to do with each one too).
 * ====================================================================== */
(function () {
  "use strict";
  var VERSION = 1;

  // ---------------- messages as bytes ----------------
  // [DASH v1.6] Messages as bytes (pack / unpack), only between games that both
  // have this (cv 3). Each value starts with a byte saying what it is: 0-127 is
  // that number; numbers with 1-3 decimals are sent as whole numbers; common names
  // and words are one byte (from the lists below; any other name is sent as text).
  // NEVER CHANGE THESE LISTS without a new cv: a game reads them by position, and one
  // with a shorter list drops a whole bundle that uses a number it doesn't know.
  // (A game may pass lists of its own, the same in every copy of that game.)
  var BASE_KEYS = ["t", "ts", "id", "dl", "un", "ol", "adm", "dm", "in", "spc", "sid", "ses", "lv", "fb", "rs", "lf", "bf", "x", "y", "vx", "vy", "w", "h", "r", "vw", "vh", "hf", "m", "d", "spn", "sw", "gr", "sk", "br", "af", "pv", "pt", "ch", "pz", "fz", "ay", "sg", "md", "sp", "nt", "to", "iv", "giv", "rb", "bm", "bi", "src", "e", "b", "n", "ec", "st", "ca", "at", "cs", "tg", "k", "dir", "rtt", "on", "mode", "lives", "ms", "c", "p", "you", "hcv", "unlock", "cv"];
  var BASE_WORDS = ["st", "wld", "fx", "hb", "hbr", "chat", "sys", "die", "away", "gate", "count", "go", "rdy", "mode", "linked", "race", "closed", "open", "idle", "jumping", "falling", "attack", "s", "d", "", "digitsofpi", "kineto"];
  var TE = typeof TextEncoder !== "undefined" ? new TextEncoder() : null,
    TD = typeof TextDecoder !== "undefined" ? new TextDecoder() : null;
  var utf8 = function (str) {
    if (TE) {
      return TE.encode(str);
    }
    var b = unescape(encodeURIComponent(str)),
      a = [];
    for (var i = 0; i < b.length; i++) {
      a.push(b.charCodeAt(i));
    }
    return a;
  };
  var utf8Read = function (u) {
    if (TD) {
      return TD.decode(u);
    }
    var s = "";
    for (var i = 0; i < u.length; i++) {
      s += String.fromCharCode(u[i]);
    }
    return decodeURIComponent(escape(s));
  };
  var makePacker = function (keys, words) {
    var BK = keys || BASE_KEYS,
      BS = words || BASE_WORDS;
    var BKI = {},
      BSI = {};
    BK.forEach(function (k, i) {
      BKI[k] = i;
    });
    BS.forEach(function (k, i) {
      BSI[k] = i;
    });
    var packNum = function (o, n) {
      // (a whole number 0 or more, up to 2^53)
      while (n >= 128) {
        o.push(n % 128 + 128);
        n = Math.floor(n / 128);
      }
      o.push(n);
    };
    var packZz = function (o, n) {
      packNum(o, n >= 0 ? n * 2 : -n * 2 - 1);
    };
    var packStr = function (o, str) {
      var b = utf8(str);
      packNum(o, b.length);
      for (var i = 0; i < b.length; i++) {
        o.push(b[i]);
      }
    };
    var packVal = function (o, v, depth) {
      if (v === null || v === undefined || typeof v === "number" && !isFinite(v)) {
        o.push(0x8b); // (as JSON: null)
        return;
      }
      if (v === true || v === false) {
        o.push(v ? 0x89 : 0x8a);
        return;
      }
      if (typeof v === "number") {
        if (Math.floor(v) === v && Math.abs(v) < 4e15) {
          if (v >= 0 && v < 128) {
            o.push(v);
          } else {
            o.push(0x80);
            packZz(o, v);
          }
          return;
        }
        for (var sc = 10, tag = 0x81; sc <= 1000; sc *= 10, tag++) {
          var r = Math.round(v * sc);
          if (r / sc === v && Math.abs(r) < 4e15) {
            o.push(tag);
            packZz(o, r);
            return;
          }
        }
        o.push(0x84);
        var fb = new Uint8Array(8);
        new DataView(fb.buffer).setFloat64(0, v, true);
        for (var fi = 0; fi < 8; fi++) {
          o.push(fb[fi]);
        }
        return;
      }
      if (typeof v === "string") {
        if (BSI.hasOwnProperty(v)) {
          o.push(0x86, BSI[v]);
        } else {
          o.push(0x85);
          packStr(o, v);
        }
        return;
      }
      if (depth > 8 || typeof v !== "object") {
        o.push(0x8b);
        return;
      }
      if (Array.isArray(v)) {
        o.push(0x87);
        packNum(o, v.length);
        for (var ai = 0; ai < v.length; ai++) {
          packVal(o, v[ai], depth + 1);
        }
        return;
      }
      var ks = [];
      for (var k in v) {
        if (Object.prototype.hasOwnProperty.call(v, k) && v[k] !== undefined && typeof v[k] !== "function") {
          ks.push(k);
        }
      }
      o.push(0x88);
      packNum(o, ks.length);
      for (var ki = 0; ki < ks.length; ki++) {
        if (BKI.hasOwnProperty(ks[ki])) {
          o.push(BKI[ks[ki]]);
        } else {
          o.push(0xff);
          packStr(o, ks[ki]);
        }
        packVal(o, v[ks[ki]], depth + 1);
      }
    };
    var pack = function (list) {
      var o = [0xdb, 1];
      for (var i = 0; i < list.length; i++) {
        packVal(o, list[i], 0);
      }
      return new Uint8Array(o);
    };
    // (null: not one of ours, or broken)
    var unpack = function (buf) {
      try {
        var u = new Uint8Array(buf),
          pos = 2;
        if (u.length < 3 || u[0] !== 0xdb || u[1] !== 1) {
          return null;
        }
        var rn = function () {
          var n = 0,
            mul = 1,
            b;
          do {
            if (pos >= u.length || mul > 1e16) {
              throw 0;
            }
            b = u[pos++];
            n += (b & 127) * mul;
            mul *= 128;
          } while (b & 128);
          return n;
        };
        var rz = function () {
          var n = rn();
          return n % 2 ? -(n + 1) / 2 : n / 2;
        };
        var rs = function () {
          var len = rn();
          if (len > 8192 || pos + len > u.length) {
            throw 0;
          }
          var s = utf8Read(u.subarray(pos, pos + len));
          pos += len;
          return s;
        };
        var rv = function (d) {
          if (d > 9 || pos >= u.length) {
            throw 0;
          }
          var t = u[pos++];
          if (t < 128) {
            return t;
          }
          if (t === 0x80) {
            return rz();
          }
          if (t >= 0x81 && t <= 0x83) {
            return rz() / (t === 0x81 ? 10 : t === 0x82 ? 100 : 1000);
          }
          if (t === 0x84) {
            if (pos + 8 > u.length) {
              throw 0;
            }
            var f = new DataView(u.buffer, u.byteOffset + pos, 8).getFloat64(0, true);
            pos += 8;
            return f;
          }
          if (t === 0x85) {
            return rs();
          }
          if (t === 0x86) {
            if (pos >= u.length || u[pos] >= BS.length) {
              throw 0;
            }
            return BS[u[pos++]];
          }
          if (t === 0x87) {
            var n = rn(),
              a = [];
            if (n > 4096) {
              throw 0;
            }
            for (var i = 0; i < n; i++) {
              a.push(rv(d + 1));
            }
            return a;
          }
          if (t === 0x88) {
            var n2 = rn(),
              ob = {};
            if (n2 > 256) {
              throw 0;
            }
            for (var j = 0; j < n2; j++) {
              if (pos >= u.length) {
                throw 0;
              }
              var kb = u[pos++],
                key;
              if (kb === 0xff) {
                key = rs();
              } else if (kb < BK.length) {
                key = BK[kb];
              } else {
                throw 0;
              }
              var val = rv(d + 1);
              if (key !== "__proto__" && key !== "constructor" && key !== "prototype") {
                ob[key] = val;
              }
            }
            return ob;
          }
          if (t === 0x89 || t === 0x8a) {
            return t === 0x89;
          }
          if (t === 0x8b) {
            return null;
          }
          throw 0;
        };
        var list = [];
        while (pos < u.length && list.length < 64) {
          list.push(rv(0));
        }
        return list;
      } catch (e) {
        return null;
      }
    };
    return { pack: pack, unpack: unpack };
  };

  // ---------------- codes ----------------
  // Code fields: capitals, with a space after every 5 characters (typed for you).
  var formatCode = function (v) {
    var raw = String(v || "").toUpperCase().replace(/[^0-9A-Z]/g, "");
    var out = raw.replace(/(.{5})/g, "$1 ");
    return raw.length >= 200 ? out.replace(/ $/, "") : out;
  };
  // Live check while a code is typed (kind: 0 invite, 1 reply). null: too short to say;
  // else {tone: "warn" | "ok" | "wait", t: the line to show}
  var codeStatus = function (v, kind) {
    var DN = window.DashNet;
    var len = String(v || "").replace(/[^0-9a-z]/gi, "").length;
    if (!(len >= 20 && DN && DN.check)) {
      return null;
    }
    var c = DN.check(v);
    if (c.ok && c.kind !== kind) {
      return { tone: "warn", t: kind === 0 ? "That is a reply code - paste the host's invite code here." : "That is an invite code - paste the other player's reply here." };
    }
    if (c.ok) {
      return { tone: "ok", t: c.fixes ? "Code OK - " + (c.fixes === 1 ? "1 typo" : c.fixes + " typos") + " will be fixed automatically" : "Code OK" };
    }
    return { tone: "wait", t: len < 60 ? "Keep typing..." : "This doesn't read as a code yet - check for typos or missing parts" };
  };
  // Explain a failed connection from what the two codes say about the networks.
  var whyNoLink = function (myCode, theirCode) {
    var me = window.DashNet.describe(myCode) || {},
      them = window.DashNet.describe(theirCode) || {};
    if (!me.pub && !them.pub) {
      return "Neither network gave the game a public address. Both networks may block direct connections. Try one player on a phone hotspot.";
    }
    if (!me.pub) {
      return "Your network didn't give the game a public address, so the other player can't reach you. Try your phone's hotspot, or let the other player host.";
    }
    if (!them.pub) {
      return "Their network didn't give the game a public address. They could try a phone hotspot, or be the host instead.";
    }
    if (me.pub === them.pub) {
      return "You are both on the same network, and this router doesn't pass direct links between its own devices. Try one player on a phone hotspot.";
    }
    return "Your two networks couldn't open a direct link. Some routers and school or work networks block it. Try a different network for one player, like a phone hotspot.";
  };
  var NO_RTC = "This browser can't make peer-to-peer connections (WebRTC is unavailable).";

  // ---------------- a game's connection ----------------
  var session = function (cfg) {
    cfg = cfg || {};
    var S = cfg.state || {};
    var dflt = { active: false, isHost: false, myId: 0, links: [], nextSlot: 1, invite: null, join: null };
    for (var dk in dflt) {
      if (S[dk] === undefined) {
        S[dk] = dflt[dk];
      }
    }
    var P = makePacker(cfg.keys, cfg.words);
    // cfg.cv: the protocol this game speaks (3: bundles through the relay)
    var CV = cfg.cv === undefined ? 3 : cfg.cv;
    var toast = function (t) {
      if (cfg.toast) {
        cfg.toast(t);
      }
    };
    // cfg.atRest(state): a player who isn't moving (their state needn't be re-sent)
    var atRest = cfg.atRest || function (full) {
      return !full.vx && !full.vy;
    };
    // cfg.noRelay: kinds of message the host keeps to itself (doesn't pass on)
    var noRelay = {};
    (cfg.noRelay || ["hi", "bye", "kick"]).forEach(function (k) {
      noRelay[k] = true;
    });
    var api = { state: S, version: VERSION };

    // [DASH v1.6] a relayed link to a game that reads them: everything goes in bundles
    var sendRaw = function (link, obj) {
      if (!link) {
        return;
      }
      if (link.bPend || bundling(link)) {
        if (typeof obj === "string") {
          try {
            obj = JSON.parse(obj);
          } catch (e) {
            return;
          }
        }
        bundleFlush(link, Date.now(), obj);
        return;
      }
      if (link.ch && link.ch.readyState === "open") {
        try {
          link.ch.send(typeof obj === "string" ? obj : JSON.stringify(obj));
        } catch (e) {}
      }
    };
    // [DASH v1.6] Less data through the relay (the free one has a small monthly amount).
    // On a relayed link to a game that can read them (cv 3):
    //  - one packet 15 times a second carries the newest state of every player and
    //    the world (each packet also costs ~90 bytes of wrapping, so one per player
    //    and one per world update added up). Other messages go at once (with
    //    whatever was waiting, in order).
    //  - a state (of a player at rest) or world that hasn't changed isn't sent
    //    again, except 3 times a second (so they don't look paused). When it changes again, the last
    //    unchanged one goes first ("ol": not news, so the timing isn't thrown off),
    //    so the other game sees the moment it started to move.
    //  - it's packed as bytes, not text (pack): about a third of the size.
    // Direct links (free) are as before.
    var bundling = function (link) {
      return !!(link && link.relayed && link.cv >= 3 && link.ch && link.ch.readyState === "open");
    };
    var bundleLater = function (link, now) {
      link.bPend = true;
      if (link.bAt === undefined) {
        link.bAt = now - 66;
      }
      if (!link.bTimer) {
        link.bTimer = setTimeout(function () {
          link.bTimer = null;
          bundleFlush(link, Date.now(), null);
        }, Math.max(0, 66 - (now - link.bAt)));
      }
    };
    // the same as the last state sent on this link, apart from the time
    var stSame = function (link, src, full) {
      var e = link.stc && link.stc[src];
      if (!e) {
        return false;
      }
      var b = e.base,
        k;
      for (k in full) {
        if (k !== "ts" && full[k] !== undefined && full[k] !== b[k]) {
          return false;
        }
      }
      for (k in b) {
        if (k !== "ts" && b[k] !== undefined && full[k] === undefined) {
          return false;
        }
      }
      return true;
    };
    var objCopy = function (o) {
      var c = {};
      for (var k in o) {
        c[k] = o[k];
      }
      return c;
    };
    var wldKey = function (w) {
      var c = objCopy(w);
      delete c.ts;
      return JSON.stringify(c);
    };
    var bundleFlush = function (link, now, extra) {
      var out = [],
        k,
        left = false;
      if (link.bst) {
        var keep = link.bKeep || (link.bKeep = {}),
          idle = link.bIdle || (link.bIdle = {});
        for (k in link.bst) {
          var full = link.bst[k],
            src = +k,
            same = atRest(full) && stSame(link, src, full);
          if (same && now - (keep[src] || 0) < 300) {
            idle[src] = full;
            continue;
          }
          if (idle[src] && !same) {
            var pre = objCopy(stEncode(link, src, idle[src], now));
            pre.ol = 1;
            out.push(pre);
          }
          idle[src] = null;
          out.push(stEncode(link, src, full, now));
          keep[src] = now;
        }
        link.bst = null;
      }
      if (link.bw) {
        link.wAcc = Math.min(1.5, (link.wAcc || 0) + (now - link.bAt) / 100);
        if (link.wAcc >= 1) {
          link.wAcc -= 1;
          var wk = link.bwKey || (link.bwKey = {}),
            wkeep = link.bwKeep || (link.bwKeep = {}),
            widle = link.bwIdle || (link.bwIdle = {});
          for (k in link.bw) {
            var w = link.bw[k],
              key = wldKey(w);
            if (key === wk[k] && now - (wkeep[k] || 0) < 300) {
              widle[k] = w;
              continue;
            }
            if (widle[k] && key !== wk[k]) {
              out.push(widle[k]);
            }
            widle[k] = null;
            wk[k] = key;
            wkeep[k] = now;
            out.push(w);
          }
          link.bw = null;
        } else {
          left = true;
        }
      }
      link.bAt = now;
      if (extra) {
        out.push(extra);
      }
      link.bPend = left;
      if (out.length && link.ch && link.ch.readyState === "open") {
        try {
          link.ch.send(P.pack(out));
        } catch (e) {}
      }
      if (left) {
        bundleLater(link, now);
      }
    };
    // Send to everyone (host: all joiners, joiner: the host, who passes it on).
    // ("wld": the shared world. A link going through the relay gets it half as often.)
    var broadcast = function (obj, exceptId) {
      var s = JSON.stringify(obj);
      var now = Date.now();
      for (var i = 0; i < S.links.length; i++) {
        var lk = S.links[i];
        if (lk.id !== exceptId) {
          if (obj.t === "wld" && bundling(lk)) {
            (lk.bw || (lk.bw = {}))[obj.src === undefined ? 0 : obj.src] = obj;
            bundleLater(lk, now);
            continue;
          }
          if (lk.bPend || bundling(lk)) {
            sendRaw(lk, obj);
            continue;
          }
          if (obj.t === "wld" && lk.relayed) {
            if (now - (lk.lastWld || 0) < 95) {
              continue;
            }
            lk.lastWld = now;
          }
          sendRaw(lk, s);
        }
      }
    };
    // [DASH v1.6] less data: a game that says it can (cv 2) gets a player's full state
    // ("st") now and then (every 3 s, and first), and in between only what changed since
    // the last one it was sent ("dl"; "un" lists what went away). The channel is reliable
    // and in order, so nothing is missed. Older games still get every state in full. A
    // link going through the relay also gets them 15 times a second instead of 30.
    var stEncode = function (link, src, full, now) {
      if (!(link.cv >= 2)) {
        return full;
      }
      var c = link.stc || (link.stc = {});
      var e = c[src];
      if (!e || now - e.at > 3000) {
        c[src] = { base: full, at: now };
        return full;
      }
      var d = { t: "st", dl: 1, id: full.id, ts: full.ts },
        un = null,
        k;
      for (k in full) {
        if (full[k] !== undefined && full[k] !== e.base[k]) {
          d[k] = full[k];
        }
      }
      for (k in e.base) {
        if (e.base[k] !== undefined && full[k] === undefined) {
          (un || (un = [])).push(k);
        }
      }
      if (un) {
        d.un = un;
      }
      e.base = full;
      return d;
    };
    // a state as it came in, made whole again (null: a change with nothing to apply it to yet)
    var stMerge = function (m) {
      var have = S.stIn || (S.stIn = {});
      if (m.dl) {
        var b = have[m.id];
        if (!b) {
          return null;
        }
        var o = {},
          k;
        for (k in b) {
          o[k] = b[k];
        }
        for (k in m) {
          if (k !== "dl" && k !== "un") {
            o[k] = m[k];
          }
        }
        if (m.un) {
          for (var i = 0; i < m.un.length; i++) {
            delete o[m.un[i]];
          }
        }
        m = o;
      }
      have[m.id] = m;
      return m;
    };
    // send a player's state to one link (if it's due on that link)
    var sendStateTo = function (link, src, full, now) {
      if (S.inOld) {
        // [DASH v1.6] a state re-sent so the moment they started moving is known (see bundleFlush)
        if (bundling(link)) {
          (link.bIdle || (link.bIdle = {}))[src] = full;
        } else if (link.cv >= 3) {
          var pre = objCopy(stEncode(link, src, full, now));
          pre.ol = 1;
          sendRaw(link, pre);
        }
        return;
      }
      if (bundling(link)) {
        (link.bst || (link.bst = {}))[src] = full;
        bundleLater(link, now);
        return;
      }
      var due = link.relayed ? 62 : 0;
      var lt = link.stSent || (link.stSent = {});
      if (due && now - (lt[src] || 0) < due) {
        return;
      }
      lt[src] = now;
      sendRaw(link, stEncode(link, src, full, now));
    };
    // [DASH v1.6] bot protection: the host drops a joiner that floods it (far more
    // messages than any game sends: a broken or hostile one), and passes on at most 5
    // chat lines every 8 s from one player (the rest are dropped), each cut to 200
    // characters. cfg.onFloodCut(link): say so.
    var flooding = function (link, m) {
      var now = Date.now();
      var f = link.flood || (link.flood = { at: now, n: 0, chat: [] });
      if (now - f.at > 1000) {
        f.at = now;
        f.n = 0;
      }
      f.n++;
      if (f.n > 240) {
        if (!link.floodCut) {
          link.floodCut = true;
          if (cfg.onFloodCut) {
            cfg.onFloodCut(link);
          }
          try {
            link.ch.close();
          } catch (e) {}
        }
        return true;
      }
      if (m.t === "chat") {
        f.chat = f.chat.filter(function (t) {
          return now - t < 8000;
        });
        if (f.chat.length >= 5) {
          return true;
        }
        f.chat.push(now);
        m.x = String(m.x || "").slice(0, 200);
      }
      return false;
    };
    // which links go through the relay (checked every few seconds; the browser itself
    // always prefers a direct path and moves off the relay when one opens up)
    var checkRelayed = function () {
      S.links.forEach(function (lk) {
        if (!lk.pc || !lk.pc.getStats) {
          return;
        }
        lk.pc.getStats().then(function (st) {
          var pairId = null,
            types = {},
            pair = null;
          st.forEach(function (v) {
            if (v.type === "transport" && v.selectedCandidatePairId) {
              pairId = v.selectedCandidatePairId;
            }
            if (v.type === "local-candidate" || v.type === "remote-candidate") {
              types[v.id] = v.candidateType;
            }
          });
          st.forEach(function (v) {
            if (v.type === "candidate-pair" && (v.id === pairId || !pairId && v.nominated && v.state === "succeeded")) {
              pair = v;
            }
          });
          var was = !!lk.relayed;
          lk.relayed = !!pair && (types[pair.localCandidateId] === "relay" || types[pair.remoteCandidateId] === "relay");
          if (lk.relayed !== was && typeof console !== "undefined") {
            console.log((cfg.logTag || "[DK MP]") + " link " + lk.id + (lk.relayed ? " goes through the relay" : " is direct"));
          }
          // [DASH v1.6] ?relaytest: say on screen how each link goes
          if (!lk.relayTold && pair && typeof location !== "undefined" && /[?&]relaytest\b/.test(location.search)) {
            lk.relayTold = true;
            var who = (cfg.linkName ? cfg.linkName(lk) : "") || "the host";
            toast(lk.relayed ? "RELAY TEST: linked to " + who + " through the relay" : "RELAY TEST: linked to " + who + " directly (no relay on the server?)");
          }
        }, function () {});
      });
    };
    var linkLost = function (link) {
      if (cfg.onLinkLost) {
        cfg.onLinkLost(link);
      } else {
        closeLink(link.id);
      }
    };
    // a link closed: off the list (the game says who left)
    var closeLink = function (id) {
      for (var i = S.links.length - 1; i >= 0; i--) {
        if (S.links[i].id === id) {
          try {
            S.links[i].pc.close();
          } catch (e) {}
          S.links.splice(i, 1);
        }
      }
    };
    // Wire a data channel. Joiner messages reach the host, which passes them on.
    // cfg.hostDrops(m, link): true for a message the host neither passes on nor reads.
    var wire = function (link) {
      link.lastHeard = Date.now();
      var early = link.ch.__buf || [];
      link.ch.__buf = null;
      link.ch.binaryType = "arraybuffer"; // [DASH v1.6] (bundles)
      link.ch.onmessage = function (e) {
        var m;
        link.lastHeard = Date.now();
        if (typeof e.data !== "string") {
          // [DASH v1.6] a bundle (see bundleFlush): each message in it, in order
          var list = P.unpack(e.data);
          for (var bi = 0; list && bi < list.length; bi++) {
            if (list[bi] && typeof list[bi] === "object" && !Array.isArray(list[bi]) && typeof list[bi].t === "string") {
              onOne(list[bi]);
            }
          }
          return;
        }
        try {
          m = JSON.parse(e.data);
        } catch (err) {
          return;
        }
        if (m && typeof m === "object" && typeof m.t === "string") {
          onOne(m);
        }
      };
      var onOne = function (m) {
        if (m.t === "hb") {
          if (!S.isHost && typeof m.rtt === "number") {
            S.hostRtt = m.rtt;
          }
          if (!S.isHost && m.pg && typeof m.pg === "object") {
            S.pings = m.pg; // (everyone's ping to the host: id -> ms)
          }
          if (m.ts !== undefined && !S.isHost) {
            sendRaw(link, {
              t: "hbr",
              ts: m.ts
            });
          }
          return;
        }
        if (m.t === "hbr") {
          var rtt = Date.now() - m.ts;
          link.rtt = link.rtt === undefined ? rtt : link.rtt * 0.7 + rtt * 0.3;
          return;
        }
        if (S.isHost) {
          m.id = link.id; // never trust a sender's claimed id
          // [DASH v1.6] a joiner flooding the host (a broken or hostile game) is dropped
          if (flooding(link, m)) {
            return;
          }
        }
        if (m.t === "st") {
          // [DASH v1.6] made whole again (see stEncode), and passed on per player
          var stOld = m.ol === 1;
          delete m.ol;
          m = stMerge(m);
          if (!m) {
            return;
          }
          S.inOld = stOld;
          try {
            if (S.isHost) {
              var snow = Date.now();
              for (var sl = 0; sl < S.links.length; sl++) {
                if (S.links[sl].id !== link.id) {
                  sendStateTo(S.links[sl], m.id, m, snow);
                }
              }
            }
            cfg.onMessage(m, S.isHost ? link.id : 0, link);
          } finally {
            S.inOld = false;
          }
          return;
        }
        if (S.isHost) {
          if (cfg.hostDrops && cfg.hostDrops(m, link)) {
            return;
          }
          if (!noRelay[m.t]) {
            broadcast(m, link.id);
          }
          cfg.onMessage(m, link.id, link);
        } else {
          cfg.onMessage(m, 0, link);
        }
      };
      // messages that came in before this (e.g. the joiner's hello) are handled now
      for (var em = 0; em < early.length; em++) {
        link.ch.onmessage(early[em]);
      }
      link.ch.onclose = function () {
        linkLost(link);
      };
      link.pc.onconnectionstatechange = function () {
        var st = link.pc.connectionState;
        if (st === "failed" || st === "closed") {
          linkLost(link);
        }
      };
    };
    // Heartbeat on a timer (keeps running when the tab is in the background and
    // the game loop is paused). A link that is silent for 8 s is dropped, which
    // also catches a closed window or a dropped network.
    // cfg.everySecond(): the game's own work on the same timer (party server...)
    setInterval(function () {
      try {
        if (cfg.everySecond) {
          cfg.everySecond();
        }
      } catch (e) {}
      if (!S.links.length) {
        return;
      }
      // which links go through the relay (every 4 s)
      S.relayTick = (S.relayTick || 0) + 1;
      if (S.relayTick % 4 === 1) {
        checkRelayed();
      }
      if (S.isHost) {
        // each player also gets their own ping, and everyone's (pg: id -> ms)
        var pg = {};
        for (var hp = 0; hp < S.links.length; hp++) {
          if (S.links[hp].rtt !== undefined) {
            pg[S.links[hp].id] = Math.round(S.links[hp].rtt);
          }
        }
        for (var hl = 0; hl < S.links.length; hl++) {
          sendRaw(S.links[hl], {
            t: "hb",
            ts: Date.now(),
            rtt: S.links[hl].rtt === undefined ? undefined : Math.round(S.links[hl].rtt),
            pg: pg
          });
        }
      } else {
        broadcast({
          t: "hb",
          ts: Date.now()
        });
      }
      var now = Date.now();
      var lost = [];
      for (var i = 0; i < S.links.length; i++) {
        if (now - S.links[i].lastHeard > 8000) {
          lost.push(S.links[i]);
        }
      }
      for (var j = 0; j < lost.length; j++) {
        linkLost(lost[j]);
      }
    }, 1000);

    // ---------------- Same Wi-Fi mode ----------------
    // Chrome hides this computer's local address unless the page has microphone
    // (or camera) permission. With Same Wi-Fi mode on, the game asks for it once,
    // switches the microphone straight off, and puts the real local address in
    // invites so players on the same network can connect directly.
    // cfg.lanKey: where this device remembers the switch.
    var lanKey = cfg.lanKey || "dk-mp-lan";
    var lanSave = function (on) {
      try {
        window.localStorage.setItem(lanKey, on ? "1" : "0");
      } catch (e) {}
    };
    try {
      S.lanMode = window.localStorage.getItem(lanKey) === "1";
    } catch (e) {}
    // iPhones and iPads: Safari only shows the local address with the microphone on,
    // which it blocks inside other pages ("microphone blocked"), so Same Wi-Fi mode
    // is not offered there and the game never asks.
    S.noMic = /iPad|iPhone|iPod/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
    if (S.noMic) {
      S.lanMode = false;
    }
    var setLanMode = function (on, remake) {
      if (on && S.noMic) {
        return;
      }
      var finish = function () {
        S.lanMode = on;
        lanSave(on);
        if (remake && S.invite && !S.invite.used) {
          makeInvite();
          S.invite.note = on ? "Same Wi-Fi mode is on. Send this new code:" : "Same Wi-Fi mode is off. Send this new code:";
        }
      };
      if (!on || S.localUnlocked) {
        finish();
        return;
      }
      // No extra dialog of our own: the access is requested straight away
      // (the browser shows its own prompt only the first time).
      unlockQuietly().then(function (ok) {
        if (ok) {
          finish();
        } else {
          toast("Same Wi-Fi mode needs the browser's microphone permission (it is switched off at once and never used). It was blocked, so the mode stays off.");
        }
      });
    };
    // Local-address access for Same Wi-Fi mode. If it can't be had, the mode is
    // switched off so it never says ON without working.
    var unlockQuietly = function () {
      var ask = function () {
        return window.DashNet.unlockLocal().then(function (ok) {
          S.localUnlocked = !!ok;
          if (!ok) {
            S.lanMode = false;
            lanSave(false);
          }
          return !!ok;
        });
      };
      try {
        if (navigator.permissions && navigator.permissions.query) {
          return navigator.permissions.query({
            name: "microphone"
          }).then(function (st) {
            if (st.state === "denied") {
              S.lanMode = false;
              lanSave(false);
              return false;
            }
            return ask();
          }, ask);
        }
      } catch (e) {}
      return ask();
    };
    // Asks for the local-address access once, WITHOUT touching the Same Wi-Fi
    // switch. Never waits more than 8 s (the browser's question may sit unanswered):
    // the connection then goes on without it, using the browser's .local names.
    var tryUnlockLocal = function () {
      if (S.localUnlocked) {
        return Promise.resolve(true);
      }
      if (S.noMic || !window.DashNet || !window.DashNet.unlockLocal || S.localDenied) {
        return Promise.resolve(false);
      }
      var ask = new Promise(function (resolve) {
        var go = function () {
          window.DashNet.unlockLocal().then(function (ok) {
            S.localUnlocked = !!ok;
            if (!ok) {
              S.localDenied = true;
            }
            resolve(!!ok);
          }, function () {
            resolve(false);
          });
        };
        try {
          if (navigator.permissions && navigator.permissions.query) {
            navigator.permissions.query({
              name: "microphone"
            }).then(function (st) {
              if (st.state === "denied") {
                S.localDenied = true;
                resolve(false);
              } else {
                go();
              }
            }, go);
            return;
          }
        } catch (e) {}
        go();
      });
      var wait = new Promise(function (resolve) {
        setTimeout(function () {
          resolve(false);
        }, 8000);
      });
      return Promise.race([ask, wait]);
    };

    // ---------------- host ----------------
    var host = function () {
      S.active = true;
      S.isHost = true;
      S.myId = 0;
    };
    // cfg.beforeLink(kind): a promise to wait for before a link is made ("host" / "join"
    // when the other game reads relay addresses, else ""): e.g. the relay logins
    // cfg.onNewInvite(inv): a new invite took the place of the last one
    var makeInvite = function (opt) {
      if (!window.DashNet || !window.DashNet.supported) {
        toast(NO_RTC);
        return;
      }
      // opt.own: an invite of its own for one party-server join (several players
      // can be let in at once). Without it this is the one invite (S.invite).
      var own = !!(opt && opt.own);
      if (!own && S.invite && S.invite.pc && !S.invite.used) {
        try {
          S.invite.pc.close();
        } catch (e) {}
      }
      var slot = S.nextSlot++;
      var inv = {
        status: "making",
        code: "",
        slot: slot,
        own: own
      };
      if (!own) {
        S.invite = inv;
        if (cfg.onNewInvite) {
          cfg.onNewInvite(inv);
        }
      }
      // Same Wi-Fi mode remembered as on: get the local address access it needs
      // first (by itself; the browser only asks if it never allowed it).
      // opt.lan (the party server says this player is on the same Wi-Fi): then this
      // invite carries the local address, whatever the Same Wi-Fi switch says
      var wantLan = S.lanMode || !!(opt && opt.lan);
      var ready = opt && opt.lan ? tryUnlockLocal() : S.lanMode && !S.localUnlocked ? unlockQuietly() : Promise.resolve(true);
      if (own) {
        // never wait on the browser's microphone question for ever: a join was
        // stuck at "Waiting for the host to let you in" while it sat unanswered
        ready = Promise.race([ready, new Promise(function (res) {
          setTimeout(function () {
            res(false);
          }, 8000);
        })]);
      }
      ready.then(function () {
        // opt.both: the party server carries the code, so its length doesn't
        // matter: send the local address as well as the public one, every time.
        return cfg.beforeLink ? cfg.beforeLink(opt && opt.relay ? "host" : "") : null;
      }).then(function () {
        return window.DashNet.createInvite(slot, {
          noRawLocal: !wantLan && !(opt && opt.both),
          relay: !!(opt && opt.relay) // the joiner's game can read relay addresses
        });
      }).then(function (r) {
        if (own ? inv.dropped : S.invite !== inv) {
          r.pc.close();
          return;
        }
        inv.pc = r.pc;
        inv.ch = r.channel;
        inv.code = r.code;
        inv.lan = wantLan && r.rawLocal;
        inv.status = "ready";
      }, function (err) {
        inv.status = "error";
        if (!own) {
          toast("Could not make an invite: " + (err && err.message ? err.message : err));
        }
      });
      return inv;
    };
    // ownInv / ownReply: a party-server join's own invite and its answer (without
    // them: S.invite and replyCode, the reply typed in)
    // cfg.onFixes(fx, "reply" | "invite"): typos in a code were fixed (fx.fixedCode)
    // cfg.mayAskLan(): may Same Wi-Fi mode be turned on by itself now?
    var useReply = function (ownInv, replyCode) {
      var inv = ownInv || S.invite;
      if (!inv || inv.status !== "ready") {
        if (!ownInv) {
          toast("Make an invite code first.");
        }
        return;
      }
      var mine = function () {
        return ownInv ? !inv.dropped : S.invite === inv;
      };
      inv.status = "connecting";
      inv.connectAt = Date.now();
      window.DashNet.acceptReply(inv.pc, inv.slot, replyCode).then(function (fx) {
        if (cfg.onFixes) {
          cfg.onFixes(fx, "reply");
        }
        var link = {
          id: inv.slot,
          slot: inv.slot,
          pc: inv.pc,
          ch: inv.ch
        };
        inv.used = true;
        var opened = false;
        var onOpen = function () {
          if (opened) {
            return;
          }
          opened = true;
          S.links.push(link);
          wire(link);
          if (cfg.onJoined) {
            cfg.onJoined(link, inv);
          }
          inv.status = "joined";
          if (S.invite === inv) {
            S.invite = null;
          }
        };
        if (inv.ch.readyState === "open") {
          onOpen();
        } else {
          inv.ch.onopen = onOpen;
        }
        // An invite can only be answered once: if no link opens, it is spent and
        // the host is told what probably went wrong and to make a new invite.
        var fail = function () {
          if (opened || !mine() || inv.status === "failed") {
            return;
          }
          inv.status = "failed";
          inv.replyCode = replyCode;
          inv.failMsg = whyNoLink(inv.code, replyCode);
          var a = window.DashNet.describe(inv.code) || {},
            b = window.DashNet.describe(replyCode) || {};
          inv.sameNet = !!(a.pub && a.pub === b.pub);
          if (inv.sameNet && !S.lanMode) {
            inv.failMsg = "You are both on the same network. Turn on Same Wi-Fi mode, then send the new invite code it makes.";
          }
        };
        var started = Date.now();
        var myNet = window.DashNet.describe(inv.code) || {},
          theirNet = window.DashNet.describe(replyCode) || {};
        var sameNet = !!(myNet.pub && myNet.pub === theirNet.pub);
        var watch = setInterval(function () {
          if (opened || !mine()) {
            clearInterval(watch);
          } else if (inv.pc.__gaveUp || !inv.pc.__trying && (inv.pc.iceConnectionState === "failed" || inv.pc.connectionState === "failed")) {
            clearInterval(watch);
            fail();
          } else if (sameNet && !inv.lan && !S.lanMode && !inv.rid && Date.now() - started > 6000 && !(cfg.mayAskLan && !cfg.mayAskLan()) && !inv.autoAsked) {
            // same network and nothing yet: this is the case Same Wi-Fi mode fixes
            inv.autoAsked = true;
            setLanMode(true, true);
          }
        }, 500);
        setTimeout(fail, ownInv ? 30000 : 60000); // (the link keeps being retried for 50 s; a party join gives up sooner)
      }, function (err) {
        inv.status = ownInv ? "failed" : "ready";
        if (!ownInv) {
          toast(err && err.message ? err.message : String(err));
        }
      });
    };

    // ---------------- join ----------------
    // S.join: {status, code, same (on the host's Wi-Fi), hostRelay (the host reads relay
    // addresses)}. status: idle -> making -> reply (r.code is the reply to send) -> connected
    // cfg.onReply(j): the reply code is ready (j.code)
    var acceptInvite = function (inviteCode) {
      if (!window.DashNet || !window.DashNet.supported) {
        toast(NO_RTC);
        return;
      }
      var j = S.join || (S.join = { status: "idle", code: "" });
      j.status = "making";
      // same Wi-Fi as the host (the server says so): get the local address first
      // (but never wait on the browser's microphone question for more than 6 s:
      // the host had dropped the join by the time it was answered)
      (j.same ? Promise.race([tryUnlockLocal(), new Promise(function (res) {
        setTimeout(function () {
          res(false);
        }, 6000);
      })]) : Promise.resolve(true)).then(function () {
        return cfg.beforeLink ? cfg.beforeLink(j.hostRelay ? "join" : "") : null;
      }).then(function () {
        return window.DashNet.acceptInvite(inviteCode, {
          relay: !!j.hostRelay // the host's game can read relay addresses
        });
      }).then(function (r) {
        if (S.join !== j) {
          r.pc.close();
          return;
        }
        if (cfg.onFixes) {
          cfg.onFixes(r, "invite");
        }
        j.pc = r.pc;
        j.code = r.code;
        j.status = "reply";
        if (cfg.onReply) {
          cfg.onReply(j);
        }
        r.channelPromise.then(function (ch) {
          if (S.join !== j) {
            return;
          }
          var link = {
            id: 0,
            pc: r.pc,
            ch: ch
          };
          var onOpen = function () {
            S.links = [link];
            wire(link);
            S.active = true;
            S.isHost = false;
            S.myId = r.slot;
            j.status = "connected";
            if (cfg.onConnected) {
              cfg.onConnected(link, r);
            }
          };
          if (ch.readyState === "open") {
            onOpen();
          } else {
            ch.onopen = onOpen;
          }
        });
      }, function (err) {
        j.status = "idle";
        toast(err && err.message ? err.message : String(err));
      });
    };

    // ---------------- leaving ----------------
    // Says goodbye ("bye") and closes every link and half-made one. (extra: more
    // half-made links of the game's own to close, e.g. party-server joins)
    var disconnect = function () {
      broadcast({
        t: "bye",
        id: S.myId
      });
      var all = S.links.slice(0);
      if (S.invite && S.invite.pc) {
        all.push(S.invite);
      }
      if (S.join && S.join.pc) {
        all.push(S.join);
      }
      for (var i = 0; i < all.length; i++) {
        try {
          if (all[i].ch) {
            all[i].ch.onclose = null;
          }
          all[i].pc.close();
        } catch (e) {}
      }
      S.links = [];
      S.active = false;
      S.isHost = false;
      S.invite = null;
      S.join = null;
    };

    api.cv = CV;
    api.send = sendRaw;
    api.broadcast = broadcast;
    api.sendStateTo = sendStateTo;
    api.bundling = bundling;
    api.pack = P.pack;
    api.unpack = P.unpack;
    api.wire = wire;
    api.closeLink = closeLink;
    api.checkRelayed = checkRelayed;
    api.host = host;
    api.makeInvite = makeInvite;
    api.useReply = useReply;
    api.acceptInvite = acceptInvite;
    api.disconnect = disconnect;
    api.setLanMode = setLanMode;
    api.unlockQuietly = unlockQuietly;
    api.tryUnlockLocal = tryUnlockLocal;
    api.whyNoLink = whyNoLink;
    api.codeStatus = codeStatus;
    api.formatCode = formatCode;
    return api;
  };

  window.DKMP = {
    version: VERSION,
    session: session,
    packer: makePacker,
    formatCode: formatCode,
    codeStatus: codeStatus,
    whyNoLink: whyNoLink,
    BASE_KEYS: BASE_KEYS,
    BASE_WORDS: BASE_WORDS
  };
}());
