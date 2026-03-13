
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkAttendanceData() {
  console.log('--- Checking Teacher Attendance ---');
  const tAttCount = await prisma.teacher_attendance.count();
  console.log('Total Teacher Attendance records:', tAttCount);
  const tAttStatuses = await prisma.teacher_attendance.groupBy({ by: ['status'], _count: true });
  console.log('Teacher Attendance statuses:', tAttStatuses);

  console.log('\n--- Checking Lesson Attendance (Student) AGAIN ---');
  const lAttCount = await prisma.lessonattendance.count();
  console.log('Total Lesson Attendance records:', lAttCount);
  const lAttStatuses = await prisma.lessonattendance.groupBy({ by: ['status'], _count: true });
  console.log('Lesson Attendance statuses:', lAttStatuses);
}

checkAttendanceData()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
