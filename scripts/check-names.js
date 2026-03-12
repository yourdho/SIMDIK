
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkInconsistency() {
  const users = await prisma.user.findMany({
    where: {
      role: { name: 'GURU' }
    },
    include: {
      teacher: true,
      role: true
    }
  });

  console.log('--- Checking Guru Records ---');
  for (const user of users) {
    const teacherName = user.teacher?.name;
    const userName = user.name;
    
    if (teacherName !== userName) {
      console.log(`Inconsistency found for User [${user.username}]:`);
      console.log(`  User.name:    "${userName}"`);
      console.log(`  Teacher.name: "${teacherName}"`);
      console.log(`  Teacher ID:   ${user.teacher?.id}`);
      console.log('------------------------------');
    }
    
    if (!user.teacher) {
        console.log(`User [${user.username}] is a GURU but has NO teacher record!`);
    }
  }

  const allTeachers = await prisma.teacher.findMany({
    include: { user: true }
  });

  console.log('\n--- Checking All Teachers ---');
  for (const t of allTeachers) {
      if (!t.user) {
          console.log(`Teacher record [${t.id}] "${t.name}" has NO linked user!`);
      } else if (t.name !== t.user.name) {
          // Already logged above if they had a user, but this catches teachers without users or vice versa
          // Actually if t.user exists, it was caught by the first loop IF the user was a GURU.
      }
  }
}

checkInconsistency()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
