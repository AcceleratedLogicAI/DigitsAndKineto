# D&K multiplayer for Unity (web builds)

This bridge gives a Unity web build the same multiplayer as DASH Parkour:

- parties through the D&K party server, tagged with your game, plus share links and invites;
- peer-to-peer links, with the relay when a direct link fails;
- smoothed and predicted player movement;
- per-player ping;
- chat with the D&K word and personal-info filter, the rules and the chat commands;
- host-led screens, where a player who joins during a round watches until the next one.

The work is done by `dk-multiplayer.js` (`DKMP.game`). These two files connect it to C#.

## Files

| File | Put it in |
| --- | --- |
| `DKMultiplayer.jslib` | `Assets/Plugins/WebGL/` |
| `DKMultiplayer.cs` | `Assets/Plugins/WebGL/` or anywhere in `Assets/` |

## Setup

1. Add the `DKMultiplayer` component to one GameObject in your first scene. It stays loaded between scenes.
2. Set **App** to your game's tag: lowercase letters, digits and `-`. The party server only shows your game's parties and invites.
3. Set **Share Url** to your game's page, for example `https://digitsandkineto.com/mygame/`.
4. Host the build on digitsandkineto.com:
   - The party server is used automatically on the D&K website.
   - Players need a signed-in D&K account to play online. The account is per website, so the game's page must be on the same site.
   - If the page doesn't load `dk-scores.js` and `dk-multiplayer.js` itself, the plugin loads them from **Assets Url**.

Multiplayer only runs in a web build. In the Editor the calls do nothing, and `Active` stays `false`.

## Use

```csharp
var mp = DKMultiplayer.Instance;
mp.OnReady += () => mp.ListParties();
mp.OnParties += (list, error) => { /* show them; mp.Join(list[0].id) */ };
mp.OnPlayers += players => { /* the list changed: name, color, ping (-1: not known yet), spectating */ };
mp.OnScreen += (screen, dataJson) => { /* go to screen.name; screen.spectating: watch this round */ };
mp.OnMessage += (from, json) => { /* your own messages */ };
mp.OnChat += line => { /* line.n (no name: the game's own line), line.x */ };
mp.OnToast += text => { /* a short note to show */ };

mp.SetName("Sam");
mp.Host("Sam's party");                       // or mp.Join(partyId)

// every frame:
mp.SetState(transform.position, body.velocity, "{\"anim\":\"run\"}");
foreach (var p in mp.Positions()) { /* draw player p.id at (p.x, p.y); p.extra = their own fields */ }

// the host leads:
if (mp.IsHost) mp.NewRound("level 1", "{\"seed\":42}");
mp.Send("{\"hit\":3}");                       // to everyone (or Send(json, playerId))
mp.Chat("hi");                                // also /commands, /report NAME, /bugreport ...
```

- Speeds are in units per second.
- `Positions()` gives where to draw everyone else this frame:
  - It is drawn about 55 ms in the past and smoothed between updates.
  - When an update is late, the player keeps moving along their speed for up to 180 ms.
  - A jump of more than 250 units between updates is a teleport: it isn't slid across. The jslib's `smooth` option (`DKMP.smooth` settings) changes this.
- `OnRules` and `OnBugReport` only fire with **Own Boxes** on. Otherwise the rules and bug report questions appear in the chat.
- Before a player chats for the first time, check `RulesOk` and show the rules, then call `AgreeRules()`.
- Without the party server, two players can swap codes instead:
  - The host calls `MakeInvite()`, which gives `OnInviteCode`.
  - The other player calls `AcceptInvite(code)`, which gives `OnReplyCode`.
  - The host then calls `UseReply(code)`.

## Notes

- Your messages pass through the host to everyone, just like DASH's do.
- Only the host can change screens, kick players (`Kick(id)`) or start rounds.
- The names Digitsofpi and Kineto only work on those D&K accounts.
