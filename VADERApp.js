"use client";

import { useState } from "react";
import SetupScreen from "./SetupScreen";
import Dashboard   from "./Dashboard";

export default function VADERApp() {
  const [screen, setScreen] = useState("setup"); // "setup" | "dashboard"
  const [token,  setToken]  = useState("");
  const [env,    setEnv]    = useState("sandbox"); // "sandbox" | "live"
  const [mode,   setMode]   = useState("sim");     // "live" | "sim"

  if (screen === "setup") {
    return (
      <SetupScreen
        onConnect={(t, e) => {
          setToken(t);
          setEnv(e);
          setMode("live");
          setScreen("dashboard");
        }}
        onSim={() => {
          setMode("sim");
          setScreen("dashboard");
        }}
      />
    );
  }

  return <Dashboard token={token} env={env} mode={mode} onDisconnect={() => setScreen("setup")} />;
}
