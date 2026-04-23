import { readFile } from "fs/promises";
import { join } from "path";
import { NextResponse } from "next/server";
import { existsSync } from "fs";

export const dynamic = 'force-dynamic';

export async function GET(
    request: Request,
    { params }: { params: Promise<{ path: string[] }> }
) {
    const { path: pathSegments } = await params;
    const path = pathSegments.join("/");
    // Security check: prevent directory traversal
    if (path.includes("..") || path.startsWith("/")) {
        return new NextResponse("Forbidden", { status: 403 });
    }

    const filePath = join(process.cwd(), "public", "uploads", path);

    if (!existsSync(filePath)) {
        return new NextResponse("Not Found", { status: 404 });
    }

    try {
        const file = await readFile(filePath);
        const extension = path.split(".").pop()?.toLowerCase();
        
        let contentType = "application/octet-stream";
        if (extension === "png") contentType = "image/png";
        else if (extension === "jpg" || extension === "jpeg") contentType = "image/jpeg";
        else if (extension === "svg") contentType = "image/svg+xml";
        else if (extension === "webp") contentType = "image/webp";
        else if (extension === "gif") contentType = "image/gif";

        return new NextResponse(file, {
            headers: {
                "Content-Type": contentType,
                "Cache-Control": "public, max-age=31536000, immutable",
            },
        });
    } catch (error) {
        console.error("Error serving file:", error);
        return new NextResponse("Internal Server Error", { status: 500 });
    }
}
