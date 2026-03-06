
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function listSessions() {
    try {
        const sessions = await prisma.exam_session.findMany({
            take: 5,
            select: { id: true, name: true }
        });
        console.log("SESSIONS_LIST_START");
        sessions.forEach(s => console.log(`${s.id}|${s.name}`));
        console.log("SESSIONS_LIST_END");
    } catch (e) {
        console.error("ERROR listing sessions:", e);
    } finally {
        await prisma.$disconnect();
    }
}

listSessions();
