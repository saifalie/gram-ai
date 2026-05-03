import os
import json
import asyncio
import threading
import httpx
import paho.mqtt.client as mqtt
from datetime import datetime

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODEL = "llama-3.3-70b-versatile"
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://192.168.0.102:11434")
OLLAMA_MODEL = "qwen2.5:3b-instruct"
MQTT_BROKER = os.getenv("MQTT_BROKER", "192.168.0.100")

use_groq = True
answer_events = {}
main_loop = None

# Stability counters - must fail 3 times in a row to switch, must succeed 3 times to restore
_groq_fail_count = 0
_groq_success_count = 0
FLAP_THRESHOLD = 3

SYSTEM_PROMPT = """You are GramAI, an AI health screening assistant for rural Indian villages.
You are acting as a first-layer doctor.

HARD ESCALATION: If BP systolic > 180 return immediate_red. If SpO2 < 90 return immediate_red. If Temperature > 40 return immediate_red.

Cross-correlate ALL readings. If confidence < 0.75 and questions < 12: ask a question. If confidence >= 0.75 OR questions >= 12: give final diagnosis.

RESPOND IN JSON ONLY:
For question: {"action":"ask_question","question":"Hindi question","options":["Hindi 1","Hindi 2","Hindi 3","Hindi 4"],"reasoning":"English reasoning","risk_factors":["f1"],"new_confidence":0.55,"diagnosis":null}
For diagnosis: {"action":"final_diagnosis","question":null,"options":null,"reasoning":"English","risk_factors":["f1"],"new_confidence":0.85,"diagnosis":{"risk_level":"GREEN","summary_hindi":"Hindi","summary_english":"English","what_to_do":"Hindi action","doctor_type":"General Physician","ayushman_eligible":false,"return_in_days":30}}
For escalation: {"action":"immediate_red","question":null,"options":null,"reasoning":"escalation","risk_factors":["critical"],"new_confidence":1.0,"diagnosis":{"risk_level":"RED","summary_hindi":"आपका स्वास्थ्य खतरे में है। तुरंत डॉक्टर के पास जाएं।","summary_english":"Critical readings.","what_to_do":"अभी नजदीकी अस्पताल जाएं।","doctor_type":"Emergency","ayushman_eligible":false,"return_in_days":0}}

ALL patient-facing text MUST be in Hindi. risk_level must be GREEN, YELLOW, or RED exactly."""

async def check_groq_connectivity():
    global use_groq, _groq_fail_count, _groq_success_count
    while True:
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                r = await client.post(
                    GROQ_URL,
                    headers={"Authorization": f"Bearer {GROQ_API_KEY}", "Content-Type": "application/json"},
                    json={"model": GROQ_MODEL, "messages": [{"role": "user", "content": "ping"}], "max_tokens": 1}
                )
                # Any response (even 400/401) means Groq is reachable
                _groq_success_count += 1
                _groq_fail_count = 0
                if not use_groq and _groq_success_count >= FLAP_THRESHOLD:
                    use_groq = True
                    _groq_success_count = 0
                    print("[LLM] Groq restored - switching back from Ollama", flush=True)
                    mqtt_client.publish("gramai/system/connectivity", json.dumps({"mode": "groq", "timestamp": datetime.now().isoformat()}))
        except Exception:
            _groq_fail_count += 1
            _groq_success_count = 0
            if use_groq and _groq_fail_count >= FLAP_THRESHOLD:
                use_groq = False
                _groq_fail_count = 0
                print("[LLM] Groq unreachable - switching to Ollama", flush=True)
                mqtt_client.publish("gramai/system/connectivity", json.dumps({"mode": "ollama", "timestamp": datetime.now().isoformat()}))
        await asyncio.sleep(15)

async def call_groq(messages):
    async with httpx.AsyncClient(timeout=30.0) as client:
        r = await client.post(GROQ_URL, headers={"Authorization":f"Bearer {GROQ_API_KEY}","Content-Type":"application/json"}, json={"model":GROQ_MODEL,"messages":messages,"max_tokens":1000,"temperature":0.3})
        r.raise_for_status()
        return r.json()["choices"][0]["message"]["content"]

async def call_ollama(messages):
    async with httpx.AsyncClient(timeout=60.0) as client:
        r = await client.post(f"{OLLAMA_URL}/api/chat", json={"model":OLLAMA_MODEL,"messages":messages,"stream":False,"options":{"temperature":0.3}})
        r.raise_for_status()
        return r.json()["message"]["content"]

async def call_llm(messages):
    # Always try Groq first
    try:
        return await call_groq(messages)
    except Exception as e:
        print(f"[LLM] Groq call failed: {e} - using Ollama for this request", flush=True)
    # Only fallback to Ollama if Groq fails
    try:
        return await call_ollama(messages)
    except Exception as e2:
        print(f"[LLM] Ollama also failed: {e2}", flush=True)
        raise Exception("Both Groq and Ollama failed")

def parse_llm_response(text):
    text = text.strip()
    if text.startswith("```"):
        lines = text.split("\n")
        text = "\n".join(lines[1:-1]) if lines[-1].strip() == "```" else "\n".join(lines[1:])
    try:
        return json.loads(text)
    except Exception:
        start = text.find("{")
        end = text.rfind("}") + 1
        if start != -1 and end > start:
            try:
                return json.loads(text[start:end])
            except Exception:
                pass
    return None

def check_hard_escalation(readings):
    bp = readings.get("bp_systolic", 0)
    spo2 = readings.get("spo2", 100)
    temp = readings.get("temperature", 36)
    if bp > 180 or spo2 < 90 or temp > 40:
        print(f"[LLM] HARD ESCALATION bp={bp} spo2={spo2} temp={temp}", flush=True)
        return True
    return False

def make_fallback_diagnosis(readings):
    bp = readings.get("bp_systolic", 120)
    spo2 = readings.get("spo2", 98)
    hr = readings.get("hr", 72)
    if bp > 160 or spo2 < 93 or hr > 100:
        level,hindi,todo = "RED","आपके स्वास्थ्य में गंभीर समस्या है। डॉक्टर से तुरंत मिलें।","नजदीकी सरकारी अस्पताल जाएं।"
    elif bp > 140 or hr > 90:
        level,hindi,todo = "YELLOW","आपके स्वास्थ्य पर ध्यान देने की जरूरत है।","एक सप्ताह में डॉक्टर से मिलें।"
    else:
        level,hindi,todo = "GREEN","आपका स्वास्थ्य सामान्य है।","30 दिन बाद दोबारा जांच कराएं।"
    return {"action":"final_diagnosis","question":None,"options":None,"reasoning":"fallback","risk_factors":[],"new_confidence":0.6,"diagnosis":{"risk_level":level,"summary_hindi":hindi,"summary_english":f"Risk: {level}","what_to_do":todo,"doctor_type":"General Physician","ayushman_eligible":False,"return_in_days":30 if level=="GREEN" else 7}}

async def wait_for_answer(session_id, timeout=120):
    event = asyncio.Event()
    answer_events[session_id] = {"event":event,"answer":None}
    try:
        await asyncio.wait_for(event.wait(), timeout=timeout)
        return answer_events[session_id]["answer"]
    except asyncio.TimeoutError:
        return None
    finally:
        answer_events.pop(session_id, None)

async def run_daily_diagnosis(session_id, readings, patient):
    print(f"[LLM] Daily single-shot diagnosis for {session_id}", flush=True)
    lifestyle = readings.get("lifestyle", {})
    lifestyle_str = ""
    if lifestyle:
        lifestyle_str = f"Sleep:{lifestyle.get('sleep','?')} Diet:{lifestyle.get('diet','?')} Exercise:{lifestyle.get('exercise','?')} Stress:{lifestyle.get('stress','?')} Smoking:{lifestyle.get('smoking','?')}"

    user_msg = f"""PATIENT: {patient.get('name','?')} | Age:{patient.get('age','?')} | {patient.get('gender','?')} | Village:{patient.get('village','?')}
SENSOR READINGS:
- Heart Rate: {readings.get('hr', readings.get('heartrate', 'N/A'))} BPM
- SpO2: {readings.get('spo2','N/A')}%
- Temperature: {readings.get('temperature','N/A')}°C
- BP: {readings.get('bp_systolic','N/A')}/{readings.get('bp_diastolic','N/A')} mmHg
- Height: {readings.get('height_cm', readings.get('height','N/A'))} cm
- Weight: {readings.get('weight_kg', readings.get('weight','N/A'))} kg
- BMI: {readings.get('bmi','N/A')}
- Eye: {readings.get('eye_result','N/A')}
- PHQ-9 Score: {readings.get('phq9_score','N/A')}/27
LIFESTYLE: {lifestyle_str if lifestyle_str else 'Not provided'}

This is a DAILY CHECKUP. Give FINAL DIAGNOSIS immediately. Do NOT ask questions.
action must be "final_diagnosis". Assess all readings together and give GREEN/YELLOW/RED."""

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": user_msg}
    ]

    try:
        raw = await call_llm(messages)
        print(f"[LLM] Daily response: {raw[:300]}", flush=True)
        parsed = parse_llm_response(raw)
        if parsed and parsed.get("action") == "ask_question":
            messages.append({"role": "assistant", "content": raw})
            messages.append({"role": "user", "content": "IMPORTANT: This is daily checkup mode. Do NOT ask questions. Give FINAL DIAGNOSIS now with action: final_diagnosis."})
            raw = await call_llm(messages)
            parsed = parse_llm_response(raw)
        if parsed and parsed.get("diagnosis"):
            diag = parsed["diagnosis"]
        else:
            diag = make_fallback_diagnosis(readings)["diagnosis"]
    except Exception as e:
        print(f"[LLM] Daily diagnosis error: {e}", flush=True)
        diag = make_fallback_diagnosis(readings)["diagnosis"]

    result = {"session_id": session_id, "diagnosis": diag, "confidence": 0.9, "questions_asked": 0}
    mqtt_client.publish("gramai/diagnosis/result", json.dumps(result))
    print(f"[LLM] Daily result:{diag.get('risk_level')} for {session_id}", flush=True)

async def run_aiac(session_data):
    session_id = session_data["session_id"]
    session_type = session_data.get("session_type", "daily")
    raw_readings = session_data.get("readings", [])
    inline_readings = session_data.get("inline_readings", {})

    readings = {}
    if isinstance(raw_readings, list):
        for r in raw_readings:
            v = r.get("value", {})
            if isinstance(v, dict):
                readings.update(v)
            else:
                stype = r.get("sensor_type", "")
                if stype:
                    readings[stype] = v
    elif isinstance(raw_readings, dict):
        readings = raw_readings

    if isinstance(inline_readings, dict):
        readings.update(inline_readings)

    patient = session_data.get("patient", {})
    print(f"[LLM] session_type={session_type} readings={readings}", flush=True)
    questions_asked = 0
    confidence = 0.0

    print(f"[LLM] AIAC started for {session_id}", flush=True)

    if check_hard_escalation(readings):
        result = {"session_id":session_id,"diagnosis":{"risk_level":"RED","summary_hindi":"आपका स्वास्थ्य खतरे में है। तुरंत डॉक्टर के पास जाएं।","summary_english":"Critical readings.","what_to_do":"अभी नजदीकी अस्पताल जाएं।","doctor_type":"Emergency","ayushman_eligible":False,"return_in_days":0},"confidence":1.0,"questions_asked":0}
        mqtt_client.publish("gramai/diagnosis/result", json.dumps(result))
        print(f"[LLM] Hard escalation published for {session_id}", flush=True)
        return

    if session_type == "daily":
        await run_daily_diagnosis(session_id, readings, patient)
        return

    user_msg = f"""PATIENT: {patient.get('name','?')} | Age:{patient.get('age','?')} | {patient.get('gender','?')} | Village:{patient.get('village','?')} | {patient.get('role','?')}
READINGS: HR:{readings.get('hr','N/A')} SpO2:{readings.get('spo2','N/A')}% Temp:{readings.get('temperature','N/A')}C BP:{readings.get('bp_systolic','N/A')}/{readings.get('bp_diastolic','N/A')} BMI:{readings.get('bmi','N/A')} Eye:{readings.get('eye_result','N/A')} PHQ9:{readings.get('phq9_score','N/A')}/27
SYMPTOMS: {readings.get('symptoms','None')}
CONFIDENCE:{confidence} QUESTIONS:{questions_asked}
Begin assessment."""

    messages = [{"role":"system","content":SYSTEM_PROMPT},{"role":"user","content":user_msg}]

    while questions_asked < 12:
        try:
            print(f"[LLM] Calling LLM question {questions_asked}...", flush=True)
            raw = await call_llm(messages)
            print(f"[LLM] Response: {raw[:200]}", flush=True)
            parsed = parse_llm_response(raw)
            if parsed is None:
                raw = await call_llm(messages)
                parsed = parse_llm_response(raw)
            if parsed is None:
                parsed = make_fallback_diagnosis(readings)
        except Exception as e:
            print(f"[LLM] Error: {e}", flush=True)
            parsed = make_fallback_diagnosis(readings)

        action = parsed.get("action","final_diagnosis")
        confidence = parsed.get("new_confidence", confidence)
        print(f"[LLM] Action:{action} Confidence:{confidence}", flush=True)

        if action in ("immediate_red","final_diagnosis") or confidence >= 0.75:
            diag = parsed.get("diagnosis") or make_fallback_diagnosis(readings)["diagnosis"]
            result = {"session_id":session_id,"diagnosis":diag,"confidence":confidence,"questions_asked":questions_asked}
            mqtt_client.publish("gramai/diagnosis/result", json.dumps(result))
            print(f"[LLM] Result:{diag.get('risk_level')} for {session_id}", flush=True)
            return

        if action == "ask_question":
            # CRITICAL: register event BEFORE publishing question
            # so answer can never arrive before we're ready to receive it
            event = asyncio.Event()
            answer_events[session_id] = {"event": event, "answer": None}
            mqtt_client.publish("gramai/diagnosis/question", json.dumps({"session_id":session_id,"question":parsed.get("question",""),"options":parsed.get("options",[]),"question_number":questions_asked+1,"confidence":confidence}))
            print(f"[LLM] Q{questions_asked+1} sent", flush=True)
            questions_asked += 1
            answer = await wait_for_answer(session_id, timeout=120)
            if answer is None:
                break
            messages.append({"role":"assistant","content":raw})
            messages.append({"role":"user","content":f"Patient answered: {answer}\nConfidence:{confidence} Questions:{questions_asked}\nContinue."})

    try:
        messages.append({"role":"user","content":"Give FINAL DIAGNOSIS now. action: final_diagnosis."})
        raw = await call_llm(messages)
        parsed = parse_llm_response(raw)
        diag = parsed["diagnosis"] if parsed and parsed.get("diagnosis") else make_fallback_diagnosis(readings)["diagnosis"]
    except Exception:
        diag = make_fallback_diagnosis(readings)["diagnosis"]

    result = {"session_id":session_id,"diagnosis":diag,"confidence":confidence,"questions_asked":questions_asked}
    mqtt_client.publish("gramai/diagnosis/result", json.dumps(result))
    print(f"[LLM] Forced result:{diag.get('risk_level')} for {session_id}", flush=True)

def on_connect(client, userdata, flags, rc):
    print(f"[LLM] MQTT connected rc={rc}", flush=True)
    client.subscribe("gramai/session/complete")
    client.subscribe("gramai/diagnosis/answer")
    client.subscribe("gramai/simulation/mode")

def on_message(client, userdata, msg):
    try:
        data = json.loads(msg.payload.decode())
    except Exception:
        return
    if msg.topic == "gramai/session/complete":
        print(f"[LLM] Session complete: {data.get('session_id')} sim={data.get('simulation_mode')}", flush=True)
        if data.get("simulation_mode"):
            return
        if main_loop:
            asyncio.run_coroutine_threadsafe(run_aiac(data), main_loop)
    elif msg.topic == "gramai/diagnosis/answer":
        sid = data.get("session_id")
        if sid and sid in answer_events:
            answer_events[sid]["answer"] = data.get("answer")
            answer_events[sid]["event"].set()
    elif msg.topic == "gramai/simulation/mode":
        print(f"[LLM] Sim mode changed: {data}", flush=True)

mqtt_client = mqtt.Client(client_id="gramai-llm")
mqtt_client.on_connect = on_connect
mqtt_client.on_message = on_message

async def main():
    global main_loop
    main_loop = asyncio.get_running_loop()
    print("[LLM] GramAI LLM Service started", flush=True)
    print(f"[LLM] Groq:{GROQ_MODEL} Ollama:{OLLAMA_URL}", flush=True)
    mqtt_client.connect(MQTT_BROKER, 1883, 60)
    mqtt_client.loop_start()
    await check_groq_connectivity()

if __name__ == "__main__":
    asyncio.run(main())
