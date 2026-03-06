import { execSync } from 'child_process'

const seeds = [
    'prisma/seed-x-atph.ts',
    'prisma/seed-x-dkp.ts',
    'prisma/seed-x-dpib.ts',
    'prisma/seed-xi-atph.ts',
    'prisma/seed-xi-mm.ts',
    'prisma/seed-xi-dpib.ts',
    'prisma/seed-xii-atph.ts',
    'prisma/seed-xii-dpib.ts',
    'prisma/seed-xii-mm.ts',
]

for (const seed of seeds) {
    console.log(`\n========================================`)
    console.log(`Running: ${seed}`)
    console.log(`========================================`)
    try {
        execSync(`npx tsx ${seed}`, { stdio: 'inherit' })
    } catch (e) {
        console.error(`Failed: ${seed}`, e)
    }
}

console.log('\n✅ All seeds completed!')
