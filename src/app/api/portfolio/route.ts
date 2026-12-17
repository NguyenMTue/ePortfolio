import { NextResponse } from "next/server";
import { getPublicPortfolioData } from "@/lib/portfolio-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const data = await getPublicPortfolioData();

  if (data.dbState === "error") {
    return NextResponse.json(
      {
        error: "Không thể kết nối cơ sở dữ liệu lúc này.",
        dbState: data.dbState,
      },
      { status: 503 },
    );
  }

  const certificates = data.certificates.map((cert) => {
    const { qrSvg, ...rest } = cert;
    void qrSvg;
    return rest;
  });

  return NextResponse.json(
    {
      ...data,
      certificates,
    },
    { status: 200 },
  );
}
