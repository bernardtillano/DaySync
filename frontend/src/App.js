import { useCallback, useEffect, useRef, useState } from "react";
import { FiMoon, FiSun } from "react-icons/fi";

import ExpensePanel from "./components/ExpensePanel/ExpensePanel";
import CalendarPanel from "./components/CalendarPanel/CalendarPanel";
import PasscodeLock from "./components/PasscodeLock/PasscodeLock";
import "./App.css";

// Passcode is hardcoded for now. Bernard will move this into config later
// once the lock screen feels right. The four-digit value matches the keypad.
const PASSCODE = "1234";

// Auto-lock after this many seconds of no mouse/key activity on the page.
// Generous default for a wall-mounted display; revisit once the user actually
// lives with it.
const AUTO_LOCK_SECONDS = 5 * 60;

export default function App() {
  const [unlocked, setUnlocked] = useState(false);
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem("daysync.dark") === "1";
    } catch {
      return false;
    }
  });
  const lockTimerRef = useRef(null);

  useEffect(() => {
    document.body.classList.toggle("theme-dark", dark);
    try {
      localStorage.setItem("daysync.dark", dark ? "1" : "0");
    } catch {
      /* ignore quota errors */
    }
  }, [dark]);

  const bumpLockTimer = useCallback(() => {
    if (!unlocked) return;
    if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
    lockTimerRef.current = setTimeout(
      () => setUnlocked(false),
      AUTO_LOCK_SECONDS * 1000
    );
  }, [unlocked]);

  useEffect(() => {
    if (!unlocked) return;
    bumpLockTimer();
    const events = ["mousemove", "mousedown", "keydown", "touchstart"];
    events.forEach((e) => window.addEventListener(e, bumpLockTimer));
    return () => {
      events.forEach((e) => window.removeEventListener(e, bumpLockTimer));
      if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
    };
  }, [unlocked, bumpLockTimer]);

  return (
    <div className="app-shell">
      <aside className="app-shell__left">
        {unlocked ? (
          <ExpensePanel onLock={() => setUnlocked(false)} />
        ) : (
          <PasscodeLock
            expected={PASSCODE}
            onUnlock={() => setUnlocked(true)}
          />
        )}
      </aside>
      <main className="app-shell__right">
        <CalendarPanel />
      </main>

      <button
        type="button"
        className="theme-toggle"
        onClick={() => setDark((d) => !d)}
        title={dark ? "Switch to light mode" : "Switch to dark mode"}
        aria-label="Toggle dark mode"
      >
        {dark ? <FiSun /> : <FiMoon />}
      </button>
    </div>
  );
}
