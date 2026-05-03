import os, json, sqlite3, time
from datetime import datetime, timedelta
import paho.mqtt.client as mqtt

MQTT_BROKER = os.getenv("MQTT_BROKER", "192.168.0.100")
DB_PATH = os.getenv("DB_PATH", "/data/gramai.db")
THRESHOLDS = {"WATCH": 3, "WARNING": 5, "OUTBREAK": 10}

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def extract_symptoms(text):
    text = text.lower()
    keywords = {
        "hypertension": ["hypertension","blood pressure"],
        "diabetes": ["diabetes","blood sugar"],
        "respiratory": ["cough","breathing","respiratory","chest"],
        "fever": ["fever","temperature","typhoid","malaria"],
        "cardiac": ["cardiac","heart","chest pain"],
        "depression": ["depression","mental","anxiety"],
        "eye": ["cataract","glaucoma","retinopathy"],
        "anemia": ["anemia","anaemia","weakness","fatigue"]
    }
    found = [s for s, words in keywords.items() if any(w in text for w in words)]
    return found if found else ["unclassified"]

def run_surveillance():
    print("[SURVEILLANCE] Running outbreak check...", flush=True)
    conn = get_db()
    try:
        cutoff = (datetime.now() - timedelta(days=7)).isoformat()
        visits = conn.execute("""
            SELECT v.id, v.diagnosis_english, p.village
            FROM visits v JOIN patients p ON v.patient_id = p.id
            WHERE v.completed_at > ? AND v.risk_level IN ('YELLOW','RED')
            AND v.diagnosis_english IS NOT NULL
        """, (cutoff,)).fetchall()
        print(f"[SURVEILLANCE] {len(visits)} YELLOW/RED visits in last 7 days", flush=True)
        village_symptoms = {}
        for visit in visits:
            village = visit["village"]
            for symptom in extract_symptoms(visit["diagnosis_english"] or ""):
                key = f"{village}:{symptom}"
                village_symptoms[key] = village_symptoms.get(key, 0) + 1
        alerts_created = 0
        for key, count in village_symptoms.items():
            village, symptom = key.split(":", 1)
            level = None
            if count >= THRESHOLDS["OUTBREAK"]: level = "OUTBREAK"
            elif count >= THRESHOLDS["WARNING"]: level = "WARNING"
            elif count >= THRESHOLDS["WATCH"]: level = "WATCH"
            if not level:
                continue
            existing = conn.execute("""
                SELECT id FROM surveillance_events
                WHERE village=? AND symptom=? AND created_at>? AND acknowledged=0
            """, (village, symptom, cutoff)).fetchone()
            if not existing:
                conn.execute("""
                    INSERT INTO surveillance_events (alert_level,village,symptom,patient_count,acknowledged)
                    VALUES (?,?,?,?,0)
                """, (level, village, symptom, count))
                conn.commit()
                alerts_created += 1
                mqtt_client.publish("gramai/alerts/outbreak", json.dumps({
                    "level": level, "village": village, "symptom": symptom,
                    "count": count, "timestamp": datetime.now().isoformat()
                }))
                print(f"[SURVEILLANCE] {level}: {village} - {symptom} ({count} cases)", flush=True)
        if alerts_created == 0:
            print("[SURVEILLANCE] No new alerts", flush=True)
    except Exception as e:
        print(f"[SURVEILLANCE] Error: {e}", flush=True)
    finally:
        conn.close()

def on_connect(client, userdata, flags, rc):
    print(f"[SURVEILLANCE] MQTT connected rc={rc}", flush=True)
    client.subscribe("gramai/diagnosis/result")

def on_message(client, userdata, msg):
    if msg.topic == "gramai/diagnosis/result":
        print("[SURVEILLANCE] New diagnosis - running check", flush=True)
        time.sleep(2)
        run_surveillance()

mqtt_client = mqtt.Client(client_id="gramai-surveillance")
mqtt_client.on_connect = on_connect
mqtt_client.on_message = on_message

if __name__ == "__main__":
    print("[SURVEILLANCE] GramAI Surveillance Agent started", flush=True)
    mqtt_client.connect(MQTT_BROKER, 1883, 60)
    mqtt_client.loop_start()
    time.sleep(5)
    run_surveillance()
    while True:
        time.sleep(60)
