import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
  const students = await prisma.student.findMany({
    where: { savingsBalance: { gt: 0 } },
    select: { id: true, name: true, savingsBalance: true }
  })
  
  console.log(`Found ${students.length} students with savingsBalance > 0`);
  const total = students.reduce((acc, s) => acc + s.savingsBalance, 0);
  console.log(`Total savings balance: ${total}`);

  const depositTransactions = await prisma.transaction.aggregate({
    where: { category: "DEPOSIT", type: "IN", status: "SUCCESS" },
    _sum: { amount: true },
    _count: true
  });
  console.log(`Deposit Transactions in DB: Count = ${depositTransactions._count}, Sum = ${depositTransactions._sum.amount}`);

  // check if any general transactions exist with IN type matching something else
  const otherIn = await prisma.transaction.groupBy({
    by: ['category'],
    where: { type: "IN" },
    _sum: { amount: true },
    _count: true
  });
  console.log('Other IN transactions:', otherIn);
}

main().catch(console.error).finally(() => prisma.$disconnect())
