import sqlite3
import os

DB_PATH = os.getenv("DB_PATH", "/data/gramai.db")

def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_connection()
    cursor = conn.cursor()

    cursor.executescript("""
        CREATE TABLE IF NOT EXISTS patients (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            age INTEGER NOT NULL,
            gender TEXT NOT NULL,
            village TEXT NOT NULL,
            role TEXT NOT NULL,
            phone TEXT UNIQUE,
            language TEXT DEFAULT 'hi',
            ayushman_eligible BOOLEAN,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS visits (
            id TEXT PRIMARY KEY,
            patient_id TEXT NOT NULL REFERENCES patients(id),
            session_type TEXT NOT NULL,
            risk_level TEXT,
            diagnosis_hindi TEXT,
            diagnosis_english TEXT,
            what_to_do TEXT,
            doctor_type TEXT,
            simulation_mode BOOLEAN DEFAULT FALSE,
            started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            completed_at DATETIME,
            synced_to_cloud BOOLEAN DEFAULT FALSE
        );

        CREATE TABLE IF NOT EXISTS sensor_readings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            visit_id TEXT NOT NULL REFERENCES visits(id),
            sensor_type TEXT NOT NULL,
            value_json TEXT NOT NULL,
            quality_score REAL,
            attempts INTEGER DEFAULT 1,
            recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS conversation_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            visit_id TEXT NOT NULL REFERENCES visits(id),
            turn_number INTEGER NOT NULL,
            question_hindi TEXT,
            options_json TEXT,
            patient_answer TEXT,
            ai_reasoning TEXT,
            confidence_after REAL,
            recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS phq9_responses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            visit_id TEXT NOT NULL REFERENCES visits(id),
            question_number INTEGER NOT NULL,
            answer_score INTEGER,
            recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS surveillance_events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            alert_level TEXT NOT NULL,
            village TEXT NOT NULL,
            symptom TEXT NOT NULL,
            patient_count INTEGER NOT NULL,
            acknowledged BOOLEAN DEFAULT FALSE,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS sync_queue (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            visit_id TEXT NOT NULL,
            attempts INTEGER DEFAULT 0,
            last_attempt DATETIME,
            synced BOOLEAN DEFAULT FALSE,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE INDEX IF NOT EXISTS idx_visits_patient ON visits(patient_id);
        CREATE INDEX IF NOT EXISTS idx_readings_visit ON sensor_readings(visit_id);
        CREATE INDEX IF NOT EXISTS idx_surveillance_village ON surveillance_events(village);
        CREATE INDEX IF NOT EXISTS idx_visits_started ON visits(started_at);
        CREATE INDEX IF NOT EXISTS idx_sync_queue_synced ON sync_queue(synced);
    """)

    conn.commit()
    conn.close()
    print("Database initialized successfully.")

if __name__ == "__main__":
    init_db()
