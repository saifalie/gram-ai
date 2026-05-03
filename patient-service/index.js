const express = require('express');
const Database = require('better-sqlite3');
const { v4: uuidv4 } = require('uuid');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

const DB_PATH = process.env.DB_PATH || '/data/gramai.db';

function getDb() {
    return new Database(DB_PATH);
}

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'patient-service' });
});

// POST /patients/register
app.post('/patients/register', (req, res) => {
    const { name, age, gender, village, role, phone, language } = req.body;

    if (!name || !age || !gender || !village || !role) {
        return res.status(400).json({ error: 'Missing required fields: name, age, gender, village, role' });
    }

    const db = getDb();
    try {
        // Check if phone already exists
        if (phone) {
            const existing = db.prepare('SELECT * FROM patients WHERE phone = ?').get(phone);
            if (existing) {
                return res.status(409).json({ error: 'Phone number already registered', patient: existing });
            }
        }

        const id = uuidv4();
        db.prepare(`
            INSERT INTO patients (id, name, age, gender, village, role, phone, language)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(id, name, parseInt(age), gender, village, role, phone || null, language || 'hi');

        const patient = db.prepare('SELECT * FROM patients WHERE id = ?').get(id);
        res.status(201).json({ success: true, patient });
    } catch (err) {
        console.error('Register error:', err);
        res.status(500).json({ error: err.message });
    } finally {
        db.close();
    }
});

// POST /patients/login/phone
app.post('/patients/login/phone', (req, res) => {
    const { phone } = req.body;

    if (!phone) {
        return res.status(400).json({ error: 'Phone number required' });
    }

    const db = getDb();
    try {
        const patient = db.prepare('SELECT * FROM patients WHERE phone = ?').get(phone);
        if (!patient) {
            return res.status(404).json({ error: 'Patient not found' });
        }

        const visits = db.prepare(`
            SELECT * FROM visits WHERE patient_id = ? ORDER BY started_at DESC LIMIT 10
        `).all(patient.id);

        res.json({ success: true, patient, visits });
    } catch (err) {
        console.error('Login phone error:', err);
        res.status(500).json({ error: err.message });
    } finally {
        db.close();
    }
});

// POST /patients/login/qr
app.post('/patients/login/qr', (req, res) => {
    const { id } = req.body;

    if (!id) {
        return res.status(400).json({ error: 'Patient ID required' });
    }

    const db = getDb();
    try {
        const patient = db.prepare('SELECT * FROM patients WHERE id = ?').get(id);
        if (!patient) {
            return res.status(404).json({ error: 'Patient not found' });
        }

        const visits = db.prepare(`
            SELECT * FROM visits WHERE patient_id = ? ORDER BY started_at DESC LIMIT 10
        `).all(patient.id);

        res.json({ success: true, patient, visits });
    } catch (err) {
        console.error('Login QR error:', err);
        res.status(500).json({ error: err.message });
    } finally {
        db.close();
    }
});

// GET /patients/recent-visits — for doctor dashboard
app.get('/patients/recent-visits', (req, res) => {
    const db = getDb();
    try {
        const visits = db.prepare(`
            SELECT 
                v.id as visit_id,
                v.patient_id,
                v.risk_level,
                v.diagnosis_hindi,
                v.what_to_do,
                v.doctor_type,
                v.completed_at,
                v.session_type,
                p.name,
                p.age,
                p.gender,
                p.village
            FROM visits v
            JOIN patients p ON v.patient_id = p.id
            WHERE v.completed_at IS NOT NULL
            AND date(v.completed_at) = date('now')
            ORDER BY v.completed_at DESC
            LIMIT 50
        `).all();

        const visitsWithReadings = visits.map(visit => {
            const readings = db.prepare(`
                SELECT sensor_type, value_json FROM sensor_readings WHERE visit_id = ?
            `).all(visit.visit_id);

            let hr, spo2, temp, bp, height, bmi, eye, phq9;
            readings.forEach(r => {
                try {
                    const val = JSON.parse(r.value_json);
                    if (r.sensor_type === 'heartrate') hr = val.value || val.hr;
                    if (r.sensor_type === 'spo2') spo2 = val.value || val.spo2;
                    if (r.sensor_type === 'temperature') temp = val.value || val.temperature;
                    if (r.sensor_type === 'bp') bp = val.display || `${val.systolic}/${val.diastolic}`;
                    if (r.sensor_type === 'height') height = val.value || val.height_cm;
                    if (r.sensor_type === 'bmi') bmi = val.value || val.bmi;
                    if (r.sensor_type === 'eye') eye = val.result || val.class;
                    if (r.sensor_type === 'phq9') phq9 = val.total_score || val.score;
                } catch (e) {}
            });

            return { ...visit, hr, spo2, temp, bp, height, bmi, eye, phq9 };
        });

        res.json({ success: true, visits: visitsWithReadings });
    } catch (err) {
        console.error('Recent visits error:', err);
        res.status(500).json({ error: err.message });
    } finally {
        db.close();
    }
});

// GET /patients/surveillance/alerts — for doctor dashboard outbreak panel
app.get('/patients/surveillance/alerts', (req, res) => {
    const db = getDb();
    try {
        const alerts = db.prepare(`
            SELECT * FROM surveillance_events
            WHERE acknowledged = 0
            ORDER BY created_at DESC
            LIMIT 20
        `).all();
        res.json({ success: true, alerts });
    } catch (err) {
        console.error('Alerts error:', err);
        res.status(500).json({ error: err.message });
    } finally {
        db.close();
    }
});
// GET /patients/:id
app.get('/patients/:id', (req, res) => {
    const { id } = req.params;

    const db = getDb();
    try {
        const patient = db.prepare('SELECT * FROM patients WHERE id = ?').get(id);
        if (!patient) {
            return res.status(404).json({ error: 'Patient not found' });
        }

        const visits = db.prepare(`
            SELECT * FROM visits WHERE patient_id = ? ORDER BY started_at DESC
        `).all(id);

        const visitsWithReadings = visits.map(visit => {
            const readings = db.prepare(`
                SELECT * FROM sensor_readings WHERE visit_id = ? ORDER BY recorded_at ASC
            `).all(visit.id);
            return { ...visit, readings };
        });

        res.json({ success: true, patient, visits: visitsWithReadings });
    } catch (err) {
        console.error('Get patient error:', err);
        res.status(500).json({ error: err.message });
    } finally {
        db.close();
    }
});

// GET /patients — list all patients (for admin/testing)
app.get('/patients', (req, res) => {
    const db = getDb();
    try {
        const patients = db.prepare('SELECT * FROM patients ORDER BY created_at DESC').all();
        res.json({ success: true, count: patients.length, patients });
    } catch (err) {
        console.error('List patients error:', err);
        res.status(500).json({ error: err.message });
    } finally {
        db.close();
    }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Patient service running on port ${PORT}`);
});


// Government dashboard endpoints — anonymized data only
app.get('/patients/government/stats', (req, res) => {
    const db = getDb();
    try {
        const total = db.prepare('SELECT COUNT(*) as count FROM patients').get();
        const today = db.prepare("SELECT COUNT(*) as count FROM patients WHERE date(created_at) = date('now')").get();
        const green = db.prepare("SELECT COUNT(*) as count FROM visits WHERE risk_level = 'GREEN'").get();
        const yellow = db.prepare("SELECT COUNT(*) as count FROM visits WHERE risk_level = 'YELLOW'").get();
        const red = db.prepare("SELECT COUNT(*) as count FROM visits WHERE risk_level = 'RED'").get();

        // Village scores — anonymized, no patient names
        const villageData = db.prepare(`
            SELECT 
                p.village,
                COUNT(v.id) as patient_count,
                ROUND(AVG(CASE 
                    WHEN v.risk_level = 'GREEN' THEN 100
                    WHEN v.risk_level = 'YELLOW' THEN 60
                    WHEN v.risk_level = 'RED' THEN 20
                    ELSE 60 END), 0) as score
            FROM visits v
            JOIN patients p ON v.patient_id = p.id
            WHERE v.completed_at IS NOT NULL
            AND v.started_at >= datetime('now', '-30 days')
            GROUP BY p.village
            ORDER BY score DESC
        `).all();

        // Weekly trend — last 7 days
        const weeklyTrend = db.prepare(`
            SELECT 
                date(started_at) as date,
                COUNT(CASE WHEN risk_level = 'GREEN' THEN 1 END) as green,
                COUNT(CASE WHEN risk_level = 'YELLOW' THEN 1 END) as yellow,
                COUNT(CASE WHEN risk_level = 'RED' THEN 1 END) as red
            FROM visits
            WHERE started_at >= datetime('now', '-7 days')
            AND completed_at IS NOT NULL
            GROUP BY date(started_at)
            ORDER BY date ASC
        `).all();

        res.json({
            total_patients: total.count,
            today_patients: today.count,
            green_count: green.count,
            yellow_count: yellow.count,
            red_count: red.count,
            village_scores: villageData,
            weekly_trend: weeklyTrend
        });
    } catch (err) {
        console.error('Government stats error:', err);
        res.status(500).json({ error: err.message });
    } finally {
        db.close();
    }
});

app.get('/patients/government/outbreaks', (req, res) => {
    const db = getDb();
    try {
        const outbreaks = db.prepare(`
            SELECT alert_level, village, symptom, patient_count, acknowledged, created_at
            FROM surveillance_events
            ORDER BY created_at DESC
            LIMIT 20
        `).all();
        res.json({ outbreaks });
    } catch (err) {
        console.error('Government outbreaks error:', err);
        res.json({ outbreaks: [] });
    } finally {
        db.close();
    }
});
