import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
  const transactions = await prisma.transaction.findMany({
    take: 5
  });
  console.log("Samples:", JSON.stringify(transactions, null, 2));
  
  const allT = await prisma.transaction.groupBy({
    by: ['category', 'type', 'status'],
    _count: true,
    _sum: { amount: true }
  })
  console.log("All tx grouping:", allT);
}

main().catch(console.error).finally(() => prisma.$disconnect())
