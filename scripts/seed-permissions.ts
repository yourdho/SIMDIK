import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const permissionsList = [
    { name: "Menu Dashboard", description: "Akses ke halaman Dashboard utama" },
    { name: "Menu Data Siswa", description: "Akses ke manajemen data siswa" },
    { name: "Menu Jadwal Pelajaran", description: "Akses ke pengaturan jadwal pelajaran" },
    { name: "Menu Scan Kehadiran", description: "Akses ke fitur scan kehadiran siswa/guru" },
    { name: "Menu Absensi KBM", description: "Akses ke rekap absensi kegiatan belajar mengajar" },
    { name: "Menu Kenaikan Kelas", description: "Akses ke fitur kenaikan dan kelulusan siswa" },
    { name: "Menu Tagihan & SPP", description: "Akses ke manajemen tagihan dan pembayaran SPP" },
    { name: "Menu Transaksi", description: "Akses ke riwayat transaksi keuangan" },
    { name: "Menu Pembayaran Hutang", description: "Akses ke manajemen pembayaran hutang/piutang" },
    { name: "Menu Kas & Dana BOS", description: "Akses ke manajemen kas sekolah dan dana BOS" },
    { name: "Menu Dompet Siswa", description: "Akses ke manajemen tabungan/deposit utama siswa" },
    { name: "Menu Tabungan Siswa", description: "Akses ke manajemen dan mutasi tabungan murni siswa" },
    { name: "Menu Laporan Keuangan", description: "Akses ke laporan keuangan rinci sekolah" },
    { name: "Menu Data Guru & Staff", description: "Akses ke manajemen data kepegawaian" },
    { name: "Menu Absensi Pegawai", description: "Akses ke rekap absensi pegawai" },
    { name: "Menu Persetujuan Cuti", description: "Akses ke halaman validasi dan persetujuan pengajuan cuti pegawai" },
    { name: "Menu Kantin / Toko", description: "Akses ke Point of Sale (POS) kantin/toko" },
    { name: "Menu Persediaan Barang", description: "Akses ke manajemen stok/persediaan barang" },
    { name: "Menu Bank Soal", description: "Akses ke manajemen bank soal ujian" },
    { name: "Menu Sesi Ujian", description: "Akses ke pengaturan sesi ujian CBT" },
    { name: "Menu Monitoring Live", description: "Akses ke fitur monitoring ujian secara real-time" },
    { name: "Menu Hasil Ujian", description: "Akses ke rekap hasil dan nilai ujian" },
    { name: "Menu Master Data", description: "Akses ke pengaturan master data sistem (kelas, pelajaran, dll)" },
    { name: "Menu Cetak Kartu", description: "Akses ke fitur cetak kartu tanda pengenal sekolah" },
    { name: "Menu WhatsApp Gateway", description: "Akses ke pengaturan WhatsApp API / Server Gateway" },
    { name: "Menu Manajemen Akses", description: "Akses ke pengaturan Role, User, dan Hak Akses System" },
    { name: "Menu Aktivitas User", description: "Akses ke pemantauan log aktivitas/interaksi user" },
    { name: "Menu System Logs", description: "Akses ke log Error/Peringatan teknis di dalam sistem" },
    { name: "Menu Notifikasi HP", description: "Akses ke log aktifitas Push Notification web (PWA)" },
    { name: "Menu Pengaturan", description: "Akses ke pengaturan profil sekolah umum" },
]

async function main() {
    console.log('Seeding permissions...')

    // Cleanup: Remove old permissions not in our new list to avoid confusion
    const newPermissionNames = permissionsList.map(p => p.name)
    const cleanup = await prisma.permission.deleteMany({
        where: {
            name: { notIn: newPermissionNames }
        }
    })
    if (cleanup.count > 0) {
        console.log(`🗑️ Cleaned up ${cleanup.count} old permissions.`)
    }

    const permissionIds = []

    for (const p of permissionsList) {
        const created = await prisma.permission.upsert({
            where: { name: p.name },
            update: { description: p.description },
            create: p
        })
        permissionIds.push({ id: created.id })
        console.log(`✓ ${created.name}`)
    }

    // Attach ALL permissions to SUPER_ADMIN
    const superAdmin = await prisma.role.findFirst({ where: { name: 'SUPER_ADMIN' } })
    if (superAdmin) {
        await prisma.role.update({
            where: { id: superAdmin.id },
            data: {
                permission: {
                    set: permissionIds
                }
            }
        })
        console.log('Attached all permissions to SUPER_ADMIN')
    }

    // Attach ALL permissions to ADMIN
    const adminRole = await prisma.role.findFirst({ where: { name: 'ADMIN' } })
    if (adminRole) {
        await prisma.role.update({
            where: { id: adminRole.id },
            data: {
                permission: {
                    set: permissionIds
                }
            }
        })
        console.log('Attached all permissions to ADMIN')
    }
    
    // Keuangan role assignment with new names
    const keuanganRole = await prisma.role.findFirst({ where: { name: 'KEUANGAN' } })
    if (keuanganRole) {
        const selectedNames = [
            'Menu Tagihan & SPP', 
            'Menu Transaksi', 
            'Menu Pembayaran Hutang', 
            'Menu Kas & Dana BOS', 
            'Menu Dompet Siswa', 
            'Menu Tabungan Siswa', 
            'Menu Laporan Keuangan',
            'Menu Data Siswa',
            'Menu Kantin / Toko',
            'Menu Persediaan Barang'
        ]
        const perms = await prisma.permission.findMany({
            where: { name: { in: selectedNames } }
        })
        await prisma.role.update({
            where: { id: keuanganRole.id },
            data: {
                permission: {
                    set: perms.map(p => ({ id: p.id }))
                }
            }
        })
        console.log('Attached selected permissions to KEUANGAN')
    }

    console.log('Done seeding permissions!')
}

main().catch(console.error).finally(() => prisma.$disconnect())
