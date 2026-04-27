# 🔄 ISSUE: Struktur Database PPDB Online (Scalable Schema)

Perencanaan pemisahan tabel database untuk modul PPDB Online guna memastikan arsitektur yang lebih *scalable* dan rapi, mengadopsi standar sistem SaaS. Field menggunakan format penamaan standar Prisma (camelCase) untuk konsistensi dengan tabel lainnya.

---

## 🧾 1. Data Identitas Calon Siswa (`PpdbStudent` / `ppdb_student`)
- `id` (PK)
- `registrationNumber`
- `fullName`
- `gender`
- `placeOfBirth`
- `dateOfBirth`
- `religion`
- `citizenship`
- `nik`
- `nisn`
- `childOrder` (anak ke-)
- `numberOfSiblings` (jumlah saudara)
- `childStatus` (kandung/tiri/angkat)

## 🏠 2. Data Alamat (`PpdbAddress` / `ppdb_address`)
- `id` (PK)
- `studentId` (FK)
- `fullAddress`
- `hamlet` (dusun/kampung)
- `rt`
- `rw`
- `village` (desa/kelurahan)
- `subDistrict` (kecamatan)
- `city` (kota/kabupaten)
- `province`
- `postalCode`
- `distanceToSchool`

## 👨👩👧 3. Data Orang Tua / Wali (`PpdbParent` / `ppdb_parent`)
- `id` (PK)
- `studentId` (FK)
**Ayah (Father)**
- `fatherName`
- `fatherNik`
- `fatherOccupation`
- `fatherIncome`
- `fatherEducation`
**Ibu (Mother)**
- `motherName`
- `motherNik`
- `motherOccupation`
- `motherIncome`
- `motherEducation`
**Wali (Guardian - opsional)**
- `guardianName`
- `guardianOccupation`
- `guardianRelationship`
- `guardianPhone`

## 📞 4. Kontak
*(Disarankan masuk ke tabel `PpdbStudent` atau `PpdbParent`)*
- `studentPhone`
- `parentPhone`
- `email` (opsional)

## 🏫 5. Data Sekolah Asal (`PpdbPreviousSchool` / `ppdb_previous_school`)
- `id` (PK)
- `studentId` (FK)
- `schoolName`
- `npsn`
- `schoolAddress`
- `graduationYear`
- `diplomaNumber` (no ijazah)
- `averageScore`
- `unScore` (jika masih digunakan)

## 📊 6. Data Pendaftaran (`PpdbRegistrationDetail` / `ppdb_registration_detail`)
- `id` (PK)
- `studentId` (FK)
- `registrationPath` (zonasi / prestasi / afirmasi / dll)
- `majorChoiceId` (FK ke jurusan - khusus SMK)
- `batch` (gelombang)
- `registrationDate`
- `registrationStatus` (baru / verifikasi / diterima / ditolak)
- `userInputBy` (admin/operator)

## 🧪 7. Data Seleksi (`PpdbSelectionScore` / `ppdb_selection_score` - opsional)
- `id` (PK)
- `studentId` (FK)
- `testScore`
- `interviewScore`
- `academicScore`
- `achievementScore`
- `totalScore`
- `ranking`

## 🏆 8. Data Prestasi (`PpdbAchievement` / `ppdb_achievement` - opsional)
- `id` (PK)
- `studentId` (FK)
- `achievementType`
- `level` (kab/kota/prov/nasional)
- `competitionName`
- `year`
- `rank` (juara)

## 📎 9. Berkas Upload (`PpdbDocument` / `ppdb_document`)
- `id` (PK)
- `studentId` (FK)
- `studentPhotoUrl`
- `kkUrl`
- `birthCertificateUrl`
- `diplomaUrl`
- `reportCardUrl`
- `otherDocumentUrl`

## ⚙️ 10. Data Sistem
*(Sistem logging standar untuk setiap tabel di atas)*
- `createdAt`
- `updatedAt`
- `createdBy`
- `isActive`

---

### 🔥 Catatan Penting
- **Untuk SMK** → Tambahkan tabel/relasi `Major` (jurusan).
- **Untuk SMP** → Biasanya tanpa penjurusan.
- **Pemisahan Tabel** → Memisahkan tabel `Student`, `Parent`, `PreviousSchool`, dan `RegistrationDetail` adalah langkah kritikal untuk memastikan struktur database *scalable* dan mendukung arsitektur multi-tenant/SaaS di masa depan.
