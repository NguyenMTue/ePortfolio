import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "e-Portfolio — Nguyễn Minh Tuệ | ngminhtue.id.vn",
  description:
    "Hồ sơ năng lực số e-Portfolio 2026 (Bảng A) của Nguyễn Minh Tuệ — Sinh viên Trường Đại học Sư phạm Kỹ thuật – Đại học Đà Nẵng.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
