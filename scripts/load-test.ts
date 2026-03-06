import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function simulateCBTLoad(studentCount = 500, sessionDurationSeconds = 60) {
    console.log(`--- Starting CBT Load Simulation for ${studentCount} Students ---`)

    // 1. Get or Create a dummy session
    let session = await prisma.exam_session.findFirst()
    if (!session) {
        console.log("No exam session found. Please create one in the dashboard first.")
        return
    }

    console.log(`Simulating against Session: ${session.name} (ID: ${session.id})`)

    // 2. Fetch some student IDs
    const students = await prisma.student.findMany({
        take: studentCount,
        select: { id: true }
    })

    if (students.length < studentCount) {
        console.warn(`Only found ${students.length} students in DB. Simulating with available count.`)
    }

    const activeStudents = students.slice(0, studentCount)
    console.log(`Found ${activeStudents.length} target students.`)

    // 3. Simulate Concurrent Heartbeats & Submissions
    const start = Date.now()

    // Create Participations
    console.log("Step 1: Creating/Starting participations for all students...")
    await Promise.all(activeStudents.map(s =>
        prisma.exam_participation.upsert({
            where: { sessionId_studentId: { sessionId: session!.id, studentId: s.id } },
            create: { sessionId: session!.id, studentId: s.id, status: 'STARTED' },
            update: { lastActive: new Date() }
        })
    ))
    console.log("Done. All students 'Online'.")

    // Simulate heartbeats every 5 seconds (faster than real 30s to stress test)
    console.log("Step 2: Simulating background heartbeats (Focus Loss testing)...")
    const heartbeatInterval = setInterval(async () => {
        const batchSize = 100
        for (let i = 0; i < activeStudents.length; i += batchSize) {
            const batch = activeStudents.slice(i, i + batchSize)
            await Promise.all(batch.map(s =>
                prisma.exam_participation.update({
                    where: { sessionId_studentId: { sessionId: session!.id, studentId: s.id } },
                    data: {
                        lastActive: new Date(),
                        tabFocusCount: Math.random() > 0.9 ? { increment: 1 } : undefined
                    }
                })
            ))
        }
    }, 5000)

    // 4. Monitoring Query (Proctor View)
    console.log("Step 3: Simulating Proctor Monitoring refresh every 2 seconds...")
    const monitorInterval = setInterval(async () => {
        const mStart = Date.now()
        await prisma.exam_session.findUnique({
            where: { id: session!.id },
            select: {
                participations: {
                    select: { id: true, studentId: true, status: true, lastActive: true, tabFocusCount: true }
                }
            }
        })
        const mEnd = Date.now()
        process.stdout.write(`| Monitor Query took: ${mEnd - mStart}ms `)
    }, 2000)

    // Wait for simulation duration
    await new Promise(resolve => setTimeout(resolve, sessionDurationSeconds * 1000))

    clearInterval(heartbeatInterval)
    clearInterval(monitorInterval)

    // 5. Mass Submission Simulation
    console.log("\nStep 4: Simulating Mass Submission (Pressure point)...")
    const subStart = Date.now()
    await Promise.all(activeStudents.map(s =>
        prisma.exam_participation.update({
            where: { sessionId_studentId: { sessionId: session!.id, studentId: s.id } },
            data: { status: 'SUBMITTED', finishedAt: new Date() }
        })
    ))
    const subEnd = Date.now()

    console.log(`\n--- Simulation Complete ---`)
    console.log(`Total Time: ${sessionDurationSeconds}s`)
    console.log(`Mass Submission (500 users) took: ${subEnd - subStart}ms`)
    console.log(`Average Submission Time per user: ${(subEnd - subStart) / activeStudents.length}ms`)
    console.log(`Target VPS (2 vCPU / 8 GB RAM) Recommendation:`)
    if (subEnd - subStart < 5000) {
        console.log(">>> Status: OPTIMAL (Green). 2 vCPU should handle this load comfortably.");
    } else if (subEnd - subStart < 15000) {
        console.log(">>> Status: STRETCHED (Amber). 2 vCPU is under pressure. Response might lag.");
    } else {
        console.log(">>> Status: BOTTLENECK (Red). Upgrade to 4 vCPU is HIGHLY recommended.");
    }
}

simulateCBTLoad(500, 60)
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect())
