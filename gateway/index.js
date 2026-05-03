const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const cors = require('cors');
const { WebSocketServer } = require('ws');
const mqtt = require('mqtt');
const http = require('http');

const app = express();
app.use(cors());
app.use(/^\/(?!api\/)/, express.json());

const MQTT_BROKER = process.env.MQTT_BROKER || 'mosquitto';
const PORT = process.env.PORT || 8080;

const PATIENT_SERVICE = process.env.PATIENT_SERVICE || 'http://patient-service:3001';
const SESSION_SERVICE = process.env.SESSION_SERVICE || 'http://session-service:3002';
const SENSOR_SERVICE = process.env.SENSOR_SERVICE || 'http://sensor-service:3004';

let simulationMode = false;
let simulationDataset = 'green';

const mqttClient = mqtt.connect(`mqtt://${MQTT_BROKER}:1883`);

mqttClient.on('connect', () => {
    console.log('Gateway connected to MQTT broker');
    mqttClient.subscribe('gramai/#');
});

mqttClient.on('error', (err) => {
    console.error('MQTT error:', err.message);
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
const wsClients = new Set();
const eyeCameraClients = new Set();

wss.on('connection', (ws, req) => {
    const url = new URL(req.url, 'http://localhost');
    const clientType = url.searchParams.get('type') || 'ui';

    if (clientType === 'eye-camera') {
        eyeCameraClients.add(ws);
        console.log(`Eye camera connected. Total: ${eyeCameraClients.size}`);
        ws.on('message', (raw) => {
            try {
                const msg = JSON.parse(raw.toString());
                if (msg.type === 'eye_quality' || msg.type === 'eye_result' || msg.type === 'eye_preview') {
                    broadcast(msg);
                }
            } catch (e) {}
        });
        ws.on('close', () => eyeCameraClients.delete(ws));
        ws.on('error', () => eyeCameraClients.delete(ws));
        ws.send(JSON.stringify({ type: 'eye_camera_ready' }));
        return;
    }

    wsClients.add(ws);
    console.log(`WebSocket client connected. Total: ${wsClients.size}`);
    ws.send(JSON.stringify({
        type: 'simulation_status',
        simulation_mode: simulationMode,
        dataset: simulationDataset
    }));

    ws.on('message', (raw) => {
        try {
            const msg = JSON.parse(raw.toString());
            if (msg.type === 'eye_start' || msg.type === 'eye_cancel') {
                for (const cam of eyeCameraClients) {
                    if (cam.readyState === 1) cam.send(JSON.stringify(msg));
                }
            }
            if (msg.type === 'diagnosis_answer' && msg.session_id && msg.answer) {
                mqttClient.publish('gramai/diagnosis/answer', JSON.stringify({
                    session_id: msg.session_id,
                    answer: msg.answer
                }));
                console.log(`[Gateway] Answer forwarded for ${msg.session_id}: ${msg.answer}`);
            }
        } catch (e) {}
    });

    ws.on('close', () => wsClients.delete(ws));
    ws.on('error', () => wsClients.delete(ws));
});

function broadcast(data) {
    const msg = JSON.stringify(data);
    for (const ws of wsClients) {
        if (ws.readyState === 1) ws.send(msg);
    }
}

mqttClient.on('message', (topic, payload) => {
    try {
        const data = JSON.parse(payload.toString());
        broadcast({ type: 'mqtt', topic, data });
        if (topic === 'gramai/diagnosis/result') {
            broadcast({ type: 'diagnosis_result', data });
            // Auto-print receipt after diagnosis
            if (data.session_id && !data.simulation) {
                setTimeout(() => {
                    fetch(`http://printer-service:8004/print/${data.session_id}`, { method: 'POST' })
                        .then(r => r.json())
                        .then(result => console.log(`[Gateway] Print result: ${JSON.stringify(result)}`))
                        .catch(e => console.log(`[Gateway] Print failed: ${e.message}`));
                }, 2000);
            }
        }
        if (topic === 'gramai/diagnosis/question') {
            broadcast({ type: 'diagnosis_question', ...data });
        }
        if (topic === 'gramai/system/connectivity') {
            broadcast({ type: 'connectivity_change', mode: data.mode });
        }
    } catch (err) {}
});

app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        service: 'gramai-gateway',
        version: '1.0',
        ws_clients: wsClients.size,
        simulation_mode: simulationMode,
        simulation_dataset: simulationDataset
    });
});

app.get('/admin', (req, res) => {
    res.send(`<!DOCTYPE html>
<html>
<head>
    <title>GramAI Admin</title>
    <style>
        body { font-family: Arial, sans-serif; background: #0a0f1e; color: white; padding: 40px; }
        h1 { color: #00ff88; }
        .card { background: #1a2035; padding: 20px; border-radius: 10px; margin: 20px 0; }
        button { padding: 12px 24px; margin: 8px; border: none; border-radius: 6px; cursor: pointer; font-size: 16px; }
        .green { background: #00aa55; color: white; }
        .yellow { background: #ffaa00; color: black; }
        .red { background: #cc2200; color: white; }
        .off { background: #444; color: white; }
        .status { font-size: 20px; margin: 10px 0; }
    </style>
</head>
<body>
    <h1>GramAI Admin Panel</h1>
    <div class="card">
        <h2>Simulation Mode</h2>
        <div class="status" id="status">Loading...</div>
        <button class="green" onclick="enable('green')">GREEN Dataset</button>
        <button class="yellow" onclick="enable('yellow')">YELLOW Dataset</button>
        <button class="red" onclick="enable('red')">RED Dataset</button>
        <button class="off" onclick="disable()">Disable Simulation</button>
    </div>
    <div class="card">
        <h2>Quick Links</h2>
        <p><a href="/health" style="color:#00ff88">/health</a></p>
        <p><a href="/api/sensors/live" style="color:#00ff88">/api/sensors/live</a></p>
    </div>
    <script>
        async function updateStatus() {
            const r = await fetch('/health');
            const d = await r.json();
            document.getElementById('status').innerHTML =
                d.simulation_mode
                ? '<span style="color:#ffaa00">SIMULATION ON — Dataset: ' + d.simulation_dataset + '</span>'
                : '<span style="color:#00ff88">LIVE MODE</span>';
        }
        async function enable(dataset) {
            await fetch('/admin/simulation/enable/' + dataset, { method: 'POST' });
            updateStatus();
        }
        async function disable() {
            await fetch('/admin/simulation/disable', { method: 'POST' });
            updateStatus();
        }
        updateStatus();
        setInterval(updateStatus, 3000);
    </script>
</body>
</html>`);
});

app.get('/admin/simulation/status', (req, res) => {
    res.json({ simulation_mode: simulationMode, dataset: simulationDataset });
});

app.post('/admin/simulation/enable/:dataset', (req, res) => {
    const { dataset } = req.params;
    if (!['green', 'yellow', 'red'].includes(dataset)) {
        return res.status(400).json({ error: 'Invalid dataset' });
    }
    simulationMode = true;
    simulationDataset = dataset;
    mqttClient.publish('gramai/simulation/mode', JSON.stringify({ enabled: true, dataset }));
    broadcast({ type: 'simulation_changed', simulation_mode: true, dataset });
    res.json({ success: true, simulation_mode: true, dataset });
});

app.post('/admin/simulation/disable', (req, res) => {
    simulationMode = false;
    simulationDataset = 'green';
    mqttClient.publish('gramai/simulation/mode', JSON.stringify({ enabled: false, dataset: 'green' }));
    broadcast({ type: 'simulation_changed', simulation_mode: false });
    res.json({ success: true, simulation_mode: false });
});

app.use('/api/patients', createProxyMiddleware({
    target: PATIENT_SERVICE,
    changeOrigin: true,
    pathRewrite: { '^/api/patients': '/patients' }
}));

app.post('/api/sessions/start', express.json(), async (req, res) => {
    try {
        const body = { ...req.body, simulation_mode: simulationMode, simulation_dataset: simulationDataset };
        const response = await fetch(`${SESSION_SERVICE}/sessions/start`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        const data = await response.json();
        res.json(data);
    } catch (e) {
        res.status(500).json({ error: 'Session service unavailable' });
    }
});

app.use('/api/sessions', createProxyMiddleware({
    target: SESSION_SERVICE,
    changeOrigin: true,
    pathRewrite: { '^/api/sessions': '/sessions' }
}));

app.use('/api/sensors', createProxyMiddleware({
    target: SENSOR_SERVICE,
    changeOrigin: true,
    pathRewrite: { '^/api/sensors': '/sensors' }
}));

app.use('/api/eye', createProxyMiddleware({
    target: 'http://eye-service:8001',
    changeOrigin: true,
    pathRewrite: { '^/api/eye': '' }
}));

app.use('/api/surveillance', createProxyMiddleware({
    target: PATIENT_SERVICE,
    changeOrigin: true,
    pathRewrite: { '^/api/surveillance': '/patients/surveillance' }
}));

app.get('/api/government/stats', async (req, res) => {
    try {
        const response = await fetch(`${PATIENT_SERVICE}/patients/government/stats`);
        const data = await response.json();
        res.json(data);
    } catch (e) {
        res.json({ total_patients: 0, today_patients: 0, green_count: 0, yellow_count: 0, red_count: 0, village_scores: [], weekly_trend: [], top_conditions: [] });
    }
});

app.get('/api/government/outbreaks', async (req, res) => {
    try {
        const response = await fetch(`${PATIENT_SERVICE}/patients/government/outbreaks`);
        const data = await response.json();
        res.json(data);
    } catch (e) {
        res.json({ outbreaks: [] });
    }
});

// Special diagnosis chat — agentic conversational AI with sensor loop
app.post('/api/diagnosis/special-chat', express.json(), async (req, res) => {
    const { patient, symptoms, conversation, question_count, sensor_readings, session_id } = req.body;
    const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
    const qCount = question_count || 0;

    // After 5 questions force final diagnosis
    if (qCount >= 5) {
        const sensorSummary = sensor_readings ? Object.entries(sensor_readings)
            .filter(([k,v]) => v !== null && v !== undefined)
            .map(([k,v]) => `${k}: ${v}`).join(', ') : '';

        const finalPrompt = `You are a rural doctor in India. 
Patient: ${patient?.name}, Age: ${patient?.age}, ${patient?.gender}
Complaint: "${symptoms}"
${sensorSummary ? 'Sensor readings: ' + sensorSummary : ''}
Conversation so far: ${JSON.stringify(conversation || [])}

Give final diagnosis in JSON only:
{"action":"final_diagnosis","diagnosis":{"risk_level":"GREEN or YELLOW or RED","summary_hindi":"Hindi summary in simple language","summary_english":"English summary","what_to_do":"Hindi action steps","doctor_type":"Specialist if needed","ayushman_eligible":false,"return_in_days":30}}`;

        try {
            const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST',
                headers: { 'Authorization': \`Bearer \${GROQ_API_KEY}\`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ model: 'llama-3.3-70b-versatile', messages: [{ role: 'user', content: finalPrompt }], max_tokens: 400, temperature: 0.3 })
            });
            const d = await r.json();
            const text = d.choices[0].message.content;
            const start = text.indexOf('{'); const end = text.lastIndexOf('}') + 1;
            const parsed = JSON.parse(text.slice(start, end));
            return res.json(parsed);
        } catch(e) {
            return res.json({ action: 'final_diagnosis', diagnosis: { risk_level: 'GREEN', summary_hindi: 'आपका स्वास्थ्य सामान्य लगता है।', summary_english: 'Health appears normal.', what_to_do: '30 दिन बाद दोबारा जांच कराएं।', doctor_type: null, ayushman_eligible: false, return_in_days: 30 }});
        }
    }

    // Ask next question based on symptoms
    const prompt = `You are a rural doctor in India doing a consultation.
Patient: ${patient?.name}, Age: ${patient?.age}, ${patient?.gender}  
Complaint: "${symptoms}"
Questions asked so far: ${qCount}
Previous conversation: ${JSON.stringify(conversation || [])}

Ask ONE follow-up question to better understand the complaint. Keep it simple Hindi.
Respond in JSON only: {"action":"ask_question","question":"Hindi question here","options":["option1","option2","option3","option4"]}
Options must be in Hindi. Never repeat a question already asked.`;

    const OLLAMA3 = process.env.OLLAMA_URL || 'http://192.168.0.102:11434';
    let llmResult;
    try {
        const oRes = await fetch(OLLAMA3 + '/api/chat', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({model:'qwen2.5:3b-instruct',messages:[{role:'user',content:prompt}],stream:false,options:{temperature:0.4}}) });
        const oData = await oRes.json();
        llmResult = oData.message.content;
        console.log('[Special] Ollama OK');
    } catch(ollamaErr) {
        throw new Error('Ollama failed: ' + ollamaErr.message);
    }
        try {
        const text = llmResult;
    } catch(err) {
        console.error('[Special] Error:', err.message);
        // Hardcoded fallback questions based on question count
        const fallbacks = [
            { question: 'यह तकलीफ कितने दिनों से है?', options: ['1-2 दिन से', '1 हफ्ते से', '1 महीने से', '1 महीने से ज्यादा'] },
            { question: 'दर्द कितना तेज है?', options: ['हल्का दर्द', 'मध्यम दर्द', 'तेज दर्द', 'बहुत तेज दर्द'] },
            { question: 'क्या बुखार भी है?', options: ['हां, बुखार है', 'नहीं', 'कभी-कभी', 'पता नहीं'] },
            { question: 'क्या खाने में दिक्कत है?', options: ['हां', 'नहीं', 'थोड़ी दिक्कत', 'पूरी तरह बंद'] },
            { question: 'पहले भी यह तकलीफ हुई है?', options: ['हां, पहले भी हुई', 'नहीं, पहली बार', 'साल में एक बार', 'अक्सर होती है'] },
        ];
        const fb = fallbacks[Math.min(qCount, fallbacks.length - 1)];
        return res.json({ action: 'ask_question', question: fb.question, options: fb.options });
    }
});

app.post('/api/diagnosis/answer', express.json(), async (req, res) => {
    const { session_id, answer } = req.body;
    if (session_id) {
        mqttClient.publish('gramai/diagnosis/answer', JSON.stringify({ session_id, answer }));
    }
    res.json({ success: true });
});

app.post('/api/diagnosis/start', express.json(), async (req, res) => {
    const { session_id } = req.body;
    if (session_id) {
        try {
            await fetch(`${SESSION_SERVICE}/sessions/${session_id}/complete`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({})
            });
            res.json({ success: true });
        } catch (e) {
            res.status(500).json({ error: 'Failed to start diagnosis' });
        }
    } else {
        res.status(400).json({ error: 'session_id required' });
    }
});

// iPhone camera proxy
app.use('/iphone-cam', createProxyMiddleware({
    target: 'http://192.168.0.101:8080',
    changeOrigin: true,
    pathRewrite: { '^/iphone-cam': '' },
    ws: true,
}));

server.listen(PORT, '0.0.0.0', () => {
    console.log(`GramAI Gateway running on port ${PORT}`);
});

// ── CONTROLLER CHANNEL ──────────────────────────────────────────
// Separate room for controller ↔ kiosk communication
const controllerClients = new Set();
const kioskClients = new Set();

const controlWss = new WebSocketServer({ server, path: '/control' });

controlWss.on('connection', (ws, req) => {
  const role = new URL(req.url, 'http://localhost').searchParams.get('role') || 'kiosk';
  if (role === 'controller') {
    controllerClients.add(ws);
    console.log(`[CTRL] Controller connected. Total: ${controllerClients.size}`);
    ws.send(JSON.stringify({ type: 'connected', role: 'controller' }));
  } else {
    kioskClients.add(ws);
    console.log(`[CTRL] Kiosk connected. Total: ${kioskClients.size}`);
    ws.send(JSON.stringify({ type: 'connected', role: 'kiosk' }));
  }

  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data.toString());
      if (role === 'controller') {
        // Forward controller commands to all kiosk clients
        const payload = JSON.stringify(msg);
        for (const k of kioskClients) {
          if (k.readyState === 1) k.send(payload);
        }
        console.log(`[CTRL] Command: ${msg.type} ${msg.sensor || ''}`);
      }
    } catch (e) {}
  });

  ws.on('close', () => {
    controllerClients.delete(ws);
    kioskClients.delete(ws);
  });
  ws.on('error', () => {
    controllerClients.delete(ws);
    kioskClients.delete(ws);
  });
});

app.get('/api/controller/status', (req, res) => {
  res.json({
    controllers: controllerClients.size,
    kiosks: kioskClients.size,
  });
});
