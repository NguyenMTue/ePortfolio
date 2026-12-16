import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { computeCertificateContentSha256 } from "../src/lib/hash";

const prisma = new PrismaClient();
const BCRYPT_COST = 12;

async function seedUsersFromEnv() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();

  if (adminEmail && adminPassword) {
    const passwordHash = await bcrypt.hash(adminPassword, BCRYPT_COST);
    await prisma.user.upsert({
      where: { email: adminEmail },
      update: {
        passwordHash,
        fullName: "Nguyễn Minh Tuệ (Admin)",
        role: "ADMIN",
        isActive: true,
      },
      create: {
        email: adminEmail,
        passwordHash,
        fullName: "Nguyễn Minh Tuệ (Admin)",
        role: "ADMIN",
        isActive: true,
      },
    });
    console.log(`[seed] Upserted ADMIN account: ${adminEmail}`);
  } else {
    console.log(
      "[seed] Bỏ qua tạo tài khoản ADMIN vì chưa cấu hình SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD.",
    );
  }

  const verifierEmail = process.env.SEED_VERIFIER_EMAIL?.trim().toLowerCase();
  const verifierPassword = process.env.SEED_VERIFIER_PASSWORD?.trim();

  if (verifierEmail && verifierPassword) {
    const passwordHash = await bcrypt.hash(verifierPassword, BCRYPT_COST);
    await prisma.user.upsert({
      where: { email: verifierEmail },
      update: {
        passwordHash,
        fullName: "Người xác thực minh chứng (Verifier)",
        role: "VERIFIER",
        isActive: true,
      },
      create: {
        email: verifierEmail,
        passwordHash,
        fullName: "Người xác thực minh chứng (Verifier)",
        role: "VERIFIER",
        isActive: true,
      },
    });
    console.log(`[seed] Upserted VERIFIER account: ${verifierEmail}`);
  } else {
    console.log(
      "[seed] Bỏ qua tạo tài khoản VERIFIER vì chưa cấu hình SEED_VERIFIER_EMAIL / SEED_VERIFIER_PASSWORD.",
    );
  }
}

async function resetDemoContentTables() {
  console.log("[seed] --reset-demo: Xóa 8 bảng nội dung M1–M7 (giữ nguyên bảng users)...");
  await prisma.$transaction([
    prisma.verificationLog.deleteMany(),
    prisma.certificate.deleteMany(),
    prisma.post.deleteMany(),
    prisma.activity.deleteMany(),
    prisma.project.deleteMany(),
    prisma.skill.deleteMany(),
    prisma.education.deleteMany(),
    prisma.profile.deleteMany(),
  ]);
}

async function seedContent() {
  // M1: Profile
  if ((await prisma.profile.count()) === 0) {
    await prisma.profile.create({
      data: {
        fullName: "Nguyễn Minh Tuệ",
        headline: "Backend Developer Intern · Software Engineering (UTE – ĐHĐN)",
        major: "Kỹ thuật Phần mềm (Software Engineering)",
        cohort: "09/2023 – Hiện tại",
        university: "Trường Đại học Sư phạm Kỹ thuật – Đại học Đà Nẵng",
        summary:
          "Sinh viên năm 4 ngành Kỹ thuật Phần mềm tại Trường Đại học Sư phạm Kỹ thuật – Đại học Đà Nẵng, định hướng phát triển .NET (C#, ASP.NET Core), Next.js/TypeScript và kiến trúc phần mềm.",
        careerGoal:
          "Mong muốn học hỏi công nghệ mới (IoT, AI ứng dụng), tích lũy kinh nghiệm thực chiến và đóng góp trực tiếp vào các dự án phần mềm thực tế trong vai trò Backend / Fullstack Developer Intern.",
        contactEmail: "nguyenmtue3823@gmail.com",
        githubUrl: "https://github.com/NguyenMTue",
        websiteUrl: "https://ngminhtue.id.vn",
      },
    });
    console.log("[seed] Created M1 profile.");
  }

  // M2: Educations
  if ((await prisma.education.count()) === 0) {
    await prisma.education.create({
      data: {
        school: "Trường Đại học Sư phạm Kỹ thuật – Đại học Đà Nẵng (UTE)",
        major: "Kỹ thuật Phần mềm (Software Engineering)",
        cohort: "2023 – 2027",
        periodLabel: "09/2023 – Hiện tại",
        gpa: "3.36 / 4.0",
        highlights:
          "Các học phần tiêu biểu: Cấu trúc dữ liệu & Giải thuật (DSA), Lập trình hướng đối tượng (OOP), Hệ quản trị Cơ sở dữ liệu (Database Systems), Điện toán đám mây (Cloud Computing).",
        sortOrder: 1,
        isPublished: true,
      },
    });
    console.log("[seed] Created M2 education.");
  }

  // M3: Skills covering all 6 Digital Domains (TT 02/2025/TT-BGDĐT)
  if ((await prisma.skill.count()) === 0) {
    await prisma.skill.createMany({
      data: [
        {
          name: "PostgreSQL & pgvector (21 migrations, pooling)",
          category: "TECHNICAL",
          digitalDomain: "DATA_LITERACY",
          proficiency: 88,
          evidenceUrl: "https://github.com/NguyenMTue/ai-travel-reseller",
          sortOrder: 1,
        },
        {
          name: "SQL Server, MySQL & Entity Framework Core",
          category: "TECHNICAL",
          digitalDomain: "DATA_LITERACY",
          proficiency: 86,
          evidenceUrl: "https://github.com/NguyenMTue/ManagerAttendance",
          sortOrder: 2,
        },
        {
          name: "Git / GitHub & Điều phối dự án (PM / Backend Lead)",
          category: "SOFT_SKILL",
          digitalDomain: "COMMUNICATION_COLLAB",
          proficiency: 85,
          evidenceUrl: "https://github.com/NguyenMTue",
          sortOrder: 3,
        },
        {
          name: "CI/CD Workflow & Kiểm thử API (Postman, NUnit, Moq)",
          category: "DIGITAL_TOOL",
          digitalDomain: "COMMUNICATION_COLLAB",
          proficiency: 84,
          evidenceUrl: "https://github.com/NguyenMTue/ManagerAttendance",
          sortOrder: 4,
        },
        {
          name: "React, Next.js, TypeScript & Tailwind CSS",
          category: "TECHNICAL",
          digitalDomain: "DIGITAL_CONTENT",
          proficiency: 84,
          evidenceUrl: "https://github.com/NguyenMTue/ai-travel-reseller",
          sortOrder: 5,
        },
        {
          name: "Xử lý media FFmpeg & AI Video 9:16",
          category: "DIGITAL_TOOL",
          digitalDomain: "DIGITAL_CONTENT",
          proficiency: 80,
          evidenceUrl: "https://github.com/NguyenMTue/ai-travel-reseller",
          sortOrder: 6,
        },
        {
          name: "PostgreSQL Row-Level Security (RLS) & Chống gian lận click",
          category: "TECHNICAL",
          digitalDomain: "SAFETY",
          proficiency: 86,
          evidenceUrl: "https://github.com/NguyenMTue/ai-travel-reseller",
          sortOrder: 7,
        },
        {
          name: "RBAC, ASP.NET Core Identity, JWT & bcryptjs / SHA-256",
          category: "TECHNICAL",
          digitalDomain: "SAFETY",
          proficiency: 86,
          evidenceUrl: "https://github.com/NguyenMTue/ManagerAttendance",
          sortOrder: 8,
        },
        {
          name: "C#, .NET 10, ASP.NET Core Web API, Minimal APIs & MediatR",
          category: "TECHNICAL",
          digitalDomain: "PROBLEM_SOLVING",
          proficiency: 90,
          evidenceUrl: "https://github.com/NguyenMTue/ManagerAttendance",
          sortOrder: 9,
        },
        {
          name: "Clean Architecture, CQRS, Repository & Unit of Work",
          category: "TECHNICAL",
          digitalDomain: "PROBLEM_SOLVING",
          proficiency: 88,
          evidenceUrl: "https://github.com/NguyenMTue/ManagerAttendance",
          sortOrder: 10,
        },
        {
          name: "AI Sales Agent & Tự động hóa workflow n8n",
          category: "DIGITAL_TOOL",
          digitalDomain: "AI_APPLICATION",
          proficiency: 84,
          evidenceUrl: "https://github.com/NguyenMTue/ai-travel-reseller",
          sortOrder: 11,
        },
        {
          name: "Tiếng Anh chuyên ngành CNTT & Đọc tài liệu kỹ thuật",
          category: "LANGUAGE",
          digitalDomain: "AI_APPLICATION",
          proficiency: 80,
          evidenceUrl: "https://github.com/NguyenMTue",
          sortOrder: 12,
        },
      ],
    });
    console.log("[seed] Created 12 M3 skills across 6 digital domains.");
  }

  // M4: 3 Real Projects from CV
  const projects = [
    {
      slug: "ai-travel-reseller-platform",
      title: "AI Travel Reseller Platform",
      problem:
        "Tự động hóa quy trình tiếp thị liên kết du lịch, chống gian lận lượt click và đối soát hoa hồng thời gian thực dưới tải đồng thời cao.",
      role: "Backend Lead & PM",
      tools: [
        "Next.js",
        "TypeScript",
        "Supabase (PostgreSQL, pgvector)",
        "n8n",
        "FFmpeg",
        "Muse2API",
      ],
      result:
        "Thiết kế PostgreSQL với 21 migrations, RLS, pgvector và Supavisor connection pooling (1.000+ concurrent VUs, p95 < 20ms); định tuyến affiliate /r/[code] lọc bot và tính hoa hồng RPC; phát triển AI Video Engine 9:16 (2.5D parallax, 3-layer audio) và AI Sales Agent tích hợp n8n.",
      repoUrl: "https://github.com/NguyenMTue/ai-travel-reseller",
      evidenceUrls: ["https://github.com/NguyenMTue/ai-travel-reseller"],
      featured: true,
      sortOrder: 1,
      isPublished: true,
    },
    {
      slug: "manager-attendance",
      title: "ManagerAttendance",
      problem:
        "Quản lý chấm công đa vai trò (Developer, QA, Manager) và nhập file Excel hàng loạt dễ sai lệch định dạng nếu thiếu kiểm tra trước.",
      role: "Fullstack .NET Developer",
      tools: [
        ".NET 10",
        "ASP.NET Core",
        "EF Core",
        "SQL Server",
        "Next.js",
        "JWT",
        "ExcelDataReader",
        "NUnit & Moq",
      ],
      result:
        "Xây dựng .NET 10 RESTful API dùng Repository & Unit of Work và EF Core TPH inheritance; pipeline import Excel bất đồng bộ hỗ trợ song ngữ & dry-run validation; phân quyền RBAC Identity & JWT cho Next.js Web UI và Console Client; kiểm thử đơn vị với NUnit & Moq.",
      repoUrl: "https://github.com/NguyenMTue/ManagerAttendance",
      evidenceUrls: ["https://github.com/NguyenMTue/ManagerAttendance"],
      featured: true,
      sortOrder: 2,
      isPublished: true,
    },
    {
      slug: "movie-reservation-website",
      title: "Movie Reservation Website",
      problem:
        "Hệ thống đặt vé xem phim cần phân hệ quản lý thể loại phim (Genre) chuẩn RESTful và kiểm tra dữ liệu đầu vào chặt chẽ.",
      role: "Backend Developer",
      tools: [
        "ASP.NET Core",
        "Entity Framework Core",
        "SQL Server",
        "Redis",
        "Postman",
      ],
      result:
        "Phát triển đầy đủ CRUD RESTful APIs cho phân hệ Genre bằng ASP.NET Core và EF Core trên SQL Server, chuẩn hóa validation và kiểm thử toàn bộ API bằng Postman.",
      repoUrl: "https://github.com/NguyenHuuDinh135/MovieReservation",
      evidenceUrls: ["https://github.com/NguyenHuuDinh135/MovieReservation"],
      featured: false,
      sortOrder: 3,
      isPublished: true,
    },
  ];

  for (const proj of projects) {
    await prisma.project.upsert({
      where: { slug: proj.slug },
      update: proj,
      create: proj,
    });
  }
  console.log("[seed] Upserted 3 M4 real projects.");

  // M5: Certificates + Verification Logs (compatible with PostgreSQL trigger)
  if ((await prisma.certificate.count()) === 0) {
    const verifier = await prisma.user.findFirst({
      where: { role: "VERIFIER", isActive: true },
      orderBy: { createdAt: "asc" },
    });

    const pendingInput = {
      title: "Hồ sơ dự thi Thiết kế e-Portfolio UTE 2026 (Bảng A)",
      issuer: "Trường ĐH Sư phạm Kỹ thuật – ĐHĐN & VNNIC",
      issueDate: "2026-12-16",
      credentialCode: "UTE-EPORTFOLIO-2026-A",
      credentialUrl: "https://ngminhtue.id.vn",
    };
    const pendingHash = computeCertificateContentSha256(pendingInput);

    const pendingCert = await prisma.certificate.create({
      data: {
        title: pendingInput.title,
        issuer: pendingInput.issuer,
        issueDate: new Date(pendingInput.issueDate),
        credentialCode: pendingInput.credentialCode,
        credentialUrl: pendingInput.credentialUrl,
        contentSha256: pendingHash,
        status: "PENDING",
        isPublished: true,
      },
    });

    await prisma.verificationLog.create({
      data: {
        certificateId: pendingCert.id,
        action: "SUBMITTED",
        newHash: pendingHash,
        note: "Khởi tạo minh chứng mẫu ở trạng thái chờ Verifier đối chiếu.",
      },
    });

    if (verifier) {
      const verifiedInput = {
        title: "Chứng nhận định danh tên miền quốc gia ngminhtue.id.vn (eKYC)",
        issuer: "Trung tâm Internet Việt Nam (VNNIC)",
        issueDate: "2026-12-16",
        credentialCode: "VNNIC-IDVN-2026",
        credentialUrl: "https://ngminhtue.id.vn",
      };
      const verifiedHash = computeCertificateContentSha256(verifiedInput);

      const verifiedCert = await prisma.certificate.create({
        data: {
          title: verifiedInput.title,
          issuer: verifiedInput.issuer,
          issueDate: new Date(verifiedInput.issueDate),
          credentialCode: verifiedInput.credentialCode,
          credentialUrl: verifiedInput.credentialUrl,
          contentSha256: verifiedHash,
          verifiedSha256: verifiedHash,
          status: "VERIFIED",
          verifiedById: verifier.id,
          verifiedAt: new Date(),
          verifierNote: "Đã đối chiếu tên miền chính chủ ngminhtue.id.vn.",
          isPublished: true,
        },
      });

      await prisma.verificationLog.createMany({
        data: [
          {
            certificateId: verifiedCert.id,
            action: "SUBMITTED",
            newHash: verifiedHash,
            note: "Admin gửi minh chứng chờ xác thực.",
          },
          {
            certificateId: verifiedCert.id,
            actorId: verifier.id,
            action: "VERIFIED",
            previousHash: verifiedHash,
            newHash: verifiedHash,
            note: "Verifier xác nhận hợp lệ và khóa mã SHA-256.",
          },
        ],
      });
    }
    console.log("[seed] Created M5 sample certificates and verification logs.");
  }

  // M6: Activities
  if ((await prisma.activity.count()) === 0) {
    await prisma.activity.createMany({
      data: [
        {
          title: "Tham gia Cuộc thi Thiết kế e-Portfolio UTE 2026 (Bảng A)",
          organization: "Khoa Công nghệ số – ĐH Sư phạm Kỹ thuật ĐHĐN",
          activityType: "CLUB",
          year: 2026,
          periodLabel: "12/2026 – 02/2027",
          description:
            "Xây dựng định danh số ngminhtue.id.vn với Next.js, PostgreSQL, Docker và cơ chế xác thực SHA-256.",
          evidenceUrl: "https://ngminhtue.id.vn",
          sortOrder: 1,
          isPublished: true,
        },
        {
          title: "Trưởng nhóm kỹ thuật Backend dự án AI Travel Reseller",
          organization: "Nhóm phát triển phần mềm sinh viên UTE",
          activityType: "WORK",
          year: 2025,
          periodLabel: "2025 – 2026",
          description:
            "Thiết kế kiến trúc PostgreSQL 21 migrations, RLS, tối ưu tải 1.000+ VUs và điều phối tiến độ nhóm.",
          evidenceUrl: "https://github.com/NguyenMTue/ai-travel-reseller",
          sortOrder: 2,
          isPublished: true,
        },
      ],
    });
    console.log("[seed] Created M6 activities.");
  }

  // M7: Blog posts
  const posts = [
    {
      slug: "chong-lam-gia-minh-chung-sha256-postgresql-trigger",
      title:
        "Thiết kế cơ chế chống làm giả minh chứng SHA-256 bằng PostgreSQL Trigger",
      excerpt:
        "Cách kết hợp mã băm SHA-256 ở tầng Server và BEFORE UPDATE Trigger trong PostgreSQL để tự động hủy trạng thái VERIFIED khi chứng chỉ bị sửa.",
      contentMd:
        "Trong hệ thống e-Portfolio, việc chỉ lưu một cờ boolean `is_verified` là chưa đủ an toàn. Khi tách quyền `ADMIN` và `VERIFIER`, server chuẩn hóa dữ liệu chứng chỉ để tạo `content_sha256`, còn database trigger `trg_certificate_integrity` đảm bảo mọi chỉnh sửa sau duyệt đều tự động đưa trạng thái về `PENDING` và ghi nhật ký vào `verification_logs`.",
      tags: ["PostgreSQL", "Security", "SHA-256"],
      isPublished: true,
      publishedAt: new Date("2026-12-16T08:00:00.000Z"),
    },
    {
      slug: "toi-uu-postgresql-rls-va-pooling-duoi-tai-cao",
      title:
        "Kinh nghiệm tối ưu PostgreSQL RLS, pgvector và Connection Pooling đạt p95 < 20ms",
      excerpt:
        "Ghi chú kỹ thuật từ quá trình xây dựng nền tảng AI Travel Reseller với 21 migrations và kiểm thử tải 1.000+ concurrent VUs.",
      contentMd:
        "Khi triển khai hệ thống có nhiều truy vấn đồng thời, việc kết hợp index phù hợp cho `pgvector`, tách RPC xử lý hoa hồng và dùng connection pooling đúng cách giúp giảm đáng kể độ trễ p95 xuống dưới 20ms mà vẫn giữ được chính sách bảo mật Row-Level Security chặt chẽ.",
      tags: ["PostgreSQL", "Performance", "Backend"],
      isPublished: true,
      publishedAt: new Date("2026-12-15T08:00:00.000Z"),
    },
  ];

  for (const post of posts) {
    await prisma.post.upsert({
      where: { slug: post.slug },
      update: post,
      create: post,
    });
  }
  console.log("[seed] Upserted 2 M7 blog posts.");
}

async function main() {
  const isResetDemo = process.argv.includes("--reset-demo");

  await seedUsersFromEnv();

  if (isResetDemo) {
    await resetDemoContentTables();
  }

  await seedContent();
  console.log("[seed] Completed successfully.");
}

main()
  .catch((error) => {
    console.error("[seed] Failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
