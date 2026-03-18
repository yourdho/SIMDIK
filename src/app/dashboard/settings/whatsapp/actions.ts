"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { checkWhatsAppStatus, disconnectWhatsApp, getWhatsAppQRCode } from "@/lib/whatsapp"

export async function getTemplates() {
    return await prisma.wa_template.findMany({
        orderBy: { name: 'asc' }
    });
}

export async function saveTemplate(slug: string, content: string, isActive: boolean) {
    await prisma.wa_template.update({
        where: { slug },
        data: {
            content,
            isActive: isActive ? true : false,
            updatedAt: new Date()
        }
    });
    revalidatePath("/dashboard/settings/whatsapp");
}

export async function getSchoolWAStatus() {
    const school = await prisma.schoolprofile.findFirst();
    return {
        waStatus: school?.waStatus || 'disconnected',
        waNumber: school?.waNumber || null
    };
}

export async function fetchWAStatus() {
    return await checkWhatsAppStatus();
}

export async function logoutWA() {
    const res = await disconnectWhatsApp();
    revalidatePath("/dashboard/settings/whatsapp");
    return res;
}

export async function getQR() {
    return await getWhatsAppQRCode();
}

export async function getMessageLogs() {
    return await prisma.wa_message.findMany({
        take: 50,
        orderBy: { createdAt: 'desc' }
    });
}

export async function toggleWATemplate(slug: string, isActive: boolean) {
    await prisma.wa_template.update({
        where: { slug },
        data: { isActive }
    });
    revalidatePath("/dashboard/settings/whatsapp");
}

export async function clearLogs() {
    await prisma.wa_message.deleteMany();
    revalidatePath("/dashboard/settings/whatsapp");
    return { success: true };
}
