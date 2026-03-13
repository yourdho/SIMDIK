
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkData() {
  console.log('--- Checking Attendance ---');
  const attCount = await prisma.attendance.count();
  console.log('Total Attendance records:', attCount);
  const attStatuses = await prisma.attendance.groupBy({ by: ['status'], _count: true });
  console.log('Attendance statuses:', attStatuses);
  const latestAtt = await prisma.attendance.findFirst({ orderBy: { date: 'desc' } });
  console.log('Latest Attendance date:', latestAtt?.date);

  console.log('\n--- Checking Exam Participations ---');
  const examCount = await prisma.exam_participation.count();
  console.log('Total Exam Participation records:', examCount);
  const examStatuses = await prisma.exam_participation.groupBy({ by: ['status'], _count: true });
  console.log('Exam statuses:', examStatuses);
  const examScores = await prisma.exam_participation.count({ where: { score: { not: null } } });
  console.log('Exam participations with non-null scores:', examScores);
  const sampleExams = await prisma.exam_participation.findMany({ take: 5, select: { status: true, score: true } });
  console.log('Sample exam data:', sampleExams);

  console.log('\n--- Checking Teacher Lesson Attendance ---');
  const tAttCount = await prisma.teacher_lesson_attendance.count();
  console.log('Total Teacher Lesson Attendance records:', tAttCount);

  console.log('\n--- Checking Lesson Attendance (Student) ---');
  const lAttCount = await prisma.lessonattendance.count();
  console.log('Total Lesson Attendance records:', lAttCount);
}

checkData()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
