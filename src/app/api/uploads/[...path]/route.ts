import { readFile } from "fs/promises";
import { NextResponse } from "next/server";
import { resolveLocalUploadPath } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path: segments } = await context.params;
  const resolved = resolveLocalUploadPath(segments);
  if (!resolved) {
    return NextResponse.json({ error: "Không tìm thấy tệp." }, { status: 404 });
  }

  try {
    const fileBuffer = await readFile(resolved.filePath);
    const headers: Record<string, string> = {
      "Content-Type": resolved.contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=31536000, immutable",
    };

    if (resolved.contentType === "application/pdf") {
      headers["Content-Disposition"] = "inline";
    }

    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers,
    });
  } catch {
    return NextResponse.json({ error: "Không tìm thấy tệp." }, { status: 404 });
  }
}
