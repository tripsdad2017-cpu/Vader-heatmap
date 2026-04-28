"use client";

import { useState } from "react";

export default function SetupScreen({ onConnect, onSim }) {
  const [token,   setToken]   = useState("");
  const [env,     setEnv]     = useState("sandbox");
  const [loading, setLoading] = useState(false);
  const [err,     setErr]     = useState("");

  const handleConnect = async () => {
    if (!token.trim()) { setErr("Paste your Tradier API token above."); return; }
    setLoading(true); setErr("");
    try {
      const res  = await fetch(`/api/tradier?token=${encodeURIComponent(token.trim())}&symbols=SPY&env=${env}`);
      const data = await res.json();
      if (!res.ok)             throw new Error(data.error || `HTTP ${res.status}`);
      if (!data?.quotes?.quote) throw new Error("No quote data — check your token and account type.");
      onConnect(token.trim(), env);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  const inp = {
    width: "100%", padding: "10px 12px",
    background: "#0a0a14",
    border: `1px solid ${err ? "#ff3366" : "#1a1a2e"}`,
    borderRadius: 3, outline: "none",
    color: "#00ffcc",
    fontFamily: "'Share Tech Mono', monospace",
    fontSize: 12, letterSpacing: 1,
  };

  return (
    <div style={{ minHeight:"100vh", background:"#030306", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"'Share Tech Mono',monospace" }}>
      <div style={{ width:500, padding:36, background:"#07070f", border:"1px solid #1a1a2e", borderTop:"3px solid #00ffcc", borderRadius:4, animation:"fadeIn 0.5s ease" }}>

        {/* Logo */}
        <div style={{ marginBottom:28, textAlign:"center" }}>
          <div style={{ fontSize:30, fontFamily:"'Rajdhani',sans-serif", fontWeight:700, color:"#00ffcc", letterSpacing:6 }}>◈ VADER</div>
          <div style={{ fontSize:10, color:"#333355", letterSpacing:4, marginTop:4 }}>LIQUIDITY HEATMAP · LIVE CONNECT</div>
        </div>

        {/* Steps */}
        <div style={{ marginBottom:22, padding:14, background:"#0a0a14", border:"1px solid #1a1a2e", borderRadius:3 }}>
          <div style={{ fontSize:9, color:"#00ffcc", letterSpacing:2, marginBottom:10 }}>HOW TO GET YOUR TOKEN</div>
          {[
            ["1", "Go to web.tradier.com and log in"],
            ["2", "Click the gear icon next to your name → API Access"],
            ["3", "Scroll to Sandbox Account Access → click the eye icon"],
            ["4", "Copy the token and paste it below"],
          ].map(([n, t]) => (
            <div key={n} style={{ display:"flex", gap:10, marginBottom:6, alignItems:"flex-start" }}>
              <span style={{ fontSize:9, color:"#00ffcc88", minWidth:14 }}>{n}.</span>
              <span style={{ fontSize:9, color:"#666688", lineHeight:1.6 }}>{t}</span>
            </div>
          ))}
          <div style={{ marginTop:10, fontSize:8, color:"#333355" }}>
            Direct link: <span style={{ color:"#00ffcc66" }}>web.tradier.com/user/api</span>
          </div>
        </div>

        {/* Env toggle */}
        <div style={{ marginBottom:14 }}>
          <div style={{ fontSize:9, color:"#444466", letterSpacing:2, marginBottom:6 }}>ACCOUNT TYPE</div>
          <div style={{ display:"flex", gap:8 }}>
            {[["sandbox","Sandbox (Free / Paper)"],["live","Live (Funded Account)"]].map(([v,l])=>(
              <button key={v} onClick={()=>setEnv(v)} style={{
                flex:1, padding:"8px 0",
                background: env===v ? "#00ffcc18" : "#0a0a14",
                border: `1px solid ${env===v ? "#00ffcc" : "#1a1a2e"}`,
                borderRadius:3, cursor:"pointer",
                color: env===v ? "#00ffcc" : "#444466",
                fontFamily:"'Share Tech Mono',monospace", fontSize:9, letterSpacing:1,
                transition:"all 0.2s"
              }}>{l}</button>
            ))}
          </div>
          {env==="sandbox" && (
            <div style={{ marginTop:6, fontSize:8, color:"#444455", lineHeight:1.5 }}>
              ⚠ Sandbox data is delayed 15 min. Good for wall detection, not for tick-precise entries.
            </div>
          )}
        </div>

        {/* Token input */}
        <div style={{ marginBottom:14 }}>
          <div style={{ fontSize:9, color:"#444466", letterSpacing:2, marginBottom:6 }}>TRADIER ACCESS TOKEN</div>
          <input
            value={token}
            onChange={e => setToken(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleConnect()}
            placeholder="Paste your token here..."
            style={inp}
          />
          {err && <div style={{ fontSize:9, color:"#ff3366", marginTop:6, letterSpacing:1 }}>⚠ {err}</div>}
        </div>

        {/* Buttons */}
        <div style={{ display:"flex", gap:10 }}>
          <button onClick={handleConnect} disabled={loading} style={{
            flex:2, padding:"12px 0",
            background: loading ? "#0a1a14" : "#00ffcc",
            color:"#040408", border:"none", borderRadius:3,
            cursor: loading ? "not-allowed" : "pointer",
            fontFamily:"'Rajdhani',sans-serif", fontWeight:700,
            fontSize:14, letterSpacing:3,
            boxShadow: loading ? "none" : "0 0 24px #00ffcc44",
            transition:"all 0.2s"
          }}>
            {loading ? "CONNECTING..." : "CONNECT LIVE"}
          </button>
          <button onClick={onSim} style={{
            flex:1, padding:"12px 0",
            background:"transparent", color:"#444466",
            border:"1px solid #1a1a2e", borderRadius:3,
            cursor:"pointer",
            fontFamily:"'Share Tech Mono',monospace", fontSize:10, letterSpacing:2,
          }}>
            USE SIM
          </button>
        </div>

        <div style={{ marginTop:16, fontSize:8, color:"#1a1a33", textAlign:"center", lineHeight:1.7 }}>
          Your token is sent only to Tradier's API via a secure server-side proxy.<br/>
          It is never stored, logged, or shared.
        </div>
      </div>
    </div>
  );
}
