import "dotenv/config";
import makeWASocket, {
    DisconnectReason,
    useMultiFileAuthState,
    fetchLatestBaileysVersion,
    Browsers
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import pino from 'pino';
import express, { Request, Response } from 'express';
import cors from 'cors';
import QRCode from 'qrcode';
import fs from 'fs';
import path from 'path';
import { PrismaClient } from './src/generated/client';

const app = express();
app.use(cors());
app.use(express.json());

const prisma = new PrismaClient();
const PORT = process.env.PORT || 3202;
const SESSIONS_DIR = path.join(process.cwd(), 'wa_sessions');

// Store active socket connections and QR codes
const sessions = new Map();
const qrCodes = new Map();
const retryCounts = new Map<string, number>();

// Ensure sessions directory exists
if (!fs.existsSync(SESSIONS_DIR)) {
    fs.mkdirSync(SESSIONS_DIR, { recursive: true });
}

// Function to start a session for the school
const DEFAULT_SID = process.env.NEXT_PUBLIC_SCHOOL_ID || 'SYSTEM';

async function startSession(schoolId: string = DEFAULT_SID) {
    // If session already exists and is connected, don't recreate
    if (sessions.get(schoolId)) return;

    // Track retries
    const retries = retryCounts.get(schoolId) || 0;
    const newRetryCount = retries + 1;
    retryCounts.set(schoolId, newRetryCount);

    if (newRetryCount > 8) {
        console.warn(`[WA-SERVER] Too many retries for ${schoolId}. Cleaning session folder for fresh start.`);
        const sessionDir = path.join(SESSIONS_DIR, schoolId);
        if (fs.existsSync(sessionDir)) {
            try { fs.rmSync(sessionDir, { recursive: true, force: true }); } catch (err) { }
        }
        
        // Reset DB Status
        try {
            const school = await prisma.schoolprofile.findFirst();
            if (school) {
                await prisma.schoolprofile.update({
                    where: { id: school.id },
                    data: { waStatus: 'disconnected', waNumber: null }
                });
            }
        } catch (err) { }

        retryCounts.set(schoolId, 0);
        // Hard stop: wait 60 seconds before restarting to avoid hammering
        console.warn(`[WA-SERVER] Cooling down for 60s before restarting ${schoolId}...`);
        setTimeout(() => startSession(schoolId), 60000);
        return;
    }

    console.log(`[WA-SERVER] Starting session for school: ${schoolId} (Attempt ${newRetryCount})`);

    const sessionDir = path.join(SESSIONS_DIR, schoolId);
    const { state, saveCreds } = await useMultiFileAuthState(sessionDir);
    
    // Try to get WA version, fallback to safe known version on failure
    let version: any = [2, 3000, 1015901307];
    try {
        const versionData = await fetchLatestBaileysVersion();
        version = versionData.version;
    } catch (err) {
        console.warn(`[WA-SERVER] Could not fetch latest WA version, using fallback.`);
    }

    const sock = makeWASocket({
        version,
        auth: state,
        printQRInTerminal: false,
        logger: pino({ level: "silent" }) as any,
        browser: Browsers.macOS('Desktop'),
        connectTimeoutMs: 120000,
        defaultQueryTimeoutMs: 60000,
        keepAliveIntervalMs: 10000,
        syncFullHistory: false,
        generateHighQualityLinkPreview: true,
    });

    sessions.set(schoolId, sock);

    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
            // console.log(`[WA-SERVER] QR Received for ${schoolId}`);
            try {
                const qrDataURL = await QRCode.toDataURL(qr);
                qrCodes.set(schoolId, qrDataURL);
            } catch (err) {
                console.error('QR Generation Failed', err);
            }
        }

        if (connection === 'close') {
            const statusCode = (lastDisconnect?.error as Boom)?.output?.statusCode;
            console.log(`[WA-SERVER] Connection closed for ${schoolId}. Code: ${statusCode}, Reason: ${lastDisconnect?.error?.message}`);
            const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

            // Clear active socket mapping
            sessions.delete(schoolId);

            if (!shouldReconnect) {
                // console.log(`[WA-SERVER] Session invalid/logged out. Cleaning up data for ${schoolId}`);
                qrCodes.delete(schoolId);
                retryCounts.set(schoolId, 0);

                if (fs.existsSync(sessionDir)) {
                    try { fs.rmSync(sessionDir, { recursive: true, force: true }); } catch (e) { }
                }

                // Update DB to disconnected
                try {
                    const school = await prisma.schoolprofile.findFirst();
                    if (school) {
                        await prisma.schoolprofile.update({
                            where: { id: school.id },
                            data: { waStatus: 'disconnected', waNumber: null }
                        });
                    }
                } catch (err) { console.error("DB Update Error (disconnect):", err); }

            } else {
                // Exponential backoff: delay grows per retry attempt to prevent hammering
                const backoffMs = Math.min(5000 * newRetryCount, 30000);
                console.log(`[WA-SERVER] Reconnecting ${schoolId} in ${backoffMs / 1000}s (attempt ${newRetryCount})...`);
                setTimeout(() => {
                    if (!sessions.has(schoolId)) {
                        startSession(schoolId);
                    }
                }, backoffMs);
            }
        } else if (connection === 'open') {
            console.log(`[WA-SERVER] Connection SUCCESS! Opened for ${schoolId}`);
            qrCodes.delete(schoolId);
            retryCounts.set(schoolId, 0);

            // Update DB to connected
            try {
                const phone = sock.user?.id.split(':')[0];
                const school = await prisma.schoolprofile.findFirst();
                if (school) {
                    await prisma.schoolprofile.update({
                        where: { id: school.id },
                        data: { waStatus: 'connected', waNumber: phone }
                    });
                }
            } catch (err) { console.error("DB Update Error (connect):", err); }
        }
    });

    sock.ev.on('creds.update', saveCreds);

    // Listen for Incoming Messages
    sock.ev.on('messages.upsert', async (m) => {
        // console.log(`[WA-SERVER] Upsert event received: ${m.type}, count: ${m.messages.length}`);
        if (m.type !== 'notify') return;
        // console.log(`[WA-SERVER] Processing ${m.messages.length} notify messages...`);

        for (const msg of m.messages) {
            // console.log("[WA-SERVER] ARRIVED MESSAGE:", JSON.stringify(msg, null, 2));
            if (msg.key.fromMe) continue;
            const remoteJid = msg.key.remoteJid || '';
            if (remoteJid === 'status@broadcast' || remoteJid.includes('@g.us')) continue;

            // console.log(`[WA-SERVER] Received message from ${remoteJid}`);

            const content = msg.message?.conversation ||
                msg.message?.extendedTextMessage?.text ||
                msg.message?.imageMessage?.caption ||
                msg.message?.videoMessage?.caption ||
                null;

            if (!content) {
                // console.log(`[WA-SERVER] Message from ${remoteJid} has no supported text content.`);
                continue;
            }

            // Verbose logging for debugging LID issue
            // console.log("[WA-SERVER] RAW MESSAGE:", JSON.stringify(msg, null, 2));

            let from = remoteJid.split('@')[0];
            const altJids: string[] = [];
            const findJid = (obj: any) => {
                if (!obj || typeof obj !== 'object') return;
                for (const key in obj) {
                    try {
                        const val = obj[key];
                        if (typeof val === 'string' && val.includes('@s.whatsapp.net') && !val.includes('1997')) {
                            altJids.push(val);
                        } else if (typeof val === 'object') {
                            findJid(val);
                        }
                    } catch (e) { }
                }
            };
            findJid(msg);

            try {
                // Fix: Baileys sometimes uses LID (1997...) as primary ID. Look for real number in alternative fields.
                const altJid = (msg as any).recipientJidAlt ||
                    (msg as any).key?.recipientJidAlt ||
                    (msg as any).JidAlt ||
                    (msg as any).message?.extendedTextMessage?.contextInfo?.participant ||
                    altJids[0];

                if (from.startsWith('1997') && altJid && typeof altJid === 'string') {
                    from = altJid.split('@')[0];
                }
            } catch (err) {
                console.error("[WA-SERVER] Error extracting real phone number:", err);
            }

            // console.log(`[WA-SERVER] Incoming from ${from}: ${content}`);

            try {
                const to = sock.user?.id.split(':')[0] || 'Unknown';
                await prisma.wa_message.create({
                    data: {
                        direction: 'INCOMING',
                        from: from,
                        to: to,
                        content: content,
                        status: 'RECEIVED'
                    }
                });
            } catch (err) { console.error("History Log Error (IN):", err); }
        }
    });
}

// === API ENDPOINTS ===

// 1. Init Session / Get QR
app.get('/session/qr/:schoolId', async (req: Request, res: Response) => {
    const { schoolId } = req.params;
    const sid = schoolId === 'SYSTEM' ? DEFAULT_SID : (schoolId as string);
    const sock = sessions.get(sid);

    if (sock?.user) {
        return res.json({ success: false, error: 'Already Connected' });
    }

    if (!sock) {
        await startSession(sid as string);
        await new Promise(r => setTimeout(r, 2000));
    }

    const qr = qrCodes.get(sid);
    if (qr) {
        res.json({ success: true, qrCode: qr, status: 'scanning' });
    } else {
        res.json({ success: false, error: 'Initializing...' });
    }
});

// 2. Check Status
app.get('/session/status/:schoolId', async (req: Request, res: Response) => {
    const { schoolId } = req.params;
    const sid = schoolId === 'SYSTEM' ? DEFAULT_SID : (schoolId as string);
    if (sid === 'system-check') return res.json({ isRunning: true });

    const sock = sessions.get(sid);

    if (sock?.user) {
        res.json({
            status: 'connected',
            number: sock.user.id.split(':')[0]
        });
    } else {
        res.json({ status: 'disconnected' });
    }
});

// 3. Send Message
app.post('/message/send', async (req: Request, res: Response) => {
    const { schoolId, phone, message } = req.body;
    // console.log(`[WA-SERVER] Sending message to ${phone}`);

    const sid = (schoolId === 'SYSTEM' || !schoolId) ? DEFAULT_SID : schoolId;
    const sock = sessions.get(sid);
    if (!sock) {
        return res.status(400).json({ success: false, error: 'Session not active' });
    }

    try {
        const jid = phone + '@s.whatsapp.net';
        await sock.sendMessage(jid, { text: message });

        // Log to History
        try {
            const from = sock.user?.id.split(':')[0] || 'Unknown';
            await prisma.wa_message.create({
                data: {
                    direction: 'OUTGOING',
                    from: from,
                    to: phone,
                    content: message,
                    status: 'SENT'
                }
            });
        } catch (err) { console.error("History Log Error (OUT):", err); }

        res.json({ success: true });
    } catch (err: any) {
        console.error("Send Error:", err);
        res.status(500).json({ success: false, error: err.message });
    }
});

// 4. Logout
app.post('/session/logout/:schoolId', async (req: Request, res: Response) => {
    const { schoolId } = req.params;
    const sid = schoolId === 'SYSTEM' ? DEFAULT_SID : (schoolId as string);
    const sock = sessions.get(sid);

    try {
        if (sock) {
            await sock.logout();
            sessions.delete(sid);
            qrCodes.delete(sid);
        }

        const sessionDir = path.join(SESSIONS_DIR, sid);
        if (fs.existsSync(sessionDir)) {
            fs.rmSync(sessionDir, { recursive: true, force: true });
        }

        res.json({ success: true });
    } catch (e) {
        console.error("Logout Error:", e);
        res.json({ success: true, error: "Force disconnected" });
    }
});

app.listen(PORT, async () => {
    console.log(`WA Server running on port ${PORT}`);

    // Check DB Connection
    try {
        const msgCount = await prisma.wa_message.count();
        // console.log(`[DB-CHECK] Found ${msgCount} existing messages in wa_message table.`);
    } catch (err) {
        console.error("[DB-CHECK] Failed to connect to DB:", err);
    }

    // Auto-restore connected sessions
    try {
        const school = await prisma.schoolprofile.findFirst({
            where: { waStatus: 'connected' }
        });

        if (school) {
            startSession(DEFAULT_SID);
        }
    } catch (err) {
        console.error("[WA-SERVER] Startup restoration error:", err);
    }
});
