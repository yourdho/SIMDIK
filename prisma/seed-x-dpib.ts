import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()
// @ts-ignore
const prismaClass = prisma.class || (prisma as any)['class']

async function main() {
    console.log('--- Seeding Kelas X DPIB Students ---')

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

    // Major DPIB (already exists)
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

    // Class X DPIB
    let xDpibClass = await prismaClass.findFirst({ where: { name: 'X DPIB' } })
    if (!xDpibClass) {
        xDpibClass = await prismaClass.create({
            data: {
                name: 'X DPIB',
                schoolLevelId: smk.id,
                majorId: majorDPIB.id,
            },
        })
    }

    // Rombel — reuse existing rombel for this class & semester (avoid duplicates)
    let rombel = await prisma.rombel.findFirst({
        where: { classId: xDpibClass.id, semesterId: semester.id },
    })
    if (!rombel) {
        rombel = await prisma.rombel.create({
            data: {
                name: 'X DPIB 1',
                classId: xDpibClass.id,
                semesterId: semester.id,
                majorId: majorDPIB.id,
            },
        })
    }

    console.log(`Rombel: ${rombel.name} (ID: ${rombel.id})`)

    // Student list for X DPIB (from presensi book image, pages 6–26 visible)
    // Note: pages 1–5 (first 5 students) were not visible in the provided image
    const students = [
        'ABDUL FATIR RAMADAN',
        'CITRA LESTARI',
        'Hilmansah Muhamad',
        'IBRAHIM MALIK AL-AYUBI',
        'KEVIN ERLAND PUTRA',
        'KEYSA NADIRA RAHMAWATI',
        'M NOVAL IBRAHIM',
        'MAHADI NAILUR RAJA',
        'MARWAH NURJANNAH',
        'MOHAMAD YUSUP',
        'MUGIANSAH',
        'MUHAMAD ROBANI',
        'MUHAMMAD AZKA AMRULLAH',
        'MUHAMMAD RIFKI ZULFIKAR',
        'Mumtaz Zahiro Haq',
        'Nanda Febrian',
        'RHAN MAULANA',
        'RIFANI NUR MAULIDA',
        'RISHAN FARIS MARFADI',
        'Sendi Ismail',
        'Silvia Rahayu',
    ]

    let seeded = 0
    let skipped = 0

    for (let i = 0; i < students.length; i++) {
        const name = students[i]
        // NIS format: 26XDPIB + 3-digit number
        const nis = `26XDPIB${String(i + 1).padStart(3, '0')}`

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
