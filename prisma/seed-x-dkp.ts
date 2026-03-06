import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()
// @ts-ignore
const prismaClass = prisma.class || (prisma as any)['class']

async function main() {
    console.log('--- Seeding Kelas X DKP Students ---')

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

    // Major DKP (Desain Komunikasi dan Pemasaran / or Perikanan - use full name if known)
    const majorDKP = await prisma.major.upsert({
        where: { code: 'DKP' },
        update: { name: 'Desain Komunikasi dan Pemasaran' },
        create: {
            code: 'DKP',
            name: 'Desain Komunikasi dan Pemasaran',
            description: 'Fokus pada desain komunikasi visual dan pemasaran.',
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

    // Class X DKP
    let xDkpClass = await prismaClass.findFirst({ where: { name: 'X DKP' } })
    if (!xDkpClass) {
        xDkpClass = await prismaClass.create({
            data: {
                name: 'X DKP',
                schoolLevelId: smk.id,
                majorId: majorDKP.id,
            },
        })
    }

    // Rombel — reuse existing rombel for this class & semester (avoid duplicates)
    let rombel = await prisma.rombel.findFirst({
        where: { classId: xDkpClass.id, semesterId: semester.id },
    })
    if (!rombel) {
        rombel = await prisma.rombel.create({
            data: {
                name: 'X DKP 1',
                classId: xDkpClass.id,
                semesterId: semester.id,
                majorId: majorDKP.id,
            },
        })
    }

    console.log(`Rombel: ${rombel.name} (ID: ${rombel.id})`)

    // Student list for X DKP (from presensi book image)
    const students = [
        'AFGAN MAULANA RIZKI',
        'AINUN OKTAVIANI',
        'ANDIANSYAH SUHENDI',
        'Ardan Zaenur Mubarok',
        'AURA SARI',
        'Dea Rahmawati',
        'DIKI ANWAR YOBARA',
        'HILMAN',
        'Kahfi Esya Ramadhan',
        'LUKMANNUL HAKIM',
        'Maulida Nurasiah',
        'Muhamad Hasbi',
        'MUHAMMAD THABRANI SALAM',
        'RAIHAN RAMADAN',
        'Rama Hidayat',
        'RANGGA ARI NUGRAHA',
        'RAY AIRLANGGA',
        'Riki',
        'Riyan Muhamad Ramli',
        'ROFIF FARDIANTO',
        'SHINDRI ANDRIANI MUSTIKA SARI',
        'SINTIA BELA',
        'Yanwar Nur Zabar',
        'Zahran Maulana Yusuf',
    ]

    let seeded = 0
    let skipped = 0

    for (let i = 0; i < students.length; i++) {
        const name = students[i]
        // NIS format: 26XDKP + 3-digit number
        const nis = `26XDKP${String(i + 1).padStart(3, '0')}`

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
