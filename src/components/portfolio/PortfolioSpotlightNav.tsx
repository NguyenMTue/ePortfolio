"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export const PORTFOLIO_NAV_SECTIONS = [
  { id: "m1", label: "Giới thiệu", shortLabel: "M1" },
  { id: "m2", label: "Học vấn", shortLabel: "M2" },
  { id: "m3", label: "Năng lực số", shortLabel: "M3" },
  { id: "m4", label: "Dự án", shortLabel: "M4" },
  { id: "m5", label: "Chứng chỉ & QR", shortLabel: "M5" },
  { id: "m6", label: "Hoạt động", shortLabel: "M6" },
  { id: "m7", label: "Blog", shortLabel: "M7" },
] as const;

type SectionId = (typeof PORTFOLIO_NAV_SECTIONS)[number]["id"];

export function MouseSpotlight() {
  const [position, setPosition] = useState<{ x: number; y: number } | null>(
    null,
  );

  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (reducedMotion || !finePointer) {
      return;
    }

    const handleMove = (event: MouseEvent) => {
      setPosition({ x: event.clientX, y: event.clientY });
    };

    window.addEventListener("mousemove", handleMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMove);
  }, []);

  if (!position) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 hidden transition duration-300 lg:block"
      style={{
        background: `radial-gradient(620px at ${position.x}px ${position.y}px, rgba(29, 78, 216, 0.16), transparent 80%)`,
      }}
    />
  );
}

export function SidebarScrollNav() {
  const [activeId, setActiveId] = useState<SectionId>("m1");

  useEffect(() => {
    const sectionElements = PORTFOLIO_NAV_SECTIONS.map((item) =>
      document.getElementById(item.id),
    ).filter((el): el is HTMLElement => el !== null);

    if (sectionElements.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id as SectionId);
        }
      },
      {
        rootMargin: "-18% 0px -64% 0px",
        threshold: 0.05,
      },
    );

    for (const el of sectionElements) {
      observer.observe(el);
    }

    const handleBottomScroll = () => {
      const scrolledToBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 40;
      if (scrolledToBottom) {
        const lastSection = sectionElements[sectionElements.length - 1];
        if (lastSection?.id) {
          setActiveId(lastSection.id as SectionId);
        }
      }
    };

    window.addEventListener("scroll", handleBottomScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", handleBottomScroll);
    };
  }, []);

  return (
    <nav className="nav" aria-label="Điều hướng các mục e-Portfolio">
      <ul className="space-y-1">
        {PORTFOLIO_NAV_SECTIONS.map((item) => {
          const isActive = activeId === item.id;
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                onClick={() => setActiveId(item.id)}
                className="group flex items-center gap-4 rounded-md py-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300"
              >
                <span
                  aria-hidden="true"
                  className={`h-px transition-all duration-200 ${
                    isActive
                      ? "w-16 bg-teal-300"
                      : "w-8 bg-slate-600 group-hover:w-16 group-hover:bg-slate-200 group-focus-visible:w-16 group-focus-visible:bg-teal-300"
                  }`}
                />
                <span
                  className={`text-xs font-bold uppercase tracking-widest transition-colors ${
                    isActive
                      ? "text-slate-100"
                      : "text-slate-400 group-hover:text-slate-100 group-focus-visible:text-teal-300"
                  }`}
                >
                  {item.shortLabel} · {item.label}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

interface MobileTopNavProps {
  brandName?: string;
}

export function MobileTopNav({ brandName }: MobileTopNavProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-[#0f172a]/90 backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-screen-xl flex-col gap-2 px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center justify-between gap-3">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300"
          >
            <span className="shrink-0 rounded-md border border-teal-400/30 bg-teal-400/10 px-2 py-0.5 text-[11px] font-bold tracking-tight text-teal-300">
              ngminhtue.id.vn
            </span>
            <span className="truncate text-sm font-bold text-slate-100">
              {brandName ?? "e-Portfolio UTE 2026"}
            </span>
          </Link>

          <Link
            href="/login"
            className="shrink-0 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-semibold text-slate-200 transition hover:border-teal-400/40 hover:text-teal-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300"
          >
            Đăng nhập
          </Link>
        </div>

        <nav
          aria-label="Điều hướng nhanh trên di động"
          className="flex flex-wrap items-center gap-1"
        >
          {PORTFOLIO_NAV_SECTIONS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="rounded-md px-2 py-1 text-[11px] font-semibold text-slate-300 transition hover:bg-teal-400/10 hover:text-teal-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300"
            >
              {item.shortLabel} {item.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
