
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
    const userId = "cmmdv3noo001m12mlrddqm3r5";
    const correctTeacherId = "cmmdthfhw002512gkr7pmaeqh"; // Ranran Rahayu, A.md.
    const wrongTeacherId = "cmmljoozm0001uqj8wsjd3ucx"; // Ranran Rahayu, Amd
    
    // 1. Unlink wrong teacher
    await prisma.teacher.update({
        where: { id: wrongTeacherId },
        data: { userId: null }
    });
    
    // 2. Link correct teacher
    await prisma.teacher.update({
        where: { id: correctTeacherId },
        data: { userId: userId }
    });
    
    // 3. Delete wrong teacher (clean up)
    await prisma.teacher.delete({
        where: { id: wrongTeacherId }
    });
    
    console.log('Fixed! Teacher 1 Linked, Teacher 2 Deleted.');
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect())
