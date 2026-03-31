const { PrismaClient } = require('./src/generated/client')
const prisma = new PrismaClient()

async function check() {
  const teacher = await prisma.teacher.findFirst({
    where: { name: { contains: 'Andi' } }
  })
  console.log('Teacher Andi:', teacher)
  
  if (teacher) {
    const attendance = await prisma.teacher_attendance.findMany({
      where: { teacherId: teacher.id },
      orderBy: { date: 'desc' },
      take: 5
    })
    console.log('Attendance:', attendance)
  }
}

check()
