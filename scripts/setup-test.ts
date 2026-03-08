import { PrismaClient } from '@prisma/client'

const p = new PrismaClient()

async function main() {
    console.log("Setting up master data for load test...")

    // Check if master data exists, if not create basic ones
    let subj = await p.subject.findFirst()
    if (!subj) {
        subj = await p.subject.create({ data: { name: 'Mata Pelajaran Uji', code: 'TEST' } })
    }

    let sl = await p.schoollevel.findFirst()
    if (!sl) {
        sl = await p.schoollevel.create({ data: { name: 'SMK', description: 'SMK' } })
    }

    let ay = await p.academicyear.findFirst()
    if (!ay) {
        ay = await p.academicyear.create({ data: { name: '2023/2024', isActive: true } })
    }

    let sem = await p.semester.findFirst()
    if (!sem) {
        sem = await p.semester.create({ data: { name: 'Ganjil', isActive: true, academicYearId: ay.id } })
    }

    let roleGuru = await p.role.findFirst({ where: { name: 'GURU' } })
    if (!roleGuru) {
        roleGuru = await p.role.create({ data: { name: 'GURU' } })
    }

    let teacher = await p.teacher.findFirst()
    if (!teacher) {
        let user = await p.user.findFirst({ where: { role: { name: 'GURU' } } })
        if (!user) {
            user = await p.user.create({
                data: {
                    name: 'Guru Penguji',
                    username: 'guru_test',
                    password: '123',
                    roleId: roleGuru.id
                }
            })
        }
        teacher = await p.teacher.create({
            data: {
                userId: user.id,
                name: 'Guru Penguji',
                nip: '123456'
            }
        })
    }

    // Create Package
    const pkg = await p.exam_package.create({
        data: {
            title: 'Paket Soal Load Test',
            subjectId: subj.id,
            schoolLevelId: sl.id,
            grade: 'X',
            teacherId: teacher.id,
            questions: {
                create: [
                    { text: 'Apa itu 1+1?', type: 'PG', options: JSON.stringify(["1", "2", "3", "4"]), correctAnswer: '1', order: 1, weight: 1 },
                    { text: 'Jelaskan diri Anda.', type: 'ESSAY', correctAnswer: 'test', order: 2, weight: 1 }
                ]
            }
        }
    })

    // Create Session
    const sess = await p.exam_session.create({
        data: {
            name: 'Sesi Ujian Load Test (500 Siswa)',
            packageId: pkg.id,
            academicYearId: ay.id,
            semesterId: sem.id,
            startTime: new Date(),
            endTime: new Date(Date.now() + 3600 * 1000),
            duration: 60,
            status: 'RUNNING',
            proctor1Id: teacher.id
        }
    })

    console.log('--- SETUP SUCCESSFUL ---')
    console.log('Session ID:', sess.id)
    console.log('Package Title:', pkg.title)
}

main()
    .catch(e => { console.error(e); process.exit(1); })
    .finally(() => p.$disconnect())
