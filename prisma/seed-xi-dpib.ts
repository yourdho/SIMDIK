import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()
// @ts-ignore
const prismaClass = prisma.class || (prisma as any)['class']

async function main() {
    console.log('--- Seeding Kelas XI DPIB Students ---')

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

    // Class XI DPIB
    let xiDpibClass = await prismaClass.findFirst({ where: { name: 'XI DPIB' } })
    if (!xiDpibClass) {
        xiDpibClass = await prismaClass.create({
            data: {
                name: 'XI DPIB',
                schoolLevelId: smk.id,
                majorId: majorDPIB.id,
            },
        })
    }

    // Rombel — reuse existing rombel for this class & semester (avoid duplicates)
    let rombel = await prisma.rombel.findFirst({
        where: { classId: xiDpibClass.id, semesterId: semester.id },
    })
    if (!rombel) {
        rombel = await prisma.rombel.create({
            data: {
                name: 'XI DPIB 1',
                classId: xiDpibClass.id,
                semesterId: semester.id,
                majorId: majorDPIB.id,
            },
        })
    }

    console.log(`Rombel: ${rombel.name} (ID: ${rombel.id})`)

    // Student list for XI DPIB (from presensi book image, pages 6–34 visible)
    // Note: pages 1–5 (first 5 students) were not visible in the provided image
    const students = [
        'AAS SETIADI',
        'AGUNG GUMELAR',
        'Aldira Pratiwi',
        'ALEK SUBAGJA',
        'DIMAS AGUSTIAN',
        'ERVINA',
        'FIKRI ALI ZAPAR SIDIK',
        'FITRI HANI AMELIA',
        'Isni Khusniati',
        'JESICA NOVIA HAMDANI',
        'LAUZIA FAJRIANI',
        'Lita Karisa Sofian',
        'MOCH FAUZAN ASSAGAF',
        'MOCH. ROMADON',
        'MUHAMMAD SATRIA SYAHAL MUHAMMAD',
        'MUHAMMAD YUSUP MAULANA',
        'OCTAFIAH ASTRI',
        'RAHMA AYU LUGINA',
        'Resti Mariska',
        'REZA APRIANSYAH M',
        'Ripki Renaldi',
        'RITA AULIA',
        'SALSA AZMY AOLIA',
        'SELVHI OKTHAVIANI',
        'SEVTI NUR APRILIANI',
        'SITI ASTUTI SABANIAH',
        'Siti Nur Aliya',
        'Talita Mustika',
        'ZULPA BUNGA LESTARI',
    ]

    let seeded = 0
    let skipped = 0

    for (let i = 0; i < students.length; i++) {
        const name = students[i]
        // NIS format: 25XIDPIB + 3-digit number (XI = entry 2025)
        const nis = `25XIDPIB${String(i + 1).padStart(3, '0')}`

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
