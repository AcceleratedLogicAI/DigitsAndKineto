// DKMultiplayer.jslib: the Digits & Kineto multiplayer (dk-multiplayer.js, DKMP.game)
// for a Unity web build. Goes in Assets/Plugins/WebGL/ with DKMultiplayer.cs.
// Events go to the C# side as SendMessage(<object>, "OnDKMPEvent", '{"ev":..,"data":"<json>"}').
// Speeds: C# gives and gets units per second; the wire carries them per 60th of a
// second (what DKMP's prediction expects).
mergeInto(LibraryManager.library, {
  DKMP_Start: function (goPtr, appPtr, optsPtr) {
    var go = UTF8ToString(goPtr), app = UTF8ToString(appPtr), opts = {};
    try { opts = JSON.parse(UTF8ToString(optsPtr) || "{}"); } catch (e) {}
    var U = window.__dkmpUnity = window.__dkmpUnity || {};
    U.go = go;
    U.name = U.name || "";
    U.state = null;
    var tell = function (ev, data) {
      var d;
      if (typeof data === "string") {
        data = { text: data }; // (Unity's JsonUtility reads objects only)
      }
      try { d = data === undefined ? "" : JSON.stringify(data); } catch (e) { d = ""; }
      SendMessage(U.go, "OnDKMPEvent", JSON.stringify({ ev: ev, data: d === undefined ? "" : d }));
    };
    U.tell = tell;
    var load = function (src) {
      return new Promise(function (res, rej) {
        var s = document.createElement("script");
        s.src = src;
        s.onload = res;
        s.onerror = function () { rej(new Error("Couldn't load " + src)); };
        document.head.appendChild(s);
      });
    };
    var base = opts.assets || "https://digitsandkineto.com/assets/";
    // (the page may load them itself; otherwise they come from the D&K website)
    (window.DKScores ? Promise.resolve() : load(base + "dk-scores.js")).then(function () {
      return window.DKMP ? null : load(base + "dk-multiplayer.js");
    }).then(function () {
      var cfg = {
        app: app,
        name: function () { return U.name; },
        state: function () { return U.state; },
        on: function (ev, data) {
          if (ev === "rules" || ev === "bugreport") {
            tell(ev, data);
            return opts.ownBoxes === true; // (the game shows them itself)
          }
          tell(ev, data);
        }
      };
      if (opts.server) {
        cfg.server = opts.server;
      }
      if (opts.shareUrl) {
        cfg.shareUrl = opts.shareUrl;
      }
      if (opts.smooth) {
        cfg.smooth = opts.smooth;
      }
      if (opts.roundScreens) {
        var re = new RegExp(opts.roundScreens);
        cfg.roundScreen = function (s) { return re.test(s); };
      }
      U.mp = window.DKMP.game(cfg);
      tell("ready", { version: window.DKMP.version, rules: U.mp.rulesText });
    }, function (e) {
      tell("error", { message: e.message });
    });
  },

  DKMP_SetName: function (namePtr) {
    (window.__dkmpUnity = window.__dkmpUnity || {}).name = UTF8ToString(namePtr);
  },

  // this player's state: position, speed (per second) and the game's own fields (JSON object or "")
  DKMP_SetState: function (x, y, vx, vy, extraPtr) {
    var U = window.__dkmpUnity;
    if (!U) return;
    var st = { x: x, y: y, vx: vx / 60, vy: vy / 60 };
    var ex = UTF8ToString(extraPtr);
    if (ex) {
      try {
        var o = JSON.parse(ex);
        for (var k in o) {
          if (k !== "x" && k !== "y" && k !== "vx" && k !== "vy") st[k] = o[k];
        }
      } catch (e) {}
    }
    U.state = st;
  },

  DKMP_ClearState: function () {
    if (window.__dkmpUnity) window.__dkmpUnity.state = null;
  },

  // ---- parties ----
  DKMP_Host: function (namePtr, priv, passPtr, max) {
    var U = window.__dkmpUnity;
    if (U && U.mp) U.mp.host({ name: UTF8ToString(namePtr), priv: !!priv, pass: UTF8ToString(passPtr), max: max || 4 });
  },

  DKMP_ListParties: function (qPtr) {
    var U = window.__dkmpUnity;
    if (!U || !U.mp) return;
    U.mp.parties(UTF8ToString(qPtr)).then(function (l) {
      U.tell("parties", { list: l.map(function (p) { return { id: p.id, name: p.name, n: p.n, max: p.max, priv: !!p.priv, host: p.host || "" }; }) });
    }, function (e) {
      U.tell("parties", { list: [], error: e.message });
    });
  },

  DKMP_Join: function (idPtr, passPtr) {
    var U = window.__dkmpUnity;
    if (U && U.mp) U.mp.join(UTF8ToString(idPtr), UTF8ToString(passPtr));
  },

  DKMP_JoinInvite: function (idPtr, tokenPtr) {
    var U = window.__dkmpUnity;
    if (U && U.mp) U.mp.join(UTF8ToString(idPtr), "", UTF8ToString(tokenPtr));
  },

  DKMP_Leave: function () {
    var U = window.__dkmpUnity;
    if (U && U.mp) U.mp.leave();
  },

  DKMP_ListOnline: function (qPtr) {
    var U = window.__dkmpUnity;
    if (!U || !U.mp) return;
    U.mp.online(UTF8ToString(qPtr)).then(function (r) {
      U.tell("online", { list: (r.players || []).map(function (p) { return { id: String(p.id), name: p.name }; }), online: r.online || 0 });
    }, function (e) {
      U.tell("online", { list: [], online: 0, error: e.message });
    });
  },

  DKMP_InvitePlayer: function (idPtr) {
    var U = window.__dkmpUnity;
    if (!U || !U.mp) return;
    U.mp.invite({ id: UTF8ToString(idPtr) }).then(function (r) {
      U.tell("toast", r && r.text || "Invite sent.");
    }, function (e) {
      U.tell("toast", e.message);
    });
  },

  DKMP_ShareLink: function () {
    var U = window.__dkmpUnity;
    var s = U && U.mp ? U.mp.shareLink() || "" : "";
    var n = lengthBytesUTF8(s) + 1, b = _malloc(n);
    stringToUTF8(s, b, n);
    return b;
  },

  // ---- invite codes (no party server) ----
  DKMP_MakeInvite: function () {
    var U = window.__dkmpUnity;
    if (U && U.mp) U.mp.codes.invite();
  },

  DKMP_UseReply: function (codePtr) {
    var U = window.__dkmpUnity;
    if (U && U.mp) U.mp.codes.useReply(UTF8ToString(codePtr));
  },

  DKMP_AcceptInvite: function (codePtr) {
    var U = window.__dkmpUnity;
    if (U && U.mp) U.mp.codes.accept(UTF8ToString(codePtr));
  },

  // ---- the players ----
  DKMP_Players: function () {
    var U = window.__dkmpUnity;
    var list = U && U.mp ? U.mp.players().map(function (p) {
      return { id: p.id, name: p.name, color: p.color, me: p.me, host: p.host, ping: p.ping === undefined ? -1 : Math.round(p.ping), spectating: p.spectating };
    }) : [];
    var s = JSON.stringify({ list: list });
    var n = lengthBytesUTF8(s) + 1, b = _malloc(n);
    stringToUTF8(s, b, n);
    return b;
  },

  // where to draw the other players this frame (smoothed and predicted)
  DKMP_Positions: function () {
    var U = window.__dkmpUnity, list = [];
    if (U && U.mp) {
      var all = U.mp.positions();
      for (var k in all) {
        var o = all[k], ex = {};
        for (var f in o) {
          if (!/^(x|y|vx|vy|t|id|ts|ses|lv)$/.test(f)) ex[f] = o[f];
        }
        list.push({ id: +k, x: o.x, y: o.y, vx: (o.vx || 0) * 60, vy: (o.vy || 0) * 60, extra: JSON.stringify(ex) });
      }
    }
    var s = JSON.stringify({ list: list });
    var n = lengthBytesUTF8(s) + 1, b = _malloc(n);
    stringToUTF8(s, b, n);
    return b;
  },

  DKMP_MyId: function () {
    var U = window.__dkmpUnity;
    return U && U.mp ? U.mp.myId() : 0;
  },

  DKMP_IsHost: function () {
    var U = window.__dkmpUnity;
    return U && U.mp && U.mp.isHost() ? 1 : 0;
  },

  DKMP_Active: function () {
    var U = window.__dkmpUnity;
    return U && U.mp && U.mp.active() ? 1 : 0;
  },

  DKMP_Kick: function (id) {
    var U = window.__dkmpUnity;
    if (U && U.mp) U.mp.kick(id);
  },

  // ---- messages, screens, chat ----
  // data: a JSON value; to: a player's id, or -1 for everyone
  DKMP_Send: function (jsonPtr, to) {
    var U = window.__dkmpUnity;
    if (!U || !U.mp) return;
    var d;
    try { d = JSON.parse(UTF8ToString(jsonPtr)); } catch (e) { d = UTF8ToString(jsonPtr); }
    U.mp.send(d, to < 0 ? undefined : to);
  },

  DKMP_Screen: function (namePtr, jsonPtr, newRound) {
    var U = window.__dkmpUnity;
    if (!U || !U.mp) return;
    var d = null, j = UTF8ToString(jsonPtr);
    if (j) {
      try { d = JSON.parse(j); } catch (e) { d = j; }
    }
    U.mp.screen(UTF8ToString(namePtr), d, !!newRound);
  },

  DKMP_Chat: function (textPtr) {
    var U = window.__dkmpUnity;
    if (U && U.mp) U.mp.chat(UTF8ToString(textPtr));
  },

  DKMP_RulesOk: function () {
    var U = window.__dkmpUnity;
    return U && U.mp && U.mp.rulesOk() ? 1 : 0;
  },

  DKMP_AgreeRules: function () {
    var U = window.__dkmpUnity;
    if (U && U.mp) U.mp.agreeRules();
  },

  DKMP_SignedIn: function () {
    var U = window.__dkmpUnity;
    return U && U.mp && U.mp.accounts.key() ? 1 : 0;
  }
});
