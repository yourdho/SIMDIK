import { PrismaClient } from '../src/generated/client';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Parse "Tempat, DD-MM-YYYY" → { pob, dob } */
function parseTmplahir(tmplahir: string): { pob: string | null; dob: Date | null } {
  if (!tmplahir.trim()) return { pob: null, dob: null };
  let splitChar = ',';
  if (!tmplahir.includes(',')) splitChar = ' ';
  const p = tmplahir.split(splitChar);
  if (p.length < 2) return { pob: tmplahir.trim(), dob: null };
  const pob = p[0].trim();
  const dateStr = p.slice(1).join(splitChar).trim().replace(/\//g, '-');
  const dParts = dateStr.split('-').map((s) => s.trim());
  if (dParts.length !== 3) return { pob, dob: null };
  try {
    let day = parseInt(dParts[0]);
    let month = parseInt(dParts[1]) - 1;
    let year = parseInt(dParts[2]);
    if (year < 100) year += 2000;
    const d = new Date(year, month, day);
    if (!isNaN(d.getTime())) return { pob, dob: d };
  } catch { }
  return { pob, dob: null };
}

/** Parse "YYYY-MM-DD" → Date | null (skip 0000-00-00) */
function parseDateISO(str: string): Date | null {
  if (!str || str.startsWith('0000')) return null;
  const d = new Date(str);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * Baca CSV siswa SD.
 * Kolom: NIS;nama;jk;tgllahir;ayah;ibu;telp;kelas;sisal;spp;grup;tapel
 */
function readSdCSV(filePath: string) {
  const raw = fs.readFileSync(filePath, { encoding: 'latin1' });
  const lines = raw
    .split('\n')
    .map((l) => l.replace(/\r/g, '').trim())
    .filter(Boolean);
  const dataLines = lines[0].toLowerCase().startsWith('nis') ? lines.slice(1) : lines;
  return dataLines
    .map((line) => {
      const p = line.split(';');
      if (p.length < 8) return null;
      return {
        nis: p[0]?.trim() || '',
        nama: p[1]?.trim() || '',
        jk: p[2]?.trim() || 'L',
        tgllahir: p[3]?.trim() || '',
        ayah: p[4]?.trim() || '',
        ibu: p[5]?.trim() || '',
        telp: p[6]?.trim() || '',
        kelas: parseInt(p[7]?.trim() || '0'),  // 1 – 7
        sisal: parseFloat(p[8]?.trim().replace(',', '.') || '0') || 0,
        spp: parseFloat(p[9]?.trim().replace(',', '.') || '0') || 0,
        grup: p[10]?.trim() || '',
        tapel: p[11]?.trim() || '',
      };
    })
    .filter(Boolean) as NonNullable<ReturnType<typeof Object.assign>>[];
}

// ─── Clean ────────────────────────────────────────────────────────────────────

async function cleanDatabase() {
  console.log('Cleaning database...');
  const tables = [
    'student_answer', 'exam_participation', 'exam_session_rombel', 'exam_session',
    'question', 'exam_package', 'attendance', 'lessonattendance', 'schedule',
    'studenthistory', 'bill', 'transaction', 'saledetail', 'sale', 'purchasedetail',
    'purchasetransaction', 'student', 'rombel', 'Class', 'major', 'semester',
    'academicyear', 'schoollevel', 'user', 'teacher', 'role', 'jabatan',
  ];
  for (const table of tables) {
    try {
      if (table === 'user') {
        await prisma.user.deleteMany({ where: { username: { not: 'admin' } } });
      } else {
        // @ts-ignore
        if (prisma[table]) await prisma[table].deleteMany();
        // @ts-ignore
        else if (prisma[table.toLowerCase()]) await prisma[table.toLowerCase()].deleteMany();
      }
    } catch { }
  }
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  await cleanDatabase();

  // ── Roles ────────────────────────────────────────────────────────────────────
  console.log('Seeding Roles...');
  const rolesData = [
    { name: 'SUPER_ADMIN', dashboardLayout: 'ADMIN' },
    { name: 'ADMIN', dashboardLayout: 'ADMIN' },
    { name: 'GURU', dashboardLayout: 'ADMIN' },
    { name: 'SISWA', dashboardLayout: 'ADMIN' },
    { name: 'KEUANGAN', dashboardLayout: 'ADMIN' },
    { name: 'STAFF', dashboardLayout: 'ADMIN' },
    { name: 'KETUA_YAYASAN', dashboardLayout: 'ADMIN' },
    { name: 'OPERATOR', dashboardLayout: 'ADMIN' },
    { name: 'WALIKELAS', dashboardLayout: 'MOBILE_GURU' },
  ];
  for (const r of rolesData) {
    await prisma.role.upsert({ where: { name: r.name }, update: r, create: r });
  }
  const siswaRole = await prisma.role.findUnique({ where: { name: 'SISWA' } });

  // ── School Levels & Majors ───────────────────────────────────────────────────
  console.log('Seeding Levels and Majors...');
  const tkLevel = await prisma.schoollevel.upsert({
    where: { name: 'TK' }, update: {},
    create: { name: 'TK', description: 'Taman Kanak-kanak' },
  });
  const sdLevel = await prisma.schoollevel.upsert({
    where: { name: 'SD' }, update: {},
    create: { name: 'SD', description: 'Sekolah Dasar' },
  });
  const tkUmumMajor = await prisma.major.upsert({
    where: { code: 'TK-UMUM' }, update: {},
    create: { name: 'TK-Umum', code: 'TK-UMUM', description: 'Jurusan Umum TK' },
  });
  const sdUmumMajor = await prisma.major.upsert({
    where: { code: 'SD-UMUM' }, update: {},
    create: { name: 'SD-Umum', code: 'SD-UMUM', description: 'Jurusan Umum SD' },
  });

  // ── Academic Year & Semester ─────────────────────────────────────────────────
  console.log('Seeding Academic Year & Semester...');
  const ay2526 = await prisma.academicyear.upsert({
    where: { id: 'ay-2025-2026' }, update: { isActive: true },
    create: { id: 'ay-2025-2026', name: '2025/2026', isActive: true },
  });
  const semGenap = await prisma.semester.upsert({
    where: { id: 'sem-genap-2025-2026' }, update: { isActive: true },
    create: { id: 'sem-genap-2025-2026', name: 'Genap', academicYearId: ay2526.id, isActive: true },
  });

  // ── Jabatan & Staff ──────────────────────────────────────────────────────────
  console.log('Seeding Jabatan & Staff...');
  const jabataList = [
    'Kepala Sekolah', 'Wakil Kepala Sekolah', 'Bendahara',
    'Guru Kelas', 'Tata Usaha', 'Operator IT', 'Staff Kebersihan', 'Penjaga Sekolah',
  ];
  const jabataMap: Record<string, string> = {};
  for (const j of jabataList) {
    const item = await prisma.jabatan.upsert({ where: { name: j }, update: {}, create: { name: j } });
    jabataMap[j] = item.id;
  }

  const staffPassword = await bcrypt.hash('123456', 10);
  const staffData = [
    { username: 'superadmin', name: 'Super Admin', role: 'SUPER_ADMIN', jabatan: 'Operator IT', gender: 'L' },
    { username: 'admin', name: 'Administrator', role: 'ADMIN', jabatan: 'Tata Usaha', gender: 'L' },
    { username: 'kepsek', name: 'Dra. Hj. Siti Aminah', role: 'GURU', jabatan: 'Kepala Sekolah', gender: 'P' },
    { username: 'bendahara', name: 'Rina Rahmawati, S.E.', role: 'KEUANGAN', jabatan: 'Bendahara', gender: 'P' },
    { username: 'guru1', name: 'Budi Santoso, S.Pd.', role: 'GURU', jabatan: 'Guru Kelas', gender: 'L' },
    { username: 'operator', name: 'Andi Wijaya', role: 'OPERATOR', jabatan: 'Operator IT', gender: 'L' },
    { username: 'staff1', name: 'Mulyadi', role: 'STAFF', jabatan: 'Staff Kebersihan', gender: 'L' },
  ];

  let guru1TeacherId: string | null = null;
  let kepsekTeacherId: string | null = null;

  for (const s of staffData) {
    const role = await prisma.role.findUnique({ where: { name: s.role } });
    if (!role) continue;
    const u = await prisma.user.upsert({
      where: { username: s.username },
      update: { name: s.name, roleId: role.id },
      create: { username: s.username, password: staffPassword, name: s.name, roleId: role.id },
    });
    const t = await prisma.teacher.upsert({
      where: { nip: s.username },
      update: { name: s.name, userId: u.id, jabatanId: jabataMap[s.jabatan] },
      create: { name: s.name, nip: s.username, userId: u.id, jabatanId: jabataMap[s.jabatan], gender: s.gender },
    });
    if (s.username === 'guru1') guru1TeacherId = t.id;
    if (s.username === 'kepsek') kepsekTeacherId = t.id;
  }

  // ── Classes & Rombels ────────────────────────────────────────────────────────
  console.log('Seeding Classes & Rombels...');

  // TK-A (satu rombel untuk semua siswa TKIT)
  const classTka = await prisma.class.create({ data: { name: 'TK-A', schoolLevelId: tkLevel.id } });
  const rombelTka = await prisma.rombel.create({
    data: {
      name: 'TK-A',
      classId: classTka.id,
      semesterId: semGenap.id,
      majorId: tkUmumMajor.id,
      homeroomTeacherId: kepsekTeacherId,
    },
  });

  // SD Kelas 1 – 7 → sdRombelMap[1..7]
  const sdRombelMap: Record<number, string> = {};
  const sdRombelsList: { id: string }[] = [];

  for (let i = 1; i <= 7; i++) {
    const cls = await prisma.class.create({
      data: { name: `Kelas ${i}`, schoolLevelId: sdLevel.id },
    });
    const rom = await prisma.rombel.create({
      data: {
        name: `Kelas ${i}`,
        classId: cls.id,
        semesterId: semGenap.id,
        majorId: sdUmumMajor.id,
        homeroomTeacherId: guru1TeacherId,
      },
    });
    sdRombelMap[i] = rom.id;
    sdRombelsList.push(rom);
  }

  // ── Subjects ──────────────────────────────────────────────────────────────────
  console.log('Seeding Subjects...');
  const subjectsData = [
    { name: 'Pendidikan Agama Islam', code: 'TK-PAI' },
    { name: 'Nilai Agama dan Moral', code: 'TK-NAM' },
    { name: 'Fisik Motorik', code: 'TK-FM' },
    { name: 'Kognitif', code: 'TK-KOG' },
    { name: 'Bahasa', code: 'TK-BHS' },
    { name: 'Seni', code: 'TK-SN' },
    { name: "Tahfidz Al-Qur'an", code: 'SD-TAHFIDZ' },
    { name: 'Bahasa Arab', code: 'SD-BARAB' },
    { name: 'Pendidikan Agama Islam', code: 'SD-PAI' },
    { name: 'Pendidikan Kewarganegaraan', code: 'SD-PKN' },
    { name: 'Bahasa Indonesia', code: 'SD-BINDO' },
    { name: 'Matematika', code: 'SD-MTK' },
    { name: 'Ilmu Pengetahuan Alam', code: 'SD-IPA' },
    { name: 'Ilmu Pengetahuan Sosial', code: 'SD-IPS' },
    { name: 'Seni Budaya dan Prakarya', code: 'SD-SBDP' },
    { name: 'Pendidikan Jasmani & OR', code: 'SD-PJOK' },
    { name: 'Bahasa Inggris', code: 'SD-BINGG' },
    { name: 'TIK', code: 'SD-TIK' },
  ];
  const subjectsMap: Record<string, string> = {};
  for (const s of subjectsData) {
    const subj = await prisma.subject.upsert({ where: { code: s.code }, update: s, create: s });
    subjectsMap[s.code] = subj.id;
  }

  // ── Schedules ─────────────────────────────────────────────────────────────────
  console.log('Seeding Schedules...');
  await prisma.schedule.create({
    data: {
      rombelId: rombelTka.id, subjectId: subjectsMap['TK-PAI'],
      dayOfWeek: 1, startTime: '07:30', endTime: '08:30', teacherId: guru1TeacherId,
    },
  });
  for (const rom of sdRombelsList) {
    await prisma.schedule.create({
      data: {
        rombelId: rom.id, subjectId: subjectsMap['SD-TAHFIDZ'],
        dayOfWeek: 1, startTime: '07:30', endTime: '09:00', teacherId: guru1TeacherId,
      },
    });
    await prisma.schedule.create({
      data: {
        rombelId: rom.id, subjectId: subjectsMap['SD-BINDO'],
        dayOfWeek: 1, startTime: '09:30', endTime: '11:00', teacherId: guru1TeacherId,
      },
    });
  }

  // ════════════════════════════════════════════════════════════════════════════
  //  SEED SISWA TK  (dari rawLines)
  //  Format: nis;nama;pin;jk;tmplahir;kelas;sisal;spp;tapel;nohp;alamat
  //  Semua → rombelTka (TK-A)
  // ════════════════════════════════════════════════════════════════════════════
  console.log('Seeding Siswa TK...');

  const rawLinesTK = `92425001;ABDILAH ALFARIZKI;123456;L;;TKIT;0;600000;;;
92526048;ABIGAIL KIRBI GUNAWAN;123456;L;Subang, 11-08-2020;TKIT;0;75000;2025-2026;82122715380;Dsn. Kamalsari 014/003     Ds. Kertajaya Kec. Tamba...
92526046;ABIL SHIDIQ ARSALAN;123456;L;Subang 17-12-2019;TKIT;0;75000;2025-2026;83120373229;Kp. Rancaudik 0004/001 Ds. Rancaudik Kec. Tambakda...
92526063;ADAM NABHAN FIRMANSYAH;123456;P;Subang, 20-12-2019;TKIT;0;75000;2025-2026;82219783709;Dsn. Curugsari 005/002 Ds. Curugreja Kec. Sukasari
92425046;ADEEVA CHAKIRA;123456;P;;TKIT;0;75000;;;
92526079;ADINDA DWI LUNA;123456;P;Subang, 31-08-2019;TKIT;0;75000;;8998344088;Dsn Kamalsari Ds.Kertajaya KEc.Tambakdahan - Suban...
92526072;ADINDA HUMAIRA ELSHANUM;123456;P;Subang, 01-12-2022;TKIT;0;75000;2025-2026;82312484384;Tambakdahan RT.005/001 Kec.Tambakdahan Kab.Subang
92526070;ADREA LETTA ELBAHRUDIN;123456;P;Subang,26/03/2020;TKIT;0;75000;2025-2026;85280254423;Dsn. Wanajaya 006/002 Ds. Wanajaya Kec. Tambakdaha...
92526033;ADZRA HAMIZAN MUZAMMEL;123456;P;Subang, 17-12-2021;TKIT;0;75000;2025-2026;85863619326;Dsn. Kamalsari 014/003 Ds. Kertajaya Kec. Tambakda...
92425049;ADZRIEL RAFIQ SYAHPUTRA;123456;L;;TKIT;0;75000;;;
92526031;AHMAD NAJMI MUBAROK;123456;L;Subang, 11-10-2020;TKIT;80000;75000;2025-2026;89508461076;Dsn.Kertajaya 004/001 Ds. Kertajaya Tambakdahan
92526007;AISHWA NAHLA;123456;P;Subang, 15-08-2020;TKIT;0;75000;2025-2026;81221922656;Kp.Gali Rt. 006/003 Ds. Bojongkeding Tambakdahan
92526029;ALBY GAISHAN RAFASYA;123456;L;Tasikmalaya,05-12-2019;TKIT;0;600000;2025-2026;895341000000;Dsn. Tambaksari 003/003 Ds. Tambakdahan Tambakdaha...
92425065;ALESHA ZAHRA AZIZ;123456;P;;TKIT;0;75000;;;
92526041;AL-FATHAN MEINO RAMADHAN;123456;L;Subang, 13-05-2020;TKIT;0;75000;2025-2026;8315431407;Dsn. Kamalsari 011/003 Ds. Kertajaya Kec. Tambakda...
92526074;ALFATIH BELVA LAVENDRI;123456;P;Subang, 29-06-2020;TKIT;0;75000;2025-2026;83195958630;Dusun Babakan Kepuh RT.011/002 Desa Bongqas Kec.Pa...
92526069;ALKHALIFI DZIKRI;123456;P;Subang, 07/11/2019;TKIT;0;75000;2025-2026;81224523588;Dsn. Kamalsari 012/003 Ds. Kertajaya Kec. Tambakda...
92526071;ARDIAZ PRADANA;123456;L;Karawang, 17-11-2020;TKIT;0;75000;2025-2026;85214041122;Kp. Krajan 5 RT.005/002 Ds.Bojonegara Kec.Tambakda...
92526051;ARESHA GHASSANI KHAERANI AZZAMAN;123456;P;Subang, 06-05-2021;TKIT;0;75000;2025-2026;82218190022;Dsn. Tambaksari 001/002 Ds. Tambakdahan Tambakdaha...
92425002;ARKA HAFIZH ALRIZKI;123456;L;;TKIT;0;75000;;;
92526002;ARSHAKA VINDRA JUNIOR;123456;L;Subang, 28-07-2021;TKIT;0;75000;2025-2026;85316016941;Dsn.Sarimakmur Rt.005/002 Ds. Sukasari
92526078;ARSHYILA FAURAN SHAKIRA;123456;P;Taiwan, 15-03-2019;TKIT;0;75000;;81221022180;|Dsn Pilangsari Ds.Tambakdahan Kec.Tambakdahan - S...
2324078;ARSHYILLA KANZA FADIAH;123456;P;;TKIT;402000;75000;;;
92425003;ARSY KHOERUNISA;123456;L;;TKIT;0;75000;;;
92425004;ARSYILA AULIA RAMADHANI;123456;L;;TKIT;0;75000;;;
92425044;ASH MARADILA KAMANIA;123456;L;;TKIT;0;75000;;;
2324006;ASKHA DWI SETIYAWAN;123456;P;;TKIT;0;75000;;;
92526039;ASQILA AZKAYRA MAHASKARA;123456;P;Subang, 05-06-2021;TKIT;2360000;75000;2025-2026;82126289608;Kp. Bunut  017/006 Ds. Pangsor Kec. Pagaden Barat
92526062;ATQA ARTANABIL;123456;L;Subang, 12-02-2021;TKIT;0;75000;2025-2026;89605010502;Dsn. Bojong Gayam Rt.010/002 Ds.Rancahilir Pamanuk...
92425069;AULIA ARGITA;123456;P;;TKIT;13990000;75000;;;
92425005;AULIA NURHAFIZAH HARYONO;123456;L;;TKIT;0;75000;;;
92425006;AVICENNA ALFAREZI HOPINZA;123456;L;;TKIT;0;75000;;;
92526011;AYRA NABILA TANISHA;123456;P;Subang, 16-06-2020;TKIT;0;75000;2025-2026;82321341564;Dsn.Pulo Srijaya 015/005 Ds. Bobos Legonkulon
92425070;AZKIA MECCA;123456;P;;TKIT;0;75000;;;
92526026;AZKIA MECCA;123456;P;Subang, 22-02-2020;TKIT;0;75000;2025-2026;81214337282;Dsn.Kamalsari Rt.01/003 Ds.Kertajaya Tambakdahan
92425007;AZZAM SYAHREZA;123456;L;;TKIT;0;75000;;;
92425008;BAHIRAH RUMAISHA HASBULLAH;123456;L;;TKIT;0;75000;;;
92425009;BILFAQIH KHAIZAN ABQORY;123456;L;;TKIT;0;75000;;;
2324046;BRIGITTA MAUREEN KALANI;123456;P;;TKIT;0;75000;;;
92526053;CENZIRO HAIKAL KHOLIK;123456;L;Subang, 29-09-2020;TKIT;0;75000;2025-2026;85179596145;Dsn. Krajan 016/004 Ds. Sukasari Kec. Sukasari
92425010;CINTA TITIYAN;123456;L;;TKIT;0;75000;;;
92526001;DADAN SEPTIAN;123456;L;Subang, 24-09-2020;TKIT;0;75000;2025-2026;83122109927;Dsn.kamalsari Rt.011/003 Ds.Kertajaya Tambakdahan
92526004;DAFFA  ALVINO MAULANA;123456;L;Subang, 03-09-2020;TKIT;0;75000;2025-2026;82215605347;Dsn. Bojong Gayam Rt.009/002 Ds.Rancahilir Pamanuk...
92425011;DEA AULIA GUNAWAN;123456;L;;TKIT;1200000;75000;;;
92526028;DEVANDRA RAI PRADIKTA;123456;L;Purwakarta,20-05-2022;TKIT;0;75000;2025-2026;81221104777;Ds.Kertajaya 002/008 Tambakdahan
2324009;DEVANKA RAI PRADIPTA;123456;L;;TKIT;50000;75000;;;
92526040;DEVIRA AZAHRA PERMANA;123456;P;Subang, 13-03-2020;TKIT;0;75000;2025-2026;83822823668;Dsn. Kamalsari 013/003 Ds. Kertajaya Kec. Tambakda...
91112009;DINDA NUR ROSYIDAH;232211;P;;TKIT;0;0;;;
92425012;DYLAN ABDIEN PRATAMA;123456;L;;TKIT;0;75000;;;
92526014;EBRAHIM RUMI NUGRAHA;123456;L;Subang, 21-12-2021;TKIT;0;75000;2025-2026;82117938652;Dsn.Pangadangan 016/006 Ds.Rancasari Pamanukan
92425015;ELVAN SYAHREZA AL BAREEQ;123456;L;;TKIT;0;75000;;;
92425016;ELZAYNA QIYYAMA ULA;123456;L;;TKIT;0;75000;;;
92425017;FAAZ AHSAN AMANI;123456;L;;TKIT;0;75000;;;
92526038;FABIO OKTA PRADANA;123456;L;Subang, 18-10-2020;TKIT;3500000;75000;2025-2026;81214519520;Dsn. Kertajaya 008/002 Ds. Kertajaya Kec. Tambakda...
92526025;FAJAR NAUFAL MAULANA;123456;L;Subang, 08-11-2020;TKIT;600000;75000;2025-2026;83805016709;Dsn. Sukamahi 005/004 Ds. Tambakdahan Tambakdahan
92425048;FARSYA UCHENNA CENDEKIA ALFAZA;123456;L;Purwakarta, 26/08/2020;TKIT;0;75000;;8128248881;Dsn.Kedung Gede RT.023/010 Desa Mulyasari Kec.Pama...
92425018;FATHAN HAFIZH HAMIZAN;123456;L;;TKIT;0;75000;;;
92425019;FAWWAZ RAFFASYA ALFARIZI;123456;L;;TKIT;0;75000;;;
92526056;FEFITA HILIYANI;123456;P;Subang, 07-01-2021;TKIT;0;75000;2025-2026;83149805730;Dsn. Kamalsari 014/003 Ds. Kertajaya Kec. Tambakda...
92526018;GHIFARI SYAFI MUZAKKI;123456;L;Subang, 28-11-2019;TKIT;0;75000;2025-2026;82219514142;Dsn.Gardu I 001/001 Ds.Gardumukti Tambakdahan
92425067;GHUMAISHA AINUL MARDHIYYAH;123456;P;;TKIT;0;75000;;;
92526023;GITA PUSPITA SARI;123456;P;Subang, 25-06-2020;TKIT;0;75000;2025-2026;83150754084;Dsn.Kamalsari Rt.011/003 Ds.Kertajaya Tambakdahan
92526034;HABIL AL-KAHFI;123456;L;Subang, 22-03-21;TKIT;0;75000;2025-2026;89516588489;Kp. Sukamaju 003/002 Ds. Bojonegara Kec. Tambakdah...
92425021;HAIFA ZAINISA SADIYAH;123456;L;;TKIT;0;75000;;;
92526045;HAIKAL FATHAN GHAZAWAN;123456;L;Subang, 07-06- 2020;TKIT;0;75000;2025-2026;85224226244;Dsn. Baru 002/008 Ds. Mulyasari Kec. Pamanukan
92526076;HAMZAH AHSANA TUASIKAL;123456;P;Samarinda,05-06-2020;TKIT;0;75000;2025-2026;82158070887;Dusun Mariuk RT.03/01 Desa Mariuk Kec.Tambakdahan ...
92526032;HANIN FAISYA AL JAYA;123456;P;Subang, 16-04-2020;TKIT;0;75000;2025-2026;85295583669;Dsn. Sumursari 016/003 Ds. Kediri Binong
92526075;HANUM HANANIA PUTRI ALMAN;123456;P;Subang, 26-03-2022;TKIT;0;600000;2025-2026;85221999727;Dusun Sarireja RT.015/005 Desa Sukareja Kec.Sukasa...
91112004;IIS SUMIRAH;40696;P;;TKIT;0;0;;;
92425068;ILHAM AL FATTAH RAHMAN;123456;P;;TKIT;0;75000;;;
92526066;IQBAL JALALLUDIN;123456;P;Purwakarta, 20/09/2019;TKIT;0;75000;2025-2026;82321346277;Dsn. Wantilan 004/002 Ds. Wantilan Kec. Tambakdaha...
92425043;IRSYAD LINTANG FIRNANDA;123456;L;;TKIT;0;75000;;;
92425022;IRSYAD NURMUHAMMAD;123456;L;;TKIT;0;75000;;;
92526005;JESSICA AURELIA PUTRI;123456;P;Subang, 19-06-2020;TKIT;33000;75000;2025-2026;89604583510;Kp. Kebon Rt.007/003 Ds. Bojonegara Tambakdahan
92526006;JESSICA PUSPITA AYU;123456;P;Subang, 28-06-2020;TKIT;0;75000;2025-2026;85353453646;Kp.Sukajadi Rt.017/004 Ds. Rancaudik Tambakdahan
92526057;JIHAN UMNIA AFIFAH;123456;P;Bandung Barat,21-02-2021;TKIT;0;75000;2025-2026;83195506381;Dsn. Tambaksari 002/002/ Ds. Tambakdahan Kec. Tamb...
92526016;KAUREEN CORDELIA FAZLUNA;123456;P;Subang, 29-05-2021;TKIT;4050000;75000;2025-2026;81212282678;Dsn.Kalihurip 002/005 Ds. Jatibaru Ciasem
92526021;KEENAN AULIA GIAN PUTRA;123456;L;Subang, 20-11-2020;TKIT;5400000;75000;2025-2026;8112270295;Dsn. Tambakdahan Utara 001/004 Ds. Tambakdahan Tam...
92425064;KEISHA AURELIA ANASTASIA;123456;P;;TKIT;0;75000;;;
92425024;KENZIE KHUNAEFI;123456;L;;TKIT;0;75000;;;
91112012;KHARISMA AJENG OKTAVIANA;191003;P;;TKIT;0;0;;;
2324037;KHATSURAN AL DZAKIR;123456;L;;TKIT;0;75000;;;
92526067;KIAN BAIK;123456;P;Subang, 14/01/2021;TKIT;0;75000;2025-2026;82320727073;Kp. Kamalsari 004/001 Ds. Kertajaya Kec. Tambakdah...
91112005;KIKI ROSMILA SARI;90795;P;;TKIT;0;0;;;
2324015;KYARA NAVISHA AZKADINA;20202;P;;TKIT;0;75000;;;
2324073;LAYUNG SATRIA;123456;L;;TKIT;0;75000;;;
91112010;LIDA FITRI;241103;P;;TKIT;0;0;;;
92526050;LIONDRA SYARIFAH SUMARDIONO;123456;P;Subang, 23-04-2020;TKIT;0;75000;2025-2026;81321140230;Dsn.Kertajaya 008/002 Ds. Kertajaya Kec. Tambakdah...
2324074;M.D. SAMUDRA FAQIH;123456;L;;TKIT;0;75000;;;
92425025;MAIMUN ZUBAIR;123456;L;;TKIT;0;75000;;;
92425057;MARYAM ZAITUNISA;123456;P;;TKIT;0;75000;;;
92425026;MUHAMAD AZRIL ALFARES;123456;L;;TKIT;0;75000;;;
92425027;MUHAMADANA;123456;L;;TKIT;0;75000;;;
92425028;MUHAMMAD  LUTHFI GINANJAR;123456;L;;TKIT;0;75000;;;
92526049;MUHAMMAD ABIAN SEMBIRING;123456;L;Subang, 22-11-2020;TKIT;0;75000;2025-2026;85169738688;Dsn. Kertajaya 003/001 Ds.Kertajaya  Kec. Tambakda...
92526010;MUHAMMAD ALWI ALBUKHORI;123456;L;Subang, 19-03-2020;TKIT;0;75000;2025-2026;81779248971;Dsn. Sukajadi Rt.018/004 Ds. Rancaudik Tambakdahan
92526019;MUHAMMAD ARSAL AL FATIH;123456;L;Subang, 06-04-2021;TKIT;0;75000;2025-2026;82312484384;Kp.Tambakdahan Barat 005/001 Ds.Tambakdahan Tambak...
92526065;MUHAMMAD EZZA ELBIANSYAH;123456;P;Subang, 20/12/2019;TKIT;0;75000;2025-2026;82129225473;Dsn. Kertajaya 001/001 Ds. Kertajaya Kec. Tambakda...
92425029;MUHAMMAD IBRAHIM;123456;L;;TKIT;500000;75000;;;
92425030;MUHAMMAD KHAIRUL RIZHAN;123456;L;;TKIT;0;75000;;;
92425061;MUHAMMAD RAZZAN ALFAQIH;123456;L;;TKIT;0;75000;;;
92526068;MUHAMMAD SALIK KHOERUDDIN;123456;P;Subang, 16/05/2020;TKIT;0;75000;2025-2026;82138316198;Dsn. Mariuk I 006/001 Ds. Mariuk Kec. Tambakdahan
92425058;MUHAMMAD SARFARAZ YUSUF;123456;L;;TKIT;0;75000;;;
92526059;MUHAMMAD SIROD AS SOFARI;123456;L;Subang, 09-10-2020;TKIT;0;75000;2025-2026;81387417683;Kp. Kutasari 016/003 Ds. Kertajaya Kec. Tambakdaha...
92425031;MUHAMMAD YUSUF ALFATIH;123456;L;;TKIT;0;75000;;;
92425059;MUHAMMAD YUSUF NURDAFFA;123456;L;;TKIT;0;75000;;;
92425032;MUHAMMAD ZHAFRAN ASH-SHIDDIQ;123456;L;;TKIT;0;75000;;;
92526027;NABEEL AZRIL AKSARA;123456;P;Subang, 21-08-2019;TKIT;0;75000;2025-2026;81219665723;Dsn. Cimangu 011/003 Ds. Pamanukan Hilir Pamanukan
92425071;NABEEL AZRIL ASKARA;123456;P;;TKIT;0;75000;;;
92526015;NABIL AMRU HAMDANI;123456;P;Subang, 29-06-2021;TKIT;0;75000;2025-2026;82334045678;Dsn.Kalihurip 002/005 Ds. Jatibaru Ciasem
92425047;NAILA MAULIDA;123456;P;;TKIT;0;75000;;;
92526013;NAJWA FAZILA HAMDANI;123456;P;Subang, 05-10-2022;TKIT;8050000;75000;2025-2026;82334045678;Dsn.Kalihurip 002/005 Ds. Jatibaru Ciasem
92526012;NAWAF HAFIZ AL AKMA;123456;L;Subang, 21-04-2020;TKIT;0;75000;2025-2026;87863759162;Dsn.Tambakdahan Utara 001/004 Tambakdahan Tambakda...
92425045;NAZHIRUL ASROFI;123456;P;;TKIT;0;75000;;;
91112011;NIA KHOERUN NISA;123456;P;;TKIT;0;0;;;
91112008;NINA MARLINA;190819;P;;TKIT;0;0;;;
91112002;NURUL ALAWIYAH;98123;P;;TKIT;0;0;;;
92526061;OXANNA SASHENKA MAFAZA RAHMAN;123456;P;Bengkulu,20-11-2021;TKIT;0;600000;2025-2026;81318389443;Dsn. Bojong Gayam Rt.009/002 Ds.Rancahilir Pamanuk...
92425033;PUTRI ALKA KANIYA;123456;L;;TKIT;5273000;600000;;;
92526047;QIANA AYUNINDYA;123456;P;Subang, 15-11-2019;TKIT;0;75000;2025-2026;83853984775;Dsn. Kamalsari 015/003
92526064;QUEENSHA ELZAFIRA MEKKA;123456;P;Subang, 30-06-2021;TKIT;0;75000;2025-2026;8315431407;Dsn. Kamalsari 011/003 Ds. Kertajaya Kec. Tambakda...
92526022;QUILLA ALOVA ZAHRA;123456;P;Subang, 08-12-2020;TKIT;0;75000;2025-2026;81220228837;Dsn. Tambakdahan  003/004 Ds. Tambakdahan Tambakda...
92526020;RAESHA ARLITA NAZNEEN;123456;P;Subang, 25-11-2020;TKIT;0;75000;2025-2026;81223220084;Dsn. Kertajaya RT.006/002 Ds. Kertajaya Tambakdaha...
92425034;RAFIF ZAKI DANENDRA;123456;L;;TKIT;0;75000;;;
92526044;RAYYAN AHMAD FAUZI;123456;L;Subang, 03-12-2019;TKIT;0;75000;2025-2026;82111936875;Dsn Rancaudik 006/002 Ds. Rancaudik kec. Tambakdah...
92425036;REVA MEGARAYA BILBINA;123456;L;;TKIT;0;75000;;;
92526037;REYNAKA DWIPRADITA;123456;P;Subang, 25-12-2020;TKIT;0;75000;2025-2026;8925133223;Kp. Cangking 005/002 Ds. Bojongkeding Kecc. Tambak...
2324059;REYNAND HAIDAR ALI;160718;L;;TKIT;0;75000;;;
92526077;RIMA AZALIA FITRIA F;123456;P;Subang, 09-11-2020;TKIT;0;75000;2025-2026;83105009765;Dusun Mariuk RT.03/01 Desa Mariuk Kec.Tambakdahan ...
92526073;RIMA AZALIA FITRIA FAISAL;123456;P;Subang, 09-11-2020;TKIT;0;75000;2025-2026;83105009765;Dsn.Karangsari RT.032/012 Ds.Compreng Kec.Compreng...
92526008;RITAJ FAKHRIYATUL JANNAH;123456;L;Subang, 29-06-2020;TKIT;0;75000;2025-2026;89639820411;Dsn. Kertajaya RT.004/001 Ds. Kertajaya Tambakdaha...
91112013;SALMA FITRI NUR SYIFA;220705;P;;TKIT;0;0;;;
92526052;SATRIA SAPUTRA MAULANA;123456;L;Subang, 17-09-2020;TKIT;74000;75000;2025-2026;83146839774;Kp. Pintu 008/003 Ds. Bojonegara Kec. Tambakdahan
92425037;SATYA AJI NUGRAHA;123456;L;;TKIT;0;75000;;;
92526024;SHAKEEL HARDHAN ALFAREZELL AMIR;123456;P;Subang, 01-04-2021;TKIT;0;600000;2025-2026;87833402923;Dsn. Gardu II 006/002 Ds.Gardumukti Tambakdahan
92425038;SHAKILA RIFAYA PUTRI RAMADHANI;123456;L;;TKIT;0;75000;;;
92425056;SHANUM JIHAN NURAZKADINA;123456;P;;TKIT;0;75000;;;
92526036;SHAQUEENA  ZEYA RUDIANSYAH;123456;P;Subang, 12-01-2020;TKIT;0;75000;2025-2026;82315945551;Dsn. kamalsari 011/003 Ds. Kertajaya Kec. Tambakda...
12223060;SHAQUEENA SHEZA ASHALINA;123456;P;;TKIT;0;75000;;;
92526009;SHAZFA AZKADINA;123456;P;Subang, 10-12-2021;TKIT;0;75000;2025-2026;81282427443;Dsn. Pangadangan Rt.16/06 Ds. Rancasari Pamanukan
91112007;SITI MASUROH;654321;P;;TKIT;0;0;;;
92425060;SOFIA PUTRI HAGIA;123456;P;;TKIT;0;75000;;;
92526017;SULAIMAN ALQONUNI;123456;L;Subang, 24-04-2021;TKIT;2994000;75000;2025-2026;83867419414;Dsn. Rancaudik 004/001 Ds. Rancaudik Tambakdahan
92526054;SYAHLA AZKIA YUSUF;123456;P;Subang, 03-05-2020;TKIT;0;75000;2025-2026;85224402254;Dsn. Rancasari 008/003 Ds. Rancasari Kec. Pamanuka...
92526003;SYAKILA ABQORIYAH FALAH;123456;P;Subang, 16-09-2021;TKIT;2050000;75000;2025-2026;81270345512;Dusun Baru 022/009 Ds. Mulyasari Pamanukan
92526055;SYAKIR MAULA MUDZAKIR;123456;L;Subang, 19-01-2020;TKIT;0;75000;2025-2026;81322762286;Dsn. rancasari 008/003 Ds. Rancasari Kec. Pamanuka...
2324029;SYAMILA RAHMAWATI;123456;P;;TKIT;0;75000;;;
91112006;SYARA NURHOLIFAH;11130;P;;TKIT;0;0;;;
92425039;SYIFA NAZIA UMAR;123456;L;;TKIT;0;600000;;;
92425055;TANIA KIREINA AZZAHRA;123456;P;;TKIT;0;75000;;;
92425040;TAQI MALIK ALVINO;123456;L;;TKIT;0;75000;;;
92526030;TAUFIK AFKAR ANGGORO;123456;L;Subang, 21-04-2021;TKIT;0;600000;2025-2026;82318911379;Dsn Sukawera 015/004 Ds. Mekarjaya Kec. Compreng
91112001;TETI HERAWATI;535251;P;;TKIT;0;0;;;
92425041;TISHA MAIRA FEDRIANI;123456;L;;TKIT;0;75000;;;
92526043;WAFI ABIDZAR ADZANI;123456;L;Subang, 24-11-2020;TKIT;0;75000;2025-2026;81220343975;Kp. Krajan 008/002 Ds. Kediri Kec. Binong
91112003;YANTI MARLIAH;81115;P;;TKIT;0;0;;;
92425053;YASMIN AINUL JINAN;123456;P;;TKIT;0;75000;;;
2324050;YUNA ALMAHYRA CIPTA;123456;P;;TKIT;100000;75000;;;
2324080;ZAIDAN SYABQI;123456;P;;TKIT;0;75000;;;
92425054;ZAILA HAMIDAH AGUSTIAN;123456;P;;TKIT;0;75000;;;
92425052;ZEFA AILLARD NAZARIE;123456;L;;TKIT;0;75000;;;
92526060;ZEFA AILLARD NAZARIE;123456;P;Subang, 04-10-2019;TKIT;0;75000;2025-2026;;Dsn. Kamalsari 012/003 Ds. Kertajaya Kec. Tambakda...
2324062;ZEVA AILLARD NAJARIE;123456;L;;TKIT;0;75000;;;
92526058;ZEYA SYIFA UL UMMAH;123456;P;Subang, 24-11-2019;TKIT;0;75000;2025-2026;85314502267;Dsn. Babakan Kepuh 011/004 Ds. Bongas Kec. Pamanuk...
92425042;ZIA ALIFIYA MUMTAZA;123456;L;;TKIT;0;75000;;;
92526042;ZIDAN ALZAM FAUZI;123456;L;Subang, 06-11-2020;TKIT;0;75000;2025-2026;895425123456;Desa Kediri Kecamatan Binong
2324033;ZIDAN SYABQI ADRIANSYAH B;123456;L;;TKIT;0;75000;;;
92526035;ZUBAYR RAYYAN ALFARIZKY;123456;L;Jaksel, 18-08-2022;TKIT;0;75000;2025-2026;83820507041;Dusun Baru 002/008 Ds. Mulyasari Kec. pamanukan`;

  const linesTK = rawLinesTK.split('\n').filter((l) => l.trim() !== '');
  for (const line of linesTK) {
    const parts = line.split(';');
    if (parts.length < 4) continue;
    const nis = parts[0].trim();
    const name = parts[1].trim();
    const pin = parts[2].trim();
    const jk = parts[3].trim();
    const tmplahir = parts[4]?.trim() || '';
    const sisal = parseFloat(parts[6]?.trim() || '0') || 0;
    const phone = parts[9]?.trim() || '';
    const address = parts[10]?.trim() || '';
    const { pob, dob } = parseTmplahir(tmplahir);
    const hashedPwd = await bcrypt.hash(pin || '123456', 10);
    const userObj = await prisma.user.create({
      data: { username: nis, password: hashedPwd, name, roleId: siswaRole!.id },
    });
    const studentTk = await prisma.student.create({
      data: {
        nis, name, gender: jk, pob, dob,
        address, phone, savingsBalance: sisal,
        rombelId: rombelTka.id,
        academicYearId: ay2526.id,
        userId: userObj.id,
      },
    });
    // Buat transaksi deposit jika ada saldo
    if (sisal > 0) {
      await prisma.transaction.create({
        data: {
          studentId: studentTk.id,
          amount: sisal,
          type: 'DEPOSIT',
          category: 'TABUNGAN',
          description: `Saldo awal siswa TK: ${name}`,
          paymentMethod: 'CASH',
          status: 'VERIFIED',
        },
      });
    }
  }
  console.log(`  ✓ ${linesTK.length} siswa TK → Rombel TK-A`);

  // ════════════════════════════════════════════════════════════════════════════
  //  SEED SISWA SD  (dari CSV)
  //  Kolom kelas 1-7 dipetakan langsung ke sdRombelMap[kelas]
  // ════════════════════════════════════════════════════════════════════════════
  console.log('Seeding Siswa SD dari CSV...');

  // Pastikan file CSV berada satu folder dengan seed.ts ini (prisma/)
  const csvPath = path.join(__dirname, 'data_siswa_cahaya_qolbu_sd.csv');
  const sdStudents = readSdCSV(csvPath);

  let sdCount = 0;
  let sdSkipped = 0;

  for (const s of sdStudents) {
    if (!s.nis || !s.nama) { sdSkipped++; continue; }

    const rombelId = sdRombelMap[s.kelas];
    if (!rombelId) {
      console.warn(`  ⚠ NIS ${s.nis} (${s.nama}): kelas "${s.kelas}" tidak dikenali, dilewati.`);
      sdSkipped++;
      continue;
    }

    const dob = parseDateISO(s.tgllahir);

    // Coba username = NIS asli, jika duplikat pakai NIS sementara
    let usernameToUse = s.nis;
    const existingUser = await prisma.user.findUnique({ where: { username: s.nis } });
    if (existingUser) {
      // Generate NIS sementara acak: TMP + 8 digit random
      usernameToUse = `TMP${Math.floor(10000000 + Math.random() * 90000000)}`;
      console.warn(`  ℹ NIS ${s.nis} (${s.nama}) duplikat, pakai username sementara: ${usernameToUse}`);
    }

    const hashedPwd = await bcrypt.hash(s.nis, 10); // PIN default = NIS asli

    try {
      const userObj = await prisma.user.create({
        data: { username: usernameToUse, password: hashedPwd, name: s.nama, roleId: siswaRole!.id },
      });
      const studentSd = await prisma.student.create({
        data: {
          nis: usernameToUse, // simpan NIS sementara agar bisa login
          name: s.nama,
          gender: s.jk,
          dob: dob,
          phone: s.telp,
          savingsBalance: s.sisal,
          rombelId: rombelId,
          academicYearId: ay2526.id,
          userId: userObj.id,
        },
      });
      // Buat transaksi deposit jika ada saldo
      if (s.sisal > 0) {
        await prisma.transaction.create({
          data: {
            studentId: studentSd.id,
            amount: s.sisal,
            type: 'DEPOSIT',
            category: 'TABUNGAN',
            description: `Saldo awal siswa SD Kelas ${s.kelas}: ${s.nama}`,
            paymentMethod: 'CASH',
            status: 'VERIFIED',
          },
        });
      }
      sdCount++;
    } catch (e: any) {
      console.warn(`  ⚠ Gagal insert ${s.nis} (${s.nama}): ${e?.message ?? e}`);
      sdSkipped++;
    }
  }

  console.log(`  ✓ ${sdCount} siswa SD berhasil di-seed`);
  if (sdSkipped > 0) console.log(`  ⚠ ${sdSkipped} baris dilewati`);

  console.log('\n=== Seed selesai! ===');
  console.log('Ringkasan rombel SD:');
  for (let i = 1; i <= 7; i++) {
    const count = sdStudents.filter((s: any) => s.kelas === i).length;
    console.log(`  Kelas ${i}: ${count} siswa`);
  }
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });