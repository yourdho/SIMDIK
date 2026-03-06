
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testDelete() {
    const sessionId = process.argv[2];
    if (!sessionId) {
        console.log("Please provide a sessionId");
        process.exit(1);
    }

    try {
        console.log(`Searching for session ${sessionId}...`);
        const session = await prisma.exam_session.findUnique({
            where: { id: sessionId },
            include: {
                _count: {
                    select: {
                        participations: true,
                        rombels: true
                    }
                }
            }
        });

        if (!session) {
            console.log("Session not found");
            return;
        }

        console.log("Deleting session details manually...");

        // 1. Delete student answers
        const participations = await prisma.exam_participation.findMany({
            where: { sessionId },
            select: { id: true }
        });
        const partIds = participations.map(p => p.id);
        if (partIds.length > 0) {
            console.log(`Deleting ${partIds.length} participations' answers...`);
            await prisma.student_answer.deleteMany({
                where: { participationId: { in: partIds } }
            });
        }

        // 2. Delete participations
        console.log("Deleting participations...");
        await prisma.exam_participation.deleteMany({
            where: { sessionId }
        });

        // 3. Delete rombels
        console.log("Deleting rombels...");
        await prisma.exam_session_rombel.deleteMany({
            where: { sessionId }
        });

        // 4. Delete session
        console.log("Deleting session...");
        await prisma.exam_session.delete({
            where: { id: sessionId }
        });

        console.log("SUCCESS");
    } catch (e) {
        console.error("ERROR:", e);
    } finally {
        await prisma.$disconnect();
    }
}

testDelete();
