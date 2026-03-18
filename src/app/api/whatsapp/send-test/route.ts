import { NextResponse } from "next/server";
import { sendWhatsAppMessage } from "@/lib/whatsapp";

export async function POST(req: Request) {
    try {
        const { phone, message } = await req.json();

        if (!phone || !message) {
            return NextResponse.json({ success: false, error: "Missing fields" }, { status: 400 });
        }

        const result = await sendWhatsAppMessage(phone, message);
        return NextResponse.json(result);
    } catch (err: any) {
        console.error("WA API Error:", err);
        return NextResponse.json({ success: false, error: "Internal Server Error" }, { status: 500 });
    }
}
