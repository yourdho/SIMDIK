import * as fs from 'fs';
const data = fs.readFileSync('C:\\laragon\\www\\NextJS\\cahaya_qolbu\\prisma\\data\\data_tk_cahaya_qolbu.csv', 'utf-8');
const lines = data.split('\n');
for (let i = 0; i < Math.min(5, lines.length); i++) {
   console.log(lines[i]);
}
