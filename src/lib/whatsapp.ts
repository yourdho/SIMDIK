import { prisma } from "@/lib/prisma";
import fs from 'fs';
import path from 'path';

const WA_SERVER_URL = process.env.NEXT_PUBLIC_WA_SERVER_URL || "http://127.0.0.1:3202";

function logToFile(msg: string) {
    const logPath = path.join(process.cwd(), 'wa-debug.txt');
    const time = new Date().toISOString();
    fs.appendFileSync(logPath, `[${time}] ${msg}\n`);
}

// 1. Get WhatsApp QR Code Session
export async function getWhatsAppQRCode() {
    try {
        const res = await fetch(`${WA_SERVER_URL}/session/qr/SYSTEM`);
        return await res.json();
    } catch (err) {
        console.error("WA getQRCode Error:", err);
        return { success: false, error: 'WA Server Offline' };
    }
}

// 2. Check WhatsApp Status
export async function checkWhatsAppStatus() {
    try {
        const res = await fetch(`${WA_SERVER_URL}/session/status/SYSTEM`, { cache: 'no-store' });
        const data = await res.json();
        return { ...data, success: true };
    } catch (err) {
        return { status: 'disconnected', success: false };
    }
}

// 3. Disconnect WhatsApp Session
export async function disconnectWhatsApp() {
    try {
        const res = await fetch(`${WA_SERVER_URL}/session/logout/SYSTEM`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        return await res.json();
    } catch (err: any) {
        console.error("WA Disconnect Error:", err);
        return { success: false, error: 'WA Server Offline' };
    }
}

// 4. Send Custom WhatsApp Message
export async function sendWhatsAppMessage(phone: string, message: string) {
    try {
        let cleanPhone = phone.replace(/[^0-9]/g, '');
        if (cleanPhone.startsWith('0')) cleanPhone = '62' + cleanPhone.substring(1);
        if (!cleanPhone.startsWith('62')) cleanPhone = '62' + cleanPhone;

        // Get actual schoolId from env or default to SYSTEM
        const currentSchoolId = process.env.NEXT_PUBLIC_SCHOOL_ID || 'SYSTEM';

        const response = await fetch(`${WA_SERVER_URL}/message/send`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                schoolId: currentSchoolId,
                phone: cleanPhone,
                message: message
            })
        });

        if (!response.ok) {
            return { success: false, error: 'Server WA error' };
        }

        return await response.json();
    } catch (err: any) {
        return { success: false, error: 'WA Server Offline' };
    }
}

// 5. Trigger Attendance Notification
export async function triggerAttendanceNotification(attendanceId: string, type: 'MASUK' | 'KELUAR' = 'MASUK') {
    try {
        const att = await prisma.attendance.findUnique({
            where: { id: attendanceId },
            include: {
                student: {
                    select: {
                        name: true,
                        parentPhone: true,
                        phone: true,
                    }
                }
            }
        });

        if (!att) return;

        // Collect all target numbers
        const phones = [att.student.parentPhone, att.student.phone].filter(Boolean) as string[];
        if (phones.length === 0) return;

        const template = await prisma.wa_template.findUnique({
            where: { slug: 'attendance_notification' }
        });

        if (!template || !template.isActive) return;

        // Determine which time to use
        const timeRef = type === 'KELUAR' ? att.checkOut : att.checkIn;
        const time = timeRef ? new Date(timeRef).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-';
        const date = new Date(att.date).toLocaleDateString('id-ID');
        
        // Custom status display
        const statusDisplay = type === 'MASUK' ? 'MASUK (HADIR)' : 'PULANG / KELUAR';

        const content = template.content
            .replace(/{{nama}}/g, att.student.name)
            .replace(/{{status}}/g, statusDisplay)
            .replace(/{{jam}}/g, time)
            .replace(/{{tgl}}/g, date);

        // Send to available numbers
        for (const phone of phones) {
            await sendWhatsAppMessage(phone, content);
        }
        
        return { success: true };
    } catch (err) {
        console.error("WA Trigger Attendance Error:", err);
    }
}

// 6. Trigger Sale Notification (Belanja Kantin)
export async function triggerSaleNotification(saleId: string) {
    try {
        const sale = await prisma.sale.findUnique({
            where: { id: saleId },
            include: {
                student: {
                    select: {
                        name: true,
                        parentPhone: true,
                        phone: true,
                    }
                }
            }
        });

        if (!sale || !sale.student) return;

        // Collect all target numbers
        const phones = [sale.student.parentPhone, sale.student.phone].filter(Boolean) as string[];
        if (phones.length === 0) return;

        const template = await prisma.wa_template.findUnique({
            where: { slug: 'sale_notification' }
        });

        if (!template || !template.isActive) return;

        const totalFmt = "Rp " + new Intl.NumberFormat('id-ID').format(sale.totalAmount);
        const date = new Date(sale.date).toLocaleDateString('id-ID');

        const content = template.content
            .replace(/{{nama}}/g, sale.student.name)
            .replace(/{{total}}/g, totalFmt)
            .replace(/{{tgl}}/g, date);

        // Send to available numbers
        for (const phone of phones) {
            await sendWhatsAppMessage(phone, content);
        }
        
        return { success: true };
    } catch (err) {
        console.error("WA Trigger Sale Error:", err);
    }
}

// 7. Trigger Savings Notification (Menabung)
export async function triggerSavingsNotification(transactionId: string) {
    try {
        const trx = await prisma.transaction.findUnique({
            where: { id: transactionId },
            include: {
                student: {
                    select: {
                        name: true,
                        parentPhone: true,
                        phone: true,
                        savingsBalance: true
                    }
                }
            }
        });

        if (!trx || !trx.student) return;

        // Collect all target numbers
        const phones = [trx.student.parentPhone, trx.student.phone].filter(Boolean) as string[];
        if (phones.length === 0) return;

        // Only for savings-related categories
        const isSavings = ['SAVINGS', 'DEPOSIT', 'WITHDRAWAL'].includes(trx.category) || 
                          ['SAVINGS', 'DEPOSIT'].includes(trx.paymentMethod);
                          
        if (!isSavings) return;

        const template = await prisma.wa_template.findUnique({
            where: { slug: 'savings_notification' }
        });

        if (!template || !template.isActive) return;

        const amountFmt = "Rp " + new Intl.NumberFormat('id-ID').format(trx.amount);
        const balanceFmt = "Rp " + new Intl.NumberFormat('id-ID').format(trx.student.savingsBalance);
        const date = new Date(trx.date).toLocaleDateString('id-ID');

        const displayType = (trx.category === 'WITHDRAWAL' || trx.type === 'OUT') ? 'Penarikan' : 'Setoran';

        const content = template.content
            .replace(/{{nama}}/g, trx.student.name)
            .replace(/{{tipe}}/g, displayType)
            .replace(/{{jumlah}}/g, amountFmt)
            .replace(/{{saldo}}/g, balanceFmt)
            .replace(/{{tgl}}/g, date);

        // Send to available numbers
        for (const phone of phones) {
            await sendWhatsAppMessage(phone, content);
        }
        
        return { success: true };
    } catch (err) {
        console.error("WA Trigger Savings Error:", err);
    }
}
