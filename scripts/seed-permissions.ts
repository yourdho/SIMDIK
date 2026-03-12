import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const permissionsList = [
    // Akademik
    { name: 'Jadwal Pelajaran', description: 'Akses menu Jadwal Pelajaran' },
    { name: 'Absensi KBM', description: 'Akses menu Absensi KBM' },
    { name: 'E-Raport', description: 'Akses menu E-Raport' },
    { name: 'Kenaikan Kelas', description: 'Akses menu Kenaikan Kelas' },

    // Ujian & CBT
    { name: 'Bank Soal', description: 'Akses menu Bank Soal' },
    { name: 'Sesi Ujian', description: 'Akses menu Sesi Ujian' },
    { name: 'Monitoring Live', description: 'Akses menu Monitoring Live' },
    { name: 'Hasil Ujian', description: 'Akses menu Hasil Ujian' },

    // Kesiswaan
    { name: 'Data Siswa', description: 'Akses menu Data Siswa' },
    { name: 'PPDB Online', description: 'Akses menu PPDB Online' },
    { name: 'Konseling & Catatan', description: 'Akses menu Konseling & Catatan' },

    // Kepegawaian
    { name: 'Data Guru & Staff', description: 'Akses menu Data Guru & Staff' },
    { name: 'Absensi Pegawai', description: 'Akses menu Absensi Pegawai' },

    // Keuangan
    { name: 'Tagihan & SPP', description: 'Akses menu Tagihan & SPP' },
    { name: 'Transaksi', description: 'Akses menu Transaksi' },
    { name: 'Pembayaran Hutang', description: 'Akses menu Pembayaran Hutang' },
    { name: 'Kas & Dana BOS', description: 'Akses menu Kas & Dana BOS' },
    { name: 'Tabungan & Deposit', description: 'Akses menu Tabungan & Deposit' },
    { name: 'Laporan Keuangan', description: 'Akses menu Laporan Keuangan' },

    // Unit Usaha
    { name: 'Kantin / Toko', description: 'Akses menu Kantin / Toko' },
    { name: 'Data Barang', description: 'Akses menu Data Barang' },
    { name: 'Persediaan Barang', description: 'Akses menu Persediaan Barang' },

    // Sistem
    { name: 'Master Data', description: 'Akses menu Master Data' },
    { name: 'Cetak Kartu', description: 'Akses menu Cetak Kartu' },
    { name: 'Pengaturan', description: 'Akses menu Pengaturan' },
    { name: 'Manajemen Akses', description: 'Akses menu Manajemen Akses' },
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
            'Tagihan & SPP', 
            'Transaksi', 
            'Pembayaran Hutang', 
            'Kas & Dana BOS', 
            'Tabungan & Deposit', 
            'Laporan Keuangan',
            'Data Siswa',
            'Kantin / Toko',
            'Data Barang',
            'Persediaan Barang'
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
