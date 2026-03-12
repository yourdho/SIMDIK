import * as fs from 'fs'
import * as path from 'path'

const filePath = path.join(process.cwd(), 'src/components/layout/Sidebar.tsx')
let content = fs.readFileSync(filePath, 'utf8')

// Replace all old permission: "xxx:yyy" with Indonesian sidebar names
const permMap: Record<string, string> = {
    '"academic:schedule"': '"Jadwal Pelajaran"',
    '"academic:attendance"': '"Absensi KBM"',
    '"academic:raport"': '"E-Raport"',
    '"academic:promotion"': '"Kenaikan Kelas"',
    '"assessment:packages"': '"Bank Soal"',
    '"assessment:sessions"': '"Sesi Ujian"',
    '"assessment:monitoring"': '"Monitoring Live"',
    '"assessment:results"': '"Hasil Ujian"',
    '"student:data"': '"Data Siswa"',
    '"student:ppdb"': '"PPDB Online"',
    '"student:counseling"': '"Konseling & Catatan"',
    '"staff:data"': '"Data Guru & Staff"',
    '"staff:attendance"': '"Absensi Pegawai"',
    '"finance:bills"': '"Tagihan & SPP"',
    '"finance:transactions"': '"Transaksi"',
    '"finance:debts"': '"Pembayaran Hutang"',
    '"finance:cash"': '"Kas & Dana BOS"',
    '"finance:savings"': '"Tabungan & Deposit"',
    '"finance:reports"': '"Laporan Keuangan"',
    '"sales:store"': '"Kantin / Toko"',
    '"inventory:products"': '"Data Barang"',
    '"inventory:stock"': '"Persediaan Barang"',
    '"system:academic_year"': '"Master Data"',
    '"system:web_settings"': '"Pengaturan"',
    '"system:access_control"': '"Manajemen Akses"',
}

for (const [old, newVal] of Object.entries(permMap)) {
    content = content.split(old).join(newVal)
}

// Fix Cetak Kartu which had same system:academic_year
content = content.replace(/label: "Cetak Kartu",\s*\n\s*href: "\/dashboard\/master\/cards",\s*\n\s*icon: IdCard,\s*\n\s*active: pathname\.startsWith\("\/dashboard\/master\/cards"\),\s*\n\s*permission: "Master Data"/, 
    `label: "Cetak Kartu",\n                    href: "/dashboard/master/cards",\n                    icon: IdCard,\n                    active: pathname.startsWith("/dashboard/master/cards"),\n                    permission: "Cetak Kartu"`)

fs.writeFileSync(filePath, content)
console.log('Permission names updated to Indonesian!')
