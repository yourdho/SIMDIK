import { z } from "zod"

export const StudentSchema = z.object({
    name: z.string().min(2, "Nama minimal 2 karakter"),
    nis: z.string().min(3, "NIS minimal 3 karakter"),
    nisn: z.string().optional().nullable(),
    rombelId: z.string().min(1, "Pilih Rombel"),
    academicYearId: z.string().min(1, "Pilih Tahun Ajaran"),

    // User Credentials
    username: z.string().optional().nullable(),
    password: z.string().optional().nullable(),

    // Identitas Pribadi
    gender: z.string().optional().nullable(),
    pob: z.string().optional().nullable(),
    dob: z.preprocess((val) => {
        if (!val || val === "") return undefined;
        return typeof val === "string" ? new Date(val) : val;
    }, z.date().optional().nullable()),
    religion: z.string().optional().nullable(),
    nationality: z.string().optional().nullable(),
    address: z.string().optional().nullable(),

    // Kontak
    phone: z.string().optional().nullable(),
    email: z.string().email("Format email tidak valid").optional().nullable().or(z.literal("")),

    // Orang Tua / Wali
    fatherName: z.string().optional().nullable(),
    motherName: z.string().optional().nullable(),
    guardianName: z.string().optional().nullable(),
    parentJob: z.string().optional().nullable(),
    parentPhone: z.string().min(8, "Nomor WhatsApp WAJIB diisi untuk koneksi Gateway"),
    parentAddress: z.string().optional().nullable(),

    // Tambahan
    bloodType: z.string().optional().nullable(),
    healthHistory: z.string().optional().nullable(),
    photo: z.string().optional().nullable(),
})

export const TransactionSchema = z.object({
    amount: z.coerce.number().min(1, "Jumlah harus lebih dari 0"),
    type: z.enum(["IN", "OUT"]),
    category: z.string().min(1, "Kategori harus diisi"),
    categoryId: z.string().optional().nullable(),
    description: z.string().optional(),
    paymentMethod: z.string(),
    studentId: z.string().optional(),
    proofImage: z.string().optional().nullable(),
    referenceNumber: z.string().optional().nullable(),
})

export const BillSchema = z.object({
    title: z.string().min(1, "Judul tagihan harus diisi"),
    amount: z.number().min(1, "Jumlah harus lebih dari 0"),
    type: z.string().min(1, "Kategori harus diisi"),
    dueDate: z.date(),
    status: z.enum(["UNPAID", "PAID", "PARTIAL"]),
})

export const GenerateBillSchema = z.object({
    title: z.string().min(1),
    amount: z.coerce.number().min(1),
    dueDate: z.date(),
    academicYearId: z.string().optional()
})

// Master Data Schemas
export const SchoolLevelSchema = z.object({
    name: z.string().min(2, "Nama minimal 2 karakter"),
    description: z.string().optional()
})

export const ClassSchema = z.object({
    name: z.string().min(1, "Nama kelas harus diisi"),
    schoolLevelId: z.string().min(1, "Pilih Tingkatan"),
    majorId: z.string().optional().nullable()
})

export const AcademicYearSchema = z.object({
    name: z.string().regex(/^\d{4}\/\d{4}$/, "Format harus YYYY/YYYY (contoh: 2025/2026)"),
    isActive: z.boolean()
})

export const SemesterSchema = z.object({
    name: z.string().min(1, "Nama semester harus diisi"),
    academicYearId: z.string().min(1, "Pilih Tahun Ajaran"),
    isActive: z.boolean()
})

export const RombelSchema = z.object({
    name: z.string().min(1, "Nama rombel harus diisi"),
    classId: z.string().min(1, "Pilih Kelas"),
    semesterId: z.string().min(1, "Pilih Semester"),
    majorId: z.string().optional().nullable(),
    homeroomTeacherId: z.string().optional().nullable()
})

export const ProductSchema = z.object({
    name: z.string().min(1, "Nama produk harus diisi"),
    sku: z.string().optional().nullable(),
    category: z.string().min(1, "Kategori harus diisi"),
    price: z.coerce.number().min(0),
    purchasePrice: z.coerce.number().min(0),
    stock: z.coerce.number().min(0),
    description: z.string().optional(),
})

export const SaleSchema = z.object({
    studentId: z.string().optional().nullable(),
    customerName: z.string().optional().nullable(),
    paymentMethod: z.string().min(1, "Pilih metode pembayaran"),
    items: z.array(z.object({
        productId: z.string(),
        quantity: z.number().min(1),
        price: z.number().min(0),
    })).min(1, "Minimal 1 produk harus dipilih")
})

export const BosFundSchema = z.object({
    amount: z.number().min(1, "Jumlah harus lebih dari 0"),
    receivedDate: z.date(),
    stage: z.string().min(1, "Tahap harus diisi"),
    academicYearId: z.string().min(1, "Pilih Tahun Ajaran"),
    description: z.string().optional()
})

export const UserSchema = z.object({
    username: z.string().optional().nullable(),
    password: z.string().optional().nullable(),
    name: z.string().min(2, "Nama minimal 2 karakter"),
    roleId: z.string().optional().nullable(),
    jabatanId: z.string().optional().nullable(),
    nip: z.string().optional().nullable(),
    nik: z.string().optional().nullable(),
    gender: z.string().optional().nullable(),
    pob: z.string().optional().nullable(),
    dob: z.preprocess((val) => {
        if (!val || val === "") return undefined;
        return typeof val === "string" ? new Date(val) : val;
    }, z.date().optional().nullable()),
    religion: z.string().optional().nullable(),
    nationality: z.string().optional().nullable(),
    address: z.string().optional().nullable(),
    phone: z.string().optional().nullable(),
    maritalStatus: z.string().optional().nullable(),
    existingUserId: z.string().optional().nullable(),
})

export const SubjectSchema = z.object({
    name: z.string().min(1, "Nama mata pelajaran harus diisi"),
    code: z.string().min(1, "Kode mata pelajaran harus diisi"),
    description: z.string().optional().nullable(),
})

export const TransactionCategorySchema = z.object({
    name: z.string().min(1, "Nama kategori harus diisi"),
})

export const ScheduleSchema = z.object({
    rombelId: z.string().min(1, "Rombel harus dipilih"),
    subjectId: z.string().min(1, "Mata pelajaran harus dipilih"),
    dayOfWeek: z.coerce.number().min(1).max(7),
    startTime: z.string().min(1, "Jam mulai harus diisi"),
    endTime: z.string().min(1, "Jam selesai harus diisi"),
    teacherId: z.string().optional().nullable(),
})

export const PpdbSchema = z.object({
    registrationNumber: z.string().min(1, "Nomor registrasi harus diisi"),
    name: z.string().min(2, "Nama minimal 2 karakter"),
    gender: z.string().optional().nullable(),
    pob: z.string().optional().nullable(),
    dob: z.preprocess((val) => {
        if (!val || val === "") return undefined;
        return typeof val === "string" ? new Date(val) : val;
    }, z.date().optional().nullable()),
    address: z.string().optional().nullable(),
    phone: z.string().optional().nullable(),
    email: z.string().email("Format email tidak valid").optional().nullable().or(z.literal("")),
    previousSchool: z.string().optional().nullable(),
    status: z.enum(["PENDING", "VERIFIED", "ACCEPTED", "REJECTED"]).default("PENDING"),
    fatherName: z.string().optional().nullable(),
    motherName: z.string().optional().nullable(),
    parentPhone: z.string().optional().nullable(),
    note: z.string().optional().nullable(),
})

