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
