import { PrismaClient, Prisma } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

async function main() {
    const models = Prisma.dmmf.datamodel.models.map(m => m.name);
    const dump: Record<string, any[]> = {};
    for (const model of models) {
        try {
            const key = model.charAt(0).toLowerCase() + model.slice(1);
            // @ts-ignore
            const result = await (prisma[key] || prisma[model]).findMany();
            dump[model] = result;
            console.log(`Dumped ${result.length} records from ${model}`);
        } catch (e: any) {
            console.error(`Failed to dump ${model}: ${e.message}`);
        }
    }
    
    const tmpDir = path.join(process.cwd(), 'tmp');
    if (!fs.existsSync(tmpDir)) {
        fs.mkdirSync(tmpDir);
    }
    fs.writeFileSync(path.join(tmpDir, 'db_dump.json'), JSON.stringify(dump, null, 2));
    console.log('Successfully dumped DB to tmp/db_dump.json');
}

main().catch(console.error).finally(() => prisma.$disconnect());
