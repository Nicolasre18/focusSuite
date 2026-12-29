"use client";

import { useEffect } from "react";

export function SessionNotice() {
  useEffect(() => {
    if (typeof BroadcastChannel !== "function") return;
    const channel = new BroadcastChannel("focus-a-session");
    channel.postMessage("reload");
    channel.close();
  }, []);
  return null;
}
