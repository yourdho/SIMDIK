import { prisma } from "@/lib/prisma";
import fs from 'fs';
import path from 'path';

const WA_SERVER_URL = process.env.NEXT_PUBLIC_WA_SERVER_URL || "http://127.0.0.1:3202";
const SID = process.env.NEXT_PUBLIC_SCHOOL_ID || "SYSTEM";

function logToFile(msg: string) {
    const logPath = path.join(process.cwd(), 'wa-debug.txt');
    const time = new Date().toISOString();
    fs.appendFileSync(logPath, `[${time}] ${msg}\n`);
}

// 1. Get WhatsApp QR Code Session
export async function getWhatsAppQRCode() {
    try {
        const res = await fetch(`${WA_SERVER_URL}/session/qr/${SID}`);
        return await res.json();
    } catch (err) {
        console.error("WA getQRCode Error:", err);
        return { success: false, error: 'WA Server Offline' };
    }
}

// 2. Check WhatsApp Status
export async function checkWhatsAppStatus() {
    try {
        const res = await fetch(`${WA_SERVER_URL}/session/status/${SID}`, { cache: 'no-store' });
        const data = await res.json();
        return { ...data, success: true };
    } catch (err) {
        return { status: 'disconnected', success: false };
    }
}

// 3. Disconnect WhatsApp Session
export async function disconnectWhatsApp() {
    try {
        const res = await fetch(`${WA_SERVER_URL}/session/logout/${SID}`, {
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

// 8. Trigger Bill Payment Notification
export async function triggerBillPaymentNotification(studentId: string, paidAmount: number) {
    try {
        const student = await prisma.student.findUnique({
            where: { id: studentId },
            select: {
                name: true,
                parentPhone: true,
                phone: true,
                bill: {
                    where: { status: { not: 'PAID' } },
                    select: { amount: true, paidAmount: true }
                }
            }
        });

        if (!student) return;

        // Collect all target numbers
        const phones = [student.parentPhone, student.phone].filter(Boolean) as string[];
        if (phones.length === 0) return;

        const template = await prisma.wa_template.findUnique({
            where: { slug: 'bill_payment_notification' }
        });

        if (!template || !template.isActive) return;

        // Total remaining calculation
        const totalRemaining = student.bill.reduce((acc, b) => acc + (b.amount - b.paidAmount), 0);
        
        const paidFmt = "Rp " + new Intl.NumberFormat('id-ID').format(paidAmount);
        const remainingFmt = "Rp " + new Intl.NumberFormat('id-ID').format(totalRemaining);
        const date = new Date().toLocaleDateString('id-ID');

        const content = template.content
            .replace(/{{nama}}/g, student.name)
            .replace(/{{jumlah}}/g, paidFmt)
            .replace(/{{sisa}}/g, remainingFmt)
            .replace(/{{tgl}}/g, date);

        // Send to available numbers
        for (const phone of phones) {
            await sendWhatsAppMessage(phone, content);
        }
        
        return { success: true };
    } catch (err) {
        console.error("WA Trigger Bill Error:", err);
    }
}

// 9. Trigger Exam Result Notification
export async function triggerExamResultNotification(participationId: string) {
    try {
        const part = await prisma.exam_participation.findUnique({
            where: { id: participationId },
            include: {
                student: {
                    select: {
                        name: true,
                        parentPhone: true,
                        phone: true,
                    }
                },
                session: {
                    include: {
                        package: {
                            include: { subject: true }
                        }
                    }
                }
            }
        });

        if (!part || !part.student || !part.score) return;

        // Collect all target numbers
        const phones = [part.student.parentPhone, part.student.phone].filter(Boolean) as string[];
        if (phones.length === 0) return;

        const template = await prisma.wa_template.findUnique({
            where: { slug: 'exam_result_notification' }
        });

        if (!template || !template.isActive) return;

        const content = template.content
            .replace(/{{nama}}/g, part.student.name)
            .replace(/{{mapel}}/g, part.session.package.subject.name)
            .replace(/{{nilai}}/g, part.score.toString());

        // Send to available numbers
        for (const phone of phones) {
            await sendWhatsAppMessage(phone, content);
        }
        
        return { success: true };
    } catch (err) {
        console.error("WA Trigger Exam Result Error:", err);
    }
}

// 8. Trigger Bill Due Notification
export async function triggerBillDueNotification(billId: string) {
    try {
        const bl = await prisma.bill.findUnique({
            where: { id: billId },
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

        if (!bl || !bl.student) return;

        // Collect all target numbers
        const phones = [bl.student.parentPhone, bl.student.phone].filter(Boolean) as string[];
        if (phones.length === 0) return;

        const template = await prisma.wa_template.findUnique({
            where: { slug: 'bill_due_notification' }
        });

        if (!template || !template.isActive) return;

        const content = template.content
            .replace(/{{nama}}/g, bl.student.name)
            .replace(/{{tagihan}}/g, bl.title)
            .replace(/{{jumlah}}/g, bl.amount.toLocaleString('id-ID'))
            .replace(/{{tgl}}/g, bl.dueDate ? new Date(bl.dueDate).toLocaleDateString('id-ID') : '-');

        // Send to available numbers
        for (const phone of phones) {
            await sendWhatsAppMessage(phone, content);
        }

        return { success: true };
    } catch (err) {
        console.error("WA Trigger Bill Due Error:", err);
        return { success: false, error: "System Error" };
    }
}
