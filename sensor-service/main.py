import json
import sqlite3
import os
import time
import threading
from datetime import datetime
import paho.mqtt.client as mqtt
from database import init_db, get_connection
from fastapi import FastAPI
import uvicorn

MQTT_BROKER = os.getenv("MQTT_BROKER", "mosquitto")
MQTT_PORT = 1883
DB_PATH = os.getenv("DB_PATH", "/data/gramai.db")

app = FastAPI()

# Latest sensor readings held in memory
latest_readings = {
    "timestamp": None,
    "temperature": None,
    "hr": None,
    "spo2": None,
    "finger_detected": False,
    "signal_quality": 0.0,
    "ecg_value": None,
    "leads_connected": False,
    "distance_cm": None,
    "height_cm": None,
    "radar_presence": False,
    "health": {}
}

SIMULATION_DATA = {
    "green": {
        "timestamp": 0,
        "temperature": 36.8,
        "hr": 72,
        "spo2": 98,
        "finger_detected": True,
        "signal_quality": 0.95,
        "ecg_value": 512,
        "leads_connected": True,
        "distance_cm": 52.0,
        "height_cm": 168.0,
        "radar_presence": True,
        "health": {
            "mlx90614": True,
            "max30102": True,
            "ad8232": True,
            "hcsr04": True,
            "radar": True
        }
    },
    "yellow": {
        "timestamp": 0,
        "temperature": 37.1,
        "hr": 88,
        "spo2": 96,
        "finger_detected": True,
        "signal_quality": 0.90,
        "ecg_value": 530,
        "leads_connected": True,
        "distance_cm": 58.0,
        "height_cm": 162.0,
        "radar_presence": True,
        "health": {
            "mlx90614": True,
            "max30102": True,
            "ad8232": True,
            "hcsr04": True,
            "radar": True
        }
    },
    "red": {
        "timestamp": 0,
        "temperature": 38.9,
        "hr": 108,
        "spo2": 91,
        "finger_detected": True,
        "signal_quality": 0.85,
        "ecg_value": 580,
        "leads_connected": True,
        "distance_cm": 50.0,
        "height_cm": 170.0,
        "radar_presence": True,
        "health": {
            "mlx90614": True,
            "max30102": True,
            "ad8232": True,
            "hcsr04": True,
            "radar": True
        }
    }
}

simulation_mode = False
simulation_dataset = "green"

def save_sensor_reading(visit_id, sensor_type, value_json, quality_score=1.0):
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO sensor_readings (visit_id, sensor_type, value_json, quality_score)
            VALUES (?, ?, ?, ?)
        """, (visit_id, sensor_type, json.dumps(value_json), quality_score))
        conn.commit()
        conn.close()
    except Exception as e:
        print(f"Error saving sensor reading: {e}")

def on_connect(client, userdata, flags, rc):
    if rc == 0:
        print("Sensor service connected to MQTT broker")
        client.subscribe("gramai/sensors/#")
        client.subscribe("gramai/simulation/#")
    else:
        print(f"MQTT connection failed with code {rc}")

def on_message(client, userdata, msg):
    global latest_readings, simulation_mode, simulation_dataset
    topic = msg.topic
    try:
        payload = json.loads(msg.payload.decode())
    except Exception:
        return

    if topic == "gramai/sensors/all":
        latest_readings.update(payload)
        latest_readings["timestamp"] = int(time.time())

    elif topic == "gramai/simulation/mode":
        simulation_mode = payload.get("enabled", False)
        simulation_dataset = payload.get("dataset", "green")
        print(f"Simulation mode: {simulation_mode}, dataset: {simulation_dataset}")

def get_current_readings():
    if simulation_mode:
        data = SIMULATION_DATA[simulation_dataset].copy()
        data["timestamp"] = int(time.time())
        return data
    return latest_readings

def start_mqtt():
    client = mqtt.Client()
    client.on_connect = on_connect
    client.on_message = on_message
    while True:
        try:
            client.connect(MQTT_BROKER, MQTT_PORT, 60)
            client.loop_forever()
        except Exception as e:
            print(f"MQTT error: {e}. Retrying in 5 seconds...")
            time.sleep(5)

@app.get("/health")
def health():
    return {"status": "ok", "service": "sensor-service"}

@app.get("/sensors/live")
def get_live_sensors():
    return get_current_readings()

@app.get("/sensors/simulation/status")
def get_simulation_status():
    return {"simulation_mode": simulation_mode, "dataset": simulation_dataset}

@app.post("/sensors/simulation/enable/{dataset}")
def enable_simulation(dataset: str):
    global simulation_mode, simulation_dataset
    if dataset not in SIMULATION_DATA:
        return {"error": "Invalid dataset. Use: green, yellow, red"}
    simulation_mode = True
    simulation_dataset = dataset
    return {"simulation_mode": True, "dataset": dataset}

@app.post("/sensors/simulation/disable")
def disable_simulation():
    global simulation_mode
    simulation_mode = False
    return {"simulation_mode": False}

if __name__ == "__main__":
    print("Initializing database...")
    init_db()
    print("Starting MQTT listener thread...")
    mqtt_thread = threading.Thread(target=start_mqtt, daemon=True)
    mqtt_thread.start()
    print("Starting sensor service API on port 3004...")
    uvicorn.run(app, host="0.0.0.0", port=3004)
