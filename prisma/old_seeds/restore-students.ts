import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    console.log('--- Restoring Student Data and Rombels ---')

    const hashedPassword = await hash('password123', 10)

    // 1. Get Core Data
    const ay = await prisma.academicyear.findFirst({ where: { isActive: true } })
    const semester = await prisma.semester.findFirst({ where: { isActive: true, academicYearId: ay?.id } })
    const roleSiswa = await prisma.role.findFirst({ where: { name: 'SISWA' } })

    if (!ay || !semester || !roleSiswa) {
        console.error('Missing active AcademicYear, Semester, or SISWA role.')
        return
    }

    const smpLevel = await prisma.schoollevel.findFirst({ where: { name: 'SMP' } })
    const smkLevel = await prisma.schoollevel.findFirst({ where: { name: 'SMK' } })

    if (!smpLevel || !smkLevel) {
        console.error('Missing SMP or SMK levels.')
        return
    }

    // 2. Define Classes to Restore/Create
    const smpClassNames = ['VII A', 'VII B', 'VIII A', 'VIII B', 'IX A']
    const smkLevels = ['X', 'XI', 'XII']
    const smkMajors = await prisma.major.findMany({ where: { code: { in: ['ATPH', 'MM', 'DPIB'] } } })

    const classMap: Record<string, string> = {}
    const rombelMap: Record<string, string> = {}

    // Restore SMP Classes & Rombels
    for (const name of smpClassNames) {
        const cls = await prisma.class.upsert({
            where: { id: `cls-smp-${name.replace(/\s/g, '')}` }, // Stable ID for upsert
            update: { name, schoolLevelId: smpLevel.id },
            create: { id: `cls-smp-${name.replace(/\s/g, '')}`, name, schoolLevelId: smpLevel.id }
        })
        classMap[name] = cls.id

        const rName = `Rombel ${name} ${ay.name}`
        const rombel = await prisma.rombel.upsert({
            where: { id: `rombel-smp-${name.replace(/\s/g, '')}` },
            update: { name: rName, classId: cls.id, semesterId: semester.id },
            create: { id: `rombel-smp-${name.replace(/\s/g, '')}`, name: rName, classId: cls.id, semesterId: semester.id }
        })
        rombelMap[name] = rombel.id
    }

    // Restore SMK Classes & Rombels
    for (const lvl of smkLevels) {
        for (const maj of smkMajors) {
            const name = `${lvl} ${maj.code}`
            const cls = await prisma.class.upsert({
                where: { id: `cls-smk-${lvl}-${maj.code}` },
                update: { name, schoolLevelId: smkLevel.id, majorId: maj.id },
                create: { id: `cls-smk-${lvl}-${maj.code}`, name, schoolLevelId: smkLevel.id, majorId: maj.id }
            })
            classMap[name] = cls.id

            const rName = `Rombel ${name} ${ay.name}`
            const rombel = await prisma.rombel.upsert({
                where: { id: `rombel-smk-${lvl}-${maj.code}` },
                update: { name: rName, classId: cls.id, semesterId: semester.id, majorId: maj.id },
                create: { id: `rombel-smk-${lvl}-${maj.code}`, name: rName, classId: cls.id, semesterId: semester.id, majorId: maj.id }
            })
            rombelMap[name] = rombel.id
        }
    }

    // 3. Define Students (from seed-real-data.ts)
    const smpStudents: Record<string, string[]> = {
        'VII A': ['Adrian Pratama', 'Aisah Pradita', 'Alvin Oktavian Putra', 'Alwi Nurpadil', 'Anisa Ramadani', 'Aprilia Anggraini', 'Ashila Fitriani', 'Catresia Raisa Nuari', 'Dika Andika', 'Gentar Rahma', 'Hana Nurul Siti Padillah', 'Husna Nur Aliya', 'Ibnu Rizki Ramadan', 'Josva m Assidik', 'Kania Putri Sabila', 'Lio Hamdani', 'M. Alwi Firdaus', 'M. Fauzi Maulana', 'M. Futra Alpajar', 'M. Nizar Al-Kahfi', 'M. Rizal', 'M. Rizki Hidayat', 'Mustika Rahayu', 'Nazwa Azzahra Firdisya', 'Nuri Febrianti', 'Pasha Putra Triana', 'Raihan Padillah Syaputra', 'Raisya Salasabila', 'Revan Saparudin', 'Rido', 'Rifki Hanafiah', 'Rifki Almuharom', 'Salman Alfarij', 'Sandi Sopandi', 'Siti Aisyah', 'Ulva Nurul Afiyah', 'Yuliah Pardah Saidah', 'Zainal Iksan Abana'],
        'VIII A': ['Ahmad Ramdan', 'Ahmad Sobari', 'Camelia Kania Putri', 'Dian Rusdiana', 'Dinda Putri', 'Eka Zahra Wibawanti', 'Fakih Muhammad Ramdan', 'Firdo Firdaus', 'Fitri Humairoh', 'Linda Anggraeni', 'Maulana Yusuf', 'Moh. Ramdani', 'Muhamad Alfiansyah', 'Muhamad Raihan S', 'Muhammad Andika', 'Muhammad Naufal Zaeni', 'Muhammad Salim A.S', "Nafsiah Nur' Syafira", 'Naila Sapa Afrilianti', 'Nazwa Syifa', 'Neng Zahra Aulia', 'Noverliana Sinta', 'Sabila Ainun Nazla', 'M. Handika', 'Siti Zakiysh Fauziah', 'Thalita Cahyani'],
        'IX A': ['Abdul Ghani Nurwahid', 'Dinda Arsha Putra', 'Febriani Maulida', 'Firman', 'Hani', 'Iis Komala', 'M. Nurulloh Adzhar', 'Malik Abi', 'Maulana Rasyid R', 'Mega Nurfadilan', 'Moch Teguh Aprians', 'Muhamad Aditiyana R', 'Muhamad Arsi Alkahfi', 'Muhamad Rafa H', 'Neng Asifa Nurfadilah', 'Priscilla Firda Putri As', 'Puji Khoerunissa', 'Putri Ayu S', 'Randi Alvin', 'Rangga Ridho P', 'Refan Syah', 'Rendi Abdul Rahman', 'Salma Aulia Fitri', 'Salsa Bila Putri', 'Shela Nuraeni', 'Silvia Adawiyah', 'Sindi Zaskiya Anindita', 'Siti Taqiyah Rofifah', 'Yayan Sulaeman', 'Yuni Apriliani Putri', 'Yuni Yuliani', 'Tharisa', 'Jaskia']
    }

    // 4. Clean up existing 100 placeholder students if they exist (to avoid NIS conflicts)
    // Actually, better to just upsert them.
    console.log('Restoring Students...')

    // SMP Students
    for (const [clsName, names] of Object.entries(smpStudents)) {
        const rombelId = rombelMap[clsName]
        for (let i = 0; i < names.length; i++) {
            const name = names[i]
            const nis = `25${clsName.replace(/\s/g, '')}${String(i + 1).padStart(3, '0')}`

            await prisma.user.upsert({
                where: { username: nis },
                update: { name },
                create: { username: nis, name, password: hashedPassword, roleId: roleSiswa.id }
            })

            const user = await prisma.user.findUnique({ where: { username: nis } })

            await prisma.student.upsert({
                where: { nis },
                update: { name, rombelId, academicYearId: ay.id },
                create: { nis, name, rombelId, academicYearId: ay.id, userId: user!.id }
            })
        }
    }

    // SMK Students (35 per class as per original seed)
    for (const lvl of smkLevels) {
        for (const maj of smkMajors) {
            const clsName = `${lvl} ${maj.code}`
            const rombelId = rombelMap[clsName]
            for (let i = 1; i <= 35; i++) {
                const name = `Siswa ${maj.code} ${lvl} #${i}` // Placeholder names for SMK
                const nis = `25${lvl}${maj.code}${String(i).padStart(3, '0')}`

                await prisma.user.upsert({
                    where: { username: nis },
                    update: { name },
                    create: { username: nis, name, password: hashedPassword, roleId: roleSiswa.id }
                })

                const user = await prisma.user.findUnique({ where: { username: nis } })

                await prisma.student.upsert({
                    where: { nis },
                    update: { name, rombelId, academicYearId: ay.id },
                    create: { nis, name, rombelId, academicYearId: ay.id, userId: user!.id }
                })
            }
        }
    }

    console.log('--- Restoration Completed ---')
}

main().catch(e => {
    console.error(e)
    process.exit(1)
}).finally(async () => {
    await prisma.$disconnect()
})
