import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()
// @ts-ignore
const prismaClass = prisma.class || prisma['class']


// --- Data Helpers ---
const firstNames = [
    "Aditya", "Budi", "Cahyo", "Dewi", "Eko", "Fitri", "Guntur", "Hendra", "Indah", "Joko",
    "Kartika", "Laras", "Mulyono", "Nurul", "Oki", "Putra", "Rini", "Slamet", "Tuti", "Umar",
    "Vina", "Wawan", "Yanto", "Zainal", "Anisa", "Bambang", "Citra", "Dedi", "Eni", "Fajar",
    "Gita", "Haryanto", "Ika", "Junaedi", "Kusuma", "Lestari", "Maulana", "Novi", "Oscar", "Pratiwi",
    "Rahmat", "Sari", "Taufik", "Utami", "Vicky", "Wahyu", "Yulia", "Zaki", "Ahmad", "Siti",
    "Rizky", "Bayu", "Dimas", "Fauzan", "Gilang", "Hana", "Iman", "Jasmine", "Kevin", "Luna"
]

const lastNames = [
    "Saputra", "Wijaya", "Kusuma", "Pratama", "Hidayat", "Santoso", "Setiawan", "Lestari", "Purnama", "Sari",
    "Mulyadi", "Gunawan", "Rahayu", "Susanto", "Wahyudi", "Ramadhan", "Fitriani", "Utomo", "Nugroho", "Suryani",
    "Firmansyah", "Mahendra", "Wulandari", "Agustina", "Permana", "Nasution", "Siregar", "Pane", "Ginting", "Tarigan",
    "Sembiring", "Pasaribu", "Simanjuntak", "Sitohang", "Lubis", "Hasibuan", "Harahap", "Sinaga", "Siahaan", "Manurung",
    "Winata", "Adhitama", "Pradana", "Kurniawan", "Kurnia", "Salim", "Hartono", "Chandra", "Susanti", "Handayani"
]

function getRandomName() {
    const first = firstNames[Math.floor(Math.random() * firstNames.length)]
    const last = lastNames[Math.floor(Math.random() * lastNames.length)]
    return `${first} ${last}`
}

function getRandomInt(min: number, max: number) {
    return Math.floor(Math.random() * (max - min + 1)) + min
}

async function cleanDatabase() {
    console.log('Cleaning database...')
    const models = [
        'transaction', 'purchasedetail', 'purchasetransaction', 'saledetail', 'sale',
        'bill', 'attendance', 'lessonattendance', 'studenthistory', 'student',
        'schedule', 'rombel', 'class', 'semester', 'feedefinition', 'bosfund',
        'academicyear', 'schoollevel', 'major', 'product', 'supplier', 'teacher',
        'user', 'role', 'schoolprofile'
    ]

    for (const model of models) {
        try {
            // @ts-ignore
            const m = prisma[model] || (model === 'class' ? prismaClass : null)
            if (m) await m.deleteMany()
        } catch (e) {
            // console.log(`Skipping ${model} deletion...`)
        }
    }
    console.log('Database cleaned.')
}

async function main() {
    await cleanDatabase()
    console.log('Start seeding...')

    // 1. Setup School Profile
    await prisma.schoolprofile.create({
        data: {
            name: "SMK Nusa Bangsa",
            address: "Jl. Pendidikan No. 123, Jakarta Selatan",
            phone: "021-5556667",
            email: "admin@smknusabangsa.sch.id",
            website: "www.smknusabangsa.sch.id",
            logo: "/images/logo-placeholder.png"
        }
    })
    console.log('Created School Profile')

    // 2. Roles
    const roles = ['SUPER_ADMIN', 'ADMIN', 'STAFF', 'KETUA_YAYASAN', 'KEUANGAN', 'GURU', 'SISWA']
    const roleMap: Record<string, string> = {}

    for (const r of roles) {
        const role = await prisma.role.create({
            data: { name: r, description: `Role for ${r}` }
        })
        roleMap[r] = role.id
    }
    console.log('Created Roles')

    // 3. Users
    const hashedPassword = await bcrypt.hash('password123', 10)

    // Super Admin
    await prisma.user.create({
        data: {
            username: 'superadmin',
            password: hashedPassword,
            name: 'Super Administrator',
            roleId: roleMap['SUPER_ADMIN']
        }
    })

    // Admin
    await prisma.user.create({
        data: {
            username: 'admin',
            password: hashedPassword,
            name: 'Administrator',
            roleId: roleMap['ADMIN']
        }
    })

    // Staff
    await prisma.user.create({
        data: {
            username: 'staff',
            password: hashedPassword,
            name: 'Staf TU',
            roleId: roleMap['STAFF']
        }
    })

    // Ketua Yayasan
    await prisma.user.create({
        data: {
            username: 'yayasan',
            password: hashedPassword,
            name: 'Ketua Yayasan',
            roleId: roleMap['KETUA_YAYASAN']
        }
    })

    // Keuangan
    await prisma.user.create({
        data: {
            username: 'keuangan',
            password: hashedPassword,
            name: 'Bagian Keuangan',
            roleId: roleMap['KEUANGAN']
        }
    })

    // Teachers (GURU)
    const teacherNames = [
        "Dian Nurhamdani, S.Pd",
        "Cecep Herlan, S.Pd",
        "Tresna Anisya Amelia, SE",
        "M. Arkan Assidik, MT",
        "Neng Desy Lestary, S.Pd",
        "Tanti Nurkomalasari, S.Pd.",
        "Dini Puspita, S.Pd",
        "Yoga Yudistira, S.Pd",
        "Deri Sundara, S.Pd",
        "Yayu Sriwahyuni, S.P.",
        "Neng Ajeng Tiardini, S.Pd.",
        "Siti Laras Maemunah, S.Pd.",
        "Dede Jaenudin, S.Pd.I",
        "Fahmi Al-Kalam",
        "Ranran Rahayu, A.md.",
        "Risna Dwi Anggraeni, S.Pd.",
        "Mega Aprilianti, ST.",
        "Ine Purwanti",
        "Taufik Dwi SR, S.Pd.",
        "Yola Yuliyanti, S.Pd.",
        "Ibnu Kholdun"
    ]
    const teacherIds: string[] = []
    for (let i = 0; i < teacherNames.length; i++) {
        // Create User Account for Teacher
        const user = await prisma.user.create({
            data: {
                username: `guru${i + 1}`,
                password: hashedPassword,
                name: teacherNames[i],
                roleId: roleMap['GURU']
            }
        })

        // Create Teacher Data linked to User
        const teacher = await prisma.teacher.create({
            data: {
                name: teacherNames[i],
                userId: user.id,
                nip: `198${getRandomInt(0, 9)}0${getRandomInt(1, 9)}${getRandomInt(10, 28)}${getRandomInt(1000, 9999)}`
            }
        })
        teacherIds.push(teacher.id)
    }
    console.log('Created Users for all Roles')

    // 4. Master Data: SchoolLevels, Majors, AcademicYear
    const levelSMK = await prisma.schoollevel.create({ data: { name: "SMK", description: "Sekolah Menengah Kejuruan" } })
    const levelSMP = await prisma.schoollevel.create({ data: { name: "SMP", description: "Sekolah Menengah Pertama" } })

    const majorRPL = await prisma.major.create({ data: { name: "Rekayasa Perangkat Lunak", code: "RPL" } })
    const majorTKJ = await prisma.major.create({ data: { name: "Teknik Komputer Jaringan", code: "TKJ" } })
    const majorAKL = await prisma.major.create({ data: { name: "Akuntansi Keuangan Lembaga", code: "AKL" } })

    const academicYear = await prisma.academicyear.create({
        data: {
            name: "2025/2026",
            isActive: true
        }
    })

    const semester1 = await prisma.semester.create({
        data: { name: "Ganjil", academicYearId: academicYear.id, isActive: true }
    })
    const semester2 = await prisma.semester.create({
        data: { name: "Genap", academicYearId: academicYear.id, isActive: false }
    })

    console.log('Created School Levels, Majors, Academic Year')

    // 5. Classes & Rombels
    // SMK Classes (X, XI, XII with Majors)
    const smkClasses = ["X", "XI", "XII"]
    const majors = [majorRPL, majorTKJ, majorAKL]
    const rombelIds: string[] = []

    let teacherIdx = 0
    for (const clsName of smkClasses) {
        for (const maj of majors) {
            // Create Class Definition (e.g. "X RPL")
            const fullClassName = `${clsName} ${maj.code}`
            const cls = await prismaClass.create({
                data: {
                    name: fullClassName,
                    schoolLevelId: levelSMK.id,
                    majorId: maj.id
                }
            })

            // Create Rombel for current active semester
            // e.g. "X RPL 1"
            const rombelName = `${fullClassName} 1`
            const rombel = await prisma.rombel.create({
                data: {
                    name: rombelName,
                    classId: cls.id,
                    semesterId: semester1.id,
                    majorId: maj.id,
                    homeroomTeacherId: teacherIds[teacherIdx % teacherIds.length]
                }
            })
            rombelIds.push(rombel.id)
            teacherIdx++
        }
    }

    // SMP Classes (VII, VIII, IX - No Major)
    const smpClasses = ["VII", "VIII", "IX"]
    for (const clsName of smpClasses) {
        const cls = await prismaClass.create({
            data: {
                name: clsName,
                schoolLevelId: levelSMP.id
            }
        })

        // Create Rombel e.g "VII A"
        const rombel = await prisma.rombel.create({
            data: {
                name: `${clsName} A`,
                classId: cls.id,
                semesterId: semester1.id,
                homeroomTeacherId: teacherIds[teacherIdx % teacherIds.length]
            }
        })
        rombelIds.push(rombel.id)
        teacherIdx++
    }
    console.log('Created Classes and Rombels')

    // 6. Fee Definitions
    const feeSPP = await prisma.feedefinition.create({
        data: {
            name: "SPP Bulanan",
            amount: 250000,
            schoolLevelId: levelSMK.id,
            academicYearId: academicYear.id,
            type: "MONTHLY"
        }
    })
    const feeGedung = await prisma.feedefinition.create({
        data: {
            name: "Uang Gedung",
            amount: 1500000,
            schoolLevelId: levelSMK.id,
            academicYearId: academicYear.id,
            type: "ONE_TIME"
        }
    })
    console.log('Created Fee Definitions')

    // 7. Students & Bills
    console.log('Seeding Students (approx 100)...')
    const studentIds: string[] = []

    for (let i = 0; i < 100; i++) {
        const nis = (10000 + i).toString()
        const name = getRandomName()
        const randomRombelId = rombelIds[Math.floor(Math.random() * rombelIds.length)]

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
                userId: user.id,
                rombelId: randomRombelId,
                academicYearId: academicYear.id
            }
        })
        studentIds.push(student.id)

        // Generate Bills for this student
        // 1. SPP for 6 months (July - Dec)
        for (let m = 0; m < 6; m++) {
            const dueDate = new Date(2025, 6 + m, 10) // 10th of each month
            const isPaid = Math.random() > 0.5

            const bill = await prisma.bill.create({
                data: {
                    studentId: student.id,
                    semesterId: semester1.id,
                    title: `SPP Bulan ${dueDate.toLocaleString('default', { month: 'long' })}`,
                    amount: feeSPP.amount,
                    dueDate: dueDate,
                    type: "SPP",
                    status: isPaid ? "PAID" : "UNPAID",
                    paidAmount: isPaid ? feeSPP.amount : 0
                }
            })

            // If paid, create transaction
            if (isPaid) {
                await prisma.transaction.create({
                    data: {
                        amount: feeSPP.amount,
                        type: "IN",
                        category: "SPP",
                        description: `Pembayaran SPP ${name} - ${dueDate.toLocaleString('default', { month: 'long' })}`,
                        paymentMethod: "CASH",
                        status: "SUCCESS",
                        billId: bill.id,
                        studentId: student.id,
                        date: new Date(2025, 6 + m, Math.floor(Math.random() * 28) + 1)
                    }
                })
            }
        }
    }
    console.log('Students and Bills seeded')

    // 8. Stores (Suppliers, Products, Purchases, Sales)
    // Suppliers
    const supplier1 = await prisma.supplier.create({
        data: { name: "CV. Alat Tulis Jaya", contact: "08123456789", address: "Jl. Raya Bogor" }
    })
    const supplier2 = await prisma.supplier.create({
        data: { name: "PT. Seragam Sekolah", contact: "08198765432", address: "Tanah Abang Blok A" }
    })

    // Products
    const products = [
        { name: "Buku Tulis Sidu 58", category: "ATK", price: 5000, stock: 100 },
        { name: "Pulpen Standard", category: "ATK", price: 3000, stock: 200 },
        { name: "Pensil 2B", category: "ATK", price: 2500, stock: 150 },
        { name: "Seragam Putih Abu (L)", category: "Seragam", price: 120000, stock: 50 },
        { name: "Seragam Putih Abu (XL)", category: "Seragam", price: 125000, stock: 40 },
        { name: "Dasi Sekolah", category: "Atribut", price: 15000, stock: 100 },
        { name: "Topi Sekolah", category: "Atribut", price: 20000, stock: 100 },
    ]

    const productIds: string[] = []
    for (const p of products) {
        const prod = await prisma.product.create({ data: p })
        productIds.push(prod.id)

        // Create initial purchase (stock in)
        const qty = p.stock + 50 // Bought more than current stock initially
        const cost = p.price * 0.7 // 30% margin

        const purchase = await prisma.purchasetransaction.create({
            data: {
                supplierId: p.category === 'ATK' ? supplier1.id : supplier2.id,
                totalAmount: qty * cost,
                paidAmount: qty * cost,
                status: "PAID",
                date: new Date()
            }
        })

        await prisma.purchasedetail.create({
            data: {
                purchaseTransactionId: purchase.id,
                productId: prod.id,
                quantity: qty,
                costPrice: cost,
                subtotal: qty * cost
            }
        })

        // Link Expense Transaction
        await prisma.transaction.create({
            data: {
                amount: qty * cost,
                type: "OUT",
                category: "BELANJA_STOK",
                description: `Belanja stok ${p.name}`,
                paymentMethod: "TRANSFER",
                status: "SUCCESS",
                purchasetransaction: { connect: { id: purchase.id } }
            }
        })
    }
    console.log('Store seeded (Suppliers, Products, Purchases)')

    // Random Sales
    console.log('Seeding random sales...')
    for (let i = 0; i < 20; i++) {
        const randProductIdx = getRandomInt(0, productIds.length - 1)
        const prodId = productIds[randProductIdx]
        const prod = await prisma.product.findUnique({ where: { id: prodId } })

        if (!prod) continue

        const qty = getRandomInt(1, 3)
        const total = qty * prod.price

        const sale = await prisma.sale.create({
            data: {
                customerName: "Siswa Umum",
                totalAmount: total,
                paymentMethod: "CASH",
                date: new Date()
            }
        })

        await prisma.saledetail.create({
            data: {
                saleId: sale.id,
                productId: prodId,
                quantity: qty,
                price: prod.price,
                subtotal: total
            }
        })

        await prisma.transaction.create({
            data: {
                amount: total,
                type: "IN",
                category: "PENJUALAN_TOKO",
                description: `Penjualan toko #${sale.id.substring(0, 8)}`,
                paymentMethod: "CASH",
                status: "SUCCESS",
                saleId: sale.id
            }
        })

        // Update stock
        await prisma.product.update({
            where: { id: prodId },
            data: { stock: { decrement: qty } }
        })
    }

    // 9. BOS Funds
    await prisma.bosfund.create({
        data: {
            amount: 50000000,
            receivedDate: new Date(2025, 1, 15),
            stage: "Tahap 1",
            academicYearId: academicYear.id,
            description: "Dana BOS Tahap 1 2025"
        }
    })

    await prisma.transaction.create({
        data: {
            amount: 50000000,
            type: "IN",
            category: "DANA_BOS",
            description: "Penerimaan Dana BOS Tahap 1",
            paymentMethod: "TRANSFER",
            status: "SUCCESS",
            date: new Date(2025, 1, 15)
        }
    })

    // 10. Subjects & Schedules (Jadwal Pelajaran)
    console.log('Seeding Subjects and Schedules...')
    const subjectsList = [
        { name: "Matematika", code: "MTK" },
        { name: "Bahasa Indonesia", code: "BIND" },
        { name: "Bahasa Inggris", code: "BING" },
        { name: "Pemrograman Web", code: "WEB" },
        { name: "Basis Data", code: "DB" },
        { name: "PKN", code: "PKN" },
        { name: "Agama", code: "PAI" },
        { name: "PJOK", code: "PJOK" }
    ]

    const subjectIds: string[] = []
    for (const s of subjectsList) {
        const subject = await prisma.subject.upsert({
            where: { code: s.code },
            update: {},
            create: s
        })
        subjectIds.push(subject.id)
    }

    // Assign schedules to first few Rombels
    const rombels = await prisma.rombel.findMany({ take: 3 })
    const days = [1, 2, 3, 4, 5] // Mon-Fri
    const times = [
        { start: "07:00", end: "08:30" },
        { start: "08:30", end: "10:00" },
        { start: "10:15", end: "11:45" },
        { start: "12:30", end: "14:00" }
    ]

    for (const r of rombels) {
        for (const day of days) {
            // 4 Lessons per day
            for (let t = 0; t < times.length; t++) {
                const randomSubjectId = subjectIds[Math.floor(Math.random() * subjectIds.length)]
                await prisma.schedule.create({
                    data: {
                        rombelId: r.id,
                        subjectId: randomSubjectId,
                        dayOfWeek: day,
                        startTime: times[t].start,
                        endTime: times[t].end,
                        teacherId: teacherIds[Math.floor(Math.random() * teacherIds.length)]
                    }
                })
            }
        }
    }
    console.log('Subjects and Schedules seeded.')

    // 11. Dummy Attendance (Absensi Harian)
    console.log('Seeding Dummy Attendance...')
    const studentsToAttend = await prisma.student.findMany({ take: 20 })
    for (const student of studentsToAttend) {
        // Last 5 days
        for (let d = 0; d < 5; d++) {
            const date = new Date()
            date.setDate(date.getDate() - d)

            // Random present/late/absent
            const chance = Math.random()
            let status = "PRESENT"
            let checkIn = new Date(date)
            checkIn.setHours(6, 45 + Math.floor(Math.random() * 30), 0) // 06:45 - 07:15

            if (chance < 0.1) status = "ABSENT"
            else if (chance < 0.2) {
                status = "LATE"
                checkIn.setHours(7, 15 + Math.floor(Math.random() * 30), 0) // Late
            }

            if (status !== "ABSENT") {
                await prisma.attendance.upsert({
                    where: {
                        studentId_date: {
                            studentId: student.id,
                            date: date
                        }
                    },
                    update: {},
                    create: {
                        studentId: student.id,
                        date: date,
                        status: status,
                        checkIn: checkIn,
                        checkOut: new Date(date.setHours(14, 0, 0)),
                        locationLat: -6.200000,
                        locationLng: 106.816666
                    }
                })
            }
        }
    }
    console.log('Dummy Attendance seeded.')

    console.log('Seeding completed successfully!')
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
