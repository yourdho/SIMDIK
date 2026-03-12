
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seed() {
  const positions = [
    'Kepala Sekolah',
    'Wakil Kepala Sekolah Bid. Kurikulum',
    'Wakil Kepala Sekolah Bid. Kesiswaan',
    'Wakil Kepala Sekolah Bid. Sarpras',
    'Wakil Kepala Sekolah Bid. Hubin',
    'Ketua Program Keahlian',
    'Sekretaris Jurusan',
    'Guru Mata Pelajaran',
    'Guru Produktif',
    'Wali Kelas',
    'Guru BK',
    'Kepala Perpustakaan',
    'Kepala Laboratorium',
    'Bendahara Sekolah',
    'Bendahara BOS',
    'Bendahara Gaji',
    'Kepala Tata Usaha',
    'Staff Tata Usaha (Administrasi)',
    'Staff Tata Usaha (Kesiswaan)',
    'Operator Sekolah / IT Support',
    'Toolman / Teknisi Lab',
    'Petugas Keamanan (Security)',
    'Petugas Kebersihan (Cleaning Service)',
    'Penjaga Sekolah'
  ];

  console.log('--- Seeding Jabatan ---');
  for (const name of positions) {
    try {
      await prisma.$executeRawUnsafe(`
        INSERT INTO jabatan (id, name) 
        VALUES (REPLACE(UUID(), '-', ''), ?) 
        ON DUPLICATE KEY UPDATE name=name`, 
        name
      );
      console.log(`✔ ${name}`);
    } catch (e) {
      console.error(`✘ ${name}: ${e.message}`);
    }
  }
  console.log('--- Seeding Complete ---');
}

seed().catch(console.error).finally(() => prisma.$disconnect());
