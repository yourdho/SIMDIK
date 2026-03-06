import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()
// @ts-ignore
const prismaClass = prisma.class || (prisma as any)['class']

async function main() {
    console.log('--- Seeding Kelas XI MM Students ---')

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

    // Major MM
    const majorMM = await prisma.major.upsert({
        where: { code: 'MM' },
        update: { name: 'Multimedia' },
        create: {
            code: 'MM',
            name: 'Multimedia',
            description: 'Fokus pada desain grafis, video editing, dan desain web.',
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

    // Class XI MM
    let xiMmClass = await prismaClass.findFirst({ where: { name: 'XI MM' } })
    if (!xiMmClass) {
        xiMmClass = await prismaClass.create({
            data: {
                name: 'XI MM',
                schoolLevelId: smk.id,
                majorId: majorMM.id,
            },
        })
    }

    // Rombel — reuse existing rombel for this class & semester (avoid duplicates)
    let rombel = await prisma.rombel.findFirst({
        where: { classId: xiMmClass.id, semesterId: semester.id },
    })
    if (!rombel) {
        rombel = await prisma.rombel.create({
            data: {
                name: 'XI MM 1',
                classId: xiMmClass.id,
                semesterId: semester.id,
                majorId: majorMM.id,
            },
        })
    }

    console.log(`Rombel: ${rombel.name} (ID: ${rombel.id})`)

    // Student list for XI MM (from presensi book image)
    const students = [
        'AMEL JULIA SARI',
        'AMEL YULIANTI',
        'ANDIKA MULIYANA',
        'Andri Sudrajat Wirya Dinata',
        'ANISA PUTRI',
        'AYU WISMA RAMADANI',
        'DANDI SLAMET',
        'DEWI SRI YUNI',
        'DIMAS ADRIANSYAH',
        'DINA SAYIDAH',
        'DINI ANDRIYANI',
        'DINI SOLIHAH',
        'FIRA NAILA AGNIA',
        'Giasa Jian Ismaya',
        'HILMAN M FAHREJI',
        'IHSAN',
        'JELITA SARI',
        'KHOFIFAH SITI MUSYAROFAH',
        'KYAN SEFTI RAMADANI',
        'LALAN SUHERLAN',
        'M AFGAN NUGRAHA',
        'MANZALIA',
        'MUHAMAD AZMI',
        'Muhammad Alby Firdaus S',
        'Muhammad Pahri Alparisi',
        'NAILA SAIDAH',
        'NASWA AULIA',
        'NELA AGNELIA',
        'NURUL APIPAH ANGGRAENI',
        'RESA KARTIWA KLANA PUTRA',
        'RIANI PUTRI',
        'SEINA KAILANI YULFA',
        'SILVI SAFITRI',
        'SITI NURUL FATIMATUL ZAHRA',
    ]

    let seeded = 0
    let skipped = 0

    for (let i = 0; i < students.length; i++) {
        const name = students[i]
        // NIS format: 25XIMM + 3-digit number (XI = entry year 2025)
        const nis = `25XIMM${String(i + 1).padStart(3, '0')}`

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
