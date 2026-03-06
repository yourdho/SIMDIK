import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()
// @ts-ignore
const prismaClass = prisma.class || (prisma as any)['class']

async function main() {
    console.log('--- Seeding Kelas XII MM Students ---')

    const hashedPassword = await hash('password123', 10)

    // Role SISWA
    const siswaRole = await prisma.role.upsert({
        where: { name: 'SISWA' },
        update: {},
        create: { name: 'SISWA', dashboardLayout: 'MOBILE_STUDENT' } as any,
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
        academicYear = await prisma.academicyear.create({ data: { name: '2025/2026', isActive: true } })
    }

    // Active Semester
    let semester = await prisma.semester.findFirst({ where: { isActive: true } })
    if (!semester) {
        semester = await prisma.semester.create({ data: { name: 'Genap', academicYearId: academicYear.id, isActive: true } })
    }

    // Class XII MM
    let xiiMmClass = await prismaClass.findFirst({ where: { name: 'XII MM' } })
    if (!xiiMmClass) {
        xiiMmClass = await prismaClass.create({
            data: { name: 'XII MM', schoolLevelId: smk.id, majorId: majorMM.id },
        })
    }

    // Rombel XII MM 1
    const rombelName = 'XII MM 1'
    // Reuse existing rombel for this class & semester (avoid duplicates)
    let rombel = await prisma.rombel.findFirst({ where: { classId: xiiMmClass.id, semesterId: semester.id } })
    if (!rombel) {
        rombel = await prisma.rombel.create({
            data: { name: 'XII MM 1', classId: xiiMmClass.id, semesterId: semester.id, majorId: majorMM.id },
        })
    }

    console.log(`Rombel: ${rombel.name} (ID: ${rombel.id})`)

    // Student list for XII MM (from presensi book image, pages 6–36 visible)
    // Note: pages 1–5 (first 5 students) were not visible in the provided image
    const students = [
        'Aditia Pratama Nugraha',
        'Alisa Putri',
        'CHA CHA ANDINI',
        'DAVYNA SEPTIA RAMDHAN',
        'Dio Arga Gumilang',
        'ENJANG KURNIA',
        'Fardan Fadira Hiqram',
        'FARHAN FAHREZI',
        'Frita Julia Rahmawati',
        'GISA NURFADILAH',
        'HELPA PRATIWI',
        'HILWAH BILQIS MUBAROK',
        'IRSAN ALFIANSYAH RHAMDAN',
        'ISMI SAEPUL ULLUM',
        'LARAS JULIANA',
        'Mentari Maulani',
        'MOHAMAD RIZKI RAMADHANI',
        'Nesti Rahayu',
        'NINDI APURI',
        'PIKRI',
        'RAKHEL JUNIA RAHMA',
        'RIFAL DIANSYAH',
        'RIFANI AULIA FAHIRA',
        'RIRIN SYAIRAHAYU',
        'Risna Pauziah',
        'Rosa Berliana',
        'SHABRINA SALWA NUR SAIDAH',
        'SITI ROMLAH',
        'SYAIFUL HIDAYAT',
        'TASYA SABILA',
        'VIA ANGELIA REVA',
    ]

    let seeded = 0
    let skipped = 0

    for (let i = 0; i < students.length; i++) {
        const name = students[i]
        // NIS format: 24XIIMM + 3-digit number (XII = entry 2024)
        const nis = `24XIIMM${String(i + 1).padStart(3, '0')}`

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
                data: { username: nis, name, password: hashedPassword, roleId: siswaRole.id },
            })
        }

        await prisma.student.create({
            data: { nis, name, rombelId: rombel.id, academicYearId: academicYear.id, userId: user.id },
        })

        console.log(`✓ Created: ${name} (NIS: ${nis})`)
        seeded++
    }

    console.log(`\n--- Done! Seeded: ${seeded}, Skipped: ${skipped} ---`)
}

main()
    .catch((e) => { console.error(e); process.exit(1) })
    .finally(async () => { await prisma.$disconnect() })
