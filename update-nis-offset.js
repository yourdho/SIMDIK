const fs = require('fs');
const path = require('path');

const prismaDir = path.join(__dirname, 'prisma');

function processFile(filename) {
    const filepath = path.join(prismaDir, filename);
    let content = fs.readFileSync(filepath, 'utf8');

    let prefix = '';
    if (filename.includes('seed-x-')) prefix = '2526010';
    else if (filename.includes('seed-xi-')) prefix = '2425011';
    else if (filename.includes('seed-xii-')) prefix = '2324012';

    if (prefix) {
        let offset = 0;
        if (filename.includes('-atph')) offset = 0;
        else if (filename.includes('-dpib')) offset = 100;
        else if (filename.includes('-mm') || filename.includes('-dkp')) offset = 200;

        // Using simple string split & join to avoid regex parsing issues
        const splitStr = '        const nis = ';
        if (content.includes(splitStr)) {
            let lines = content.split('\n');
            for(let i=0; i<lines.length; i++) {
                if (lines[i].includes('const nis = `2')) {
                    lines[i] = `        const nis = \`${prefix}\${String(i + 1 + ${offset}).padStart(3, '0')}\``;
                }
            }
            content = lines.join('\n');
        }

        fs.writeFileSync(filepath, content, 'utf8');
        console.log(`Updated SMK seed: ${filename} with prefix ${prefix} and offset ${offset}`);
    } else if (filename === 'seed.ts') {
        const smpLogic = `
            let angkatan = '2526';
            let kodeKelas = '007';
            if (className.startsWith('VII ')) { angkatan = '2526'; kodeKelas = '007'; }
            else if (className.startsWith('VIII ')) { angkatan = '2425'; kodeKelas = '008'; }
            else if (className.startsWith('IX ')) { angkatan = '2324'; kodeKelas = '009'; }
            
            let offset = 0;
            if (className.includes('A')) offset = 0;
            else if (className.includes('B')) offset = 100;
            else if (className.includes('C')) offset = 200;
            
            const nis = \`\${angkatan}\${kodeKelas}\${String(i + 1 + offset).padStart(3, '0')}\`;`;

        content = content.replace(/let angkatan = '2526';[\s\S]*?const nis = [^\n]+;\n/s, smpLogic + '\n');
        content = content.replace(/const nis = \`\$\{angkatan\}.*?\n/s, smpLogic + '\n');
        
        fs.writeFileSync(filepath, content, 'utf8');
        console.log(`Updated SMP seed: ${filename}`);
    }
}

const files = fs.readdirSync(prismaDir);
for (const file of files) {
    if (file.endsWith('.ts') && file.startsWith('seed')) {
        processFile(file);
    }
}
