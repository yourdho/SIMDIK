import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
  const role = await prisma.role.findFirst({ where: { name: 'SISWA' } })
  if (!role) {
      await prisma.role.create({
          data: {
              name: 'SISWA',
              description: 'Hak akses untuk Siswa',
              dashboardLayout: 'SISWA'
          }
      })
      console.log('Role SISWA created')
  } else {
      console.log('Role SISWA exists')
  }
}
main()
