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
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path
      d="M12 2.2L4.5 5.4V11.1C4.5 16 7.7 20.5 12 22C16.3 20.5 19.5 16 19.5 11.1V5.4L12 2.2Z"
      fill={on ? "#45B36B" : "#525252"}
    />
    <path
      d="M9.2 12.1L11.1 14L15.1 9.8"
      stroke={on ? "#1a1a1a" : "#a3a3a3"}
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const CheckMark = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path
      d="M6 12.5L10 16.5L18 8"
      stroke="#45B36B"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// ───────────────────────── Timer Hook ────────────────────
function useElapsedTimer(enabled: boolean, since: number | null) {
  const [display, setDisplay] = useState("00:00:00");
  const rafRef = useRef(0);

  useEffect(() => {
    if (!enabled || !since) {
      setDisplay("00:00:00");
      return;
    }

    let prevSec = -1;
    const tick = () => {
      const totalSec = Math.max(0, Math.floor((Date.now() - since) / 1000));
      if (totalSec !== prevSec) {
        prevSec = totalSec;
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
const TRACK_W = 88;
const TRACK_H = 44;
const THUMB = 36;
const PAD = 4;
const TRAVEL = TRACK_W - THUMB - PAD * 2;

function Toggle({
  on,
  onToggle
}: {
  on: boolean;
  onToggle: () => void;
}) {
  const [pressed, setPressed] = useState(false);

  const trackStyle: CSSProperties = {
    width: TRACK_W,
    height: TRACK_H,
    borderRadius: TRACK_H / 2,
    backgroundColor: on ? "#45B36B" : "#383838",
    padding: PAD,
    cursor: "pointer",
    transition: "background-color 0.25s ease",
    display: "flex",
    alignItems: "center",
    transform: pressed ? "scale(0.97)" : "scale(1)",
    userSelect: "none",
    flexShrink: 0,
    position: "relative"
  };

  const thumbStyle: CSSProperties = {
    width: THUMB,
    height: THUMB,
    borderRadius: "50%",
    backgroundColor: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 2px 6px rgba(0,0,0,0.3)",
    transform: `translateX(${on ? TRAVEL : 0}px)`,
    transition: "transform 0.28s cubic-bezier(0.4,0,0.2,1)"
  };

  return (
    <div
      role="switch"
      aria-checked={on}
      tabIndex={0}
      style={trackStyle}
      onClick={onToggle}
      onMouseDown={() => setPressed(true)}
      onMouseUp={() => setPressed(false)}
      onMouseLeave={() => setPressed(false)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onToggle();
        }
      }}
    >
      <div style={thumbStyle}>
        {on ? <CheckMark /> : null}
      </div>
    </div>
  );
}

// ───────────────────────── App ───────────────────────────
export default function App() {
  const { config, activeHost, isCurrentHostSupported, toggleEnabled } =
    useShieldConfig();
  const elapsed = useElapsedTimer(config.enabled, config.enabledSince);

  const dotColor = !config.enabled
    ? "#6B7280"
    : isCurrentHostSupported
      ? "#45B36B"
      : "#EF4444";

  return (
    <div style={styles.root}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.brandRow}>
          <ShieldCheck on={config.enabled} />
          <span style={styles.brandTitle}>TestPortal Shield</span>
        </div>
      </div>

      {/* Center */}
      <div style={styles.center}>
        {/* Active host indicator */}
        <div style={styles.hostRow}>
          <span style={styles.hostDotWrap}>
            {config.enabled && (
              <span
                className="status-dot-ring"
                style={{
                  ...styles.hostDotRing,
                  backgroundColor: dotColor
                }}
              />
            )}
            <span
              className={config.enabled ? "status-dot-core" : undefined}
              style={{
                ...styles.hostDot,
                backgroundColor: dotColor
              }}
            />
          </span>
          <span style={styles.hostText}>
            {activeHost ?? "No active site"}
          </span>
        </div>

        {/* Toggle */}
        <Toggle on={config.enabled} onToggle={toggleEnabled} />

        {/* Timer + status */}
        <div style={styles.statusBlock}>
          <span
            style={{
              ...styles.timer,
              color: config.enabled ? "#ffffff" : "#525252"
            }}
          >
            {elapsed}
          </span>
          <span
            style={{
              ...styles.statusLabel,
              color: config.enabled ? "#45B36B" : "#737373"
            }}
          >
            {config.enabled ? "Protection Active" : "Not Protected"}
          </span>
        </div>
      </div>
    </div>
  );
}

// ───────────────────────── Styles ────────────────────────
const styles: Record<string, CSSProperties> = {
  root: {
    width: 320,
    height: 280,
    backgroundColor: "#1a1a1a",
    padding: "16px 20px 20px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    overflow: "hidden"
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between"
  },
  brandRow: {
    display: "flex",
    alignItems: "center",
    gap: 9
  },
  brandTitle: {
    fontSize: 15,
    fontWeight: 700,
    color: "#ffffff",
    letterSpacing: -0.2
  },
  center: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 16
  },
  hostRow: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    maxWidth: 260
  },
  hostDotWrap: {
    position: "relative",
    width: 8,
    height: 8,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0
  },
  hostDotRing: {
    position: "absolute",
    width: 8,
    height: 8,
    borderRadius: "50%"
  },
  hostDot: {
    width: 8,
    height: 8,
    borderRadius: "50%",
    position: "relative"
  },
  hostText: {
    fontSize: 13,
    fontWeight: 500,
    color: "#a3a3a3",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap"
  },
  statusBlock: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 3
  },
  timer: {
    fontFamily: "'Mono', 'JetBrains Mono', 'SF Mono', 'Cascadia Code', 'Consolas', monospace",
    fontSize: 26,
    fontWeight: 700,
    letterSpacing: 2,
    fontVariantNumeric: "tabular-nums"
  },
  statusLabel: {
    fontSize: 13,
    fontWeight: 600
  }
};
