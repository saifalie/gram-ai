import os
import json
import sqlite3
from datetime import datetime
from fastapi import FastAPI
import uvicorn

DB_PATH = os.getenv("DB_PATH", "/data/gramai.db")
PRINTER_VENDOR_ID = int(os.getenv("PRINTER_VENDOR_ID", "0x0483"), 16)
PRINTER_PRODUCT_ID = int(os.getenv("PRINTER_PRODUCT_ID", "0x5840"), 16)
SIMULATION_MODE = os.getenv("SIMULATION_MODE", "true").lower() == "true"

app = FastAPI()

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def get_printer():
    import usb.core
    import usb.util
    from escpos.printer import Usb
    # Detach kernel driver if active
    dev = usb.core.find(idVendor=PRINTER_VENDOR_ID, idProduct=PRINTER_PRODUCT_ID)
    if dev is not None:
        for config in dev:
            for intf in config:
                if dev.is_kernel_driver_active(intf.bInterfaceNumber):
                    try:
                        dev.detach_kernel_driver(intf.bInterfaceNumber)
                    except Exception as e:
                        print(f"detach_kernel_driver failed: {e}")
        usb.util.dispose_resources(dev)
    import time
    time.sleep(0.5)
    return Usb(PRINTER_VENDOR_ID, PRINTER_PRODUCT_ID, out_ep=0x04, in_ep=0x82)

def get_status_tag(value, sensor_type):
    thresholds = {
        "hr": (40, 100),
        "spo2": (95, 100),
        "temperature": (34, 37.5),
        "systolic": (70, 140),
        "diastolic": (40, 90),
        "bmi": (18.5, 24.9),
    }
    if sensor_type not in thresholds:
        return "[OK]"
    low, high = thresholds[sensor_type]
    try:
        v = float(value)
        if v < low:
            return "[LOW]"
        elif v > high:
            return "[HIGH]"
        else:
            return "[OK]"
    except:
        return "[--]"

def print_receipt_simulation(visit, patient, readings_map, phq9_score):
    print("\n" + "="*40)
    print("       GRAMAI HEALTH REPORT")
    print("       GramAI Health Report")
    print("="*40)
    print(f"Name   : {patient['name']}")
    print(f"Age    : {patient['age']}  Gender: {patient['gender']}")
    print(f"Village: {patient['village']}")
    print(f"Date   : {datetime.now().strftime('%d-%m-%Y %H:%M')}")
    print(f"ID     : {str(visit['id'])[:8].upper()}")
    print("="*40)
    print("QR CODE: [would print QR here]")
    print(f"Patient ID: {patient['id']}")
    print("="*40)
    print("HEALTH READINGS:")
    hr = readings_map.get("hr", "N/A")
    spo2 = readings_map.get("spo2", "N/A")
    temp = readings_map.get("temperature", "N/A")
    sys_bp = readings_map.get("systolic", "N/A")
    dia_bp = readings_map.get("diastolic", "N/A")
    height = readings_map.get("height_cm", "N/A")
    weight = readings_map.get("weight_kg", "N/A")
    eye = readings_map.get("eye_result", "N/A")
    bmi = "N/A"
    if height != "N/A" and weight != "N/A":
        try:
            bmi = round(float(weight) / ((float(height)/100) ** 2), 1)
        except:
            bmi = "N/A"
    print(f"HR         : {hr} bpm   {get_status_tag(hr, 'hr')}")
    print(f"SpO2       : {spo2}%      {get_status_tag(spo2, 'spo2')}")
    print(f"Temp       : {temp} C    {get_status_tag(temp, 'temperature')}")
    print(f"BP         : {sys_bp}/{dia_bp}  {get_status_tag(sys_bp, 'systolic')}")
    print(f"Height     : {height} cm")
    print(f"BMI        : {bmi}      {get_status_tag(bmi, 'bmi')}")
    print(f"Eye Screen : {eye}")
    print(f"PHQ-9      : {phq9_score}/27")
    print("="*40)
    risk = visit['risk_level'] or "PENDING"
    print(f"RISK LEVEL : {risk}")
    print("="*40)
    if visit['diagnosis_hindi']:
        print(f"{visit['diagnosis_hindi']}")
    if visit['what_to_do']:
        print(f"Next: {visit['what_to_do']}")
    print("="*40)
    print("GramAI | Emergency: 112")
    print("="*40 + "\n")

def print_receipt_physical(visit, patient, readings_map, phq9_score):
    import time
    # Retry up to 3 times with delay
    p = None
    for attempt in range(3):
        try:
            p = get_printer()
            break
        except Exception as e:
            print(f"Printer open attempt {attempt+1} failed: {e}")
            time.sleep(2)
    if p is None:
        raise Exception("Could not open printer after 3 attempts")
    p.set(align='center', bold=True, height=2, width=2)
    p.text("GramAI\n")
    p.set(align='center', bold=False, height=1, width=1)
    p.text("Rural Health Kiosk\n")
    p.text("--------------------------------\n")
    p.set(align='left', bold=True)
    p.text("PATIENT DETAILS\n")
    p.set(bold=False)
    p.text(f"Name   : {patient['name']}\n")
    p.text(f"Age    : {patient['age']}  Gender: {patient['gender']}\n")
    p.text(f"Village: {patient['village']}\n")
    p.text(f"Date   : {datetime.now().strftime('%d-%m-%Y %H:%M')}\n")
    p.text(f"ID     : {str(visit['id'])[:8].upper()}\n")
    p.text("--------------------------------\n")
    p.set(align='center')
    p.text("Scan to view full report\n")
    p.qr(patient['id'], size=6)
    p.text("\n--------------------------------\n")
    p.set(align='left', bold=True)
    p.text("HEALTH READINGS\n")
    p.set(bold=False)
    hr = readings_map.get("hr", "N/A")
    spo2 = readings_map.get("spo2", "N/A")
    temp = readings_map.get("temperature", "N/A")
    sys_bp = readings_map.get("systolic", "N/A")
    dia_bp = readings_map.get("diastolic", "N/A")
    height = readings_map.get("height_cm", "N/A")
    weight = readings_map.get("weight_kg", "N/A")
    eye = readings_map.get("eye_result", "N/A")
    bmi = "N/A"
    if height != "N/A" and weight != "N/A":
        try:
            bmi = round(float(weight) / ((float(height)/100) ** 2), 1)
        except:
            bmi = "N/A"
    p.text(f"HR         : {hr} bpm   {get_status_tag(hr, 'hr')}\n")
    p.text(f"SpO2       : {spo2}%      {get_status_tag(spo2, 'spo2')}\n")
    p.text(f"Temp       : {temp} C    {get_status_tag(temp, 'temperature')}\n")
    p.text(f"BP         : {sys_bp}/{dia_bp}  {get_status_tag(sys_bp, 'systolic')}\n")
    p.text(f"Height     : {height} cm\n")
    p.text(f"BMI        : {bmi}      {get_status_tag(bmi, 'bmi')}\n")
    p.text(f"Eye Screen : {eye}\n")
    p.text(f"PHQ-9      : {phq9_score}/27\n")
    p.text("--------------------------------\n")
    p.set(align='center', bold=True)
    risk = visit['risk_level'] or "PENDING"
    p.text(f"RISK: {risk}\n")
    p.set(bold=False)
    if visit['diagnosis_hindi']:
        p.text(f"{visit['diagnosis_hindi']}\n")
    p.text("--------------------------------\n")
    if visit['what_to_do']:
        p.set(align='left')
        p.text(f"Next: {visit['what_to_do']}\n")
        p.text("--------------------------------\n")
    p.set(align='center')
    p.text("GramAI | Emergency: 112\n")
    p.cut()
    try:
        p.close()
    except:
        pass

def build_readings_map(readings):
    readings_map = {}
    for r in readings:
        try:
            value = json.loads(r['value_json'])
            sensor_type = r['sensor_type']
            if sensor_type == 'temperature':
                readings_map['temperature'] = value.get('temperature', 'N/A')
            elif sensor_type == 'heartrate':
                readings_map['hr'] = value.get('hr', 'N/A')
                readings_map['spo2'] = value.get('spo2', 'N/A')
            elif sensor_type == 'bp':
                readings_map['systolic'] = value.get('systolic', 'N/A')
                readings_map['diastolic'] = value.get('diastolic', 'N/A')
            elif sensor_type == 'height':
                readings_map['height_cm'] = value.get('height_cm', 'N/A')
            elif sensor_type == 'weight':
                readings_map['weight_kg'] = value.get('weight_kg', 'N/A')
            elif sensor_type == 'eye':
                readings_map['eye_result'] = value.get('result', 'N/A')
        except:
            pass
    return readings_map

@app.get("/health")
def health():
    return {"status": "ok", "service": "printer-service", "simulation_mode": SIMULATION_MODE}

@app.post("/print/test")
def print_test():
    dummy_visit = {
        "id": "test-1234-5678-abcd",
        "patient_id": "test-patient",
        "risk_level": "GREEN",
        "diagnosis_hindi": "aap swasth hain",
        "what_to_do": "30 din baad dobara jaanch karein"
    }
    dummy_patient = {
        "id": "test-patient-uuid",
        "name": "Test Patient",
        "age": 35,
        "gender": "male",
        "village": "Test Village"
    }
    dummy_readings = {
        "hr": 72, "spo2": 98, "temperature": 36.8,
        "systolic": 120, "diastolic": 80,
        "height_cm": 168, "weight_kg": 65,
        "eye_result": "Normal"
    }
    if SIMULATION_MODE:
        print_receipt_simulation(dummy_visit, dummy_patient, dummy_readings, 3)
        return {"success": True, "mode": "simulation"}
    else:
        print_receipt_physical(dummy_visit, dummy_patient, dummy_readings, 3)
        return {"success": True, "mode": "physical"}

@app.post("/print/{visit_id}")
def print_receipt(visit_id: str):
    db = get_db()
    try:
        visit = db.execute("SELECT * FROM visits WHERE id = ?", (visit_id,)).fetchone()
        if not visit:
            return {"error": "Visit not found"}
        patient = db.execute("SELECT * FROM patients WHERE id = ?", (visit['patient_id'],)).fetchone()
        if not patient:
            return {"error": "Patient not found"}
        readings = db.execute("SELECT * FROM sensor_readings WHERE visit_id = ?", (visit_id,)).fetchall()
        phq9 = db.execute("SELECT SUM(answer_score) as total FROM phq9_responses WHERE visit_id = ?", (visit_id,)).fetchone()
        phq9_score = phq9['total'] if phq9['total'] is not None else "N/A"
        readings_map = build_readings_map(readings)
        if SIMULATION_MODE:
            print_receipt_simulation(visit, patient, readings_map, phq9_score)
            return {"success": True, "mode": "simulation", "visit_id": visit_id}
        else:
            print_receipt_physical(visit, patient, readings_map, phq9_score)
            return {"success": True, "mode": "physical", "visit_id": visit_id}
    except Exception as e:
        print(f"Print error: {e}")
        return {"error": str(e)}
    finally:
        db.close()

if __name__ == "__main__":
    print(f"Printer service starting... Simulation mode: {SIMULATION_MODE}")
    uvicorn.run(app, host="0.0.0.0", port=8004)
