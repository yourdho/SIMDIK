import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()
// @ts-ignore
const prismaClass = prisma.class || (prisma as any)['class']

async function main() {
    console.log('--- Seeding Kelas X ATPH Students ---')

    // 1. Get or create prerequisites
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

    // Academic Year 2025/2026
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

    // 2. Class X ATPH
    let xAtphClass = await prismaClass.findFirst({ where: { name: 'X ATPH' } })
    if (!xAtphClass) {
        xAtphClass = await prismaClass.create({
            data: {
                name: 'X ATPH',
                schoolLevelId: smk.id,
                majorId: majorATH.id,
            },
        })
    }

    // Rombel — reuse existing rombel for this class & semester (avoid duplicates)
    let rombel = await prisma.rombel.findFirst({
        where: { classId: xAtphClass.id, semesterId: semester.id },
    })
    if (!rombel) {
        rombel = await prisma.rombel.create({
            data: {
                name: 'X ATPH 1',
                classId: xAtphClass.id,
                semesterId: semester.id,
                majorId: majorATH.id,
            },
        })
    }

    console.log(`Rombel: ${rombel.name} (ID: ${rombel.id})`)

    // 4. Student list for X ATPH (from presensi book image)
    const students = [
        'ADILLA FITRAH RAMADHAN',
        'ARDAN RIFQI',
        'Arini Pitriani',
        'Filda Permatasari',
        'HUDAN ABDILAH',
        'ISMI YANTI',
        'Laila Maharani Kusmayanti',
        'MELANI SILVIYANA',
        'MELATI SAHALIMAR',
        'Muhammad Ahyar',
        'NABILA AGUSTIANI',
        'Nabila Maulida Putri Sugara',
        'NANDA SARI',
        'NAZWA AMDHIRA YANI',
        'Nazwa Alysia Dhaniati',
        'Nuri Nur Padilah',
        'Panesa Putri Dilia',
        'RAKA ADIANSYAH PRATAMA',
        'RANDI',
        'RIZKY ADITYA',
        'Ratna Askia',
        'RIYANTI VIONA',
        'SALSA ALAWIYAH',
        'SITI NAZWAL HAFIDZ',
        'SITI NURAJIJAH',
        'SITI ROHMAH',
        'Siti Dwi Yanti',
        'YANEU AL PITRI',
        'YULIYANI',
        'ZAHRA AMANDA PUTRI',
    ]

    let seeded = 0
    let skipped = 0

    for (let i = 0; i < students.length; i++) {
        const name = students[i]
        // NIS format: 26XATPH + 3-digit number (2026 = kelas X)
        const nis = `26XATPH${String(i + 1).padStart(3, '0')}`

        // Check if student with this NIS already exists
        const existing = await prisma.student.findUnique({ where: { nis } })
        if (existing) {
            console.log(`⚠ Skipped (already exists): ${name} (NIS: ${nis})`)
            skipped++
            continue
        }

        // Check if user with this username already exists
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
