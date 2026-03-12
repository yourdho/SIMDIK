import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    console.log('--- Reset & Seed Teachers ---');

    console.log('Cleaning up existing teachers...');
    // 1. Remove references
    await prisma.rombel.updateMany({ data: { homeroomTeacherId: null } });
    await prisma.schedule.updateMany({ data: { teacherId: null } });
    
    // Exam sessions and packages require a teacher or have references.
    // If you have exams, delete them or handle references. We'll simply delete them to be safe.
    await prisma.student_answer.deleteMany({});
    await prisma.exam_participation.deleteMany({});
    await prisma.exam_session_rombel.deleteMany({});
    await prisma.exam_session.deleteMany({});
    await prisma.question.deleteMany({});
    await prisma.exam_package.deleteMany({});

    // Delete Teachers
    await prisma.teacher.deleteMany({});
    
    // Delete Users with role GURU
    const guruRole = await prisma.role.findFirst({ where: { name: 'GURU' } });
    if (guruRole) {
        await prisma.user.deleteMany({
            where: { roleId: guruRole.id }
        });
    }

    console.log('Seeding teachers...');
    const rawTeachers = [
        'Yang Yang Budiman, S.Pd', 'Hendra Firmansyah, S.Pd', 'H. Nunuk Komara, M.M.Pd', 'Cecep Herlan, S.Pd',
        'Taufik Dwi SR, S.Pd', 'Tanti Nurkomalasari, S.Pd', 'Yoga Yudistira, S.Pd', 'Asep Saepudin, S.Pd',
        'Trisna Anisya Amelia, SE', 'Deri Sundana, S.Pd', 'Dini Puspita, S.Pd', 'Dede Jenudin, S.Pd',
        'Neng Deny Lestary, S.Pd', 'Rd. Mustika, S.Pd', 'Neng Ajeng Tiardini, S.Pd', 'Yayu Sriwahyuni, S.P',
        'Anggi Kurniawan', 'M. Hudori, SP', 'Fahmi Alkalam', 'Kiki Kamaludin', 'Ranran Rahayu, A.md.',
        'Yola Yuliyanti, S.Pd', 'Laras Siti Maemunah, S.Pd', 'M. Arkan Assyidik, MT', 'Salsabila Kania Putri',
        'Dian Nurhamdani, S.Pd', 'Ibnu Kholdun', 'Risna Dwi Anggraeni, S.Pd.', 'Mega Aprilianti, ST.', 'Ine Purwanti'
    ];

    let rId = guruRole?.id;
    if (!rId) {
        const nr = await prisma.role.upsert({
            where: { name: 'GURU' },
            create: { name: 'GURU', dashboardLayout: 'MOBILE_GURU' },
            update: {}
        });
        rId = nr.id;
    }

    const hashedPassword = await hash('password123', 10);
    let seeded = 0;
    
    for (const teacherName of rawTeachers) {
        // Build username like guru1, etc. or a simplified version of their name
        const username = teacherName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 15);
        
        try {
            const user = await prisma.user.upsert({
                where: { username },
                update: { name: teacherName, roleId: rId },
                create: {
                    username,
                    name: teacherName,
                    password: hashedPassword,
                    roleId: rId,
                },
            });
    
            await prisma.teacher.create({
                data: {
                    name: teacherName,
                    userId: user.id,
                    nip: `198${Math.floor(Math.random()*10)}0${Math.floor(Math.random()*9)+1}${Math.floor(Math.random()*19)+10}${Math.floor(Math.random()*9000)+1000}`
                }
            });
            seeded++;
            console.log(`✓ Seeded Teacher: ${teacherName} (${username})`);
        } catch(e: any) {
            console.log(`Failed to seed ${teacherName}: `, e?.message || e);
        }
    }

    console.log(`Done! Seeded ${seeded} teachers.`);
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
