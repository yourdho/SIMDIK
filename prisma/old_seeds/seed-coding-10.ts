import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('--- Seeding Coding Class 10 Data ---')

    // 1. Get Prerequisites
    const teacher = await prisma.teacher.findFirst()
    if (!teacher) {
        console.error('No teacher found. Please run main seed first.')
        return
    }

    const smk = await prisma.schoollevel.findFirst({ where: { name: 'SMK' } })
    const subject = await prisma.subject.upsert({
        where: { code: 'PROG-BASIC' },
        update: { name: 'Dasar Pemrograman' },
        create: {
            name: 'Dasar Pemrograman',
            code: 'PROG-BASIC'
        }
    })

    const academicYear = await prisma.academicyear.findFirst({ where: { isActive: true } })
    const semester = await prisma.semester.findFirst({ where: { isActive: true } })

    // 2. Create Package
    const pkg = await (prisma as any).exam_package.create({
        data: {
            title: 'Dasar Pemrograman / Coding - Kelas 10 SMK',
            description: 'Ujian Tengah Semester - Dasar-dasar algoritma, tipe data, dan logika pemrograman.',
            subjectId: subject.id,
            teacherId: teacher.id,
            schoolLevelId: smk?.id,
            grade: 'X',
            academicYearId: academicYear?.id,
            semesterId: semester?.id,
            passingGrade: 75,
            pgCount: 25,
            essayCount: 10,
            status: 'READY'
        }
    })

    console.log(`Package created: ${pkg.id}`)

    // 3. Questions PG (25)
    const pgData = [
        { q: "Langkah-langkah sistematis untuk menyelesaikan suatu masalah disebut…", o: ["Program", "Algoritma", "Syntax", "Coding", "Compiler"], a: "1" },
        { q: "Urutan yang benar dalam membuat program adalah…", o: ["Coding → Algoritma → Testing", "Algoritma → Coding → Testing", "Testing → Coding → Algoritma", "Coding → Testing → Debugging", "Algoritma → Testing → Coding"], a: "1" },
        { q: "Tipe data yang digunakan untuk menyimpan bilangan bulat adalah…", o: ["String", "Boolean", "Integer", "Char", "Array"], a: "2" },
        { q: "Tipe data yang digunakan untuk menyimpan nilai benar atau salah adalah…", o: ["Integer", "Boolean", "String", "Float", "Double"], a: "1" },
        { q: "Variabel dalam pemrograman berfungsi untuk…", o: ["Menghapus data", "Menyimpan data sementara", "Menjalankan program", "Mengedit program", "Menyimpan algoritma"], a: "1" },
        { q: "Contoh penulisan nama variabel yang benar adalah…", o: ["1nilai", "nilai siswa", "nilai-siswa", "nilai_siswa", "nilai*siswa"], a: "3" },
        { q: "Struktur yang digunakan untuk pengambilan keputusan adalah…", o: ["for", "while", "if", "do", "repeat"], a: "2" },
        { q: "Fungsi dari percabangan if else adalah…", o: ["Mengulang program", "Menghentikan program", "Menjalankan program secara berurutan", "Memilih aksi berdasarkan kondisi", "Menghapus variabel"], a: "3" },
        { q: "Perhatikan kode berikut:<br><br>if (nilai >= 75)<br> &nbsp;&nbsp;print(\"Lulus\")<br>else<br> &nbsp;&nbsp;print(\"Tidak Lulus\")<br><br>Jika nilai = 80 maka outputnya adalah…", o: ["Tidak Lulus", "Error", "Lulus", "Kosong", "75"], a: "2" },
        { q: "Perintah yang digunakan untuk melakukan perulangan adalah…", o: ["if", "for", "break", "return", "input"], a: "1" },
        { q: "Perulangan yang biasa digunakan jika jumlah perulangan sudah diketahui adalah…", o: ["while", "if", "do while", "for", "switch"], a: "3" },
        { q: "Perhatikan kode berikut:<br><br>for i = 1 to 3<br>&nbsp;&nbsp;print(i)<br><br>Outputnya adalah…", o: ["1 2", "1 2 3", "2 3", "3", "1 2 3 4"], a: "1" },
        { q: "Simbol flowchart untuk proses adalah…", o: ["Oval", "Persegi panjang", "Jajar genjang", "Lingkaran", "Segitiga"], a: "1" },
        { q: "Simbol flowchart untuk input/output adalah…", o: ["Persegi panjang", "Lingkaran", "Jajar genjang", "Oval", "Panah"], a: "2" },
        { q: "Simbol flowchart untuk mulai dan selesai adalah…", o: ["Oval", "Persegi panjang", "Segitiga", "Lingkaran", "Belah ketupat"], a: "0" },
        { q: "Bahasa pemrograman yang sering digunakan untuk belajar coding pemula adalah…", o: ["Python", "Photoshop", "Excel", "PowerPoint", "CorelDraw"], a: "0" },
        { q: "Program yang berfungsi menerjemahkan bahasa pemrograman menjadi bahasa mesin adalah…", o: ["Editor", "Browser", "Compiler", "Database", "Server"], a: "2" },
        { q: "Nilai yang dapat berubah selama program berjalan disebut…", o: ["Konstanta", "Variabel", "Operator", "Syntax", "String"], a: "1" },
        { q: "Tipe data yang digunakan untuk menyimpan teks adalah…", o: ["Integer", "Boolean", "Float", "String", "Double"], a: "3" },
        { q: "Hasil dari operasi berikut:<br><br>10 + 5 × 2 = …", o: ["30", "20", "25", "40", "15"], a: "1" },
        { q: "Operator yang digunakan untuk membandingkan dua nilai adalah…", o: ["+", "-", "==", "/", "*"], a: "2" },
        { q: "Perulangan yang berjalan selama kondisi bernilai benar adalah…", o: ["for", "if", "while", "switch", "case"], a: "2" },
        { q: "Contoh algoritma dalam kehidupan sehari-hari adalah…", o: ["Menonton film", "Bermain game", "Langkah membuat mie instan", "Mendengarkan musik", "Membaca komik"], a: "2" },
        { q: "Kesalahan dalam penulisan kode program disebut…", o: ["Script", "Bug", "Loop", "Branch", "Object"], a: "1" },
        { q: "Struktur dasar pemrograman terdiri dari…", o: ["Input, proses, output", "Variabel, konstanta, operator", "If, else, switch", "Loop, break, continue", "Compiler, editor, debugger"], a: "0" },
    ]

    for (let i = 0; i < pgData.length; i++) {
        const item = pgData[i]
        await prisma.question.create({
            data: {
                packageId: pkg.id,
                text: `<p>${item.q}</p>`,
                type: 'PG',
                options: JSON.stringify(item.o),
                correctAnswer: item.a,
                weight: 2,
                order: i + 1
            }
        })
    }

    // 4. Questions Essay (10)
    const essayData = [
        { q: "Jelaskan pengertian algoritma!", a: "Algoritma adalah langkah-langkah logis dan sistematis untuk menyelesaikan suatu masalah." },
        { q: "Sebutkan 3 struktur dasar pemrograman!", a: "Sequential (urutan), Selection / percabangan (if else), Looping / perulangan" },
        { q: "Apa yang dimaksud dengan variabel?", a: "Variabel adalah tempat untuk menyimpan data yang nilainya dapat berubah selama program berjalan. Contoh: nilai = 80" },
        { q: "Jelaskan perbedaan integer, float, and string!", a: "Integer: bilangan bulat (10, 20). Float: bilangan desimal (3.14, 2.5). String: teks atau karakter (\"Halo\")" },
        { q: "Apa fungsi percabangan (if else)?", a: "Untuk menentukan tindakan berdasarkan kondisi tertentu." },
        { q: "Jelaskan perbedaan perulangan for dan while!", a: "For digunakan jika jumlah perulangan sudah diketahui. While digunakan jika perulangan bergantung pada kondisi." },
        { q: "Buat algoritma menghitung luas persegi panjang!", a: "1. Masukkan panjang, 2. Masukkan lebar, 3. Hitung luas = panjang × lebar, 4. Tampilkan hasil luas" },
        { q: "Apa yang dimaksud dengan flowchart?", a: "Flowchart adalah diagram yang menggambarkan langkah-langkah algoritma menggunakan simbol-simbol tertentu." },
        { q: "Buatlah contoh kode if else sederhana!", a: "if nilai >= 75:\n   print(\"Lulus\")\nelse:\n   print(\"Tidak Lulus\")" },
        { q: "Mengapa algoritma penting sebelum coding?", a: "Agar program lebih terstruktur, mudah dipahami, dan meminimalkan kesalahan saat coding." },
    ]

    for (let i = 0; i < essayData.length; i++) {
        const item = essayData[i]
        await prisma.question.create({
            data: {
                packageId: pkg.id,
                text: `<p>${item.q}</p>`,
                type: 'ESSAY',
                correctAnswer: item.a,
                weight: 5,
                order: pgData.length + i + 1
            }
        })
    }

    console.log('--- Seeding Completed Successfully ---')
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
