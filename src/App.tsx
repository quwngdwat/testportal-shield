import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties
} from "react";
import { useShieldConfig } from "./hooks/useShieldConfig";

// ───────────────────────── Inline SVG Icons ──────────────
const ShieldCheck = ({ on }: { on: boolean }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
    <path
      d="M12 2.2L4.5 5.4V11.1C4.5 16 7.7 20.5 12 22C16.3 20.5 19.5 16 19.5 11.1V5.4L12 2.2Z"
      fill={on ? "#45B36B" : "#404040"}
      style={{ transition: "fill 0.3s ease" }}
    />
    <path
      d="M9 12.3L11.2 14.5L15.5 9.8"
      stroke={on ? "#fff" : "#707070"}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ transition: "stroke 0.3s ease" }}
    />
  </svg>
);

const CheckMark = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
    <path
      d="M5 12.5L10 17.5L19 7.5"
      stroke="#45B36B"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// ───────────────────────── Timer Hook ────────────────────
function useElapsedTimer(enabled: boolean, since: number | null) {
  const [display, setDisplay] = useState("00:00:00");
  const rafRef = useRef(0);
  const prevRef = useRef(-1);

  useEffect(() => {
    if (!enabled || !since) {
      setDisplay("00:00:00");
      prevRef.current = -1;
      return;
    }

    const tick = () => {
      const totalSec = Math.max(0, Math.floor((Date.now() - since) / 1000));
      if (totalSec !== prevRef.current) {
        prevRef.current = totalSec;
        const h = String(Math.floor(totalSec / 3600)).padStart(2, "0");
        const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
        const s = String(totalSec % 60).padStart(2, "0");
        setDisplay(`${h}:${m}:${s}`);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [enabled, since]);

  return display;
}

// ───────────────────────── Toggle Component ──────────────
const TRACK_W = 80;
const TRACK_H = 40;
const THUMB   = 32;
const PAD     = 4;
const TRAVEL  = TRACK_W - THUMB - PAD * 2;

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  const [pressed, setPressed] = useState(false);

  return (
    <div
      role="switch"
      aria-checked={on}
      tabIndex={0}
      style={{
        width: TRACK_W,
        height: TRACK_H,
        borderRadius: TRACK_H / 2,
        backgroundColor: on ? "#45B36B" : "#2e2e2e",
        border: `1.5px solid ${on ? "#3da862" : "#3a3a3a"}`,
        padding: PAD,
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        transform: pressed ? "scale(0.95)" : "scale(1)",
        transition: "background-color 0.26s ease, border-color 0.26s ease, transform 0.12s ease",
        userSelect: "none",
        flexShrink: 0,
        boxShadow: on ? "0 0 16px rgba(69,179,107,0.28)" : "none"
      } as CSSProperties}
      onClick={onToggle}
      onMouseDown={() => setPressed(true)}
      onMouseUp={() => setPressed(false)}
      onMouseLeave={() => setPressed(false)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onToggle(); }
      }}
    >
      <div style={{
        width: THUMB,
        height: THUMB,
        borderRadius: "50%",
        backgroundColor: "#fff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: "0 2px 8px rgba(0,0,0,0.35)",
        transform: `translateX(${on ? TRAVEL : 0}px)`,
        transition: "transform 0.3s cubic-bezier(0.34,1.56,0.64,1)"
      }}>
        {on ? <CheckMark /> : null}
      </div>
    </div>
  );
}

// ───────────────────────── Status Dot ────────────────────
function StatusDot({ color, animate }: { color: string; animate: boolean }) {
  // Remount ring on each color change to restart animation
  const [key, setKey] = useState(0);
  const prevColor = useRef(color);
  if (prevColor.current !== color) {
    prevColor.current = color;
  }

  return (
    <span style={{
      position: "relative",
      width: 8,
      height: 8,
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0
    }}>
      {animate && (
        <span
          key={color}
          className="dot-ring"
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: "50%",
            backgroundColor: color,
            pointerEvents: "none"
          }}
        />
      )}
      <span
        className={animate ? "dot-core-active" : undefined}
        style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          backgroundColor: color,
          position: "relative",
          transition: "background-color 0.3s ease",
          flexShrink: 0
        }}
      />
    </span>
  );
}

// ───────────────────────── Divider ───────────────────────
const Divider = () => (
  <div style={{
    width: "100%",
    height: 1,
    background: "linear-gradient(to right, transparent, #2a2a2a 20%, #2a2a2a 80%, transparent)"
  }} />
);

// ───────────────────────── App ───────────────────────────
export default function App() {
  const { config, activeHost, isCurrentHostSupported, toggleEnabled } = useShieldConfig();
  const elapsed = useElapsedTimer(config.enabled, config.enabledSince);
  const [shineKey, setShineKey] = useState(0);
  const prevEnabled = useRef(config.enabled);

  // Trigger shine sweep animation when turning ON
  useEffect(() => {
    if (config.enabled && !prevEnabled.current) {
      setShineKey(k => k + 1);
    }
    prevEnabled.current = config.enabled;
  }, [config.enabled]);

  const dotColor = !config.enabled
    ? "#4b5563"
    : isCurrentHostSupported
      ? "#45B36B"
      : "#ef4444";

  const isProtected = config.enabled && isCurrentHostSupported;

  return (
    <div style={S.root}>
      {/* Glass shine sweep on enable */}
      <div
        key={shineKey}
        className={shineKey > 0 ? "shine-sweep" : undefined}
        style={{
          position: "absolute",
          top: 0,
          left: "-80%",
          width: "60%",
          height: "100%",
          background: "linear-gradient(to right, transparent, rgba(255,255,255,0.03), transparent)",
          pointerEvents: "none",
          zIndex: 0
        }}
      />

      {/* ── Header ── */}
      <div style={S.header}>
        <div style={S.brandRow}>
          <ShieldCheck on={config.enabled} />
          <span style={S.brandTitle}>TestPortal Shield</span>
        </div>
        {/* Version pill */}
        <span style={S.versionPill}>v1.1</span>
      </div>

      <Divider />

      {/* ── Center body ── */}
      <div style={S.body}>

        {/* Host indicator row — fixed alignment */}
        <div key={activeHost ?? "none"} className="host-slide" style={S.hostRow}>
          <StatusDot color={dotColor} animate={config.enabled} />
          <span style={{
            ...S.hostText,
            color: isProtected ? "#d1d5db" : config.enabled ? "#ef4444" : "#6b7280"
          }}>
            {activeHost ?? "No active site"}
          </span>
          {/* Site support badge */}
          {config.enabled && activeHost && (
            <span style={{
              ...S.siteBadge,
              backgroundColor: isCurrentHostSupported ? "rgba(69,179,107,0.12)" : "rgba(239,68,68,0.12)",
              color: isCurrentHostSupported ? "#45B36B" : "#ef4444",
              borderColor: isCurrentHostSupported ? "rgba(69,179,107,0.25)" : "rgba(239,68,68,0.25)"
            }}>
              {isCurrentHostSupported ? "Supported" : "Unsupported"}
            </span>
          )}
        </div>

        {/* Toggle */}
        <Toggle on={config.enabled} onToggle={toggleEnabled} />

        {/* Timer + status */}
        <div style={S.statusBlock}>
          <span key={elapsed} style={{
            ...S.timer,
            color: config.enabled ? "#f9fafb" : "#374151"
          }}>
            {elapsed}
          </span>
          <span
            key={String(config.enabled)}
            className="fade-up"
            style={{
              ...S.statusLabel,
              color: isProtected ? "#45B36B" : config.enabled ? "#ef4444" : "#4b5563"
            }}
          >
            {isProtected
              ? "● Protection Active"
              : config.enabled
                ? "○ Site Not Supported"
                : "○ Not Protected"}
          </span>
        </div>
      </div>

      <Divider />

      {/* ── Footer ── */}
      <div style={S.footer}>
        <span style={S.footerText}>testportal.com · testportal.net · teams.microsoft.com</span>
      </div>
    </div>
  );
}

// ───────────────────────── Styles ────────────────────────
const S: Record<string, CSSProperties> = {
  root: {
    width: 320,
    height: 300,
    backgroundColor: "#141414",
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    position: "relative"
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "14px 18px 12px"
  },
  brandRow: {
    display: "flex",
    alignItems: "center",
    gap: 8
  },
  brandTitle: {
    fontSize: 14,
    fontWeight: 700,
    color: "#f9fafb",
    letterSpacing: -0.3
  },
  versionPill: {
    fontSize: 10,
    fontWeight: 600,
    color: "#6b7280",
    backgroundColor: "#1f1f1f",
    border: "1px solid #2a2a2a",
    borderRadius: 999,
    padding: "2px 7px",
    letterSpacing: 0.3
  },
  body: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
    padding: "10px 18px"
  },
  hostRow: {
    display: "flex",
    alignItems: "center",
    gap: 7,
    width: "100%",
    maxWidth: 268
  },
  hostText: {
    fontSize: 12,
    fontWeight: 500,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    flex: 1,
    transition: "color 0.3s ease"
  },
  siteBadge: {
    fontSize: 9,
    fontWeight: 700,
    letterSpacing: 0.2,
    padding: "2px 6px",
    borderRadius: 999,
    border: "1px solid",
    flexShrink: 0,
    textTransform: "uppercase" as const
  },
  statusBlock: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 5
  },
  timer: {
    fontFamily: "'Mono','JetBrains Mono','SF Mono','Cascadia Code','Consolas',monospace",
    fontSize: 28,
    fontWeight: 700,
    letterSpacing: 3,
    fontVariantNumeric: "tabular-nums",
    transition: "color 0.3s ease"
  },
  statusLabel: {
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: 0.3,
    transition: "color 0.3s ease"
  },
  footer: {
    padding: "7px 18px",
    display: "flex",
    alignItems: "center"
  },
  footerText: {
    fontSize: 9,
    color: "#374151",
    fontWeight: 500,
    letterSpacing: 0.2,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap"
  }
};
