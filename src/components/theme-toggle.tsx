"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

const KEY = "fariman-theme";
function subscribe(callback: () => void) {
  window.addEventListener("fariman-theme-change", callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    const dark = event.newValue === "dark" || (event.newValue !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    callback();
  };
  window.addEventListener("storage", onStorage);
  return () => { window.removeEventListener("fariman-theme-change", callback); window.removeEventListener("storage", onStorage); };
}
function snapshot() { return document.documentElement.dataset.theme === "dark"; }
function serverSnapshot() { return false; }

export default function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  function toggle() {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(KEY, next); } catch { /* The choice still applies for this visit. */ }
    window.dispatchEvent(new Event("fariman-theme-change"));
  }
  return <button type="button" className="theme-toggle" onClick={toggle} aria-label={dark ? "فعال کردن حالت روز" : "فعال کردن حالت شب"} title={dark ? "حالت روز" : "حالت شب"} aria-pressed={dark}>{dark ? <Sun size={20} /> : <Moon size={20} />}</button>;
}
