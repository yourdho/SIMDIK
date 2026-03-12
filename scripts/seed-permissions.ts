import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const permissionsList = [
    // Akademik
    { name: 'academic:schedule', description: 'Akses menu Jadwal Pelajaran' },
    { name: 'academic:attendance', description: 'Akses menu Absensi KBM' },
    { name: 'academic:raport', description: 'Akses menu E-Raport' },
    { name: 'academic:promotion', description: 'Akses menu Kenaikan Kelas' },

    // Ujian & CBT
    { name: 'assessment:packages', description: 'Akses menu Bank Soal' },
    { name: 'assessment:sessions', description: 'Akses menu Sesi Ujian' },
    { name: 'assessment:monitoring', description: 'Akses menu Monitoring Live' },
    { name: 'assessment:results', description: 'Akses menu Hasil Ujian' },

    // Kesiswaan
    { name: 'student:data', description: 'Akses menu Data Siswa' },
    { name: 'student:ppdb', description: 'Akses menu PPDB Online' },
    { name: 'student:counseling', description: 'Akses menu Konseling & Catatan' },

    // Kepegawaian
    { name: 'staff:data', description: 'Akses menu Data Guru & Staff' },
    { name: 'staff:attendance', description: 'Akses menu Absensi Pegawai' },

    // Keuangan
    { name: 'finance:bills', description: 'Akses menu Tagihan & SPP' },
    { name: 'finance:transactions', description: 'Akses menu Transaksi' },
    { name: 'finance:debts', description: 'Akses menu Pembayaran Hutang' },
    { name: 'finance:cash', description: 'Akses menu Kas & Dana BOS' },
    { name: 'finance:savings', description: 'Akses menu Tabungan & Deposit' },
    { name: 'finance:reports', description: 'Akses menu Laporan Keuangan' },

    // Unit Usaha
    { name: 'sales:store', description: 'Akses menu Kantin / Toko' },
    { name: 'inventory:products', description: 'Akses menu Data Barang' },
    { name: 'inventory:stock', description: 'Akses menu Persediaan Barang' },

    // Sistem
    { name: 'system:academic_year', description: 'Akses menu Tahun Akademik & Smt' },
    { name: 'system:levels_majors', description: 'Akses menu Tingkat & Jurusan' },
    { name: 'system:subjects', description: 'Akses menu Mata Pelajaran' },
    { name: 'system:web_settings', description: 'Akses menu Pengaturan Web' },
    { name: 'system:access_control', description: 'Akses menu Hak Akses' },
]

async function main() {
    console.log('Seeding permissions...')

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
    
    // Keuangan get finance + maybe some student view
    const keuanganRole = await prisma.role.findFirst({ where: { name: 'KEUANGAN' } })
    if (keuanganRole) {
        const financePerms = await prisma.permission.findMany({
            where: { name: { startsWith: 'finance:' } }
        })
        const otherPerms = await prisma.permission.findMany({
            where: { name: { in: ['student:data', 'sales:store', 'inventory:products', 'inventory:stock'] } }
        })
        await prisma.role.update({
            where: { id: keuanganRole.id },
            data: {
                permission: {
                    set: [...financePerms, ...otherPerms].map(p => ({ id: p.id }))
                }
            }
        })
        console.log('Attached selected permissions to KEUANGAN')
    }

    console.log('Done seeding permissions!')
}

main().catch(console.error).finally(() => prisma.$disconnect())
