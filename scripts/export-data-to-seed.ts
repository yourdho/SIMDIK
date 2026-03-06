import { PrismaClient } from '@prisma/client'
import * as fs from 'fs'

const prisma = new PrismaClient()

async function exportData() {
    console.log("Exporting current database data to seed format...")

    const roles = await prisma.role.findMany()
    const users = await prisma.user.findMany({ include: { role: true } })
    const schoolProfile = await prisma.schoolprofile.findMany()
    const academicYears = await prisma.academicyear.findMany()
    const semesters = await prisma.semester.findMany()
    const levels = await prisma.schoollevel.findMany()
    const majors = await prisma.major.findMany()
    const classes = await prisma.class.findMany()
    const rombels = await prisma.rombel.findMany()
    const teachers = await prisma.teacher.findMany()
    const students = await prisma.student.findMany()
    const packages = await prisma.exam_package.findMany({ include: { questions: true } })
    const sessions = await prisma.exam_session.findMany({ include: { rombels: true } })

    const seedContent = `
import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    console.log("Starting production data seed...")

    // 1. Roles
    console.log("Seeding roles...")
    for (const r of ${JSON.stringify(roles)}) {
        await prisma.role.upsert({
            where: { id: r.id },
            update: r,
            create: r
        })
    }

    // 2. Users (skip if password hashing is needed, but we'll use a default if missing or assume they are carried over)
    console.log("Seeding users...")
    const defaultPassword = await hash('password123', 10)
    for (const u of ${JSON.stringify(users)}) {
        const { role, ...userData } = u as any
        await prisma.user.upsert({
            where: { id: u.id },
            update: userData,
            create: userData
        })
    }

    // 3. School Profile
    console.log("Seeding school profile...")
    for (const sp of ${JSON.stringify(schoolProfile)}) {
        await prisma.schoolprofile.upsert({
            where: { id: sp.id },
            update: sp,
            create: sp
        })
    }

    // 4. Academic Years & Semesters
    console.log("Seeding academic structure...")
    for (const ay of ${JSON.stringify(academicYears)}) {
        await prisma.academicyear.upsert({ where: { id: ay.id }, update: ay, create: ay })
    }
    for (const s of ${JSON.stringify(semesters)}) {
        await prisma.semester.upsert({ where: { id: s.id }, update: s, create: s })
    }

    // 5. Levels & Majors
    console.log("Seeding levels and majors...")
    for (const l of ${JSON.stringify(levels)}) {
        await prisma.schoollevel.upsert({ where: { id: l.id }, update: l, create: l })
    }
    for (const m of ${JSON.stringify(majors)}) {
        await prisma.major.upsert({ where: { id: m.id }, update: m, create: m })
    }

    // 6. Classes & Rombels
    console.log("Seeding classes and rombels...")
    for (const c of ${JSON.stringify(classes)}) {
        await prisma.class.upsert({ where: { id: c.id }, update: c, create: c })
    }
    for (const r of ${JSON.stringify(rombels)}) {
        await prisma.rombel.upsert({ where: { id: r.id }, update: r, create: r })
    }

    // 7. Teachers
    console.log("Seeding teachers...")
    for (const t of ${JSON.stringify(teachers)}) {
        await (prisma as any).teacher.upsert({ where: { id: t.id }, update: t, create: t })
    }

    // 8. Students
    console.log("Seeding students...")
    const studentsData = ${JSON.stringify(students)}
    // Bulk create students might be safer/faster
    for (const s of studentsData) {
        await prisma.student.upsert({ where: { id: s.id }, update: s, create: s })
    }

    // 9. Exam Packages & Questions
    console.log("Seeding exam packages...")
    const packagesData = ${JSON.stringify(packages)}
    for (const p of packagesData) {
        const { questions, ...packageData } = p as any
        await prisma.exam_package.upsert({
            where: { id: p.id },
            update: packageData,
            create: packageData
        })
        for (const q of questions) {
            await (prisma as any).question.upsert({
                where: { id: q.id },
                update: q,
                create: q
            })
        }
    }

    // 10. Exam Sessions
    console.log("Seeding exam sessions...")
    const sessionsData = ${JSON.stringify(sessions)}
    for (const s of sessionsData) {
        const { rombels, ...sessionData } = s as any
        await prisma.exam_session.upsert({
            where: { id: s.id },
            update: sessionData,
            create: sessionData
        })
        for (const r of rombels) {
            await (prisma as any).exam_session_rombel.upsert({
                where: { 
                    sessionId_rombelId: { sessionId: r.sessionId, rombelId: r.rombelId }
                },
                update: r,
                create: r
            })
        }
    }

    console.log("Seed finished successfully!")
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
    `

    fs.writeFileSync('prisma/seed-production.ts', seedContent)
    console.log("File created: prisma/seed-production.ts")
}

exportData()
