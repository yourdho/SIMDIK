import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const templates = [
        {
            name: 'Notifikasi Absensi',
            slug: 'attendance_notification',
            content: '*Sistem Kehadiran Sekolah*\n\nYth Orang Tua Siswa,\nPutra/Putri anda atas nama: *{{nama}}*\nStatus Kehadiran: *{{status}}*\nPada jam: {{jam}}\nHari/Tgl: {{tgl}}\n\nMohon pastikan anak anda belajar dengan rajin. Terima kasih.'
        },
        {
            name: 'Notifikasi Belanja Kantin',
            slug: 'sale_notification',
            content: '*Sistem Tabungan Sekolah*\n\nInformasi Belanja Siswa:\nNama: *{{nama}}*\nTotal Belanja: *{{total}}*\nHari/Tgl: {{tgl}}\n\nJika ini bukan transaksi anak anda, segera lapor sekolah. Terima kasih.'
        },
        {
            name: 'Notifikasi Tabungan',
            slug: 'savings_notification',
            content: '*Sistem Tabungan Sekolah*\n\nInformasi Transaksi Tabungan:\nNama: *{{nama}}*\nTipe Transaksi: *{{tipe}}*\nJumlah: *{{jumlah}}*\nHari/Tgl: {{tgl}}\nSaldo Sisa: *{{saldo}}*\n\nTerima kasih telah menabung.'
        },
        {
            name: 'Notifikasi Pembayaran Tagihan',
            slug: 'bill_payment_notification',
            content: '*Sistem Pembayaran Sekolah*\n\nTerima kasih, pembayaran telah diterima:\nNama: *{{nama}}*\nJumlah: *{{jumlah}}*\nHari/Tgl: {{tgl}}\nSisa Tagihan: *{{sisa}}*\n\nTerima kasih.'
        },
        {
            name: 'Notifikasi Hasil Ujian',
            slug: 'exam_result_notification',
            content: '*Sistem Informasi Akademik*\n\nHasil ujian telah tersedia:\nNama: *{{nama}}*\nMata Pelajaran: *{{mapel}}*\nNilai: *{{nilai}}*\n\nSilakan cek di aplikasi mobile siswa. Terima kasih.'
        },
        {
            name: 'Notifikasi Tagihan Jatuh Tempo',
            slug: 'bill_due_notification',
            content: '*Sistem Tagihan Sekolah*\n\nYth Wali Siswa,\nKami informasikan tagihan siswa berikut:\nNama: *{{nama}}*\nTagihan: *{{tagihan}}*\nJumlah: *{{jumlah}}*\nJatuh Tempo: *{{tgl}}*\n\nMohon segera lakukan pembayaran. Terima kasih.'
        }
    ];

    for (const t of templates) {
        await prisma.wa_template.upsert({
            where: { slug: t.slug },
            update: {},
            create: {
                name: t.name,
                slug: t.slug,
                content: t.content,
                isActive: true
            }
        });
    }

    console.log('WA Templates seeded!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
