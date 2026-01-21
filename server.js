import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import * as googleTTS from 'google-tts-api';
// Note: 'node-fetch' is built-in for Node.js v18+, but if on older versions, might need import.
// We'll trust the environment or use global fetch if available.

// --- Config ---
const PORT = 5000;

// --- Setup ---
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.join(__dirname, 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const app = express();
app.use(cors());
app.use(express.json());
// Serve uploads publicly
app.use('/uploads', express.static(UPLOADS_DIR));

// --- Multer ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOADS_DIR),
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + '-' + file.originalname);
    }
});
const upload = multer({ storage });

// --- Helpers ---

// 1. Run Python
const runAnalysisScript = (videoPath) => {
    return new Promise((resolve, reject) => {
        // "python" or "python3" depending on env. User said "Python" is setup.
        const pythonProcess = spawn('python', ['analyze.py', videoPath]);

        let dataString = '';
        let errorString = '';

        pythonProcess.stdout.on('data', (data) => {
            dataString += data.toString();
        });

        pythonProcess.stderr.on('data', (data) => {
            errorString += data.toString();
        });

        pythonProcess.on('close', (code) => {
            if (code !== 0) {
                console.error("Python error:", errorString);
                return reject(new Error(`Python script exited with code ${code}`));
            }
            try {
                // Find the last line that looks like JSON
                const lines = dataString.trim().split('\n');
                const lastLine = lines[lines.length - 1];
                const jsonResult = JSON.parse(lastLine);
                resolve(jsonResult);
            } catch (e) {
                console.error("JSON Parse Error. Output was:", dataString);
                reject(new Error("Failed to parse Python output"));
            }
        });
    });
};

// 2. Feedback (Local Rule-based)
const getCoachingTip = (mistakes) => {
    if (!mistakes || mistakes.length === 0) {
        return "Your form matches the ideal technique. Outstanding work!";
    }
    return `Focus on fixing these issues: ${mistakes.join(", ")}. Keep practicing!`;
};

// 3. TTS (Google TTS)
const generateAudio = async (text) => {
    try {
        const url = googleTTS.getAudioUrl(text, {
            lang: 'en',
            slow: false,
            host: 'https://translate.google.com',
        });
        // This is just a URL to Google's server. 
        // For a local file, we would fetch it. 
        // User asked for "audio URL". We can return the Google URL directly OR save it?
        // "uses google-tts-api to convert... into an audio URL" -> This library returns a URL.
        // If we want to serve it ourselves to avoid CORS/expiration, we download it.
        // Let's download it to be safe and "ready-to-run".

        const resp = await fetch(url);
        const arrayBuffer = await resp.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const filename = `tts-${Date.now()}.mp3`;
        const filepath = path.join(UPLOADS_DIR, filename);
        fs.writeFileSync(filepath, buffer);

        return `/uploads/${filename}`;
    } catch (e) {
        console.error("TTS failed:", e);
        return null;
    }
};

// --- Routes ---
app.post('/api/analyze', upload.single('video'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: "No video uploaded" });

        console.log(`Processing ${req.file.filename}...`);

        // 1. Analyze
        const stats = await runAnalysisScript(req.file.path);
        console.log("Stats:", stats);

        // 2. Feedback
        const feedbackText = await getCoachingTip(stats.mistakes);
        console.log("Tip:", feedbackText);

        // 3. Audio
        const audioUrl = await generateAudio(feedbackText);

        // 4. Response
        res.json({
            stats: stats,
            feedback: feedbackText,
            audioUrl: audioUrl
        });

    } catch (error) {
        console.error("Pipeline error:", error);
        res.status(500).json({ error: error.message });
    }
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
