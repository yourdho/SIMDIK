import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function run() {
  console.log('--- SD DATA CHECK ---');
  const levels = await prisma.schoollevel.findMany();
  console.log('Levels:', levels.map(l => l.name));
  
  const sdLevel = await prisma.schoollevel.findFirst({ where: { name: 'SD' } });
  if (sdLevel) {
    const classes = await prisma.class.findMany({ where: { schoolLevelId: sdLevel.id } });
    console.log('Classes (SD):', classes.map(c => c.name));
    
    const classIds = classes.map(c => c.id);
    const rombels = await prisma.rombel.findMany({ where: { classId: { in: classIds } } });
    console.log('Rombels (SD):', rombels.map(r => r.name));
    
    if (rombels.length > 0) {
      const schedules = await prisma.schedule.findMany({ 
        where: { rombelId: { in: rombels.map(r => r.id) } },
        include: { subject: true }
      });
      console.log('Schedules count:', schedules.length);
      if (schedules.length > 0) {
        console.log('Sample Schedule:', schedules[0].subject.name, schedules[0].startTime);
      }
    }
  }
}
run().finally(() => prisma.$disconnect());
