import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()
// @ts-ignore
const prismaClass = prisma.class || (prisma as any)['class']

async function main() {
    console.log('--- Seeding Kelas XII DPIB Students ---')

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

    // Major DPIB
    const majorDPIB = await prisma.major.upsert({
        where: { code: 'DPIB' },
        update: { name: 'Desain Pemodelan dan Informasi Bangunan' },
        create: {
            code: 'DPIB',
            name: 'Desain Pemodelan dan Informasi Bangunan',
            description: 'Fokus pada arsitektur dan struktur bangunan.',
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

    // Class XII DPIB
    let xiiDpibClass = await prismaClass.findFirst({ where: { name: 'XII DPIB' } })
    if (!xiiDpibClass) {
        xiiDpibClass = await prismaClass.create({
            data: { name: 'XII DPIB', schoolLevelId: smk.id, majorId: majorDPIB.id },
        })
    }

    // Rombel XII DPIB 1
    const rombelName = 'XII DPIB 1'
    // Reuse existing rombel for this class & semester (avoid duplicates)
    let rombel = await prisma.rombel.findFirst({ where: { classId: xiiDpibClass.id, semesterId: semester.id } })
    if (!rombel) {
        rombel = await prisma.rombel.create({
            data: { name: 'XII DPIB 1', classId: xiiDpibClass.id, semesterId: semester.id, majorId: majorDPIB.id },
        })
    }

    console.log(`Rombel: ${rombel.name} (ID: ${rombel.id})`)

    // Student list for XII DPIB (from presensi book image, pages 6–29 visible)
    // Note: pages 1–5 (first 5 students) were not visible in the provided image
    const students = [
        'ALAN PURWANTO',
        'DAPIN ALFATIH',
        'FARHAN MAULANA',
        'INDI RIZKIA PRATIWI',
        'M. RULI ARYAWIGUNA',
        'MOH RIZAL ALAMSYAH',
        'Mohamad Akbar',
        'MUHAMAD ALPARIZI',
        'MUHAMAD IKSAN',
        'MUHAMAD MUSLIM ADIYANTO',
        'NENG SALSA ALPI HASANAH',
        'NICO ADITIYA PRATAMA',
        'NUR ASIFA',
        'NUR FITRI ANJANI',
        'PARIZ M MUIS',
        'REHAN HARDIANSYAH',
        'RESTI DIYAKURI',
        'RESTI MAHARANI',
        'RIFAL MUHAMAD IKHSAN',
        'RINA RAHMADANI',
        'RIZKI SAPUTRA',
        'SABILA RAHMA BILQIS',
        'SRI MULYANI',
        'YOGA ARDIANSAH',
    ]

    let seeded = 0
    let skipped = 0

    for (let i = 0; i < students.length; i++) {
        const name = students[i]
        // NIS format: 24XIIDPIB + 3-digit number (XII = entry 2024)
        const nis = `24XIIDPIB${String(i + 1).padStart(3, '0')}`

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
