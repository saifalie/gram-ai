const Database = require('better-sqlite3');
const { MongoClient } = require('mongodb');

const DB_PATH = process.env.DB_PATH || '/data/gramai.db';
const MONGO_URI = process.env.MONGO_URI || '';
const SYNC_INTERVAL = parseInt(process.env.SYNC_INTERVAL || '300000'); // 5 minutes

function getDb() {
    return new Database(DB_PATH);
}

async function syncToMongo() {
    if (!MONGO_URI) {
        console.log('No MONGO_URI set — skipping sync');
        return;
    }

    const db = getDb();
    let mongoClient;

    try {
        // Get all unsynced visits
        const unsynced = db.prepare(`
            SELECT sq.visit_id FROM sync_queue sq
            WHERE sq.synced = FALSE
            ORDER BY sq.created_at ASC
            LIMIT 50
        `).all();

        if (unsynced.length === 0) {
            console.log('No unsynced records found');
            db.close();
            return;
        }

        console.log(`Found ${unsynced.length} unsynced records. Connecting to MongoDB...`);

        mongoClient = new MongoClient(MONGO_URI);
        await mongoClient.connect();
        const mongoDb = mongoClient.db('gramai');

        for (const row of unsynced) {
            const visitId = row.visit_id;

            try {
                // Fetch full visit data
                const visit = db.prepare('SELECT * FROM visits WHERE id = ?').get(visitId);
                if (!visit) {
                    db.prepare('UPDATE sync_queue SET synced = TRUE WHERE visit_id = ?').run(visitId);
                    continue;
                }

                const patient = db.prepare('SELECT * FROM patients WHERE id = ?').get(visit.patient_id);
                const readings = db.prepare('SELECT * FROM sensor_readings WHERE visit_id = ?').all(visitId);
                const conversation = db.prepare('SELECT * FROM conversation_logs WHERE visit_id = ?').all(visitId);
                const phq9 = db.prepare('SELECT * FROM phq9_responses WHERE visit_id = ?').all(visitId);

                // Build document for MongoDB
                const document = {
                    visit_id: visitId,
                    patient: patient ? {
                        id: patient.id,
                        age: patient.age,
                        gender: patient.gender,
                        village: patient.village,
                        role: patient.role,
                        language: patient.language
                    } : null,
                    session_type: visit.session_type,
                    risk_level: visit.risk_level,
                    diagnosis_hindi: visit.diagnosis_hindi,
                    diagnosis_english: visit.diagnosis_english,
                    what_to_do: visit.what_to_do,
                    doctor_type: visit.doctor_type,
                    simulation_mode: visit.simulation_mode === 1,
                    readings: readings.map(r => ({
                        sensor_type: r.sensor_type,
                        value: JSON.parse(r.value_json),
                        quality_score: r.quality_score,
                        recorded_at: r.recorded_at
                    })),
                    conversation: conversation,
                    phq9: phq9,
                    started_at: visit.started_at,
                    completed_at: visit.completed_at,
                    synced_at: new Date().toISOString()
                };

                // Upsert to MongoDB
                await mongoDb.collection('visits').replaceOne(
                    { visit_id: visitId },
                    document,
                    { upsert: true }
                );

                // Mark as synced in SQLite
                db.prepare('UPDATE sync_queue SET synced = TRUE, last_attempt = CURRENT_TIMESTAMP WHERE visit_id = ?').run(visitId);
                db.prepare('UPDATE visits SET synced_to_cloud = TRUE WHERE id = ?').run(visitId);

                console.log(`Synced visit: ${visitId}`);

            } catch (err) {
                console.error(`Failed to sync visit ${visitId}:`, err.message);
                db.prepare('UPDATE sync_queue SET attempts = attempts + 1, last_attempt = CURRENT_TIMESTAMP WHERE visit_id = ?').run(visitId);
            }
        }

        console.log('Sync cycle complete');

    } catch (err) {
        console.error('Sync error:', err.message);
    } finally {
        db.close();
        if (mongoClient) await mongoClient.close();
    }
}

async function main() {
    console.log(`Sync service started. Interval: ${SYNC_INTERVAL / 1000}s`);
    console.log(`MongoDB: ${MONGO_URI ? 'configured' : 'NOT configured'}`);

    // Run immediately on start
    await syncToMongo();

    // Then run every SYNC_INTERVAL
    setInterval(syncToMongo, SYNC_INTERVAL);
}

main().catch(console.error);
