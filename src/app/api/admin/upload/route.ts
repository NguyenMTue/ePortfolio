import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { StorageError, saveUploadedFile } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth.response) {
    return auth.response;
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu upload phải ở dạng multipart/form-data." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  const category = formData.get("category");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Thiếu tệp tải lên trong trường 'file'." },
      { status: 400 },
    );
  }

  if (typeof category !== "string" || !category.trim()) {
    return NextResponse.json(
      { error: "Thiếu danh mục upload trong trường 'category'." },
      { status: 400 },
    );
  }

  try {
    const uploaded = await saveUploadedFile(file, category.trim());
    return NextResponse.json({ data: uploaded }, { status: 201 });
  } catch (error) {
    if (error instanceof StorageError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }

    console.error(
      "[admin-upload]",
      error instanceof Error ? error.message : String(error),
    );
    return NextResponse.json(
      { error: "Không thể lưu tệp tải lên lúc này." },
      { status: 500 },
    );
  }
}
