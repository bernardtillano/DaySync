import { useEffect, useState } from "react";
import { FiDelete, FiLock } from "react-icons/fi";
import "./PasscodeLock.css";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"];

export default function PasscodeLock({ expected, onUnlock }) {
  const [pin, setPin] = useState("");
  const [shake, setShake] = useState(false);

  useEffect(() => {
    if (pin.length === expected.length) {
      if (pin === expected) {
        onUnlock();
        setPin("");
      } else {
        setShake(true);
        const t = setTimeout(() => {
          setShake(false);
          setPin("");
        }, 450);
        return () => clearTimeout(t);
      }
    }
  }, [pin, expected, onUnlock]);

  useEffect(() => {
    function onKey(e) {
      if (/^[0-9]$/.test(e.key)) {
        setPin((p) => (p.length < expected.length ? p + e.key : p));
      } else if (e.key === "Backspace") {
        setPin((p) => p.slice(0, -1));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expected.length]);

  function press(key) {
    if (key === "del") setPin((p) => p.slice(0, -1));
    else if (key) setPin((p) => (p.length < expected.length ? p + key : p));
  }

  return (
    <div className="passcode">
      <div className="passcode__icon">
        <FiLock />
      </div>
      <div className="passcode__label">Enter passcode</div>

      <div className={`passcode__dots ${shake ? "shake" : ""}`}>
        {Array.from({ length: expected.length }).map((_, i) => (
          <span
            key={i}
            className={`dot ${i < pin.length ? "dot--filled" : ""}`}
          />
        ))}
      </div>

      <div className="passcode__grid">
        {KEYS.map((key, idx) => (
          <button
            key={idx}
            type="button"
            className={`key ${!key ? "key--blank" : ""}`}
            disabled={!key}
            onClick={() => press(key)}
            aria-label={key === "del" ? "Delete" : key || "blank"}
          >
            {key === "del" ? <FiDelete /> : key}
          </button>
        ))}
      </div>
    </div>
  );
}
