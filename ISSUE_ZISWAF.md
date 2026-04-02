# Issue / Feature Request: Modul ZISWAF (Zakat, Infak, Sodaqoh, Wakap)

## 📌 Deskripsi Fitur
Diperlukan pengembangan modul baru bernama **ZISWAF** pada sistem Cahaya Qolbu untuk mengakomodasi pengelolaan amal sosial keagamaan. Modul ini difokuskan pada manajemen dana santunan/infaq yang bersumber dari Orang Tua siswa, serta dikelola secara khusus oleh entitas Administrasi Infak.

## 👥 Aktor & Alur Fungsional

### 1. Orang Tua Siswa (Penyetor)
- **Modul Setor Infak**: Orang tua membutuhkan antarmuka (*Interface*) khusus pada dashboard mereka untuk melakukan **Setor** dana (Infak/Zakat/Sodaqoh/Wakaf).
- Integrasi bisa berupa input manual pencatatan dana yang diserahkan tunai, maupun fitur potong otomatis (apabila terhubung ke sistem Dompet Siswa).
- **Riwayat Penyaluran**: Menampilkan rekam kapan dan jumlah donasi/infak yang sudah tertunaikan.

### 2. Admin Infak (Wajib Dipegang: Saridona)
- **Role/Akun Spesifik**: Modul verifikasi ini wajib diarahkan ke pengguna dengan identitas admin infak (yakni **Saridona**). Hanya otorisasi ini yang berwenang memvalidasi alur masuknya dana.
- **Validasi Setoran**: Saridona perlu memiliki halaman *Approval* untuk memberikan centang hijau/konfirmasi atas uang tunai/transfer infak yang diajukan oleh Orang Tua.
- **Catatan & Rekapitulasi**: Akun Saridona dapat melihat total rekapitulasi dana ZISWAF yang berhasil dihimpun oleh yayasan/sekolah.

---

## 🛠 Rencana Teknis (Technical Plan)

1. **Prisma Database Schema**:
   * Penambahan Enum baru: `ZiswafCategory` (ZAKAT, INFAK, SODAQAOH, WAKAF).
   * Penambahan Model (Tabel) `ZiswafTransaction` dengan properti: 
     - `id`, `studentId` (Relasi ke siswa/ortu)
     - `amount` (Nominal)
     - `category` (Enum)
     - `status` (PENDING, VALIDATED, REJECTED)
     - `validatedById` (Relasi ke *User*/Admin Saridona) 
     - `createdAt`, `updatedAt`

2. **Perubahan Role / Kewenangan (Access Control)**:
   * Menyiapkan wewenang khusus atau *Permission Flag* agar menu "Admin ZISWAF" hanya muncul di sisi ibu Saridona.

3. **Pages & Server Actions (Next.js)**:
   * `/dashboard/students/ziswaf` - Endpoint bagi orang tua/siswa mengajukan setoran.
   * `/dashboard/ziswaf-manager` - Endpoint bagi Saridona selaku pengelola.
   * Fungsi *Actions*: `submitZiswaf()`, `approveZiswaf(id)`, dan `getZiswafSummary()`.

## ✅ Acceptance Criteria (Target Selesai)
- [ ] Database tabel Ziswaf migrasi sukses tanpa mengganggu tabel keuangan SPP yang ada.
- [ ] Tombol Setor Infak berjalan di portal (Siswa/Orang Tua).
- [ ] Akun milik `Saridona` berhasil masuk ke Dashboard Ziswaf dan merubah status "Tertunda" menjadi "Tervalidasi".
- [ ] (Opsional) Terhubung dengan WhatsApp Gateway: Ketika ortu setor infak, simdik-wa otomatis memberi pesan tanda terima kasih via WhatsApp.
