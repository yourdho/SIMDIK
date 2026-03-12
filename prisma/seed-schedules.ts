import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('Cleaning existing schedules...');
    await prisma.schedule.deleteMany();

    console.log('Fetching master data...');
    const [rombels, subjects, teachers] = await Promise.all([
        prisma.rombel.findMany(),
        prisma.subject.findMany(),
        prisma.teacher.findMany()
    ]);

    if (rombels.length === 0 || subjects.length === 0 || teachers.length === 0) {
        console.log(`Missing master data. Rombels: ${rombels.length}, Subjects: ${subjects.length}, Teachers: ${teachers.length}`);
        return;
    }

    const days = [1, 2, 3, 4, 5];
    const timeSlots = [
        { start: "07:30", end: "08:15" },
        { start: "08:15", end: "09:00" },
        { start: "09:00", end: "09:45" },
        { start: "10:00", end: "10:45" },
        { start: "10:45", end: "11:30" },
        { start: "11:30", end: "12:15" },
    ];

    const teacherAssignments = new Set<string>();
    const schedules = [];

    for (const rombel of rombels) {
        for (const day of days) {
            for (const slot of timeSlots) {
                const subject = subjects[Math.floor(Math.random() * subjects.length)];
                let teacher = null;
                const shuffledTeachers = [...teachers].sort(() => Math.random() - 0.5);

                for (const t of shuffledTeachers) {
                    const assignmentKey = `${t.id}-${day}-${slot.start}`;
                    if (!teacherAssignments.has(assignmentKey)) {
                        teacher = t;
                        teacherAssignments.add(assignmentKey);
                        break;
                    }
                }

                if (teacher) {
                    schedules.push({
                        rombelId: rombel.id,
                        subjectId: subject.id,
                        teacherId: teacher.id,
                        dayOfWeek: day,
                        startTime: slot.start,
                        endTime: slot.end
                    });
                }

                if (schedules.length >= 50) {
                    await prisma.schedule.createMany({ data: schedules });
                    schedules.length = 0;
                }
            }
        }
    }

    if (schedules.length > 0) {
        await prisma.schedule.createMany({ data: schedules });
    }

    console.log('Schedules seeded successfully!');
}

main()
    .catch((e) => {
        console.error('Seed Error:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
