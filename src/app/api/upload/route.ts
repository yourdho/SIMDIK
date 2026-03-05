import { NextRequest, NextResponse } from "next/server"
import { writeFile, mkdir } from "fs/promises"
import path from "path"

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData()
        const file = formData.get("file") as File
        
        if (!file) {
            return NextResponse.json({ error: "No file uploaded" }, { status: 400 })
        }

        const buffer = Buffer.from(await file.arrayBuffer())
        const filename = `${Date.now()}-${file.name.replace(/\s+/g, "-")}`
        const uploadDir = path.join(process.cwd(), "public", "uploads")

        try {
            await mkdir(uploadDir, { recursive: true })
        } catch (e) {
            // Already exists
        }

        await writeFile(path.join(uploadDir, filename), buffer)

        const fileUrl = `/uploads/${filename}`
        return NextResponse.json({ url: fileUrl })
    } catch (error) {
        console.error("Upload error:", error)
        return NextResponse.json({ error: "Gagal mengunggah gambar" }, { status: 500 })
    }
}
