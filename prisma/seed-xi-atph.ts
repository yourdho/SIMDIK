import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()
// @ts-ignore
const prismaClass = prisma.class || (prisma as any)['class']

async function main() {
    console.log('--- Seeding Kelas XI ATPH Students ---')

    const hashedPassword = await hash('password123', 10)

    // Role SISWA
    const siswaRole = await prisma.role.upsert({
        where: { name: 'SISWA' },
        update: {},
        create: {
            name: 'SISWA',
            dashboardLayout: 'MOBILE_STUDENT',
        } as any,
    })

    // School Level SMK
    const smk = await prisma.schoollevel.upsert({
        where: { name: 'SMK' },
        update: {},
        create: { name: 'SMK', description: 'Sekolah Menengah Kejuruan' },
    })

    // Major ATPH
    const majorATH = await prisma.major.upsert({
        where: { code: 'ATPH' },
        update: { name: 'Agribisnis Tanaman Pangan dan Hortikultura' },
        create: {
            code: 'ATPH',
            name: 'Agribisnis Tanaman Pangan dan Hortikultura',
            description: 'Fokus pada budidaya tanaman pangan dan sayuran.',
        },
    })

    // Academic Year (active)
    let academicYear = await prisma.academicyear.findFirst({ where: { isActive: true } })
    if (!academicYear) {
        academicYear = await prisma.academicyear.create({
            data: { name: '2025/2026', isActive: true },
        })
    }

    // Active Semester
    let semester = await prisma.semester.findFirst({ where: { isActive: true } })
    if (!semester) {
        semester = await prisma.semester.create({
            data: { name: 'Genap', academicYearId: academicYear.id, isActive: true },
        })
    }

    // Class XI ATPH
    let xiAtphClass = await prismaClass.findFirst({ where: { name: 'XI ATPH' } })
    if (!xiAtphClass) {
        xiAtphClass = await prismaClass.create({
            data: {
                name: 'XI ATPH',
                schoolLevelId: smk.id,
                majorId: majorATH.id,
            },
        })
    }

    // Rombel — reuse existing rombel for this class & semester (avoid duplicates)
    let rombel = await prisma.rombel.findFirst({
        where: { classId: xiAtphClass.id, semesterId: semester.id },
    })
    if (!rombel) {
        rombel = await prisma.rombel.create({
            data: {
                name: 'XI ATPH 1',
                classId: xiAtphClass.id,
                semesterId: semester.id,
                majorId: majorATH.id,
            },
        })
    }

    console.log(`Rombel: ${rombel.name} (ID: ${rombel.id})`)

    // Student list for XI ATPH (from presensi book image, pages 6–31 visible)
    // Note: pages 1–5 (first 5 students) were not visible in the provided image
    const students = [
        'AGUS RIANA',
        'AHMAD FACHRI',
        'AKMAL MARDIANSAH',
        'Antoni',
        'APIPAH',
        'ARYA SANJAYA PUTRA',
        'Dede Muh Ridwan',
        'DIANA NURUL PATIMAH',
        'DIRA ANGGRAINI',
        'DIWAN AMANA',
        'Erik Ahmad Nasrudin',
        'GALANG PRAMANA PUTRA',
        'GIRI MUHYI',
        'HENDI SUKMA SAPUTRA',
        'Intan Setiani',
        'KEIZHA AZ ZAHRA',
        'MUHAMAD DZAKY NURWAHID',
        'MUHAMAD FADIL SANJAYA',
        'MUHAMAD FAUZAN',
        'MUHAMAD RIDWAN',
        'MUHAMAD TAUPIK',
        'NURSIPA RAHMAWATI',
        'REVI PRAMUDITA',
        'RIPAL DIANSAH',
        'Riyan Ramadan',
        'SALWA RAHMAWATI',
        'YOGI ISKANDAR',
    ]

    let seeded = 0
    let skipped = 0

    for (let i = 0; i < students.length; i++) {
        const name = students[i]
        // NIS format: 25XIATPH + 3-digit number (2025 = XI entry year)
        const nis = `25XIATPH${String(i + 1).padStart(3, '0')}`

        const existing = await prisma.student.findUnique({ where: { nis } })
        if (existing) {
            console.log(`⚠ Skipped (already exists): ${name} (NIS: ${nis})`)
            skipped++
            continue
        }

        const existingUser = await prisma.user.findUnique({ where: { username: nis } })
        let user = existingUser
        if (!user) {
            user = await prisma.user.create({
                data: {
                    username: nis,
                    name: name,
                    password: hashedPassword,
                    roleId: siswaRole.id,
                },
            })
        }

        await prisma.student.create({
            data: {
                nis,
                name,
                rombelId: rombel.id,
                academicYearId: academicYear.id,
                userId: user.id,
            },
        })

        console.log(`✓ Created: ${name} (NIS: ${nis})`)
        seeded++
    }

    console.log(`\n--- Done! Seeded: ${seeded}, Skipped: ${skipped} ---`)
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
