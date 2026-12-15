"use client";
import { useEffect } from "react";

const KEYS = ["utm_source", "utm_medium", "utm_campaign", "gclid", "fbclid"] as const;

export function sessionId() {
  try {
    let id = sessionStorage.getItem("zp_session");
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem("zp_session", id);
    }
    return id;
  } catch { return undefined; }
}

export function readFirstTouch(): Record<string, string> {
  try { return JSON.parse(sessionStorage.getItem("zp_ft") || "{}"); } catch { return {}; }
}

export function track(event: string, properties: Record<string, unknown> = {}) {
  const page = location.pathname;
  fetch("/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ session_id: sessionId(), event_name: event, properties: { ...properties, page } }),
    keepalive: true,
  }).catch(() => {});
}

export default function Attribution() {
  useEffect(() => {
    try {
      if (!sessionStorage.getItem("zp_ft")) {
        const p = new URLSearchParams(location.search);
        const ft: Record<string, string> = {
          landing: location.pathname,
          referrer: document.referrer ? new URL(document.referrer).hostname : "",
        };
        for (const k of KEYS) {
          const value = p.get(k);
          if (value) ft[k] = value.slice(0, 120);
        }
        sessionStorage.setItem("zp_ft", JSON.stringify(ft));
        track("session_start", ft);
      }
    } catch { /* The simulator remains usable without storage. */ }
    function onClick(e: MouseEvent) {
      const link = e.target instanceof Element ? e.target.closest("a") : null;
      if (!link || link.origin !== location.origin) return;
      if (link.pathname === "/simulateur" || link.hash === "#simulateur") {
        track("simulator_click", { placement: link.dataset.placement ?? "navigation", classe: new URL(link.href).searchParams.get("classe") });
      }
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
