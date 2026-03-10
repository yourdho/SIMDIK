import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
  const students = await prisma.student.findMany()
  console.log(students)
  
  if (!students.length) {
      console.log("No students");
  }
}
main()
