import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import axios from "axios";
import "leaflet/dist/leaflet.css";

const API = "http://192.168.0.100:8080";

// Real GPS coordinates for MP cities and villages
const MP_LOCATIONS = [
  { id: "bhopal", name: "Bhopal", lat: 23.2599, lng: 77.4126 },
  { id: "indore", name: "Indore", lat: 22.7196, lng: 75.8577 },
  { id: "gwalior", name: "Gwalior", lat: 26.2183, lng: 78.1828 },
  { id: "jabalpur", name: "Jabalpur", lat: 23.1815, lng: 79.9864 },
  { id: "ujjain", name: "Ujjain", lat: 23.1765, lng: 75.7885 },
  { id: "sagar", name: "Sagar", lat: 23.8388, lng: 78.7378 },
  { id: "dewas", name: "Dewas", lat: 22.9676, lng: 76.0534 },
  { id: "satna", name: "Satna", lat: 24.5694, lng: 80.8322 },
  { id: "ratlam", name: "Ratlam", lat: 23.3315, lng: 75.0367 },
  { id: "rewa", name: "Rewa", lat: 24.5362, lng: 81.2963 },
  { id: "burhanpur", name: "Burhanpur", lat: 21.3100, lng: 76.2290 },
  { id: "khandwa", name: "Khandwa", lat: 21.8264, lng: 76.3535 },
  { id: "bhind", name: "Bhind", lat: 26.5619, lng: 78.7879 },
  { id: "chhindwara", name: "Chhindwara", lat: 22.0574, lng: 78.9382 },
  { id: "guna", name: "Guna", lat: 24.6474, lng: 77.3152 },
  { id: "shivpuri", name: "Shivpuri", lat: 25.4231, lng: 77.6618 },
  { id: "vidisha", name: "Vidisha", lat: 23.5251, lng: 77.8143 },
  { id: "chhatarpur", name: "Chhatarpur", lat: 24.9173, lng: 79.5941 },
  { id: "damoh", name: "Damoh", lat: 23.8315, lng: 79.4412 },
  { id: "mandsaur", name: "Mandsaur", lat: 24.0765, lng: 75.0711 },
  { id: "khargone", name: "Khargone", lat: 21.8234, lng: 75.6128 },
  { id: "neemuch", name: "Neemuch", lat: 24.4762, lng: 74.8678 },
  { id: "narmadapuram", name: "Narmadapuram", lat: 22.7547, lng: 77.7149 },
  { id: "betul", name: "Betul", lat: 21.9077, lng: 77.8978 },
  { id: "seoni", name: "Seoni", lat: 22.0858, lng: 79.5431 },
  { id: "singrauli", name: "Singrauli", lat: 24.1994, lng: 82.6731 },
  { id: "sehore", name: "Sehore", lat: 23.2009, lng: 77.0847 },
  { id: "itarsi", name: "Itarsi", lat: 22.6133, lng: 77.7619 },
  { id: "murwara", name: "Murwara", lat: 23.8399, lng: 80.3944 },
  { id: "pithampur", name: "Pithampur", lat: 22.6166, lng: 75.6931 },
];

function getScoreColor(score) {
  if (score === null || score === undefined) return "#3b82f6";
  if (score >= 70) return "#22c55e";
  if (score >= 40) return "#f59e0b";
  return "#ef4444";
}

function getScoreLabel(score) {
  if (score === null || score === undefined) return "No Data";
  if (score >= 70) return "Healthy";
  if (score >= 40) return "Warning";
  return "Critical";
}

export default function App() {
  const [stats, setStats] = useState(null);
  const [outbreaks, setOutbreaks] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);

  async function fetchAll() {
    try {
      const [statsRes, outbreakRes] = await Promise.all([
        axios.get(`${API}/api/government/stats`),
        axios.get(`${API}/api/government/outbreaks`),
      ]);
      setStats(statsRes.data);
      setOutbreaks(outbreakRes.data.outbreaks || []);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (e) {
      console.error("Fetch error:", e);
    }
  }

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 30000);
    return () => clearInterval(interval);
  }, []);

  const villageScores = stats?.village_scores || [];
  const weeklyTrend = stats?.weekly_trend || [];
  const activeOutbreaks = outbreaks.filter(o => !o.acknowledged).length;

  const locationScoreMap = {};
  villageScores.forEach(v => {
    const match = MP_LOCATIONS.find(l =>
      l.name.toLowerCase() === v.village?.toLowerCase()
    );
    if (match) locationScoreMap[match.id] = v;
  });

  return (
    <div style={{
      width: "100vw", height: "100vh", overflow: "hidden",
      background: "#0a0f1e", display: "flex", flexDirection: "column",
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    }}>
      {/* Header */}
      <div style={{
        height: "44px", display: "flex", alignItems: "center",
        justifyContent: "space-between", padding: "0 16px",
        borderBottom: "1px solid rgba(255,255,255,0.07)", flexShrink: 0,
        background: "rgba(255,255,255,0.02)"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ color: "white", fontWeight: 700, fontSize: "15px" }}>GramAI</span>
          <span style={{ color: "rgba(255,255,255,0.2)", fontSize: "12px" }}>|</span>
          <span style={{ color: "rgba(255,255,255,0.45)", fontSize: "12px" }}>
            Government Dashboard · Madhya Pradesh · All data anonymized
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ color: "rgba(255,255,255,0.25)", fontSize: "10px" }}>Updated {lastUpdated || "—"}</span>
          <button onClick={fetchAll} style={{
            background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)",
            color: "rgba(255,255,255,0.5)", padding: "3px 10px",
            borderRadius: "5px", cursor: "pointer", fontSize: "11px"
          }}>↻</button>
        </div>
      </div>

      {/* Stats row */}
      <div style={{
        height: "60px", display: "flex",
        borderBottom: "1px solid rgba(255,255,255,0.07)", flexShrink: 0
      }}>
        {[
          { label: "Total Screened", value: stats?.total_patients ?? "—", color: "#60a5fa" },
          { label: "Today", value: stats?.today_patients ?? "—", color: "#34d399" },
          { label: "GREEN", value: stats?.green_count ?? "—", color: "#22c55e" },
          { label: "YELLOW", value: stats?.yellow_count ?? "—", color: "#f59e0b" },
          { label: "RED", value: stats?.red_count ?? "—", color: "#ef4444" },
          { label: "Active Outbreaks", value: activeOutbreaks, color: activeOutbreaks > 0 ? "#ef4444" : "#4b5563" },
        ].map((s, i) => (
          <div key={i} style={{
            flex: 1, display: "flex", flexDirection: "column",
            justifyContent: "center", padding: "0 14px",
            borderRight: "1px solid rgba(255,255,255,0.05)"
          }}>
            <div style={{ color: "rgba(255,255,255,0.35)", fontSize: "10px", marginBottom: "2px" }}>{s.label}</div>
            <div style={{ color: s.color, fontSize: "20px", fontWeight: 700, lineHeight: 1 }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Main — map left, panels right */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>

        {/* Leaflet Map */}
        <div style={{ flex: "0 0 62%", position: "relative" }}>
          <MapContainer
            center={[23.5, 78.5]}
            zoom={6}
            style={{ width: "100%", height: "100%" }}
            zoomControl={true}
            attributionControl={false}
          >
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution=""
            />
            {MP_LOCATIONS.map(loc => {
              const data = locationScoreMap[loc.id];
              const score = data?.score;
              const color = getScoreColor(score);
              const radius = data ? Math.max(6, Math.min(16, (data.patient_count || 1) * 3)) : 6;
              const isOutbreak = outbreaks.some(o =>
                o.village?.toLowerCase() === loc.name.toLowerCase() && !o.acknowledged
              );

              return (
                <CircleMarker
                  key={loc.id}
                  center={[loc.lat, loc.lng]}
                  radius={radius}
                  pathOptions={{
                    color: isOutbreak ? "#ff0000" : color,
                    fillColor: color,
                    fillOpacity: 0.85,
                    weight: isOutbreak ? 2.5 : 1,
                  }}
                >
                  <Popup>
                    <div style={{ minWidth: "140px" }}>
                      <div style={{ fontWeight: 700, fontSize: "13px", marginBottom: "4px" }}>{loc.name}</div>
                      {data ? (
                        <>
                          <div>Score: <strong style={{ color: getScoreColor(score) }}>{score}</strong> — {getScoreLabel(score)}</div>
                          <div>{data.patient_count} patients screened</div>
                          {isOutbreak && <div style={{ color: "red", marginTop: "4px" }}>⚠ Outbreak Alert</div>}
                        </>
                      ) : (
                        <div style={{ color: "#888" }}>No screening data yet</div>
                      )}
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          </MapContainer>

          {/* Map legend overlay */}
          <div style={{
            position: "absolute", bottom: "12px", left: "12px", zIndex: 1000,
            background: "rgba(10,15,30,0.85)", border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "8px", padding: "8px 12px", display: "flex", gap: "12px"
          }}>
            {[["#22c55e","Healthy (≥70)"],["#f59e0b","Warning (40-69)"],["#ef4444","Critical (<40)"],["#3b82f6","No data"]].map(([c,l]) => (
              <span key={l} style={{ fontSize: "10px", color: "rgba(255,255,255,0.6)", display: "flex", alignItems: "center", gap: "5px" }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: c, display: "inline-block" }} />
                {l}
              </span>
            ))}
          </div>
        </div>

        {/* Right panels */}
        <div style={{ flex: "0 0 38%", display: "flex", flexDirection: "column", overflow: "hidden" }}>

          {/* Village Rankings */}
          <div style={{
            flex: "0 0 34%", borderBottom: "1px solid rgba(255,255,255,0.07)",
            padding: "10px 14px", display: "flex", flexDirection: "column"
          }}>
            <div style={{ color: "white", fontSize: "12px", fontWeight: 600, marginBottom: "8px", flexShrink: 0 }}>
              Village Health Rankings
            </div>
            {villageScores.length === 0 ? (
              <div style={{ color: "rgba(255,255,255,0.2)", fontSize: "11px", textAlign: "center", paddingTop: "12px" }}>
                No village data yet — complete patient sessions to populate
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "7px" }}>
                {villageScores.slice(0, 5).map((v, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div style={{ color: "rgba(255,255,255,0.55)", fontSize: "11px", width: "72px", flexShrink: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{v.village}</div>
                    <div style={{ flex: 1, height: "4px", background: "rgba(255,255,255,0.07)", borderRadius: "2px" }}>
                      <div style={{ width: `${v.score || 0}%`, height: "100%", borderRadius: "2px", background: getScoreColor(v.score), transition: "width 0.5s" }} />
                    </div>
                    <div style={{ color: getScoreColor(v.score), fontSize: "12px", fontWeight: 700, width: "26px", textAlign: "right" }}>{v.score}</div>
                    <div style={{ color: "rgba(255,255,255,0.25)", fontSize: "10px", width: "36px" }}>{v.patient_count}p</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Outbreak Alerts */}
          <div style={{
            flex: "0 0 28%", borderBottom: "1px solid rgba(255,255,255,0.07)",
            padding: "10px 14px", display: "flex", flexDirection: "column"
          }}>
            <div style={{ color: "white", fontSize: "12px", fontWeight: 600, marginBottom: "8px", flexShrink: 0, display: "flex", alignItems: "center", gap: "8px" }}>
              Outbreak Alerts
              {activeOutbreaks > 0 && (
                <span style={{ background: "#450a0a", color: "#f87171", fontSize: "10px", padding: "1px 7px", borderRadius: "10px", border: "1px solid #dc2626" }}>
                  {activeOutbreaks} active
                </span>
              )}
            </div>
            {outbreaks.length === 0 ? (
              <div style={{ color: "rgba(255,255,255,0.2)", fontSize: "11px", textAlign: "center", paddingTop: "8px" }}>
                ✓ No outbreak alerts
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                {outbreaks.slice(0, 3).map((alert, i) => (
                  <div key={i} style={{
                    padding: "6px 10px", borderRadius: "6px",
                    background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.18)"
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "white", fontSize: "11px", fontWeight: 500 }}>{alert.village}</span>
                      <span style={{ color: "#f87171", fontSize: "10px", fontWeight: 700 }}>{alert.alert_level}</span>
                    </div>
                    <div style={{ color: "rgba(255,255,255,0.4)", fontSize: "10px", marginTop: "2px" }}>
                      {alert.symptom} · {alert.patient_count} cases
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Weekly Trend */}
          <div style={{ flex: 1, padding: "10px 14px", display: "flex", flexDirection: "column" }}>
            <div style={{ color: "white", fontSize: "12px", fontWeight: 600, marginBottom: "4px", flexShrink: 0 }}>
              Weekly Screening Trend
            </div>
            {weeklyTrend.length === 0 ? (
              <div style={{ color: "rgba(255,255,255,0.2)", fontSize: "11px", textAlign: "center", paddingTop: "16px" }}>
                No trend data yet
              </div>
            ) : (
              <div style={{ flex: 1 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyTrend} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="date" tick={{ fontSize: 9, fill: "rgba(255,255,255,0.35)" }} />
                    <YAxis tick={{ fontSize: 9, fill: "rgba(255,255,255,0.35)" }} />
                    <Tooltip contentStyle={{ background: "#1a2035", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "6px", color: "white", fontSize: "10px" }} />
                    <Bar dataKey="green" stackId="a" fill="#22c55e" name="GREEN" />
                    <Bar dataKey="yellow" stackId="a" fill="#f59e0b" name="YELLOW" />
                    <Bar dataKey="red" stackId="a" fill="#ef4444" name="RED" radius={[3,3,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Footer */}
      <div style={{
        height: "22px", borderTop: "1px solid rgba(255,255,255,0.05)",
        display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0
      }}>
        <span style={{ color: "rgba(255,255,255,0.18)", fontSize: "10px" }}>
          🔒 All data anonymized — no patient names or personal identifiers shown · GramAI Government Portal
        </span>
      </div>
    </div>
  );
}
