import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const nisCounters: Record<string, number> = {};

const prisma = new PrismaClient()
// @ts-ignore
const prismaClass = prisma.class || (prisma as any)['class']

// SMP dataset from images provided
const smpData = [
    // Page 1
    { nis: '232407004', name: 'ADILA DETRI YULIANTI', className: 'VII A' },
    { nis: '232407004', name: 'AGNI MAHARANI', className: 'VII A' },
    { nis: '232407005', name: 'Ahmad Nawwaf Athallah', className: 'VII A' },
    { nis: '232407005', name: 'ANISA IMAS IKRIMMATUNISA', className: 'VII A' },
    { nis: '232407006', name: 'Arista Monata', className: 'VII A' },
    { nis: '232407006', name: 'Asca Alfarisky', className: 'VII A' },
    { nis: '232407007', name: 'Asri Maulida Hasanah', className: 'VII A' },
    { nis: '232407007', name: 'BURHANUDIN', className: 'VII A' },
    { nis: '232407008', name: 'DESI SULASTRI', className: 'VII A' },
    { nis: '232407008', name: 'FAUZAN', className: 'VII A' },
    { nis: '232407004', name: 'Hari Rulip', className: 'VII A' },
    { nis: '232407004', name: 'Herlia Nur Fitria', className: 'VII A' },
    { nis: '232407005', name: 'IDRIS IMADUDIN', className: 'VII A' },
    { nis: '232407005', name: 'INGGITS RIZKI RAHAYU', className: 'VII A' },
    { nis: '232407008', name: 'JESIKA', className: 'VII A' },
    { nis: '232407009', name: 'LATIV PADILAH', className: 'VII A' },
    { nis: '232407009', name: 'LUTVIRA YULAIKA', className: 'VII A' },
    { nis: '232407009', name: 'Moh Haikal Nuril Anwar', className: 'VII A' },
    { nis: '232407009', name: 'MUHAMAD SULHAN MAULANA', className: 'VII A' },
    { nis: '232407010', name: 'MUHAMMAD ILYAS ALFATIH', className: 'VII A' },

    { nis: '222307021', name: 'Ahmad Ramdan', className: 'VIII A' },
    { nis: '222307022', name: 'Ahmad Sobari', className: 'VIII A' },
    { nis: '222307023', name: 'Camelia Kania Putri', className: 'VIII A' },
    { nis: '222307024', name: 'Dian Rusdiana', className: 'VIII A' },
    { nis: '222307025', name: 'Dinda Putri', className: 'VIII A' },
    { nis: '222307026', name: 'Eka Zahra Wibawanti', className: 'VIII A' },
    { nis: '222307027', name: 'Fakih Muhammad Ramdan', className: 'VIII A' },
    { nis: '222307028', name: 'Firdo Firdaus', className: 'VIII A' },
    { nis: '222307029', name: 'Fitri Humairoh', className: 'VIII A' },
    { nis: '222307030', name: 'Linda Anggraeni', className: 'VIII A' },
    { nis: '222307033', name: 'Maulana Yusuf', className: 'VIII A' },
    { nis: '222307034', name: 'Moh. Ramdani', className: 'VIII A' },
    { nis: '222307035', name: 'Muhamad Alfiansyah', className: 'VIII A' },

    { nis: '222307036', name: 'Abdul Ghani Nurwahid', className: 'IX' },
    { nis: '222307037', name: 'Dalfa Siti Hanaya', className: 'IX' },
    { nis: '222307038', name: 'M. Nurulloh Adzhar', className: 'IX' },
    { nis: '222307039', name: 'Malik Abi', className: 'IX' },
    { nis: '222307039', name: 'Maulana Rasyid R', className: 'IX' },
    { nis: '222307039', name: 'Muhamad Aditiyana R', className: 'IX' },
    { nis: '222307039', name: 'Muhamad Arsi Alkahfi', className: 'IX' },
    { nis: '222307039', name: 'Muhamad Rafa H', className: 'IX' },
    { nis: '222307039', name: 'Randi Alvin', className: 'IX' },
    { nis: '222307039', name: 'Moch Teguh Aprians', className: 'IX' },

    // Page 2
    { nis: '232407007', name: 'M. Haikal Nuril Anwar', className: 'VII A' },
    { nis: '232407007', name: 'M. Sulhan Maulana', className: 'VII A' },
    { nis: '232407008', name: 'Muhammad Ilyas Alfatih', className: 'VII A' },
    { nis: '232407008', name: 'Muhammad Leo Garnis', className: 'VII A' },
    { nis: '232407009', name: 'Muhammad Rizal', className: 'VII A' },
    { nis: '232407009', name: 'Naya Meirina', className: 'VII A' },
    { nis: '232407010', name: 'Nenden Aminatul Aula', className: 'VII A' },
    { nis: '232407010', name: 'Raisya Kamila', className: 'VII A' },
    { nis: '232407011', name: 'Rasya Wulandari', className: 'VII A' },
    { nis: '232407011', name: 'Redza Saputra', className: 'VII A' },
    { nis: '222307011', name: 'Rendi', className: 'VII A' },
    { nis: '222307012', name: 'Ria Puspita', className: 'VII A' },
    { nis: '222307013', name: 'Ricca Nur Aisyah', className: 'VII A' },
    { nis: '222307014', name: 'Salman Aliansyah', className: 'VII A' },
    { nis: '222307015', name: 'Salsa Razhabiah', className: 'VII A' },
    { nis: '222307016', name: 'Saskia', className: 'VII A' },
    { nis: '222307017', name: 'Sidik Hardiansyah Rukmana', className: 'VII A' },
    { nis: '222307018', name: 'Siti Homsah Nurajizah', className: 'VII A' },
    { nis: '222307019', name: 'Syahban Muhammad Hadad', className: 'VII A' },
    { nis: '222307020', name: 'Yanti', className: 'VII A' },

    { nis: '222307020', name: 'Muhamad Raihan S', className: 'VIII' },
    { nis: '232407001', name: 'Muhammad Andika', className: 'VIII' },
    { nis: '232407003', name: 'Muhammad Naufal Zaeni', className: 'VIII' },
    { nis: '232407002', name: 'Muhammad Salim A.S', className: 'VIII' },
    { nis: '232407003', name: 'Nafsiah Nur\' Syafira', className: 'VIII' },
    { nis: '232407003', name: 'Naila Sapa Afrilianti', className: 'VIII' },
    { nis: '222307002', name: 'Nazwa Syifa', className: 'VIII' },
    { nis: '222307003', name: 'Neng Zahra Aulia', className: 'VIII' },
    { nis: '222307004', name: 'Noverliana Sinta', className: 'VIII' },
    { nis: '232407003', name: 'Sabila Ainun Nazla', className: 'VIII' },
    { nis: '232407002', name: 'M. Handika', className: 'VIII' },
    { nis: '232407003', name: 'Siti Zakiysh Fauziah', className: 'VIII' },
    { nis: '222307037', name: 'Thalita Cahyani', className: 'VIII' },
    { nis: '232407037', name: 'Hanum', className: 'VIII' },
    { nis: '222307037', name: 'Neng Shila', className: 'VIII' },

    { nis: '222307038', name: 'Rangga Ridho Pamungkas', className: 'IX' },
    { nis: '232407006', name: 'Refan Syah', className: 'IX' },
    { nis: '232407006', name: 'Yayan Sulaeman', className: 'IX' },
    { nis: '232407006', name: 'Rendi Abdul Rahman', className: 'IX' },
    { nis: '232407006', name: 'M. Ahsan', className: 'IX' },
    { nis: '232407006', name: 'Dinda Arsha Putra', className: 'IX' },
    { nis: '232407006', name: 'Febriani Maulida', className: 'IX' },
    { nis: '232407006', name: 'Hani', className: 'IX' },

    // Page 3
    { nis: '232407007', name: 'Adrian Pratama', className: 'VII' },
    { nis: '232407007', name: 'Aisah Pradita', className: 'VII' },
    { nis: '232407008', name: 'Alvin Oktavian Putra', className: 'VII' },
    { nis: '232407008', name: 'Alwi Nurpadil', className: 'VII' },
    { nis: '232407009', name: 'Anisa Ramadani', className: 'VII' },
    { nis: '232407009', name: 'Aprilia Anggraini', className: 'VII' },
    { nis: '232407010', name: 'Ashila Fitriani', className: 'VII' },
    { nis: '232407010', name: 'Catresia Raisa Nuari', className: 'VII' },
    { nis: '232407011', name: 'Dika Andika', className: 'VII' },
    { nis: '232407011', name: 'Gentar Rahma', className: 'VII' },
    { nis: '232407012', name: 'Hana Nurul Siti Padillah', className: 'VII' },
    { nis: '232407012', name: 'Husna Nur Aliya', className: 'VII' },
    { nis: '232407015', name: 'Ibnu Rizki Ramadan', className: 'VII' },
    { nis: '232407012', name: 'Josua M Assidik', className: 'VII' },
    { nis: '232407012', name: 'Kania Putri Sabila', className: 'VII' },
    { nis: '232407013', name: 'Lio Hamdani', className: 'VII' },
    { nis: '232407013', name: 'M. Alwi Firdaus', className: 'VII' },
    { nis: '232407014', name: 'M. Fauzi Maulana', className: 'VII' },
    { nis: '232407014', name: 'M. Futra Alpajar', className: 'VII' },

    { nis: '232407015', name: 'Agis Nursifa', className: 'VIII' },
    { nis: '232407015', name: 'Akbar Maulana Putra', className: 'VIII' },
    { nis: '232407016', name: 'Aldha Putri Ayuni', className: 'VIII' },
    { nis: '232407016', name: 'Alif Muhamad Saripudin', className: 'VIII' },
    { nis: '232407017', name: 'Alya Putri Azqia', className: 'VIII' },
    { nis: '232407017', name: 'Ardan Ardiansyah', className: 'VIII' },
    { nis: '232407018', name: 'Cipta Karunia Fadhilah', className: 'VIII' },
    { nis: '232407018', name: 'Danar Prasetya Wicaksana', className: 'VIII' },
    { nis: '232407019', name: 'Gita Ima Alliah', className: 'VIII' },
    { nis: '232407019', name: 'Hasna Nurul Qolbiyah', className: 'VIII' },
    { nis: '232407020', name: 'Ilma Hijrotul Isnaini', className: 'VIII' },
    { nis: '232407020', name: 'Mardiah Siti M', className: 'VIII' },

    { nis: '232407021', name: 'Iis Komala', className: 'IX' },
    { nis: '232407021', name: 'Mega Nurfadilah', className: 'IX' },
    { nis: '232407022', name: 'Neng Asifa Nurfadilah', className: 'IX' },
    { nis: '232407022', name: 'Priscilla Firda Putri As', className: 'IX' },
    { nis: '232407022', name: 'Puji Khoerunissa', className: 'IX' },
    { nis: '232407022', name: 'Putri Ayu S', className: 'IX' },
    { nis: '232407022', name: 'Salma Aulia Fitri', className: 'IX' },
    { nis: '232407022', name: 'Salsa Bila Putri', className: 'IX' },
    { nis: '232407022', name: 'Shela Nuraeni', className: 'IX' },
    { nis: '232407022', name: 'Silvia Adawiyah', className: 'IX' },

    // Page 4
    { nis: '232407014', name: 'M. Nizar Al-Kahfi', className: 'VII B' },
    { nis: '232407015', name: 'M. Rizal', className: 'VII B' },
    { nis: '232407009', name: 'M. Rizki Hidayat', className: 'VII B' },
    { nis: '232407010', name: 'Mustika Rahayu', className: 'VII B' },
    { nis: '232407010', name: 'Nazwa Azzahra Firdisya', className: 'VII B' },
    { nis: '232407011', name: 'Nuri Febrianti', className: 'VII B' },
    { nis: '232407011', name: 'Pasha Putra Triana', className: 'VII B' },
    { nis: '232407012', name: 'Raihan Padillah Syaputra', className: 'VII B' },
    { nis: '232407012', name: 'Raisya Salasabila', className: 'VII B' },
    { nis: '232407013', name: 'Revan Saparudin', className: 'VII B' },
    { nis: '232407013', name: 'M. Rido', className: 'VII B' },
    { nis: '232407014', name: 'Rifki Hanafiah', className: 'VII B' },
    { nis: '232407014', name: 'Rifki Almuharom', className: 'VII B' },
    { nis: '232407015', name: 'Salman Alfarij', className: 'VII B' },
    { nis: '232407017', name: 'Sandi Sopandi', className: 'VII B' },
    { nis: '232407018', name: 'Siti Aisyah', className: 'VII B' },
    { nis: '232407018', name: 'Ulva Nurul Afiyah', className: 'VII B' },
    { nis: '222307031', name: 'Yuliah Pardah Saidah', className: 'VII B' },
    { nis: '222307032', name: 'Zainal Iksan Abana', className: 'VII B' },
    { nis: '222307009', name: 'Bunga', className: 'VII B' },

    { nis: '222307009', name: 'M. Luthfil Hadi', className: 'VIII' },
    { nis: '232407001', name: 'Neng Alya Nurfarisa', className: 'VIII' },
    { nis: '232407002', name: 'Nugraha Rahmat Alwi', className: 'VIII' },
    { nis: '235437000', name: 'Regina Mulyani', className: 'VIII' },
    { nis: '238466998', name: 'Rian Sopandi', className: 'VIII' },
    { nis: '241496996', name: 'Riana Putri Anggraeni', className: 'VIII' },
    { nis: '244526994', name: 'Santika Selviana', className: 'VIII' },
    { nis: '247556992', name: 'Sintia Melani', className: 'VIII' },
    { nis: '250586990', name: 'Surya Maulana', className: 'VIII' },
    { nis: '253616988', name: 'Wanti Sri Mulyani', className: 'VIII' },
    { nis: '256646986', name: 'Yunus Maulana', className: 'VIII' },
    { nis: '259676984', name: 'Zulfa Nurul S', className: 'VIII' },
    { nis: '262706982', name: 'Syahban Muhammad Hadad', className: 'VIII' },

    { nis: '265736980', name: 'Sindi Zaskiya Anindita', className: 'IX' },
    { nis: '268766978', name: 'Siti Taqiyah Rofifah', className: 'IX' },
    { nis: '268766979', name: 'Yuni Apriliani Putri', className: 'IX' },
    { nis: '268766980', name: 'Yuni Yuliani', className: 'IX' },
    { nis: '268766981', name: 'M. Rauf', className: 'IX' },
    { nis: '268766982', name: 'Kaysiah', className: 'IX' },
    { nis: '268766983', name: 'Tarisa', className: 'IX' },
    { nis: '268766984', name: 'Zaskia', className: 'IX' },
]

async function cleanOldSmpStudents() {
    console.log('Cleaning old SMP students...')

    const smpLevel = await prisma.schoollevel.findUnique({ where: { name: 'SMP' } })
    if (!smpLevel) return

    const smpClasses = await prismaClass.findMany({ where: { schoolLevelId: smpLevel.id } })
    const classIds = smpClasses.map(c => c.id)

    const rombels = await prisma.rombel.findMany({ where: { classId: { in: classIds } } })
    const rombelIds = rombels.map(r => r.id)

    // Delete Students within SMP rombels
    const deletedStudents = await prisma.student.findMany({ where: { rombelId: { in: rombelIds } } })
    const userIds = deletedStudents.map(s => s.userId).filter(id => id)

    // Delete related records manually first if constraints exist
    for (const student of deletedStudents) {
        await prisma.bill.deleteMany({ where: { studentId: student.id } })
        await prisma.transaction.deleteMany({ where: { studentId: student.id } })
    }

    await prisma.student.deleteMany({ where: { rombelId: { in: rombelIds } } })

    if (userIds.length > 0) {
        await prisma.user.deleteMany({ where: { id: { in: userIds } } })
    }

    console.log(`Deleted ${deletedStudents.length} old SMP students.`)
}

async function main() {
    console.log('--- Seeding Kelas VII, VIII, IX Students (SMP) ---')
    await cleanOldSmpStudents()

    const hashedPassword = await hash('password123', 10)

    // Role SISWA
    const siswaRole = await prisma.role.upsert({
        where: { name: 'SISWA' },
        update: {},
        create: { name: 'SISWA', dashboardLayout: 'MOBILE_STUDENT' } as any,
    })

    // School Level SMP
    const smp = await prisma.schoollevel.upsert({
        where: { name: 'SMP' },
        update: {},
        create: { name: 'SMP', description: 'Sekolah Menengah Pertama' },
    })

    let academicYear = await prisma.academicyear.findFirst({ where: { isActive: true } })
    if (!academicYear) {
        academicYear = await prisma.academicyear.create({ data: { name: '2025/2026', isActive: true } })
    }

    let semester = await prisma.semester.findFirst({ where: { isActive: true } })
    if (!semester) {
        semester = await prisma.semester.create({ data: { name: 'Genap', academicYearId: academicYear.id, isActive: true } })
    }

    // Prepare classes & rombels
    const classMap = new Map()
    const rombelMap = new Map()

    const ensureRombel = async (classNameRaw: string) => {
        // Standardize class name
        let cName = classNameRaw.trim()
        // Determine base name without A/B/C for Class creation if needed, 
        // but looking at existing DB we created 'VII A', 'VII B', 'VIII A', 'VIII B', 'IX A' etc.
        // If image just says "VII", map it to "VII A" or create exactly as "VII"
        if (cName === 'VII') cName = 'VII A'
        if (cName === 'VIII') cName = 'VIII A'
        if (cName === 'IX') cName = 'IX A' // Ensure standard naming

        if (!classMap.has(cName)) {
            let cls = await prismaClass.findFirst({ where: { name: cName, schoolLevelId: smp.id } })
            if (!cls) {
                cls = await prismaClass.create({
                    data: { name: cName, schoolLevelId: smp.id }
                })
            }
            classMap.set(cName, cls)
        }

        const cls = classMap.get(cName)

        let rombelName = `Rombel ${cName} ${academicYear!.name}`
        if (!rombelMap.has(rombelName)) {
            let rombel = await prisma.rombel.findFirst({
                where: { classId: cls.id, semesterId: semester!.id }
            })
            if (!rombel) {
                rombel = await prisma.rombel.create({
                    data: { name: rombelName, classId: cls.id, semesterId: semester!.id }
                })
            }
            rombelMap.set(rombelName, rombel)
        }

        return rombelMap.get(rombelName)
    }

    // Sort array start from lowest class (VII A -> IX) and alphabetically
    const classOrder = ['VII A', 'VII B', 'VII', 'VIII A', 'VIII', 'IX A', 'IX'];
    smpData.sort((a, b) => {
        let orderA = classOrder.indexOf(a.className);
        if (orderA === -1) orderA = 99;
        let orderB = classOrder.indexOf(b.className);
        if (orderB === -1) orderB = 99;
        if (orderA !== orderB) return orderA - orderB;
        return a.name.localeCompare(b.name);
    });

    const getPrefix = (className: string) => {
        if (className.startsWith('VII')) return '2526007'; // Format SMK: Tahun + KodeSMP + Kelas
        if (className.startsWith('VIII')) return '2425008';
        if (className.startsWith('IX')) return '2324009';
        return '2526000';
    };

    let seeded = 0
    let skipped = 0

    for (let i = 0; i < smpData.length; i++) {
        const item = smpData[i]

        const prefix = getPrefix(item.className);

        if (!(prefix in nisCounters)) {
            nisCounters[prefix] = 0;
        }
        nisCounters[prefix]++;

        // Match the SMK sequence padding (starts from 201)
        const seq = String(nisCounters[prefix] + 200).padStart(3, '0');
        const nis = `${prefix}${seq}`;

        const rombel = await ensureRombel(item.className)

        // Find existing safely (though DB was cleared above)
        const existing = await prisma.student.findUnique({ where: { nis } })
        if (existing) {
            console.log(`⚠ Skipped (already exists): ${item.name} (NIS: ${nis})`)
            skipped++
            continue
        }

        const existingUser = await prisma.user.findUnique({ where: { username: nis } })
        const user = await prisma.user.upsert({
            where: { username: nis },
            update: { name: item.name, roleId: siswaRole.id },
            create: { username: nis, name: item.name, password: hashedPassword, roleId: siswaRole.id },
        })

        await prisma.student.upsert({
            where: { nis },
            update: { name: item.name, rombelId: rombel.id, academicYearId: academicYear.id, userId: user.id },
            create: { nis, name: item.name, rombelId: rombel.id, academicYearId: academicYear.id, userId: user.id },
        })

        console.log(`✓ Created SMP Student: ${item.name} (NIS: ${nis}, Rombel: ${rombel.name})`)
        seeded++
    }

    console.log(`\n--- Done! SMP Seeded: ${seeded}, Skipped: ${skipped} ---`)
}

main()
    .catch((e) => { console.error(e); process.exit(1) })
    .finally(async () => { await prisma.$disconnect() })
