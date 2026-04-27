import { PrismaClient } from './src/generated/client';
const prisma = new PrismaClient();

async function main() {
  const roles = await prisma.role.findMany();
  console.log('Roles:', JSON.stringify(roles, null, 2));
}

main().finally(() => prisma.$disconnect());
