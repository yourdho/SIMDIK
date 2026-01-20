import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

const firstNames = [
    "Aditya", "Budi", "Cahyo", "Dewi", "Eko", "Fitri", "Guntur", "Hendra", "Indah", "Joko",
    "Kartika", "Laras", "Mulyono", "Nurul", "Oki", "Putra", "Rini", "Slamet", "Tuti", "Umar",
    "Vina", "Wawan", "Yanto", "Zainal", "Anisa", "Bambang", "Citra", "Dedi", "Eni", "Fajar",
    "Gita", "Haryanto", "Ika", "Junaedi", "Kusuma", "Lestari", "Maulana", "Novi", "Oscar", "Pratiwi",
    "Rahmat", "Sari", "Taufik", "Utami", "Vicky", "Wahyu", "Yulia", "Zaki", "Ahmad", "Siti"
]

const lastNames = [
    "Saputra", "Wijaya", "Kusuma", "Pratama", "Hidayat", "Santoso", "Setiawan", "Lestari", "Purnama", "Sari",
    "Mulyadi", "Gunawan", "Rahayu", "Susanto", "Wahyudi", "Ramadhan", "Fitriani", "Utomo", "Nugroho", "Suryani",
    "Firmansyah", "Mahendra", "Wulandari", "Agustina", "Permana", "Nasution", "Siregar", "Pane", "Ginting", "Tarigan",
    "Sembiring", "Pasaribu", "Simanjuntak", "Sitohang", "Lubis", "Hasibuan", "Harahap", "Sinaga", "Siahaan", "Manurung"
]

function getRandomName() {
    const first = firstNames[Math.floor(Math.random() * firstNames.length)]
    const last = lastNames[Math.floor(Math.random() * lastNames.length)]
    return `${first} ${last}`
}

async function main() {
    console.log('Start seeding...')

    // 1. Seed Roles
    const roles = ['ADMIN', 'STAFF', 'SISWA', 'OPERATOR']
    const roleMap: Record<string, string> = {}

    for (const roleName of roles) {
        const role = await prisma.role.upsert({
            where: { name: roleName },
            update: {},
            create: { name: roleName, description: `${roleName} role` }
        })
        roleMap[roleName] = role.id
    }
    console.log('Created Roles')

    // 2. Seed Admin & Staff Users
    const hashedPassword = await bcrypt.hash('password123', 10)

    // Default Admin
    await prisma.user.upsert({
        where: { username: 'admin' },
        update: { password: hashedPassword, roleId: roleMap['ADMIN'] },
        create: {
            username: 'admin',
            password: hashedPassword,
            name: 'Administrator',
            roleId: roleMap['ADMIN']
        }
    })

    const staffRoles = ['STAFF', 'OPERATOR', 'STAFF', 'OPERATOR', 'ADMIN', 'STAFF', 'OPERATOR', 'STAFF', 'OPERATOR']
    for (let i = 0; i < staffRoles.length; i++) {
        const roleName = staffRoles[i]
        const username = `${roleName.toLowerCase()}${i + 1}`
        await prisma.user.upsert({
            where: { username },
            update: { roleId: roleMap[roleName] },
            create: {
                username,
                password: hashedPassword,
                name: getRandomName(),
                roleId: roleMap[roleName]
            }
        })
    }
    console.log('Created Admin/Staff Users')

    // 3. Seed Academic Year & Semesters (I, II)
    const academicYear = await prisma.academicYear.upsert({
        where: { id: 'year2025' },
        update: { isActive: true },
        create: {
            id: 'year2025',
            name: "2025/2026",
            isActive: true
        }
    })

    const semester1 = await prisma.semester.create({
        data: {
            name: "I (Ganjil)",
            academicYearId: academicYear.id,
            isActive: true
        }
    })
    const semester2 = await prisma.semester.create({
        data: {
            name: "II (Genap)",
            academicYearId: academicYear.id,
            isActive: false
        }
    })
    console.log('Created Academic Year and Semesters (I, II)')

    // 4. Seed School Levels (Tingkatan: SMP, SMK)
    const levels = [
        { name: 'SMP', desc: 'Sekolah Menengah Pertama' },
        { name: 'SMK', desc: 'Sekolah Menengah Kejuruan' }
    ]
    const levelMap: Record<string, string> = {}
    for (const l of levels) {
        const level = await prisma.schoolLevel.upsert({
            where: { name: l.name },
            update: {},
            create: { name: l.name, description: l.desc }
        })
        levelMap[l.name] = level.id
    }
    console.log('Created School Levels (SMP, SMK)')

    // 5. Seed Classes (VII, VIII, IX, X, XI, XII)
    const classData = [
        { name: "VII", level: "SMP" }, { name: "VIII", level: "SMP" }, { name: "IX", level: "SMP" },
        { name: "X", level: "SMK" }, { name: "XI", level: "SMK" }, { name: "XII", level: "SMK" }
    ]
    const classMap: Record<string, string> = {}
    for (const c of classData) {
        const cls = await prisma.class.create({
            data: {
                name: c.name,
                schoolLevelId: levelMap[c.level]
            }
        })
        classMap[c.name] = cls.id
    }
    console.log('Created Classes (VII - XII)')

    // 6. Seed Rombel (Rombongan Belajar)
    // Creating Rombels for Semester 1 (2025-2026)
    const staffUsers = await prisma.user.findMany({
        where: { roleId: { in: [roleMap['STAFF'], roleMap['ADMIN'], roleMap['OPERATOR']] } }
    })

    const rombelIds: string[] = []
    let teacherIndex = 0
    for (const cName of Object.keys(classMap)) {
        // e.g. "Kelas VII Semester I 2025-2026"
        const rName = `Kelas ${cName} Semester I ${academicYear.name}`
        const teacher = staffUsers[teacherIndex % staffUsers.length]
        const rombel = await prisma.rombel.create({
            data: {
                name: rName,
                classId: classMap[cName],
                semesterId: semester1.id,
                homeroomTeacherId: teacher.id
            }
        })
        rombelIds.push(rombel.id)
        teacherIndex++
    }
    console.log('Created Rombels with Homeroom Teachers')

    // 7. Seed Students (500 students) linked to Users
    console.log('Seeding 500 Students and their Users...')
    const studentIds: string[] = []

    for (let i = 0; i < 500; i++) {
        const nis = (2025000 + i).toString()
        const name = getRandomName()
        const rombelId = rombelIds[Math.floor(Math.random() * rombelIds.length)]

        const user = await prisma.user.create({
            data: {
                username: nis,
                password: hashedPassword,
                name: name,
                roleId: roleMap['SISWA']
            }
        })

        const student = await prisma.student.create({
            data: {
                nis,
                name,
                rombelId,
                academicYearId: academicYear.id,
                userId: user.id
            }
        })
        studentIds.push(student.id)

        // Seed some Bills (SPP)
        await prisma.bill.create({
            data: {
                studentId: student.id,
                semesterId: semester1.id,
                title: `SPP Juli 2025`,
                amount: 300000,
                type: 'SPP',
                dueDate: new Date(2025, 6, 10),
                status: 'UNPAID'
            }
        })
        if (i % 100 === 0 && i > 0) console.log(`Seeded ${i} students...`)
    }
    console.log('Finished Seeding 500 Students and Users')

    // 8. Seed Transactions (10.000)
    console.log('Seeding 10.000 Transactions...')
    const batchSize = 1000
    for (let i = 0; i < 10000 / batchSize; i++) {
        const transactions = []
        for (let j = 0; j < batchSize; j++) {
            const studentId = studentIds[Math.floor(Math.random() * studentIds.length)]
            const isIncome = Math.random() > 0.3
            transactions.push({
                studentId: isIncome ? studentId : null,
                amount: isIncome ? (Math.floor(Math.random() * 5) + 1) * 100000 : (Math.floor(Math.random() * 50) + 1) * 20000,
                type: isIncome ? 'IN' : 'OUT',
                category: isIncome ? ['SPP', 'SERAGAM', 'LAINNYA'][Math.floor(Math.random() * 3)] : ['GAJI', 'OPERASIONAL', 'LISTRIK', 'MAINTENANCE'][Math.floor(Math.random() * 4)],
                description: isIncome ? 'Pembayaran Siswa' : 'Pengeluaran Sekolah',
                paymentMethod: ['CASH', 'TRANSFER', 'QRIS'][Math.floor(Math.random() * 3)],
                status: 'SUCCESS',
                date: new Date(2025, Math.floor(Math.random() * 6), Math.floor(Math.random() * 28) + 1)
            })
        }
        await prisma.transaction.createMany({ data: transactions })
        console.log(`Created ${(i + 1) * batchSize} transactions...`)
    }

    console.log('Seeding finished.')
}

main()
    .then(async () => {
        await prisma.$disconnect()
    })
    .catch(async (e) => {
        console.error(e)
        await prisma.$disconnect()
        process.exit(1)
    })
