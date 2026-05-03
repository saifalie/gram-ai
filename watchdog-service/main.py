import os, json, sqlite3, time
from datetime import datetime, timedelta
import paho.mqtt.client as mqtt

MQTT_BROKER = os.getenv("MQTT_BROKER", "192.168.0.100")
DB_PATH = os.getenv("DB_PATH", "/data/gramai.db")

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def run_watchdog(patient_id):
    print(f"[WATCHDOG] Checking patient {patient_id}", flush=True)
    conn = get_db()
    alerts = []
    try:
        visits = conn.execute("""
            SELECT v.id, v.risk_level, v.completed_at,
                   sr.value_json, sr.sensor_type
            FROM visits v
            LEFT JOIN sensor_readings sr ON sr.visit_id = v.id
            AND sr.sensor_type = 'vitals'
            WHERE v.patient_id = ?
            AND v.completed_at IS NOT NULL
            ORDER BY v.completed_at DESC
            LIMIT 10
        """, (patient_id,)).fetchall()

        if len(visits) < 2:
            print(f"[WATCHDOG] Not enough visits for {patient_id}", flush=True)
            return []

        # Check BP trend — 3 consecutive rising readings
        bp_readings = []
        for visit in visits:
            if visit["value_json"]:
                try:
                    data = json.loads(visit["value_json"])
                    bp = data.get("bp_systolic")
                    if bp:
                        bp_readings.append(bp)
                except Exception:
                    pass

        if len(bp_readings) >= 3:
            last3 = bp_readings[:3]
            if last3[0] > last3[1] > last3[2]:
                alerts.append({
                    "type": "bp_trend",
                    "message_hindi": "आपका रक्तचाप लगातार बढ़ रहा है। डॉक्टर से मिलें।",
                    "severity": "YELLOW"
                })
                print(f"[WATCHDOG] BP rising trend for {patient_id}: {last3}", flush=True)

        # Check visit frequency — last visit > 60 days
        if visits[0]["completed_at"]:
            last_visit = datetime.fromisoformat(visits[0]["completed_at"])
            days_since = (datetime.now() - last_visit).days
            if days_since > 60:
                alerts.append({
                    "type": "overdue",
                    "message_hindi": f"आपकी पिछली जांच {days_since} दिन पहले हुई थी। दोबारा जांच कराएं।",
                    "severity": "YELLOW"
                })
                print(f"[WATCHDOG] Overdue checkup for {patient_id}: {days_since} days", flush=True)

        # Check RED count — 2 or more RED visits in last 30 days
        cutoff = (datetime.now() - timedelta(days=30)).isoformat()
        red_count = conn.execute("""
            SELECT COUNT(*) as cnt FROM visits
            WHERE patient_id=? AND risk_level='RED' AND completed_at>?
        """, (patient_id, cutoff)).fetchone()["cnt"]

        if red_count >= 2:
            alerts.append({
                "type": "repeated_red",
                "message_hindi": "पिछले 30 दिनों में आपकी जांच में बार-बार गंभीर स्थिति आई है। तुरंत विशेषज्ञ डॉक्टर से मिलें।",
                "severity": "RED"
            })
            print(f"[WATCHDOG] Repeated RED for {patient_id}: {red_count} times", flush=True)

        if alerts:
            mqtt_client.publish("gramai/alerts/watchdog", json.dumps({
                "patient_id": patient_id,
                "alerts": alerts,
                "timestamp": datetime.now().isoformat()
            }))
            print(f"[WATCHDOG] {len(alerts)} alerts published for {patient_id}", flush=True)
        else:
            print(f"[WATCHDOG] No alerts for {patient_id}", flush=True)

    except Exception as e:
        print(f"[WATCHDOG] Error: {e}", flush=True)
    finally:
        conn.close()
    return alerts

def on_connect(client, userdata, flags, rc):
    print(f"[WATCHDOG] MQTT connected rc={rc}", flush=True)
    client.subscribe("gramai/session/complete")

def on_message(client, userdata, msg):
    if msg.topic == "gramai/session/complete":
        try:
            data = json.loads(msg.payload.decode())
            patient_id = data.get("patient_id") or (data.get("patient") or {}).get("id")
            if patient_id:
                run_watchdog(patient_id)
        except Exception as e:
            print(f"[WATCHDOG] Message error: {e}", flush=True)

mqtt_client = mqtt.Client(client_id="gramai-watchdog")
mqtt_client.on_connect = on_connect
mqtt_client.on_message = on_message

if __name__ == "__main__":
    print("[WATCHDOG] GramAI Watchdog Agent started", flush=True)
    mqtt_client.connect(MQTT_BROKER, 1883, 60)
    mqtt_client.loop_start()
    print("[WATCHDOG] Listening for sessions...", flush=True)
    while True:
        time.sleep(60)
