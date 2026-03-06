import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()
// @ts-ignore
const prismaClass = prisma.class || (prisma as any)['class']

async function main() {
    console.log('--- Seeding Kelas XII ATPH Students ---')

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
        academicYear = await prisma.academicyear.create({ data: { name: '2025/2026', isActive: true } })
    }

    // Active Semester
    let semester = await prisma.semester.findFirst({ where: { isActive: true } })
    if (!semester) {
        semester = await prisma.semester.create({ data: { name: 'Genap', academicYearId: academicYear.id, isActive: true } })
    }

    // Class XII ATPH
    let xiiAtphClass = await prismaClass.findFirst({ where: { name: 'XII ATPH' } })
    if (!xiiAtphClass) {
        xiiAtphClass = await prismaClass.create({
            data: { name: 'XII ATPH', schoolLevelId: smk.id, majorId: majorATH.id },
        })
    }

    // Rombel XII ATPH 1
    const rombelName = 'XII ATPH 1'
    // Reuse existing rombel for this class & semester (avoid duplicates)
    let rombel = await prisma.rombel.findFirst({ where: { classId: xiiAtphClass.id, semesterId: semester.id } })
    if (!rombel) {
        rombel = await prisma.rombel.create({
            data: { name: 'XII ATPH 1', classId: xiiAtphClass.id, semesterId: semester.id, majorId: majorATH.id },
        })
    }

    console.log(`Rombel: ${rombel.name} (ID: ${rombel.id})`)

    // Student list for XII ATPH (from presensi book image, pages 6–34 visible)
    // Note: pages 1–5 (first 5 students) were not visible in the provided image
    const students = [
        'ALDA KARISMA NUGRAHA',
        'ARINI NURPAOJAH',
        'ARYA MAULANA',
        'Asep Wahyu Ramadan',
        'DIAN SITI AOLIA',
        'DINAR APRILITA',
        'EVA SEPTIANI',
        'Evi Nuraeni',
        'GIAR RANGGAS HIDAYAT',
        'GUNAWAN MUNAWAR SIDIK',
        'Hamjah Abdulrohim',
        'HERIN RIZKIANI SOLIHAH',
        'IKBAL ROJALI',
        'MUH IKSAL JULIANSYAH',
        'MUHAMAD RIJKI',
        'MUHAMMAD IRFAN MAULANA',
        'MUSTIKA LARASATI',
        'NAYA APRIOLA',
        'NAZRA RENATA',
        'NINDA AGUSTIN',
        'Nur Aini',
        'RAISYA NURUL AWALIYAH',
        'RANA',
        'RANI',
        'RISTA FADILAH',
        'Rudi Hendrawan',
        'SADIAH PILAH',
        'SHERINA PITRIANI',
        'SITI AIZA RAHMA',
    ]

    let seeded = 0
    let skipped = 0

    for (let i = 0; i < students.length; i++) {
        const name = students[i]
        // NIS format: 24XIIATPH + 3-digit number (XII = entry 2024)
        const nis = `24XIIATPH${String(i + 1).padStart(3, '0')}`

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
