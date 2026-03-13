
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkDates() {
  const latestExam = await prisma.exam_participation.findFirst({ orderBy: { createdAt: 'desc' } });
  console.log('Latest Exam Participation:', latestExam?.createdAt);
  
  const oldestExam = await prisma.exam_participation.findFirst({ orderBy: { createdAt: 'asc' } });
  console.log('Oldest Exam Participation:', oldestExam?.createdAt);

  const studentCount = await prisma.student.count();
  console.log('Total Students:', studentCount);

  const teacherCount = await prisma.teacher.count();
  console.log('Total Teachers:', teacherCount);
}

checkDates()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
