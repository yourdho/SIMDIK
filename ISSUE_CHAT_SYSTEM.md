# Issue / Feature Request: Sistem Live Chat & FAQ Assistance

## 📌 Deskripsi Fitur
Pengembangan fitur **Live Chat** pada sistem Cahaya Qolbu untuk meningkatkan layanan bantuan kepada Orang Tua/Siswa. Fitur ini akan mengadopsi sistem *hybrid*:
1.  **Level 1: FAQ Bot Automation** - Menampilkan informasi instan (FAQ/Info Rekening/Cara Bayar) tanpa admin.
2.  **Level 2: Live Support** - Menghubungkan user dengan Admin secara real-time melalui sistem Socket/Real-time database.

## 👥 Alur Fungsional

### 1. Sisi User (Orang Tua / Siswa)
- **Widget Mengambang (Floating Widget):** Muncul di pojok kanan bawah dashboard.
- **Menu FAQ Awal:** Saat dibuka, menampilkan tombol pilihan cepat (Misal: "Cara Bayar SPP", "Info Donasi", "Lupa Password").
- **Otomasi Jawaban:** Begitu diklik, sistem langsung membalas dengan teks/gambar/link yang sudah diatur.
- **Hubungi Admin:** Jika FAQ tidak menjawab, user klik "Hubungi Admin" untuk memulai percakapan langsung.

### 2. Sisi Admin (Customer Service / Helpdesk)
- **Dashboard Pesan Masuk:** Antarmuka khusus admin untuk melihat chat aktif dari berbagai user.
- **Notifikasi Real-time:** Admin mendapat pemberitahuan instan saat ada pesan masuk baru.
- **Manajemen FAQ:** Halaman setting untuk menambah/mengubah daftar pertanyaan dan jawaban otomatis.

---

## 🛠 Rencana Teknis (Technical Plan)

1.  **Arsitektur Real-time (Pilih Salah Satu):**
    *   **Opsi A (Supabase Realtime):** Menggunakan fitur *broadcast/presence* dari Supabase (Efisien jika DB sudah di Supabase).
    *   **Opsi B (Pusher.com):** Sebagai perantara socket yang sangat stabil untuk Next.js Serverless.

2.  **Database Schema (Prisma):**
    *   **Model `FaqChat`**: Menyimpan data `question`, `answer`, `order`.
    *   **Model `ChatConversation`**: Menampung sesi chat antara `studentId` dan `Admin`.
    *   **Model `ChatMessage`**: Isi pesan (`senderId`, `content`, `isRead`, `createdAt`).

3.  **UI Components:**
    *   `ChatWidget.tsx`: Komponen utama di layout dashboard.
    *   `FaqBotLayout.tsx`: Tampilan daftar pertanyaan awal.
    *   `LiveChatRoom.tsx`: Antarmuka percakapan (bubble chat).

4.  **Optimasi & Efisiensi:**
    *   Sistem Socket hanya diaktifkan saat user masuk ke mode "Live Support" untuk menghemat resource.
    *   Menggunakan *Optimistic Updates* agar chat terasa instan tanpa loading.

## ✅ Acceptance Criteria (Target Selesai)
- [ ] Tersedia widget chat di pojok kanan bawah dashboard user.
- [ ] Tombol FAQ berfungsi memberikan jawaban otomatis dari database.
- [ ] Tombol "Hubungi Admin" membuka jalur komunikasi real-time.
- [ ] Admin bisa membalas pesan dan diterima secara instan oleh user tanpa ganti halaman.
- [ ] Notifikasi pesan masuk muncul di sisi admin.
