import { useState, useEffect, useRef, useCallback } from "react";

// ── RANDOM VALUE GENERATOR ───────────────────────────────────────
function rnd(min, max, dec = 1) {
  return parseFloat((Math.random() * (max - min) + min).toFixed(dec));
}

function generateReadings(dataset) {
  if (dataset === "green") {
    const weight = rnd(55, 75, 1);
    const height = rnd(158, 178, 0);
    const bmi = parseFloat((weight / ((height / 100) ** 2)).toFixed(1));
    return {
      temperature: rnd(36.2, 37.2, 1),
      hr: Math.round(rnd(62, 82)),
      spo2: Math.round(rnd(96, 99)),
      bp_sys: Math.round(rnd(108, 128)),
      bp_dia: Math.round(rnd(68, 82)),
      height, weight, bmi,
      eye: "Normal", eye_hi: "सामान्य", eye_conf: Math.round(rnd(90, 97)),
      phq9: Math.round(rnd(0, 5)),
      ecg_normal: true,
      risk: "GREEN",
      summary_hi: "आपका स्वास्थ्य बिल्कुल सामान्य है। सभी जांच परिणाम सामान्य सीमा में हैं।",
      summary_en: "Your health is completely normal. All readings are within normal range.",
      todo_hi: "नियमित व्यायाम करें। पौष्टिक आहार लें। 30 दिन बाद दोबारा जांच कराएं।",
      todo_en: "Exercise regularly. Eat nutritious food. Get a checkup again in 30 days.",
      doctor: null,
    };
  } else {
    const weight = rnd(76, 92, 1);
    const height = rnd(160, 175, 0);
    const bmi = parseFloat((weight / ((height / 100) ** 2)).toFixed(1));
    return {
      temperature: rnd(38.4, 39.4, 1),
      hr: Math.round(rnd(100, 116)),
      spo2: Math.round(rnd(88, 93)),
      bp_sys: Math.round(rnd(175, 192)),
      bp_dia: Math.round(rnd(108, 118)),
      height, weight, bmi,
      eye: "Conjunctivitis", eye_hi: "नेत्रश्लेष्मलाशोथ", eye_conf: Math.round(rnd(82, 92)),
      phq9: Math.round(rnd(14, 20)),
      ecg_normal: false,
      risk: "RED",
      summary_hi: "आपका रक्तचाप और हृदय गति बहुत अधिक है। ऑक्सीजन स्तर कम है। तुरंत डॉक्टर से मिलें।",
      summary_en: "Your blood pressure and heart rate are very high. Oxygen level is low. See a doctor immediately.",
      todo_hi: "आज ही नजदीकी जिला अस्पताल जाएं। देर न करें।",
      todo_en: "Go to the nearest district hospital today. Do not delay.",
      doctor: "Cardiologist",
    };
  }
}

// ── COLOURS ─────────────────────────────────────────────────────
const C = {
  bg: "#080D1A", card: "#0E1525", border: "#1A2540",
  green: "#22c55e", red: "#ef4444", amber: "#f59e0b",
  blue: "#3b82f6", accent: "#00ff88",
  text: "#f1f5f9", muted: "#64748b",
};

// ── HELPERS ──────────────────────────────────────────────────────
const L = (lang, hi, en) => lang === "hi" ? hi : en;

function Btn({ children, onClick, color = C.green, style = {}, disabled = false }) {
  const [p, setP] = useState(false);
  return (
    <button
      disabled={disabled}
      onPointerDown={() => setP(true)}
      onPointerUp={() => { setP(false); !disabled && onClick?.(); }}
      onPointerLeave={() => setP(false)}
      style={{
        background: disabled ? C.border : color,
        color: disabled ? C.muted : "#fff",
        border: "none", borderRadius: 16,
        padding: "18px 32px", fontSize: 18, fontWeight: 700,
        cursor: disabled ? "default" : "pointer",
        transform: p ? "scale(0.96)" : "scale(1)",
        transition: "transform 0.1s, box-shadow 0.2s",
        boxShadow: disabled ? "none" : `0 4px 24px ${color}44`,
        width: "100%", maxWidth: 400,
        ...style,
      }}
    >{children}</button>
  );
}

const FADE = { animation: "fadeUp 0.5s ease both" };
const globalStyle = `
  @keyframes fadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
  @keyframes spin{to{transform:rotate(360deg)}}
  @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}
  @keyframes heartbeat{0%,100%{transform:scale(1)}15%{transform:scale(1.28)}30%{transform:scale(1)}45%{transform:scale(1.14)}60%{transform:scale(1)}}
  @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
  @keyframes inflate{0%,100%{transform:scale(1)}50%{transform:scale(1.15)}}
  @keyframes sway{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(6deg)}}
  @keyframes blink{0%,100%{opacity:1}50%{opacity:0}}
  @keyframes glow{0%,100%{box-shadow:0 0 40px var(--rc)44}50%{box-shadow:0 0 80px var(--rc)99}}
  * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; user-select: none; }
  body { background: #080D1A; color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif; overflow: hidden; width: 100vw; height: 100vh; }
  #root { width: 100vw; height: 100vh; overflow: hidden; }
  input { font-family: inherit; }
`;

// Dot progress bar
function DotBar({ step, total, color }) {
  return (
    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} style={{
          height: 8, borderRadius: 4,
          width: i === step ? 28 : 8,
          background: i < step ? C.green : i === step ? color : C.border,
          transition: "all 0.4s",
        }} />
      ))}
      <span style={{ color: C.muted, fontSize: 13, marginLeft: 6 }}>{step + 1}/{total}</span>
    </div>
  );
}

// ── SCREEN 1 — DATASET SELECT ────────────────────────────────────
function DatasetSelect({ onSelect }) {
  return (
    <div style={{ width: "100vw", height: "100vh", background: C.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 0 }}>
      <style>{globalStyle}</style>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 10%, #0d2d14 0%, transparent 65%)", pointerEvents: "none" }} />
      <div style={{ ...FADE, textAlign: "center", marginBottom: 48 }}>
        <div style={{ fontSize: 56, fontWeight: 900, color: C.accent, letterSpacing: -2, textShadow: `0 0 50px ${C.accent}66`, marginBottom: 8 }}>GramAI</div>
        <div style={{ color: C.muted, fontSize: 13, letterSpacing: 5, textTransform: "uppercase" }}>Rural Health AI Kiosk • Demo Mode</div>
      </div>
      <div style={{ fontSize: 18, color: C.text, fontWeight: 600, marginBottom: 28, ...FADE }}>Choose Demo Dataset</div>
      <div style={{ display: "flex", gap: 24, ...FADE }}>
        {[
          { ds: "green", emoji: "💚", label: "GREEN", sub: "Healthy Patient", bg: "#031a08", border: C.green, color: C.green },
          { ds: "red", emoji: "🔴", label: "RED", sub: "Critical Patient", bg: "#1a0303", border: C.red, color: C.red },
        ].map(({ ds, emoji, label, sub, bg, border, color }) => (
          <button key={ds} onClick={() => onSelect(ds)} style={{
            background: bg, border: `2px solid ${border}`, borderRadius: 24,
            padding: "36px 48px", cursor: "pointer",
            display: "flex", flexDirection: "column", alignItems: "center", gap: 12,
            transition: "transform 0.15s, box-shadow 0.2s",
            boxShadow: `0 0 24px ${border}22`,
          }}
            onMouseEnter={e => { e.currentTarget.style.transform = "scale(1.05)"; e.currentTarget.style.boxShadow = `0 0 48px ${border}55`; }}
            onMouseLeave={e => { e.currentTarget.style.transform = "scale(1)"; e.currentTarget.style.boxShadow = `0 0 24px ${border}22`; }}
          >
            <span style={{ fontSize: 52 }}>{emoji}</span>
            <span style={{ color, fontSize: 24, fontWeight: 900 }}>{label}</span>
            <span style={{ color: C.muted, fontSize: 13 }}>{sub}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ── SCREEN 2 — WELCOME ───────────────────────────────────────────
function Welcome({ lang, onNext }) {
  return (
    <div style={{ width: "100vw", height: "100vh", background: C.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 0, padding: 32 }}>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 30%, #041a0a 0%, transparent 60%)", pointerEvents: "none" }} />
      <div style={{ ...FADE, display: "flex", flexDirection: "column", alignItems: "center", gap: 16, textAlign: "center" }}>
        <div style={{ fontSize: 64, fontWeight: 900, color: C.accent, letterSpacing: -2, textShadow: `0 0 60px ${C.accent}55`, animation: "pulse 3s ease-in-out infinite" }}>GramAI</div>
        <div style={{ color: C.muted, fontSize: 13, letterSpacing: 4, textTransform: "uppercase" }}>
          {L(lang, "डॉक्टर बीमारी का इलाज करते हैं। हम उसे रोकते हैं।", "Doctors treat illness. We prevent it.")}
        </div>
        <div style={{ fontSize: 52, animation: "float 2.5s ease-in-out infinite", marginTop: 8 }}>🙏</div>
        <div style={{ fontSize: 38, fontWeight: 800, color: C.text }}>
          {L(lang, "नमस्ते", "Welcome")}
        </div>
        <div style={{ display: "flex", gap: 20, marginTop: 32 }}>
          {[
            { mode: "daily", emoji: "🩺", label: L(lang, "दैनिक जांच", "Daily Checkup"), sub: L(lang, "8 जांचें • 4 मिनट", "8 checks • 4 min"), bg: "#021405", border: C.green, color: C.green },
            { mode: "special", emoji: "🔍", label: L(lang, "विशेष निदान", "Special Diagnosis"), sub: L(lang, "लक्षण बताएं", "Describe symptoms"), bg: "#1c0a00", border: C.amber, color: C.amber },
          ].map(({ mode, emoji, label, sub, bg, border, color }) => (
            <button key={mode} onClick={() => onNext(mode)} style={{
              background: bg, border: `2px solid ${border}`, borderRadius: 20,
              padding: "28px 36px", cursor: "pointer",
              display: "flex", flexDirection: "column", alignItems: "center", gap: 10,
              transition: "transform 0.15s",
            }}
              onMouseEnter={e => e.currentTarget.style.transform = "scale(1.04)"}
              onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
            >
              <span style={{ fontSize: 44 }}>{emoji}</span>
              <span style={{ color, fontSize: 20, fontWeight: 800 }}>{label}</span>
              <span style={{ color: C.muted, fontSize: 12 }}>{sub}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── SCREEN 3 — LANGUAGE ──────────────────────────────────────────
function LanguageScreen({ onSelect }) {
  return (
    <div style={{ width: "100vw", height: "100vh", background: C.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 40, padding: 32 }}>
      <div style={{ ...FADE, textAlign: "center" }}>
        <div style={{ fontSize: 28, fontWeight: 800, color: C.text, marginBottom: 6 }}>Choose Language</div>
        <div style={{ fontSize: 22, color: C.muted }}>भाषा चुनें</div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, width: "100%", maxWidth: 440, ...FADE }}>
        {[
          { val: "hi", flag: "🇮🇳", label: "हिंदी", sub: "Hindi" },
          { val: "en", flag: "🇬🇧", label: "English", sub: "अंग्रेज़ी" },
        ].map(l => (
          <button key={l.val} onClick={() => onSelect(l.val)} style={{
            background: C.card, border: `2px solid ${C.border}`, borderRadius: 20,
            padding: "32px 20px", cursor: "pointer",
            display: "flex", flexDirection: "column", alignItems: "center", gap: 10,
            transition: "border-color 0.2s, transform 0.15s",
          }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = C.accent; e.currentTarget.style.transform = "scale(1.04)"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.transform = "scale(1)"; }}
          >
            <span style={{ fontSize: 40 }}>{l.flag}</span>
            <span style={{ color: C.text, fontSize: 24, fontWeight: 800 }}>{l.label}</span>
            <span style={{ color: C.muted, fontSize: 13 }}>{l.sub}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ── SCREEN 4 — REGISTER ──────────────────────────────────────────
function Register({ lang, onNext }) {
  const [form, setForm] = useState({ name: "", age: "", gender: "", village: "" });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const ok = form.name.trim() && form.age && form.gender && form.village.trim();

  return (
    <div style={{ width: "100vw", height: "100vh", background: C.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 32, overflow: "auto" }}>
      <div style={{ width: "100%", maxWidth: 480, ...FADE }}>
        <div style={{ fontSize: 26, fontWeight: 800, color: C.text, marginBottom: 6 }}>
          {L(lang, "नई जांच शुरू करें", "Start New Checkup")}
        </div>
        <div style={{ color: C.muted, fontSize: 14, marginBottom: 32 }}>
          {L(lang, "कृपया अपनी जानकारी भरें", "Please fill in your details")}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {[
            { key: "name", label: L(lang, "पूरा नाम", "Full Name"), placeholder: L(lang, "नाम लिखें", "Enter your name"), type: "text" },
            { key: "age", label: L(lang, "आयु (वर्ष)", "Age (years)"), placeholder: L(lang, "उम्र लिखें", "Enter age"), type: "number" },
            { key: "village", label: L(lang, "गांव / शहर", "Village / City"), placeholder: L(lang, "गांव का नाम", "Enter village"), type: "text" },
          ].map(f => (
            <div key={f.key}>
              <div style={{ color: C.muted, fontSize: 13, fontWeight: 600, marginBottom: 7 }}>{f.label}</div>
              <input
                type={f.type}
                placeholder={f.placeholder}
                value={form[f.key]}
                onChange={e => set(f.key, e.target.value)}
                style={{
                  width: "100%", background: C.card, border: `1.5px solid ${C.border}`,
                  borderRadius: 12, padding: "14px 18px", color: C.text, fontSize: 16,
                  outline: "none", transition: "border-color 0.2s",
                }}
                onFocus={e => e.target.style.borderColor = C.accent}
                onBlur={e => e.target.style.borderColor = C.border}
              />
            </div>
          ))}
          <div>
            <div style={{ color: C.muted, fontSize: 13, fontWeight: 600, marginBottom: 10 }}>
              {L(lang, "लिंग", "Gender")}
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              {[["male", L(lang, "पुरुष", "Male")], ["female", L(lang, "महिला", "Female")], ["other", L(lang, "अन्य", "Other")]].map(([v, lbl]) => (
                <button key={v} onClick={() => set("gender", v)} style={{
                  flex: 1, padding: "13px 0", borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: "pointer",
                  background: form.gender === v ? C.accent : C.card,
                  color: form.gender === v ? "#000" : C.muted,
                  border: `1.5px solid ${form.gender === v ? C.accent : C.border}`,
                  transition: "all 0.15s",
                }}>{lbl}</button>
              ))}
            </div>
          </div>
        </div>
        <button
          onClick={() => ok && onNext(form)}
          style={{
            width: "100%", marginTop: 28, padding: "18px 0", borderRadius: 16,
            fontSize: 18, fontWeight: 800, border: "none",
            background: ok ? C.green : C.border,
            color: ok ? "#fff" : C.muted,
            cursor: ok ? "pointer" : "default",
            transition: "all 0.2s",
            boxShadow: ok ? `0 4px 24px ${C.green}44` : "none",
          }}
        >
          {L(lang, "जांच शुरू करें →", "Start Checkup →")}
        </button>
      </div>
    </div>
  );
}

// ── SENSOR WRAPPER ───────────────────────────────────────────────
function SensorWrap({ step, total, title, subtitle, color, children, lang }) {
  return (
    <div style={{
      width: "100vw", height: "100vh", background: C.bg,
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "space-between",
      padding: "32px 32px 40px",
    }}>
      <DotBar step={step} total={total} color={color} />
      <div style={{ textAlign: "center", ...FADE }}>
        <div style={{ fontSize: 12, color, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase", marginBottom: 6 }}>
          {L(lang, "जांच", "Check")} {step + 1} of {total}
        </div>
        <div style={{ fontSize: 30, fontWeight: 800, color: C.text }}>{title}</div>
        <div style={{ color: C.muted, fontSize: 15, marginTop: 6 }}>{subtitle}</div>
      </div>
      {children}
    </div>
  );
}

// Countdown ring
function CountRing({ seconds, total, color }) {
  const r = 54, circ = 2 * Math.PI * r;
  const frac = seconds / total;
  return (
    <svg width="130" height="130" viewBox="0 0 130 130">
      <circle cx="65" cy="65" r={r} fill="none" stroke={C.border} strokeWidth="8" />
      <circle cx="65" cy="65" r={r} fill="none" stroke={color} strokeWidth="8"
        strokeDasharray={`${circ * frac} ${circ}`}
        strokeLinecap="round" transform="rotate(-90 65 65)"
        style={{ transition: "stroke-dasharray 0.9s linear" }}
      />
      <text x="65" y="70" textAnchor="middle" fill={color} fontSize="22" fontWeight="800">{seconds}</text>
    </svg>
  );
}

// ── TEMPERATURE ──────────────────────────────────────────────────
function TempScreen({ lang, data, step, total, onNext }) {
  const [phase, setPhase] = useState("idle"); // idle | counting | done
  const [secs, setSecs] = useState(5);
  const color = data.temperature >= 37.5 ? C.red : C.green;

  function start() {
    setPhase("counting");
    setSecs(5);
  }

  useEffect(() => {
    if (phase !== "counting") return;
    if (secs <= 0) { setPhase("done"); return; }
    const t = setTimeout(() => setSecs(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, secs]);

  return (
    <SensorWrap step={step} total={total} title={L(lang, "तापमान जांच", "Temperature Check")} subtitle={L(lang, "अपनी कलाई सेंसर के पास लाएं", "Bring wrist near the sensor")} color={color} lang={lang}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
        {phase === "idle" && (
          <button onClick={start} style={{ fontSize: 96, background: "none", border: "none", cursor: "pointer", filter: `drop-shadow(0 0 24px ${C.amber}88)`, animation: "float 2s ease-in-out infinite" }}>🌡️</button>
        )}
        {phase === "counting" && (
          <div style={{ position: "relative" }}>
            <CountRing seconds={secs} total={5} color={C.amber} />
            <div style={{ position: "absolute", top: "60%", left: "50%", transform: "translate(-50%,-50%)", fontSize: 32 }}>🌡️</div>
          </div>
        )}
        {phase === "done" && (
          <div style={{ ...FADE, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <div style={{ fontSize: 64, fontWeight: 900, color, textShadow: `0 0 30px ${color}88` }}>
              {data.temperature}°C
            </div>
            <div style={{ color: C.muted, fontSize: 15 }}>
              {data.temperature >= 37.5 ? L(lang, "⚠️ बुखार है", "⚠️ Fever detected") : L(lang, "✓ सामान्य", "✓ Normal")}
            </div>
          </div>
        )}
        {phase === "idle" && <div style={{ color: C.muted, fontSize: 14 }}>{L(lang, "आइकन पर टैप करें", "Tap the icon to start")}</div>}
      </div>
      <Btn onClick={onNext} color={color} disabled={phase !== "done"}>
        {phase !== "done" ? L(lang, "जांच जारी है...", "Measuring...") : L(lang, "अगली जांच →", "Next Check →")}
      </Btn>
    </SensorWrap>
  );
}

// ── HEART RATE ───────────────────────────────────────────────────
function HRScreen({ lang, data, step, total, onNext }) {
  const [phase, setPhase] = useState("idle");
  const [secs, setSecs] = useState(6);
  const [display, setDisplay] = useState(55);
  const color = data.hr > 100 ? C.red : C.green;

  function start() { setPhase("counting"); setSecs(6); }

  useEffect(() => {
    if (phase !== "counting") return;
    if (secs <= 0) { setPhase("done"); setDisplay(data.hr); return; }
    setDisplay(Math.round(data.hr - (secs / 6) * 25 + rnd(-3, 3)));
    const t = setTimeout(() => setSecs(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, secs]);

  return (
    <SensorWrap step={step} total={total} title={L(lang, "हृदय गति जांच", "Heart Rate Check")} subtitle={L(lang, "उंगली सेंसर में डालें", "Insert finger into sensor")} color={color} lang={lang}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
        {phase === "idle" && (
          <button onClick={start} style={{ fontSize: 96, background: "none", border: "none", cursor: "pointer", filter: "drop-shadow(0 0 24px #ef444488)", animation: "float 2s ease-in-out infinite" }}>❤️</button>
        )}
        {phase === "counting" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
            <div style={{ fontSize: 72, animation: `heartbeat ${Math.round(60000 / data.hr)}ms ease-in-out infinite` }}>❤️</div>
            <div style={{ fontSize: 44, fontWeight: 900, color: C.red }}>{display}</div>
            <div style={{ color: C.muted, fontSize: 13 }}>BPM — {L(lang, "माप रहे हैं", "measuring")}</div>
          </div>
        )}
        {phase === "done" && (
          <div style={{ ...FADE, display: "flex", gap: 32, alignItems: "center" }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ color: C.muted, fontSize: 13, marginBottom: 4 }}>{L(lang, "हृदय गति", "Heart Rate")}</div>
              <div style={{ fontSize: 52, fontWeight: 900, color: C.red }}>{data.hr}<span style={{ fontSize: 16, color: C.muted }}> bpm</span></div>
            </div>
            <div style={{ width: 1, height: 60, background: C.border }} />
            <div style={{ textAlign: "center" }}>
              <div style={{ color: C.muted, fontSize: 13, marginBottom: 4 }}>SpO2</div>
              <div style={{ fontSize: 52, fontWeight: 900, color: C.blue }}>{data.spo2}<span style={{ fontSize: 16, color: C.muted }}>%</span></div>
            </div>
          </div>
        )}
        {phase === "idle" && <div style={{ color: C.muted, fontSize: 14 }}>{L(lang, "आइकन पर टैप करें", "Tap the icon to start")}</div>}
      </div>
      <Btn onClick={onNext} color={color} disabled={phase !== "done"}>
        {phase !== "done" ? L(lang, "जांच जारी है...", "Measuring...") : L(lang, "अगली जांच →", "Next Check →")}
      </Btn>
    </SensorWrap>
  );
}

// ── ECG ──────────────────────────────────────────────────────────
function ECGScreen({ lang, data, step, total, onNext }) {
  const [phase, setPhase] = useState("idle");
  const [secs, setSecs] = useState(8);
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const xRef = useRef(0);
  const color = data.ecg_normal ? "#00ff88" : C.red;

  function drawFrame() {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    const W = cv.width, H = cv.height;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#0a2e0a"; ctx.lineWidth = 0.5;
    for (let x = 0; x < W; x += 20) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    xRef.current = (xRef.current + 3) % W;
    const cx = xRef.current;
    ctx.fillStyle = "#000"; ctx.fillRect(cx, 0, 40, H);
    ctx.strokeStyle = color; ctx.lineWidth = 2.5;
    ctx.shadowColor = color; ctx.shadowBlur = 10;
    ctx.beginPath();
    for (let i = 0; i < 100; i++) {
      const px = (cx - i + W) % W;
      const t = (cx - i) * 0.09;
      const ph = ((t % (Math.PI * 2)) / (Math.PI * 2));
      let y;
      if (ph < 0.06) y = H / 2 - 10 * Math.sin(ph * 18 * Math.PI);
      else if (ph < 0.12) y = H / 2 - 55 * Math.sin((ph - 0.06) * 18 * Math.PI);
      else if (ph < 0.17) y = H / 2 + 22 * Math.sin((ph - 0.12) * 18 * Math.PI);
      else if (ph < 0.26) y = H / 2 - 14 * Math.sin((ph - 0.17) * 11 * Math.PI);
      else y = H / 2 + 3 * Math.sin(t * 3);
      if (!data.ecg_normal) y += Math.sin(t * 8 + 1) * 7;
      if (i === 0) ctx.moveTo(px, y); else ctx.lineTo(px, y);
    }
    ctx.stroke();
    animRef.current = requestAnimationFrame(drawFrame);
  }

  function start() {
    setPhase("counting"); setSecs(8);
    animRef.current = requestAnimationFrame(drawFrame);
  }

  useEffect(() => {
    if (phase !== "counting") return;
    if (secs <= 0) { cancelAnimationFrame(animRef.current); setPhase("done"); return; }
    const t = setTimeout(() => setSecs(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, secs]);

  useEffect(() => () => cancelAnimationFrame(animRef.current), []);

  return (
    <div style={{ width: "100vw", height: "100vh", background: phase === "counting" ? "#010801" : C.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", padding: "32px 32px 40px" }}>
      <DotBar step={step} total={total} color={color} />
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 12, color, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase", marginBottom: 6 }}>
          {L(lang, "जांच", "Check")} {step + 1}
        </div>
        <div style={{ fontSize: 30, fontWeight: 800, color: C.text }}>{L(lang, "ECG जांच", "ECG Check")}</div>
        <div style={{ color: C.muted, fontSize: 15, marginTop: 6 }}>{L(lang, "दोनों हथेलियां इलेक्ट्रोड पर रखें", "Place both palms on electrodes")}</div>
      </div>
      <div style={{ width: "100%", maxWidth: 520, display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
        {phase === "idle" && (
          <button onClick={start} style={{
            width: "100%", maxWidth: 520, height: 160, background: "#000",
            border: `2px dashed ${color}44`, borderRadius: 20,
            display: "flex", alignItems: "center", justifyContent: "center",
            cursor: "pointer", fontSize: 48, flexDirection: "column", gap: 8,
          }}>
            🖐️
            <span style={{ color: C.muted, fontSize: 14 }}>{L(lang, "टैप करें", "Tap to start")}</span>
          </button>
        )}
        {phase !== "idle" && (
          <div style={{ position: "relative", width: "100%", maxWidth: 520 }}>
            <canvas ref={canvasRef} width={520} height={160} style={{ width: "100%", borderRadius: 16, display: "block" }} />
            {phase === "counting" && (
              <div style={{ position: "absolute", top: 8, right: 12, display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: color, animation: "blink 1s infinite" }} />
                <span style={{ color, fontSize: 13, fontWeight: 700 }}>{L(lang, "रिकॉर्ड", "REC")} {secs}s</span>
              </div>
            )}
          </div>
        )}
        {phase === "done" && (
          <div style={{ ...FADE, textAlign: "center" }}>
            <div style={{ fontSize: 24, fontWeight: 800, color }}>
              {data.ecg_normal ? L(lang, "✓ सामान्य लय", "✓ Normal Rhythm") : L(lang, "⚠️ असामान्य लय", "⚠️ Abnormal Rhythm")}
            </div>
          </div>
        )}
      </div>
      <Btn onClick={onNext} color={color} disabled={phase !== "done"}>
        {phase !== "done" ? L(lang, "रिकॉर्ड हो रहा है...", "Recording...") : L(lang, "अगली जांच →", "Next Check →")}
      </Btn>
    </div>
  );
}

// ── EYE ──────────────────────────────────────────────────────────
function EyeScreen({ lang, data, step, total, onNext }) {
  const [phase, setPhase] = useState("idle");
  const [progress, setProgress] = useState(0);
  const color = data.eye === "Normal" ? C.green : C.amber;

  function start() { setPhase("scanning"); setProgress(0); }

  useEffect(() => {
    if (phase !== "scanning") return;
    let p = 0;
    const id = setInterval(() => {
      p += 1.8;
      setProgress(Math.min(p, 100));
      if (p >= 100) { clearInterval(id); setPhase("done"); }
    }, 60);
    return () => clearInterval(id);
  }, [phase]);

  return (
    <SensorWrap step={step} total={total} title={L(lang, "आँख की जांच", "Eye Screening")} subtitle={L(lang, "हुड के अंदर आँख रखें", "Place eye inside the hood")} color={color} lang={lang}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
        {phase === "idle" && (
          <button onClick={start} style={{ fontSize: 96, background: "none", border: "none", cursor: "pointer", filter: "drop-shadow(0 0 24px #3b82f688)", animation: "float 2s ease-in-out infinite" }}>👁️</button>
        )}
        {phase === "scanning" && (
          <div style={{ position: "relative", width: 140, height: 140 }}>
            <svg width="140" height="140" viewBox="0 0 140 140">
              <circle cx="70" cy="70" r="62" fill="none" stroke={C.border} strokeWidth="10" />
              <circle cx="70" cy="70" r="62" fill="none" stroke={C.blue} strokeWidth="10"
                strokeDasharray={`${390 * progress / 100} 390`} strokeLinecap="round"
                transform="rotate(-90 70 70)" style={{ transition: "stroke-dasharray 0.08s" }}
              />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 36 }}>👁️</span>
              <span style={{ color: C.blue, fontSize: 13, fontWeight: 700 }}>{Math.round(progress)}%</span>
            </div>
          </div>
        )}
        {phase === "done" && (
          <div style={{ ...FADE, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <div style={{ fontSize: 64 }}>✅</div>
            <div style={{ fontSize: 28, fontWeight: 900, color }}>{lang === "hi" ? data.eye_hi : data.eye}</div>
            <div style={{ color: C.muted, fontSize: 14 }}>{data.eye_conf}% {L(lang, "विश्वास", "confidence")}</div>
          </div>
        )}
        {phase === "idle" && <div style={{ color: C.muted, fontSize: 14 }}>{L(lang, "आइकन पर टैप करें", "Tap the icon to start")}</div>}
      </div>
      <Btn onClick={onNext} color={color} disabled={phase !== "done"}>
        {phase !== "done" ? L(lang, "स्कैन जारी है...", "Scanning...") : L(lang, "अगली जांच →", "Next Check →")}
      </Btn>
    </SensorWrap>
  );
}

// ── BLOOD PRESSURE ───────────────────────────────────────────────
function BPScreen({ lang, data, step, total, onNext }) {
  const [phase, setPhase] = useState("idle");
  const [statusMsg, setStatusMsg] = useState("");
  const [secs, setSecs] = useState(8);
  const color = data.bp_sys > 140 ? C.red : C.green;

  function start() {
    setPhase("measuring"); setSecs(8);
    setStatusMsg(L(lang, "कफ फुला रहा है...", "Inflating cuff..."));
    setTimeout(() => setStatusMsg(L(lang, "माप रहा है...", "Measuring...")), 2500);
    setTimeout(() => setStatusMsg(L(lang, "लगभग हो गया...", "Almost done...")), 5000);
  }

  useEffect(() => {
    if (phase !== "measuring") return;
    if (secs <= 0) { setPhase("done"); return; }
    const t = setTimeout(() => setSecs(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, secs]);

  return (
    <SensorWrap step={step} total={total} title={L(lang, "रक्तचाप जांच", "Blood Pressure")} subtitle={L(lang, "बाजू पर कफ बांधें और स्थिर रहें", "Wrap cuff on arm and stay still")} color={color} lang={lang}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
        {phase === "idle" && (
          <button onClick={start} style={{ fontSize: 96, background: "none", border: "none", cursor: "pointer", animation: "float 2s ease-in-out infinite" }}>🩺</button>
        )}
        {phase === "measuring" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
            <div style={{ position: "relative" }}>
              <CountRing seconds={secs} total={8} color={C.amber} />
              <div style={{ position: "absolute", top: "55%", left: "50%", transform: "translate(-50%,-50%)", fontSize: 28 }}>💪</div>
            </div>
            <div style={{ color: C.amber, fontSize: 15, fontWeight: 600 }}>{statusMsg}</div>
          </div>
        )}
        {phase === "done" && (
          <div style={{ ...FADE, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <div style={{ fontSize: 56, fontWeight: 900, color, textShadow: `0 0 30px ${color}88` }}>
              {data.bp_sys}/{data.bp_dia}
            </div>
            <div style={{ color: C.muted, fontSize: 16 }}>mmHg</div>
            <div style={{ color, fontSize: 14, fontWeight: 600 }}>
              {data.bp_sys > 140 ? L(lang, "⚠️ उच्च रक्तचाप", "⚠️ High BP") : L(lang, "✓ सामान्य", "✓ Normal")}
            </div>
          </div>
        )}
        {phase === "idle" && <div style={{ color: C.muted, fontSize: 14 }}>{L(lang, "आइकन पर टैप करें", "Tap the icon to start")}</div>}
      </div>
      <Btn onClick={onNext} color={color} disabled={phase !== "done"}>
        {phase !== "done" ? L(lang, "माप जारी है...", "Measuring...") : L(lang, "अगली जांच →", "Next Check →")}
      </Btn>
    </SensorWrap>
  );
}

// ── HEIGHT ───────────────────────────────────────────────────────
function HeightScreen({ lang, data, step, total, onNext }) {
  const [phase, setPhase] = useState("idle");
  const [secs, setSecs] = useState(4);
  const color = C.accent;

  function start() { setPhase("measuring"); setSecs(4); }

  useEffect(() => {
    if (phase !== "measuring") return;
    if (secs <= 0) { setPhase("done"); return; }
    const t = setTimeout(() => setSecs(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, secs]);

  return (
    <SensorWrap step={step} total={total} title={L(lang, "ऊंचाई जांच", "Height Check")} subtitle={L(lang, "सीधे खड़े रहें", "Stand up straight")} color={color} lang={lang}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
        {phase === "idle" && (
          <button onClick={start} style={{ fontSize: 96, background: "none", border: "none", cursor: "pointer", animation: "float 2s ease-in-out infinite" }}>🧍</button>
        )}
        {phase === "measuring" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <CountRing seconds={secs} total={4} color={color} />
            <div style={{ color: C.muted, fontSize: 14 }}>{L(lang, "माप रहे हैं...", "Measuring...")}</div>
          </div>
        )}
        {phase === "done" && (
          <div style={{ ...FADE, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <div style={{ fontSize: 60, fontWeight: 900, color, textShadow: `0 0 30px ${color}88` }}>{data.height} <span style={{ fontSize: 22, color: C.muted }}>cm</span></div>
            <div style={{ color: C.muted, fontSize: 14 }}>{L(lang, "✓ दर्ज हो गया", "✓ Recorded")}</div>
          </div>
        )}
        {phase === "idle" && <div style={{ color: C.muted, fontSize: 14 }}>{L(lang, "आइकन पर टैप करें", "Tap to start")}</div>}
      </div>
      <Btn onClick={onNext} color={color} disabled={phase !== "done"} style={{ color: "#000" }}>
        {phase !== "done" ? L(lang, "माप जारी है...", "Measuring...") : L(lang, "अगली जांच →", "Next Check →")}
      </Btn>
    </SensorWrap>
  );
}

// ── WEIGHT ───────────────────────────────────────────────────────
function WeightScreen({ lang, data, step, total, onNext }) {
  const [phase, setPhase] = useState("idle");
  const [secs, setSecs] = useState(4);
  const color = C.amber;
  const bmiStatus = data.bmi < 18.5 ? L(lang, "कम वजन", "Underweight") : data.bmi < 25 ? L(lang, "सामान्य", "Normal") : L(lang, "अधिक वजन", "Overweight");

  function start() { setPhase("measuring"); setSecs(4); }

  useEffect(() => {
    if (phase !== "measuring") return;
    if (secs <= 0) { setPhase("done"); return; }
    const t = setTimeout(() => setSecs(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, secs]);

  return (
    <SensorWrap step={step} total={total} title={L(lang, "वजन जांच", "Weight Check")} subtitle={L(lang, "वजन मशीन पर खड़े हों", "Stand on the weight scale")} color={color} lang={lang}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
        {phase === "idle" && (
          <button onClick={start} style={{ fontSize: 96, background: "none", border: "none", cursor: "pointer", animation: "float 2s ease-in-out infinite" }}>⚖️</button>
        )}
        {phase === "measuring" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <div style={{ fontSize: 72, animation: "sway 0.5s ease-in-out infinite" }}>⚖️</div>
            <CountRing seconds={secs} total={4} color={color} />
          </div>
        )}
        {phase === "done" && (
          <div style={{ ...FADE, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <div style={{ fontSize: 56, fontWeight: 900, color }}>{data.weight} <span style={{ fontSize: 18, color: C.muted }}>kg</span></div>
            <div style={{ fontSize: 18, color: C.muted }}>BMI: <span style={{ color, fontWeight: 700 }}>{data.bmi}</span> — {bmiStatus}</div>
          </div>
        )}
        {phase === "idle" && <div style={{ color: C.muted, fontSize: 14 }}>{L(lang, "आइकन पर टैप करें", "Tap to start")}</div>}
      </div>
      <Btn onClick={onNext} color={color} disabled={phase !== "done"}>
        {phase !== "done" ? L(lang, "माप जारी है...", "Measuring...") : L(lang, "अगली जांच →", "Next Check →")}
      </Btn>
    </SensorWrap>
  );
}

// ── PHQ-9 ────────────────────────────────────────────────────────
const PHQ9_QS = [
  { hi: "काम में रुचि न आना", en: "Little interest in doing things" },
  { hi: "उदास या हताश महसूस करना", en: "Feeling down or hopeless" },
  { hi: "सोने में परेशानी", en: "Trouble falling or staying asleep" },
  { hi: "थकान या ऊर्जा की कमी", en: "Feeling tired or having little energy" },
  { hi: "कम या ज़्यादा खाना", en: "Poor appetite or overeating" },
  { hi: "खुद को बुरा महसूस करना", en: "Feeling bad about yourself" },
  { hi: "ध्यान केंद्रित करने में परेशानी", en: "Trouble concentrating" },
  { hi: "बहुत धीरे या तेज़ बोलना", en: "Moving or speaking slowly or fast" },
  { hi: "खुद को नुकसान के विचार", en: "Thoughts of self-harm" },
];
const PHQ9_OPTS = [
  { hi: "बिल्कुल नहीं", en: "Not at all" },
  { hi: "कुछ दिन", en: "Several days" },
  { hi: "आधे से ज़्यादा", en: "More than half the days" },
  { hi: "लगभग हर दिन", en: "Nearly every day" },
];

function PHQ9Screen({ lang, step, total, onNext }) {
  const [qIdx, setQIdx] = useState(0);
  const [sel, setSel] = useState(null);

  function pick(i) {
    setSel(i);
    setTimeout(() => {
      setSel(null);
      if (qIdx < PHQ9_QS.length - 1) setQIdx(q => q + 1);
      else onNext();
    }, 380);
  }

  const q = PHQ9_QS[qIdx];

  return (
    <div style={{ width: "100vw", height: "100vh", background: C.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", padding: "32px 32px 40px" }}>
      <DotBar step={step} total={total} color={C.blue} />
      <div style={{ textAlign: "center", ...FADE }}>
        <div style={{ fontSize: 12, color: C.blue, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase", marginBottom: 6 }}>
          {L(lang, "मानसिक स्वास्थ्य", "Mental Health")} • Q{qIdx + 1}/9
        </div>
        <div style={{ fontSize: 22, fontWeight: 700, color: C.text, lineHeight: 1.55, maxWidth: 460 }}>
          {lang === "hi" ? q.hi : q.en}
        </div>
        <div style={{ color: C.muted, fontSize: 13, marginTop: 8 }}>
          {L(lang, "पिछले 2 हफ्तों में कितनी बार?", "How often in the last 2 weeks?")}
        </div>
      </div>
      <div style={{ width: "100%", maxWidth: 460, display: "flex", flexDirection: "column", gap: 10 }}>
        {PHQ9_OPTS.map((opt, i) => (
          <button key={i} onClick={() => pick(i)} style={{
            padding: "16px 22px", borderRadius: 14, fontSize: 16, fontWeight: 600,
            cursor: "pointer", textAlign: "left",
            background: sel === i ? C.blue : C.card,
            color: sel === i ? "#fff" : C.text,
            border: `1.5px solid ${sel === i ? C.blue : C.border}`,
            transition: "all 0.15s",
            transform: sel === i ? "scale(0.98)" : "scale(1)",
          }}>
            <span style={{ color: sel === i ? "#bfdbfe" : C.muted, marginRight: 12, fontSize: 13 }}>{i}.</span>
            {lang === "hi" ? opt.hi : opt.en}
          </button>
        ))}
      </div>
      <div style={{ width: "100%", maxWidth: 460, height: 5, background: C.border, borderRadius: 3 }}>
        <div style={{ width: `${((qIdx) / 9) * 100}%`, height: "100%", background: C.blue, borderRadius: 3, transition: "width 0.35s" }} />
      </div>
    </div>
  );
}

// ── AI ANALYSIS ──────────────────────────────────────────────────
const AI_QS = {
  green: [
    { hi: "क्या आपको हाल ही में थकान महसूस हुई है?", en: "Have you felt fatigue recently?", opts_hi: ["नहीं, बिल्कुल ठीक", "थोड़ी थकान", "काफी थकान", "बहुत ज़्यादा"], opts_en: ["No, feeling great", "A little tired", "Quite tired", "Very tired"], ans: 0 },
    { hi: "क्या आपको नींद ठीक से आ रही है?", en: "Are you sleeping well?", opts_hi: ["हां, बहुत अच्छी", "ठीक-ठाक", "कभी-कभी नहीं", "बिल्कुल नहीं"], opts_en: ["Yes, very well", "Okay", "Sometimes not", "Not at all"], ans: 0 },
    { hi: "क्या आप नियमित व्यायाम करते हैं?", en: "Do you exercise regularly?", opts_hi: ["हां, रोज़", "हफ्ते में 2-3 बार", "कभी-कभी", "नहीं"], opts_en: ["Yes, daily", "2-3x per week", "Sometimes", "No"], ans: 1 },
  ],
  red: [
    { hi: "क्या आपको सीने में दर्द हो रहा है?", en: "Are you experiencing chest pain?", opts_hi: ["नहीं", "हल्का दर्द", "तेज़ दर्द", "बहुत तेज़ दर्द"], opts_en: ["No", "Mild pain", "Strong pain", "Very strong pain"], ans: 3 },
    { hi: "क्या सांस लेने में तकलीफ है?", en: "Are you having difficulty breathing?", opts_hi: ["नहीं", "थोड़ी", "काफी", "बहुत ज़्यादा"], opts_en: ["No", "A little", "Quite a bit", "A lot"], ans: 2 },
    { hi: "क्या परिवार में हृदय रोग का इतिहास है?", en: "Is there a family history of heart disease?", opts_hi: ["नहीं", "पता नहीं", "हां, माता-पिता को", "हां, कई लोगों को"], opts_en: ["No", "Don't know", "Yes, parents had it", "Yes, many family members"], ans: 2 },
  ],
};

function AIScreen({ lang, dataset, onNext }) {
  const [phase, setPhase] = useState("thinking"); // thinking | question | thinking2 | question2 | thinking3 | question3 | final
  const [qIdx, setQIdx] = useState(0);
  const [sel, setSel] = useState(null);
  const qs = AI_QS[dataset];

  const thinkingPhases = ["thinking", "thinking2", "thinking3"];
  const questionPhases = ["question", "question2", "question3"];
  const qPhaseToIdx = { question: 0, question2: 1, question3: 2 };

  useEffect(() => {
    if (thinkingPhases.includes(phase)) {
      const delay = phase === "thinking" ? 3000 : 2000;
      const next = phase === "thinking" ? "question" : phase === "thinking2" ? "question2" : "question3";
      const t = setTimeout(() => setPhase(next), delay);
      return () => clearTimeout(t);
    }
    if (phase === "final") {
      const t = setTimeout(onNext, 2500);
      return () => clearTimeout(t);
    }
  }, [phase]);

  function answer(i) {
    setSel(i);
    setTimeout(() => {
      setSel(null);
      const curIdx = qPhaseToIdx[phase] ?? 0;
      if (curIdx < qs.length - 1) {
        setPhase(curIdx === 0 ? "thinking2" : "thinking3");
      } else {
        setPhase("final");
      }
    }, 450);
  }

  const isThinking = thinkingPhases.includes(phase);
  const isQuestion = questionPhases.includes(phase);
  const currentQ = qs[qPhaseToIdx[phase] ?? 0];
  const qNum = (qPhaseToIdx[phase] ?? 0) + 1;

  return (
    <div style={{ width: "100vw", height: "100vh", background: C.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 32, gap: 32 }}>
      {isThinking && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24, ...FADE }}>
          <div style={{ position: "relative", width: 100, height: 100 }}>
            <svg width="100" height="100" viewBox="0 0 100 100" style={{ animation: "spin 2s linear infinite" }}>
              <circle cx="50" cy="50" r="44" fill="none" stroke={C.border} strokeWidth="8" />
              <circle cx="50" cy="50" r="44" fill="none" stroke={C.accent} strokeWidth="8" strokeDasharray="100 176" strokeLinecap="round" />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32 }}>🤖</div>
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: C.text }}>{L(lang, "AI विश्लेषण हो रहा है...", "AI analyzing...")}</div>
          <div style={{ display: "flex", gap: 8 }}>
            {[0, 1, 2].map(i => <div key={i} style={{ width: 10, height: 10, borderRadius: "50%", background: C.accent, animation: `pulse 1s ${i * 0.25}s infinite` }} />)}
          </div>
        </div>
      )}

      {isQuestion && currentQ && (
        <div style={{ width: "100%", maxWidth: 520, display: "flex", flexDirection: "column", gap: 24, ...FADE }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: "50%", background: C.blue, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🤖</div>
            <div>
              <div style={{ color: C.text, fontWeight: 700 }}>GramAI Doctor</div>
              <div style={{ color: C.green, fontSize: 12 }}>● {L(lang, "ऑनलाइन", "Online")}</div>
            </div>
            <div style={{ marginLeft: "auto", background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, padding: "4px 12px", color: C.muted, fontSize: 13 }}>Q{qNum}/3</div>
          </div>
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 18, padding: "20px 24px" }}>
            <div style={{ fontSize: 20, fontWeight: 700, color: C.text, lineHeight: 1.5 }}>
              {lang === "hi" ? currentQ.hi : currentQ.en}
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {(lang === "hi" ? currentQ.opts_hi : currentQ.opts_en).map((opt, i) => (
              <button key={i} onClick={() => answer(i)} style={{
                padding: "16px 20px", borderRadius: 14, fontSize: 16, fontWeight: 600,
                cursor: "pointer", textAlign: "left",
                background: sel === i ? C.blue : C.card,
                color: sel === i ? "#fff" : C.text,
                border: `1.5px solid ${sel === i ? C.blue : C.border}`,
                transition: "all 0.15s",
              }}>{opt}</button>
            ))}
          </div>
        </div>
      )}

      {phase === "final" && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20, ...FADE }}>
          <div style={{ fontSize: 64 }}>🎯</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: C.accent }}>{L(lang, "निदान तैयार हो रहा है...", "Preparing your diagnosis...")}</div>
        </div>
      )}
    </div>
  );
}

// ── RESULT ───────────────────────────────────────────────────────
function ResultScreen({ lang, data, patient, onNext }) {
  const isRed = data.risk === "RED";
  const rc = isRed ? C.red : C.green;
  const rbg = isRed ? "#160303" : "#021407";

  return (
    <div style={{ width: "100vw", height: "100vh", background: rbg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", padding: "36px 32px 40px", overflow: "hidden" }}>
      <div style={{ color: rc, fontSize: 13, fontWeight: 700, letterSpacing: 3, textTransform: "uppercase", ...FADE }}>
        {patient?.name} • {L(lang, "स्वास्थ्य रिपोर्ट", "Health Report")}
      </div>

      {/* Risk badge */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20, ...FADE }}>
        <div style={{
          width: 170, height: 170, borderRadius: "50%",
          border: `4px solid ${rc}`,
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6,
          background: `${rc}11`,
          boxShadow: `0 0 60px ${rc}44`,
          animation: "glow 2.5s ease-in-out infinite",
          "--rc": rc,
        }}>
          <div style={{ fontSize: 48 }}>{isRed ? "🚨" : "✅"}</div>
          <div style={{ fontSize: 15, fontWeight: 800, color: rc, textAlign: "center", padding: "0 12px", lineHeight: 1.3 }}>
            {isRed ? L(lang, "तुरंत ध्यान दें", "Seek Immediate Care") : L(lang, "स्वस्थ", "Healthy")}
          </div>
        </div>
        <div style={{ color: C.muted, fontSize: 15, maxWidth: 360, textAlign: "center", lineHeight: 1.7 }}>
          {lang === "hi" ? data.summary_hi : data.summary_en}
        </div>
      </div>

      {/* Readings grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, width: "100%", maxWidth: 460 }}>
        {[
          { l: "HR", v: `${data.hr} bpm` },
          { l: "SpO2", v: `${data.spo2}%` },
          { l: "Temp", v: `${data.temperature}°C` },
          { l: "BP", v: `${data.bp_sys}/${data.bp_dia}` },
          { l: "BMI", v: `${data.bmi}` },
          { l: L(lang, "आँख", "Eye"), v: lang === "hi" ? data.eye_hi : data.eye },
        ].map(r => (
          <div key={r.l} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px 14px", textAlign: "center" }}>
            <div style={{ color: C.muted, fontSize: 11, fontWeight: 600, marginBottom: 4 }}>{r.l}</div>
            <div style={{ color: C.text, fontSize: 15, fontWeight: 800 }}>{r.v}</div>
          </div>
        ))}
      </div>

      {/* What to do */}
      <div style={{ width: "100%", maxWidth: 460, background: C.card, border: `1px solid ${rc}33`, borderRadius: 16, padding: "18px 20px" }}>
        <div style={{ color: rc, fontSize: 11, fontWeight: 700, marginBottom: 8, textTransform: "uppercase", letterSpacing: 2 }}>
          {L(lang, "अगला कदम", "What to do next")}
        </div>
        <div style={{ color: C.text, fontSize: 14, lineHeight: 1.65 }}>
          {lang === "hi" ? data.todo_hi : data.todo_en}
        </div>
        {data.doctor && <div style={{ marginTop: 8, color: C.muted, fontSize: 13 }}>👨‍⚕️ {data.doctor}</div>}
      </div>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, width: "100%", maxWidth: 460 }}>
        <div style={{ color: C.muted, fontSize: 13, animation: "blink 2s infinite" }}>🖨️ {L(lang, "रसीद प्रिंट हो रही है...", "Printing receipt...")}</div>
        <Btn onClick={onNext} color={rc} style={{ maxWidth: 460 }}>
          {L(lang, "आगे बढ़ें →", "Continue →")}
        </Btn>
      </div>
    </div>
  );
}

// ── THANK YOU ────────────────────────────────────────────────────
function ThankYou({ lang, data, patient, onRestart }) {
  const rc = data.risk === "RED" ? C.red : C.green;
  const reportId = useRef(Math.random().toString(36).slice(2, 8).toUpperCase());
  return (
    <div style={{ width: "100vw", height: "100vh", background: C.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 28, padding: 32, textAlign: "center" }}>
      <div style={{ fontSize: 76, animation: "float 2.5s ease-in-out infinite" }}>🙏</div>
      <div style={{ fontSize: 42, fontWeight: 900, color: C.text }}>{L(lang, "धन्यवाद!", "Thank You!")}</div>
      {patient?.name && <div style={{ fontSize: 24, color: rc, fontWeight: 700 }}>{patient.name} {L(lang, "जी", "")}</div>}
      <div style={{ color: C.muted, fontSize: 16, maxWidth: 360, lineHeight: 1.7 }}>
        {L(lang, "आपकी जांच पूरी हुई। रसीद लें।", "Your checkup is complete. Please collect your receipt.")}
      </div>
      <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px 24px", color: C.muted, fontSize: 14 }}>
        📋 {L(lang, "रिपोर्ट ID:", "Report ID:")} #{reportId.current}
      </div>
      <Btn onClick={onRestart} color={C.accent} style={{ color: "#000", marginTop: 8 }}>
        {L(lang, "नई जांच शुरू करें", "Start New Checkup")}
      </Btn>
    </div>
  );
}

// ── ROOT APP ─────────────────────────────────────────────────────
const FLOW = ["dataset", "welcome", "language", "register", "temp", "hr", "ecg", "eye", "bp", "height", "weight", "phq9", "ai", "result", "thankyou"];

export default function App() {
  const [screen, setScreen] = useState("dataset");
  const [dataset, setDataset] = useState("green");
  const [lang, setLang] = useState("hi");
  const [patient, setPatient] = useState(null);
  const [data, setData] = useState(null);

  const go = useCallback((s) => setScreen(s), []);

  const TOTAL = 8;
  const SENSOR_IDX = { temp: 0, hr: 1, ecg: 2, eye: 3, bp: 4, height: 5, weight: 6, phq9: 7 };

  if (screen === "dataset") return (
    <div><style>{globalStyle}</style>
      <DatasetSelect onSelect={d => { setDataset(d); setData(generateReadings(d)); go("welcome"); }} />
    </div>
  );

  const sProps = { lang, data, dataset, onNext: undefined };

  return (
    <div><style>{globalStyle}</style>
      {screen === "welcome" && <Welcome lang={lang} onNext={() => go("language")} />}
      {screen === "language" && <LanguageScreen onSelect={l => { setLang(l); go("register"); }} />}
      {screen === "register" && <Register lang={lang} onNext={p => { setPatient(p); go("temp"); }} />}
      {screen === "temp" && <TempScreen lang={lang} data={data} step={0} total={TOTAL} onNext={() => go("hr")} />}
      {screen === "hr" && <HRScreen lang={lang} data={data} step={1} total={TOTAL} onNext={() => go("ecg")} />}
      {screen === "ecg" && <ECGScreen lang={lang} data={data} step={2} total={TOTAL} onNext={() => go("eye")} />}
      {screen === "eye" && <EyeScreen lang={lang} data={data} step={3} total={TOTAL} onNext={() => go("bp")} />}
      {screen === "bp" && <BPScreen lang={lang} data={data} step={4} total={TOTAL} onNext={() => go("height")} />}
      {screen === "height" && <HeightScreen lang={lang} data={data} step={5} total={TOTAL} onNext={() => go("weight")} />}
      {screen === "weight" && <WeightScreen lang={lang} data={data} step={6} total={TOTAL} onNext={() => go("phq9")} />}
      {screen === "phq9" && <PHQ9Screen lang={lang} step={7} total={TOTAL} onNext={() => go("ai")} />}
      {screen === "ai" && <AIScreen lang={lang} dataset={dataset} onNext={() => go("result")} />}
      {screen === "result" && <ResultScreen lang={lang} data={data} patient={patient} onNext={() => go("thankyou")} />}
      {screen === "thankyou" && <ThankYou lang={lang} data={data} patient={patient} onRestart={() => { setData(generateReadings(dataset)); go("dataset"); }} />}
    </div>
  );
}
