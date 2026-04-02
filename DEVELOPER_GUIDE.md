# Panduan Pengembang (Developer Guide) & Tech Stack

Dokumen ini memuat arsitektur teknis dari sistem informasi "Cahaya Qolbu", serta penjelasan alur data untuk salah satu modul utamanya (Modul Siswa) agar memudahkan *developer* berikutnya untuk memahami cara kerja aplikasi.

## 🛠 Tech Stack Utama

Aplikasi menggunakan pendekatan **Full-Stack Serverless-ready** lewat kerangka dasar T3 Stack versi modifikasi:

1. **Framework Utama (Core)**: 
   - [Next.js (App Directory)](https://nextjs.org/). Berperan ganda sebagai Frontend (merender UI komponen via React) dan Backend internal (menangani validasi logika bisnis via *Server Actions*).
2. **Frontend & Desain UI**:
   - **Tailwind CSS**: Untuk tata letak (layout) modern dan utilitas styling.
   - **Shadcn UI & Radix UI**: Digunakan untuk elemen antarmuka yang kompleks, minimalis, dan sangat interaktif seperti dropdown, tabular navigation, modal, tabel.
   - **Lucide React**: Sebagai standar library perikonan.
3. **Database & ORM**:
   - **MySQL**: Relasional database murni sebagai penyimpanan sentral.
   - **Prisma ORM**: Menjembatani Next.js dan MySQL menggunakan antarmuka pemetaan objek dengan kapabilitas sistem ketik yang sangat kuat (*TypeScript-safe*). Prisma menangani penulisan baris database (*query*) dan mengamankan aplikasi dari injeksi data ilegal.
4. **Keamanan & Autentikasi (Authentication)**:
   - **NextAuth.js (Auth.js)**: Memanajemen otorisasi pengguna dan manajemen sesi menggunakan token enkripsi (JWT/Session Provider). Berfungsi optimal memisahkan area *dashboard* Guru, Keuangan, Admin, maupun Siswa.
5. **Real-time Notifications Engine (Gateway)**:
   - Terdapat mikrolayanan (microservice) kustom bertenagakan Node.js khusus dan terkoneksi di server (*simdik-wa / Baileys*). Digunakan untuk *webhook* notifikasi tagihan atau pemberitahuan pembayaran masuk ke WhatsApp *user*.
6. **Infrastruktur & Server Management**:
   - Semua *runtime* lingkungan server dipayungi oleh alat bernama **PM2** (`ecosystem.config.js`). PM2 merawat dan men-*deploy* aplikasi agar selalu berjalan optimal tanpa interupsi di balik layar *VPS* atau *Server Cloud*.

---

## 🔄 Alur Modul (Contoh: CRUD Data Siswa)

Sistem mengacu pada model satu rute tersentralisasi yang langsung berkomunikasi dengan *Server*. Alur di Modul Siswa berjalan sebagai berikut:

### 1. Database Model & Koneksi
Skema tabel (kolom ID, nama, foto, relasi tunggakan, dsb) didefinisikan pada prisma (bisa dilihat pada folder prisma schema atau diinisialisasi koneksinya melalui `src/lib/prisma.ts`).
Melalui file tersebut aplikasi menyebarkan injeksi klien `prisma.` ke segala penjuru kode, tak perlu lagi menulis kueri murni.

### 2. Logika (Server Actions Controller)
Kode otak (algoritma backend) berjalan 100% aman di server pada file `src/app/dashboard/students/actions.ts`:
- **Read (`getStudents`)**: Berisi skrip yang me-load tabel dari database (`prisma.student.findMany`) dipadu dengan fungsi *filter/search* dan relasi antar tabel (contoh: mengecek relasi di tabel `rombel`).
- **Create (`createStudent`)**: Jika ada request simpan data, fungsi ini menjalankan fitur *Prisma Transaction* mutlak; dimana operasi (1) Upload dan generate file Foto, (2) Registrasi password untuk modul tabel `User` siswa, dan (3) Rekam *profile* ke modul tabel `Student` dilakukan secara paralel agar konsisten.
- **Update (`updateStudent`)**: Modifikasi profil berjalan dengan syarat memastikan pembaruan NIS tidak terduplikasi oleh user eksisting lain.
- **Delete (`deleteStudent`)**: Jika ada instruksi *"Hapus Siswa"*, aplikasi tidak menghapus mentah namun terlebih dulu menyapu bersih *"Anak Data"* yang melekat dari siswa itu di tabel transaksi, tabel ujian, rekaman absen, dsb, untuk mencegah *Foreign Key error* dan menjaga database berintegritas tinggi.

### 3. Tampilan Antarmuka (HTML/UI View)
Presentasi atau tayang luarnya dapat dipantau di `src/app/dashboard/students/page.tsx`:
- Digarap sebagai *React Server Component*. File ini memanggil `getStudents` *controller* secara asinkron (layaknya API transparan).
- Variabel array (kumpulan *record* siswa) yang terpanggil akan dirajut ulang lalu direpresentasikan melalui komponen `<Table>` (Tabel HTML Modifikasi Tipe), `<TableRow>` dan `<StudentAvatar/>` untuk gambar profile-nya.
- Elemen dinamis seperti *"Edit"* form dan *"Delete"* terbungkus komponen mandiri khusus bernama `<StudentActions>` yang siap menjulurkan datanya balik ke dalam *Action Controller* kembali kapan saja di-klik.
