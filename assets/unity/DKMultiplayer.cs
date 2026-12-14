// DKMultiplayer.cs: Digits & Kineto multiplayer for a Unity web build.
// Put it with DKMultiplayer.jslib in Assets/Plugins/WebGL/ (or this file anywhere in
// Assets/Scripts), add the component to one GameObject in your first scene, and set App.
// It talks to dk-multiplayer.js (DKMP.game): parties through the D&K party server,
// peer-to-peer links, smoothing and prediction, chat with the D&K filter and rules,
// screens and rounds led by the host. Only in a web build: in the Editor and other
// builds the calls do nothing (Active stays false).
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using UnityEngine;

public class DKMultiplayer : MonoBehaviour
{
    public static DKMultiplayer Instance { get; private set; }

    [Tooltip("This game's tag on the party server (lowercase letters, digits, -)")]
    public string App = "mygame";
    [Tooltip("The player's name shown to others (or call SetName)")]
    public string PlayerName = "";
    [Tooltip("Where share links open the game, e.g. https://digitsandkineto.com/mygame/")]
    public string ShareUrl = "";
    [Tooltip("Screens that are played (a regular expression): someone joining during one watches until the next round. Empty: only rounds started with NewRound.")]
    public string RoundScreens = "";
    [Tooltip("Where dk-scores.js and dk-multiplayer.js come from if the page doesn't load them")]
    public string AssetsUrl = "https://digitsandkineto.com/assets/";
    [Tooltip("The game shows the rules and the bug report box itself (OnRules / OnBugReport)")]
    public bool OwnBoxes = false;

    [Serializable] public class PlayerInfo { public int id; public string name; public int color; public bool me; public bool host; public int ping; public bool spectating; }
    [Serializable] public class PlayerPos { public int id; public float x; public float y; public float vx; public float vy; public string extra; }
    [Serializable] public class PartyInfo { public string id; public string name; public int n; public int max; public bool priv; public string host; }
    [Serializable] public class OnlinePlayer { public string id; public string name; }
    [Serializable] public class ChatLine { public string n; public string x; public int c; public int k; }
    [Serializable] public class ScreenInfo { public string name; public int round; public bool spectating; public bool late; }
    [Serializable] public class JoinInfo { public string status; public string error; }
    [Serializable] public class PlayerRef { public int id; public string name; }
    [Serializable] public class InviteInfo { public string from; public string name; public string party; public string token; }

    // ---- events ----
    public event Action OnReady;                          // the multiplayer loaded
    public event Action<string> OnError;                  // it didn't load
    public event Action<List<PlayerInfo>> OnPlayers;      // the player list changed
    public event Action<PlayerRef> OnJoined;              // a player joined
    public event Action<PlayerRef> OnLeft;                // a player left
    public event Action OnConnected;                      // in a party (hosting or joined)
    public event Action<string> OnDisconnected;           // out of the party (why)
    public event Action<int, string> OnMessage;           // from, data (JSON) sent with Send
    public event Action<ScreenInfo, string> OnScreen;     // the host changed the screen (and its data, JSON)
    public event Action<ChatLine> OnChat;                 // a chat line (no n: the game's own line)
    public event Action<string> OnToast;                  // a short note to show
    public event Action<JoinInfo> OnJoinStatus;           // joining: asking, waiting, making, reply, connected, refused
    public event Action<List<PartyInfo>, string> OnParties;      // ListParties: the parties (and an error, or "")
    public event Action<List<OnlinePlayer>, int, string> OnOnline; // ListOnline: players to invite, how many online, error
    public event Action<InviteInfo> OnInvite;             // an invite to a party: JoinInvite(party, token)
    public event Action<string> OnShareLink;              // opened with a share link: Join(party)
    public event Action<string> OnRules;                  // OwnBoxes: show the rules (then AgreeRules)
    public event Action<string> OnBugReport;              // OwnBoxes: ask what went wrong (then Chat("/bugreport ..."))
    public event Action<string> OnInviteCode;             // codes: the code to send the other player
    public event Action<string> OnReplyCode;              // codes: the reply to send back to the host
    public event Action<string, string> OnEvent;          // every event: name, data (JSON)

    public bool Ready { get; private set; }

#if UNITY_WEBGL && !UNITY_EDITOR
    [DllImport("__Internal")] static extern void DKMP_Start(string go, string app, string opts);
    [DllImport("__Internal")] static extern void DKMP_SetName(string name);
    [DllImport("__Internal")] static extern void DKMP_SetState(float x, float y, float vx, float vy, string extra);
    [DllImport("__Internal")] static extern void DKMP_ClearState();
    [DllImport("__Internal")] static extern void DKMP_Host(string name, int priv, string pass, int max);
    [DllImport("__Internal")] static extern void DKMP_ListParties(string q);
    [DllImport("__Internal")] static extern void DKMP_Join(string id, string pass);
    [DllImport("__Internal")] static extern void DKMP_JoinInvite(string id, string token);
    [DllImport("__Internal")] static extern void DKMP_Leave();
    [DllImport("__Internal")] static extern void DKMP_ListOnline(string q);
    [DllImport("__Internal")] static extern void DKMP_InvitePlayer(string id);
    [DllImport("__Internal")] static extern string DKMP_ShareLink();
    [DllImport("__Internal")] static extern void DKMP_MakeInvite();
    [DllImport("__Internal")] static extern void DKMP_UseReply(string code);
    [DllImport("__Internal")] static extern void DKMP_AcceptInvite(string code);
    [DllImport("__Internal")] static extern string DKMP_Players();
    [DllImport("__Internal")] static extern string DKMP_Positions();
    [DllImport("__Internal")] static extern int DKMP_MyId();
    [DllImport("__Internal")] static extern int DKMP_IsHost();
    [DllImport("__Internal")] static extern int DKMP_Active();
    [DllImport("__Internal")] static extern void DKMP_Kick(int id);
    [DllImport("__Internal")] static extern void DKMP_Send(string json, int to);
    [DllImport("__Internal")] static extern void DKMP_Screen(string name, string json, int newRound);
    [DllImport("__Internal")] static extern void DKMP_Chat(string text);
    [DllImport("__Internal")] static extern int DKMP_RulesOk();
    [DllImport("__Internal")] static extern void DKMP_AgreeRules();
    [DllImport("__Internal")] static extern int DKMP_SignedIn();
    const bool Web = true;
#else
    static void DKMP_Start(string go, string app, string opts) { }
    static void DKMP_SetName(string name) { }
    static void DKMP_SetState(float x, float y, float vx, float vy, string extra) { }
    static void DKMP_ClearState() { }
    static void DKMP_Host(string name, int priv, string pass, int max) { }
    static void DKMP_ListParties(string q) { }
    static void DKMP_Join(string id, string pass) { }
    static void DKMP_JoinInvite(string id, string token) { }
    static void DKMP_Leave() { }
    static void DKMP_ListOnline(string q) { }
    static void DKMP_InvitePlayer(string id) { }
    static string DKMP_ShareLink() { return ""; }
    static void DKMP_MakeInvite() { }
    static void DKMP_UseReply(string code) { }
    static void DKMP_AcceptInvite(string code) { }
    static string DKMP_Players() { return "{\"list\":[]}"; }
    static string DKMP_Positions() { return "{\"list\":[]}"; }
    static int DKMP_MyId() { return 0; }
    static int DKMP_IsHost() { return 0; }
    static int DKMP_Active() { return 0; }
    static void DKMP_Kick(int id) { }
    static void DKMP_Send(string json, int to) { }
    static void DKMP_Screen(string name, string json, int newRound) { }
    static void DKMP_Chat(string text) { }
    static int DKMP_RulesOk() { return 0; }
    static void DKMP_AgreeRules() { }
    static int DKMP_SignedIn() { return 0; }
    const bool Web = false;
#endif

    void Awake()
    {
        if (Instance != null && Instance != this) { Destroy(gameObject); return; }
        Instance = this;
        DontDestroyOnLoad(gameObject);
    }

    void Start()
    {
        if (!Web) { Debug.Log("[DKMP] Multiplayer runs only in a web build."); return; }
        if (PlayerName != "") DKMP_SetName(PlayerName);
        var opts = "{\"assets\":" + Q(AssetsUrl) + (ShareUrl != "" ? ",\"shareUrl\":" + Q(ShareUrl) : "") +
            (RoundScreens != "" ? ",\"roundScreens\":" + Q(RoundScreens) : "") + (OwnBoxes ? ",\"ownBoxes\":true" : "") + "}";
        DKMP_Start(gameObject.name, App, opts);
    }

    // ---- calls ----
    public void SetName(string name) { PlayerName = name; DKMP_SetName(name); }
    // Every frame (or when it changes): where this player is. Speeds in units per second;
    // extraJson: the game's own fields ({"anim":"run","face":1}) or "".
    public void SetState(Vector2 pos, Vector2 vel, string extraJson = "") { DKMP_SetState(pos.x, pos.y, vel.x, vel.y, extraJson ?? ""); }
    public void ClearState() { DKMP_ClearState(); }   // (not in the world: nothing sent)
    public void Host(string partyName, bool priv = false, string pass = "", int maxPlayers = 4) { DKMP_Host(partyName, priv ? 1 : 0, pass, maxPlayers); }
    public void ListParties(string search = "") { DKMP_ListParties(search); }
    public void Join(string partyId, string pass = "") { DKMP_Join(partyId, pass); }
    public void JoinInvite(string partyId, string token) { DKMP_JoinInvite(partyId, token); }
    public void Leave() { DKMP_Leave(); }
    public void ListOnline(string search = "") { DKMP_ListOnline(search); }
    public void InvitePlayer(string onlineId) { DKMP_InvitePlayer(onlineId); }
    public string ShareLink() { return DKMP_ShareLink(); }
    public void MakeInvite() { DKMP_MakeInvite(); }            // codes (no server): OnInviteCode
    public void UseReply(string code) { DKMP_UseReply(code); }
    public void AcceptInvite(string code) { DKMP_AcceptInvite(code); } // OnReplyCode
    public List<PlayerInfo> Players() { return JsonUtility.FromJson<PlayerList>(DKMP_Players()).list; }
    // where to draw the other players this frame (call once a frame)
    public List<PlayerPos> Positions() { return JsonUtility.FromJson<PosList>(DKMP_Positions()).list; }
    public int MyId => DKMP_MyId();
    public bool IsHost => DKMP_IsHost() == 1;
    public bool Active => DKMP_Active() == 1;
    public bool SignedIn => DKMP_SignedIn() == 1;
    public void Kick(int id) { DKMP_Kick(id); }
    // data as JSON (JsonUtility.ToJson(obj)); to: one player's id, or -1 for everyone
    public void Send(string json, int to = -1) { DKMP_Send(json, to); }
    // host: everyone goes to this screen; newRound: a round starts on it (late joiners watch it)
    public void Screen(string name, string dataJson = "", bool newRound = false) { DKMP_Screen(name, dataJson ?? "", newRound ? 1 : 0); }
    public void NewRound(string name, string dataJson = "") { Screen(name, dataJson, true); }
    public void Chat(string text) { DKMP_Chat(text); }  // also /commands, /report NAME, /bugreport ...
    public bool RulesOk => DKMP_RulesOk() == 1;
    public void AgreeRules() { DKMP_AgreeRules(); }

    [Serializable] class PlayerList { public List<PlayerInfo> list; }
    [Serializable] class PosList { public List<PlayerPos> list; }
    [Serializable] class PartyList { public List<PartyInfo> list; public string error; }
    [Serializable] class OnlineList { public List<OnlinePlayer> list; public int online; public string error; }
    [Serializable] class Envelope { public string ev; public string data; }
    [Serializable] class ScreenMsg { public string name; public int round; public bool spectating; public bool late; }
    [Serializable] class Reason { public string reason; }
    [Serializable] class Msg { public int from; }
    [Serializable] class Err { public string message; }
    [Serializable] class Text { public string text; }

    static string Q(string s) { return "\"" + s.Replace("\\", "\\\\").Replace("\"", "\\\"") + "\""; }

    // a JSON object's value for one key, as JSON text (for the game's own data)
    static string Field(string json, string key)
    {
        var k = "\"" + key + "\":";
        int i = json.IndexOf(k, StringComparison.Ordinal);
        if (i < 0) return "";
        i += k.Length;
        int depth = 0, start = i; bool str = false;
        for (; i < json.Length; i++)
        {
            char c = json[i];
            if (str) { if (c == '\\') i++; else if (c == '"') str = false; continue; }
            if (c == '"') str = true;
            else if (c == '{' || c == '[') depth++;
            else if (c == '}' || c == ']') { if (depth == 0) break; depth--; }
            else if (c == ',' && depth == 0) break;
        }
        return json.Substring(start, i - start);
    }

    // (called by the .jslib)
    public void OnDKMPEvent(string envelope)
    {
        var e = JsonUtility.FromJson<Envelope>(envelope);
        var d = e.data ?? "";
        OnEvent?.Invoke(e.ev, d);
        switch (e.ev)
        {
            case "ready": Ready = true; OnReady?.Invoke(); break;
            case "error": OnError?.Invoke(JsonUtility.FromJson<Err>(d).message); break;
            case "players": OnPlayers?.Invoke(Players()); break;
            case "joined": OnJoined?.Invoke(JsonUtility.FromJson<PlayerRef>(d)); break;
            case "left": OnLeft?.Invoke(JsonUtility.FromJson<PlayerRef>(d)); break;
            case "connected": OnConnected?.Invoke(); break;
            case "disconnected": OnDisconnected?.Invoke(JsonUtility.FromJson<Reason>(d).reason); break;
            case "message": OnMessage?.Invoke(JsonUtility.FromJson<Msg>(d).from, Field(d, "data")); break;
            case "screen":
                var s = JsonUtility.FromJson<ScreenMsg>(d);
                OnScreen?.Invoke(new ScreenInfo { name = s.name, round = s.round, spectating = s.spectating, late = s.late }, Field(d, "data"));
                break;
            case "chat": OnChat?.Invoke(JsonUtility.FromJson<ChatLine>(d)); break;
            case "toast": OnToast?.Invoke(JsonUtility.FromJson<Text>(d).text); break;
            case "join": OnJoinStatus?.Invoke(JsonUtility.FromJson<JoinInfo>(d)); break;
            case "parties": var pl = JsonUtility.FromJson<PartyList>(d); OnParties?.Invoke(pl.list, pl.error ?? ""); break;
            case "online": var ol = JsonUtility.FromJson<OnlineList>(d); OnOnline?.Invoke(ol.list, ol.online, ol.error ?? ""); break;
            case "invite": OnInvite?.Invoke(JsonUtility.FromJson<InviteInfo>(d)); break;
            case "shareLink": OnShareLink?.Invoke(JsonUtility.FromJson<InviteInfo>(d).party); break;
            case "rules": OnRules?.Invoke(""); break;
            case "bugreport": OnBugReport?.Invoke(JsonUtility.FromJson<Text>(d).text); break;
            case "inviteCode": OnInviteCode?.Invoke(JsonUtility.FromJson<Text>(d).text); break;
            case "replyCode": OnReplyCode?.Invoke(JsonUtility.FromJson<Text>(d).text); break;
        }
    }
}
