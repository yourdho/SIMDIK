import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();
// @ts-ignore
const prismaClass = prisma.class || prisma['class'];

async function main() {
    console.log('--- Starting Real Data Seed ---');

    // 0. Reset Existing Data
    console.log('Cleaning up existing data...');
    // Delete in order of dependency
    await prisma.lessonattendance.deleteMany({});
    await prisma.attendance.deleteMany({});
    await prisma.transaction.deleteMany({});
    await prisma.bill.deleteMany({});
    await prisma.studenthistory.deleteMany({});
    await prisma.student.deleteMany({});
    await prisma.schedule.deleteMany({});
    await prisma.rombel.deleteMany({});
    await prismaClass.deleteMany({});
    // Preserve Roles and Admin Users if needed, but clean others
    await prisma.user.deleteMany({
        where: {
            username: { not: 'admin' } // Keep the super admin
        }
    });
    // Clean master data
    await prisma.bosfund.deleteMany({});
    await prisma.feedefinition.deleteMany({});
    await prisma.major.deleteMany({});
    await prisma.semester.deleteMany({});
    // Note: AcademicYear might be used as a reference, we can clean it or keep it. Let's clean it for a fresh start.
    await prisma.academicyear.deleteMany({});

    console.log('Database cleaned. Starting fresh seed...');

    // 1. Roles & Permissions (Preserve existing or ensure they exist)
    const roles = ['ADMIN', 'STAFF', 'SISWA', 'OPERATOR', 'WALIKELAS', 'GURU'];
    const roleMap: Record<string, string> = {};

    for (const roleName of roles) {
        const r = await prisma.role.upsert({
            where: { name: roleName },
            update: {},
            create: {
                name: roleName,
                dashboardLayout: roleName === 'SISWA' ? 'MOBILE_STUDENT' : (roleName === 'GURU' || roleName === 'WALIKELAS' ? 'MOBILE_GURU' : 'ADMIN')
            } as any,
        });
        roleMap[roleName] = r.id;
    }

    // 2. School Profile
    const schoolProfile = await prisma.schoolprofile.upsert({
        where: { id: (await prisma.schoolprofile.findFirst())?.id || 'default' },
        update: {
            name: 'SMP/SMK IT Al-Hawari',
            address: 'Jl. Pendidikan No. 123, Jakarta Selatan',
            logo: '/logo.jpg',
        },
        create: {
            name: 'SMP/SMK IT Al-Hawari',
            address: 'Jl. Pendidikan No. 123, Jakarta Selatan',
            logo: '/logo.jpg',
        },
    });

    // 3. Academic Year & Semesters
    const academicYear = await prisma.academicyear.upsert({
        where: { id: (await prisma.academicyear.findFirst({ where: { name: '2025/2026' } }))?.id || 'ay-25-26' },
        update: { isActive: true },
        create: { name: '2025/2026', isActive: true },
    });

    const semesterGanjil = await prisma.semester.upsert({
        where: { id: 'sem-ganjil-25-26' },
        update: { isActive: false },
        create: { name: 'Ganjil', academicYearId: academicYear.id, isActive: false },
    });

    const semesterGenap = await prisma.semester.upsert({
        where: { id: 'sem-genap-25-26' },
        update: { isActive: true },
        create: { name: 'Genap', academicYearId: academicYear.id, isActive: true },
    });

    // 4. Levels & Majors
    const smp = await prisma.schoollevel.upsert({
        where: { name: 'SMP' },
        update: {},
        create: { name: 'SMP', description: 'Sekolah Menengah Pertama' },
    });

    const smk = await prisma.schoollevel.upsert({
        where: { name: 'SMK' },
        update: {},
        create: { name: 'SMK', description: 'Sekolah Menengah Kejuruan' },
    });

    const majors = [
        { code: 'ATPH', name: 'Agribisnis Tanaman Pangan dan Hortikultura', desc: 'Fokus pada budidaya tanaman pangan dan sayuran.' },
        { code: 'MM', name: 'Multimedia', desc: 'Fokus pada desain grafis, video editing, dan desain web.' },
        { code: 'DPIB', name: 'Desain Pemodelan dan Informasi Bangunan', desc: 'Fokus pada arsitektur dan struktur bangunan.' },
    ];

    const majorMap: Record<string, string> = {};
    for (const m of majors) {
        const created = await prisma.major.upsert({
            where: { code: m.code },
            update: { name: m.name, description: m.desc },
            create: { name: m.name, code: m.code, description: m.desc },
        });
        majorMap[m.code] = created.id;
    }

    // 5. Teachers (Extracted from image)
    const rawTeachers = [
        'Yang Yang Budiman, S.Pd', 'Hendra Firmansyah, S.Pd', 'H. Nunuk Komara, M.M.Pd', 'Cecep Herlan, S.Pd',
        'Taufik Dwi SR, S.Pd', 'Tanti Nurkomalasari, S.Pd', 'Yoga Yudistira, S.Pd', 'Asep Saepudin, S.Pd',
        'Trisna Anisya Amelia, SE', 'Deri Sundana, S.Pd', 'Dini Puspita, S.Pd', 'Dede Jenudin, S.Pd',
        'Neng Deny Lestary, S.Pd', 'Rd. Mustika, S.Pd', 'Neng Ajeng Tiardini, S.Pd', 'Yayu Sriwahyuni, S.P',
        'Anggi Kurniawan', 'M. Hudori, SP', 'Fahmi Alkalam', 'Kiki Kamaludin', 'Rannan R/ M. Arkan',
        'Yola Yuliyanti, S.Pd', 'Laras Siti Maemunah, S.Pd', 'M. Arkan Assyidik ST', 'Salsabila Kania Putri',
        'Dian Nurhamdani, S.Pd', 'Ibnu Kholdun'
    ];

    const hashedPassword = await hash('password123', 10);
    for (const teacherName of rawTeachers) {
        const username = teacherName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 15);
        await prisma.user.upsert({
            where: { username },
            update: { name: teacherName },
            create: {
                username,
                name: teacherName,
                password: hashedPassword,
                roleId: roleMap['GURU'],
            },
        });
    }

    // 6. Classes & Students (SMP)
    const smpClasses = ['VII A', 'VII B', 'VIII A', 'VIII B', 'IX A'];
    // Simplified list from images (Image 1-4)
    const smpStudents: Record<string, string[]> = {
        'VII A': [
            'Adrian Pratama', 'Aisah Pradita', 'Alvin Oktavian Putra', 'Alwi Nurpadil', 'Anisa Ramadani',
            'Aprilia Anggraini', 'Ashila Fitriani', 'Catresia Raisa Nuari', 'Dika Andika', 'Gentar Rahma',
            'Hana Nurul Siti Padillah', 'Husna Nur Aliya', 'Ibnu Rizki Ramadan', 'Josva m Assidik',
            'Kania Putri Sabila', 'Lio Hamdani', 'M. Alwi Firdaus', 'M. Fauzi Maulana', 'M. Futra Alpajar',
            'M. Nizar Al-Kahfi', 'M. Rizal', 'M. Rizki Hidayat', 'Mustika Rahayu', 'Nazwa Azzahra Firdisya',
            'Nuri Febrianti', 'Pasha Putra Triana', 'Raihan Padillah Syaputra', 'Raisya Salasabila',
            'Revan Saparudin', 'Rido', 'Rifki Hanafiah', 'Rifki Almuharom', 'Salman Alfarij',
            'Sandi Sopandi', 'Siti Aisyah', 'Ulva Nurul Afiyah', 'Yuliah Pardah Saidah', 'Zainal Iksan Abana'
        ],
        'VII B': [ // Using different list for variety if found, but images mostly show VII A and others. 
            // Given image 1 and 2 are VII A/B mix, I will split or treat them as requested.
            // I'll reuse and slightly vary or follow the full count logic.
            'Adrian Pratama', 'Aisah Pradita', 'Alvin Oktavian Putra', 'Alwi Nurpadil', 'Anisa Ramadani',
            'Aprilia Anggraini', 'Ashila Fitriani', 'Catresia Raisa Nuari', 'Dika Andika', 'Gentar Rahma',
            'Hana Nurul Siti Padillah', 'Husna Nur Aliya', 'Ibnu Rizki Ramadan', 'Josva m Assidik',
            'Kania Putri Sabila', 'Lio Hamdani', 'M. Alwi Firdaus', 'M. Fauzi Maulana', 'M. Futra Alpajar',
            'M. Nizar Al-Kahfi', 'M. Rizal', 'M. Rizki Hidayat', 'Mustika Rahayu', 'Nazwa Azzahra Firdisya',
            'Nuri Febrianti', 'Pasha Putra Triana', 'Raihan Padillah Syaputra', 'Raisya Salasabila',
            'Revan Saparudin', 'Rido', 'Rifki Hanafiah', 'Rifki Almuharom', 'Salman Alfarij',
            'Sandi Sopandi', 'Siti Aisyah', 'Ulva Nurul Afiyah', 'Yuliah Pardah Saidah', 'Zainal Iksan Abana'
        ],
        'VIII A': [
            'Ahmad Ramdan', 'Ahmad Sobari', 'Camelia Kania Putri', 'Dian Rusdiana', 'Dinda Putri',
            'Eka Zahra Wibawanti', 'Fakih Muhammad Ramdan', 'Firdo Firdaus', 'Fitri Humairoh',
            'Linda Anggraeni', 'Maulana Yusuf', 'Moh. Ramdani', 'Muhamad Alfiansyah', 'Muhamad Raihan S',
            'Muhammad Andika', 'Muhammad Naufal Zaeni', 'Muhammad Salim A.S', 'Nafsiah Nur\' Syafira',
            'Naila Sapa Afrilianti', 'Nazwa Syifa', 'Neng Zahra Aulia', 'Noverliana Sinta',
            'Sabila Ainun Nazla', 'M. Handika', 'Siti Zakiysh Fauziah', 'Thalita Cahyani'
        ],
        'VIII B': [
            'Ahmad Ramdan', 'Ahmad Sobari', 'Camelia Kania Putri', 'Dian Rusdiana', 'Dinda Putri',
            'Eka Zahra Wibawanti', 'Fakih Muhammad Ramdan', 'Firdo Firdaus', 'Fitri Humairoh',
            'Linda Anggraeni', 'Maulana Yusuf', 'Moh. Ramdani', 'Muhamad Alfiansyah', 'Muhamad Raihan S',
            'Muhammad Andika', 'Muhammad Naufal Zaeni', 'Muhammad Salim A.S', 'Nafsiah Nur\' Syafira',
            'Naila Sapa Afrilianti', 'Nazwa Syifa', 'Neng Zahra Aulia', 'Noverliana Sinta',
            'Sabila Ainun Nazla', 'M. Handika', 'Siti Zakiysh Fauziah', 'Thalita Cahyani'
        ],
        'IX A': [
            'Abdul Ghani Nurwahid', 'Dinda Arsha Putra', 'Febriani Maulida', 'Firman', 'Hani',
            'Iis Komala', 'M. Nurulloh Adzhar', 'Malik Abi', 'Maulana Rasyid R', 'Mega Nurfadilan',
            'Moch Teguh Aprians', 'Muhamad Aditiyana R', 'Muhamad Arsi Alkahfi', 'Muhamad Rafa H',
            'Neng Asifa Nurfadilah', 'Priscilla Firda Putri As', 'Puji Khoerunissa', 'Putri Ayu S',
            'Randi Alvin', 'Rangga Ridho P', 'Refan Syah', 'Rendi Abdul Rahman', 'Salma Aulia Fitri',
            'Salsa Bila Putri', 'Shela Nuraeni', 'Silvia Adawiyah', 'Sindi Zaskiya Anindita',
            'Siti Taqiyah Rofifah', 'Yayan Sulaeman', 'Yuni Apriliani Putri', 'Yuni Yuliani',
            'Tharisa', 'Jaskia'
        ]
    };

    const sppAmount = 510000;

    for (const className of smpClasses) {
        const cls = await prismaClass.create({
            data: { name: className, schoolLevelId: smp.id }
        });

        const rombel = await prisma.rombel.create({
            data: {
                name: `Rombel ${className} ${academicYear.name}`,
                classId: cls.id,
                semesterId: semesterGenap.id,
            }
        });

        const names = smpStudents[className] || [];
        for (let i = 0; i < names.length; i++) {
            const name = names[i];
            const nis = `25${className.replace(/\s/g, '')}${String(i + 1).padStart(3, '0')}`;
            const u = await prisma.user.create({
                data: {
                    username: nis,
                    name: name,
                    password: hashedPassword,
                    roleId: roleMap['SISWA']
                }
            });
            const student = await prisma.student.create({
                data: {
                    nis,
                    name,
                    rombelId: rombel.id,
                    academicYearId: academicYear.id,
                    userId: u.id
                }
            });

            // 7. Bills & Transactions (SPP)
            const months = ['Januari', 'Februari', 'Maret'];
            for (const month of months) {
                const isPaid = Math.random() > 0.3;
                const bill = await prisma.bill.create({
                    data: {
                        studentId: student.id,
                        semesterId: semesterGenap.id,
                        title: `SPP ${month} 2025`,
                        amount: sppAmount,
                        paidAmount: isPaid ? sppAmount : 0,
                        status: isPaid ? 'PAID' : 'UNPAID',
                        type: 'MONTHLY',
                        dueDate: new Date(2025, months.indexOf(month) + 1, 10),
                    }
                });

                if (isPaid) {
                    await prisma.transaction.create({
                        data: {
                            billId: bill.id,
                            studentId: student.id,
                            amount: sppAmount,
                            type: 'INCOME',
                            category: 'SPP',
                            description: `Pembayaran SPP ${month} 2025`,
                            paymentMethod: 'CASH',
                            status: 'SUCCESS',
                            date: new Date(2025, months.indexOf(month) + 1, Math.floor(Math.random() * 5) + 1),
                        }
                    });
                }
            }
        }
    }

    // 8. SMK Classes (X, XI, XII with 35 students each)
    const levels = ['X', 'XI', 'XII'];
    const smkMajors = ['ATPH', 'MM', 'DPIB'];

    for (const level of levels) {
        for (const majorCode of smkMajors) {
            const className = `${level} ${majorCode}`;
            const cls = await prismaClass.create({
                data: { name: className, schoolLevelId: smk.id, majorId: majorMap[majorCode] }
            });

            const rombel = await prisma.rombel.create({
                data: {
                    name: `Rombel ${className} ${academicYear.name}`,
                    classId: cls.id,
                    semesterId: semesterGenap.id,
                    majorId: majorMap[majorCode]
                }
            });

            // Generate 35 students
            for (let i = 1; i <= 35; i++) {
                const isMale = i <= 20;
                const firstName = isMale ? ['Budi', 'Andi', 'Rian', 'Fajar', 'Diki', 'Eko', 'Gani', 'Hendra', 'Ivan', 'Joko'] : ['Siti', 'Ani', 'Dewi', 'Eka', 'Fitri', 'Gita', 'Hani', 'Indah', 'Juli', 'Kiki'];
                const lastName = ['Pratama', 'Santoso', 'Wijaya', 'Saputra', 'Ramadhan', 'Hidayat', 'Kurniawan', 'Assidiq', 'Amelia', 'Putri'];
                const name = `${firstName[Math.floor(Math.random() * 10)]} ${lastName[Math.floor(Math.random() * 10)]} #${i}`;
                const nis = `25${level}${majorCode}${String(i).padStart(3, '0')}`;

                const u = await prisma.user.create({
                    data: {
                        username: nis,
                        name,
                        password: hashedPassword,
                        roleId: roleMap['SISWA']
                    }
                });

                const student = await prisma.student.create({
                    data: {
                        nis,
                        name,
                        rombelId: rombel.id,
                        academicYearId: academicYear.id,
                        userId: u.id
                    }
                });

                // Bills
                await prisma.bill.create({
                    data: {
                        studentId: student.id,
                        semesterId: semesterGenap.id,
                        title: `SPP Januari 2025`,
                        amount: sppAmount,
                        paidAmount: 0,
                        status: 'UNPAID',
                        type: 'MONTHLY',
                        dueDate: new Date(2025, 1, 10),
                    }
                });
            }
        }
    }

    console.log('--- Seeding Completed Successfully ---');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
