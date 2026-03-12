import fs from 'fs';

const filePath = 'prisma/seed.ts';
let content = fs.readFileSync(filePath, 'utf8');

// The field categoryId was recently removed or changed in schema but the DB dump exported it as null
// We need to strip out "categoryId": null, from the dumped data
content = content.replace(/"categoryId":\s*null,/g, '');

fs.writeFileSync(filePath, content);
console.log('Fixed categoryId in seed.ts');
