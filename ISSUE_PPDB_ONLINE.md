# 🔄 ISSUE: Implementasi Modul PPDB Online (Full Non-Dapodik)

Dokumen ini merincikan alur kerja (*Workflow*) dan spesifikasi teknis untuk pengembangan modul Penerimaan Peserta Didik Baru (PPDB) mandiri tanpa integrasi langsung ke database Dapodik pusat. Fokus utama adalah pada validasi manual admin dan mesin seleksi otomatis.

---

## 🛠 Alur Pengguna (User Flow)

### 1. Registrasi & Autentikasi
*   **Registrasi Akun**: Calon pendaftar membuat akun menggunakan NIK (sebagai ID unik), Nama, Email/No HP, dan Password.
*   **Keamanan**: Implementasi validasi format NIK dan cek duplikasi di database lokal.
*   **Login**: Akses ke dashboard khusus pendaftar (berbeda dengan dashboard dashboard siswa/guru).

### 2. Pengisian Data & Berkas
*   **Input Data Calon Siswa**:
    *   **Pribadi**: Nama, TTL, Jenis Kelamin, Alamat (Koordinat Lat/Long).
    *   **Keluarga**: No KK, Nama Orang Tua, Penghasilan.
    *   **Akademik**: Sekolah Asal, Alamat Sekolah, Tahun Lulus.
*   **Upload Dokumen**: Pengunggahan file KK, Akta Lahir, Ijazah/SKL, dan bukti pendukung jalur pendaftaran.

### 3. Jalur Pendaftaran & Seleksi
*   **Pemilihan Jalur**: 
    *   **Zonasi**: Berdasarkan jarak tempat tinggal.
    *   **Prestasi**: Berdasarkan nilai raport/sertifikat.
    *   **Afirmasi**: Berdasarkan status ekonomi/disabilitas.
    *   **Mutasi**: Berdasarkan pindah tugas orang tua.
*   **Seleksi Engine**: Sistem menghitung ranking secara *real-time* berdasarkan aturan bobot tiap jalur.

### 4. Verifikasi & Pengumuman
*   **Verifikasi Admin (Kritikal)**: Admin memeriksa kesesuaian berkas fisik (digital) dengan input data. Jika tidak valid, admin berhak menolak pendaftaran dengan alasan.
*   **Pengumuman**: Halaman hasil seleksi yang menampilkan status "Diterima" atau "Ditolak" serta posisi ranking terakhir.
*   **Daftar Ulang**: Konfirmasi kehadiran dan pembuatan NIS (Nomor Induk Siswa) secara otomatis bagi yang lulus.

---

## 📊 Perbandingan Sistem

| Aspek | PPDB Mandiri (Sistem Ini) | PPDB Terintegrasi Dapodik |
| :--- | :--- | :--- |
| **Validasi Data** | Manual oleh Admin (Checklist) | Otomatis via API Pusat |
| **Data Sekolah Asal** | Input bebas oleh User | Terpilih dari Master Data Nasional |
| **Risiko Fraud** | Tinggi (Butuh ketelitian admin) | Rendah (Data sudah terverifikasi) |
| **Fleksibilitas** | Tinggi (Bisa kustom aturan lokal) | Terbatas (Mengikuti aturan kementerian) |

---

## ⚙️ Rencana Teknis (Technical Plan)

### 1. Database Schema (Prisma)
Penambahan beberapa model utama:
*   `ppdb_user`: Untuk akun pendaftar.
*   `ppdb_application`: Menyimpan pilihan jalur, sekolah, dan status pendaftaran.
*   `ppdb_document`: Metadata file yang diunggah.
*   `ppdb_selection_log`: Rekam jejak perhitungan nilai/jarak untuk audit.

### 2. Fitur Anti-Kecurangan (Anti-Fraud)
1.  **Validasi NIK Unik**: 1 NIK hanya bisa digunakan untuk 1 pendaftaran.
2.  **Validasi Tanggal KK**: Menandai jika KK diterbitkan kurang dari 1 tahun (untuk zonasi).
3.  **Watermark Otomatis**: Memberi watermark pada dokumen yang diunggah untuk mencegah penggunaan ulang di luar sistem.
4.  **Audit Trail**: Mencatat setiap perubahan data yang dilakukan oleh user maupun admin.

### 3. Mesin Seleksi (Selection Engine)
*   **Geospatial**: Penggunaan formula *Haversine* atau Google Maps API untuk menghitung jarak alamat ke sekolah pilihan.
*   **Ranking Queue**: Menggunakan sistem antrean atau cache (Redis) untuk memastikan ranking tetap cepat meskipun data ribuan.

---

## 🧱 Tahapan Pengembangan (Roadmap)
1.  [ ] Perancangan Schema Database & Relasi, student -> user, guardian -> parent, dan menambahkan relasi lainnya sesuai kebutuhan, status student (ppdb, active, alumni, leave)
2.  [ ] Pembuatan modul Registrasi & Auth Pendaftaran, bisa menggunakan email atau no hp, masuk dari landingpage public web. tidak perlu login terlebih dahulu atau mulai masuk dari halaman http://localhost:3000/ (root) tambahkan modul masuk ppdb online yg sebelumnya tidak ada. sebelum masuk halaman pendaftaran tampilkandulu halaman informasi alur, syarat ppdb, info sekolah, info rombel, info biaya, alur daftar ulang, jika sudah klik "Pendaftaran" baru masuk ke halaman login (bisa di setting oleh admin)
3.  [ ] Form Input Data & Upload Berkas (Dropzone), 
4.  [ ] Panel Verifikasi Admin (Checklist System), [Perlu Diubah: Tambahkan Admin "Operator PPDB"]
5.  [ ] Implementasi Logika Ranking & Jarak.
6.  [ ] Dashboard Pengumuman & Fitur Daftar Ulang.
7.  [ ] Landing Page PPDB Online (bisa diakses oleh umum).
8.  [ ] Halaman Info Sekolah

Sumber : 
https://chatgpt.com/share/69ee6ad2-9438-839e-981d-f0a0a7cd5477