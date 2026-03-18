import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
  // Check what OUT transactions look like
  const outTx = await prisma.transaction.findMany({
    where: { type: 'OUT' },
    select: { type: true, category: true, paymentMethod: true, status: true, amount: true, description: true },
    take: 10
  })
  console.log("OUT transactions:", JSON.stringify(outTx, null, 2))

  // Check WITHDRAWAL / DEPOSIT usage
  const grouped = await prisma.transaction.groupBy({
    by: ['type', 'category', 'paymentMethod', 'status'],
    _count: true,
    _sum: { amount: true }
  })
  console.log("All grouped:", JSON.stringify(grouped, null, 2))
}

main().catch(console.error).finally(() => prisma.$disconnect())
