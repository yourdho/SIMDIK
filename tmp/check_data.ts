import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
  const levels = await prisma.schoollevel.findMany()
  const majors = await prisma.major.findMany()
  const classes = await prisma.class.findMany()
  const ay = await prisma.academicyear.findMany()
  const semesters = await prisma.semester.findMany()
  const rombels = await prisma.rombel.findMany()
  const studentCount = await prisma.student.count()

  console.log('Levels:', JSON.stringify(levels, null, 2))
  console.log('Majors:', JSON.stringify(majors, null, 2))
  console.log('Classes:', JSON.stringify(classes, null, 2))
  console.log('AY:', JSON.stringify(ay, null, 2))
  console.log('Semesters:', JSON.stringify(semesters, null, 2))
  console.log('Rombels:', JSON.stringify(rombels, null, 2))
  console.log('Total Students:', studentCount)
}

main().catch(e => {
  console.error(e)
  process.exit(1)
}).finally(async () => {
  await prisma.$disconnect()
})
