import fs from 'fs'
import path from 'path'

const sidebarPath = path.join(process.cwd(), 'src/components/layout/Sidebar.tsx')
let content = fs.readFileSync(sidebarPath, 'utf8')

const replacements = [
    { label: '"Jadwal Pelajaran"', perm: '"academic:schedule"' },
    { label: '"Absensi KBM"', perm: '"academic:attendance"' },
    { label: '"E-Raport"', perm: '"academic:raport"' },
    { label: '"Kenaikan Kelas"', perm: '"academic:promotion"' },

    { label: '"Bank Soal"', perm: '"assessment:packages"' },
    { label: '"Sesi Ujian"', perm: '"assessment:sessions"' },
    { label: '"Monitoring Live"', perm: '"assessment:monitoring"' },
    { label: '"Hasil Ujian"', perm: '"assessment:results"' },

    { label: '"Data Siswa"', perm: '"student:data"' },
    { label: '"PPDB Online"', perm: '"student:ppdb"' },
    { label: '"Konseling & Catatan"', perm: '"student:counseling"' },

    { label: '"Data Guru & Staff"', perm: '"staff:data"' },
    { label: '"Absensi Pegawai"', perm: '"staff:attendance"' },

    { label: '"Tagihan & SPP"', perm: '"finance:bills"' },
    { label: '"Transaksi"', perm: '"finance:transactions"' },
    { label: '"Pembayaran Hutang"', perm: '"finance:debts"' },
    { label: '"Kas & Dana BOS"', perm: '"finance:cash"' },
    { label: '"Tabungan & Deposit"', perm: '"finance:savings"' },
    { label: '"Laporan Keuangan"', perm: '"finance:reports"' },

    { label: '"Kantin / Toko"', perm: '"sales:store"' },
    { label: '"Data Barang"', perm: '"inventory:products"' },
    { label: '"Persediaan Barang"', perm: '"inventory:stock"' },

    { label: '"Master Data"', perm: '"system:academic_year"' }, // Or another
    { label: '"Cetak Kartu"', perm: '"system:academic_year"' }, // Combine or add
    { label: '"Pengaturan"', perm: '"system:web_settings"' },
    { label: '"Manajemen Akses"', perm: '"system:access_control"' },
]

for (const rep of replacements) {
    const regex = new RegExp(`(label:\\s*${rep.label},[\\s\\S]*?active:\\s*.*?)(,)`, 'g')
    content = content.replace(regex, `$1,\n                    permission: ${rep.perm}`)
}

fs.writeFileSync(sidebarPath, content)
console.log('Sidebar.tsx updated with permissions!')
