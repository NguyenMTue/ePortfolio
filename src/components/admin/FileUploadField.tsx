"use client";

import { useId, useRef, useState, type ChangeEvent } from "react";
import type { UploadApiResult } from "./types";

interface FileUploadFieldProps {
  label: string;
  category: "cv" | "avatar" | "project" | "certificate" | "post";
  accept: string;
  value: string;
  onChangeUrl: (url: string) => void;
  onUploaded?: (result: UploadApiResult) => void;
  helperText?: string;
  placeholder?: string;
  disabled?: boolean;
}

function isSafePreviewHref(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) {
    return false;
  }
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return true;
  }
  return /^https?:\/\//i.test(trimmed);
}

export function FileUploadField({
  label,
  category,
  accept,
  value,
  onChangeUrl,
  onUploaded,
  helperText,
  placeholder,
  disabled = false,
}: FileUploadFieldProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [lastUpload, setLastUpload] = useState<UploadApiResult | null>(null);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    setUploadError(null);
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", category);

      const response = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as {
        data?: UploadApiResult;
        error?: string;
      };

      if (!response.ok || !payload.data) {
        setUploadError(payload.error ?? "Tải tệp lên thất bại.");
        return;
      }

      onChangeUrl(payload.data.url);
      onUploaded?.(payload.data);
      setLastUpload(payload.data);
    } catch {
      setUploadError("Không thể kết nối máy chủ khi tải tệp.");
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={inputId}
        className="block text-xs font-semibold text-slate-700"
      >
        {label}
      </label>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={inputId}
          type="text"
          value={value}
          disabled={disabled || isUploading}
          onChange={(e) => onChangeUrl(e.target.value)}
          placeholder={placeholder ?? "https://... hoặc tải tệp từ máy"}
          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 disabled:bg-slate-100"
        />

        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          onChange={handleFileChange}
          disabled={disabled || isUploading}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled || isUploading}
          className="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isUploading ? "Đang tải lên..." : "Chọn tệp tải lên"}
        </button>
      </div>

      {helperText && (
        <p className="text-[11px] text-slate-500">{helperText}</p>
      )}

      {uploadError && (
        <p role="alert" className="text-xs font-medium text-rose-700">
          {uploadError}
        </p>
      )}

      {lastUpload && (
        <p className="text-[11px] font-medium text-emerald-700">
          Đã tải ({lastUpload.driver}) · {(lastUpload.size / 1024).toFixed(1)} KB
          {" · "}SHA-256:{" "}
          <code className="font-mono">{lastUpload.sha256.slice(0, 12)}…</code>
        </p>
      )}

      {isSafePreviewHref(value) && (
        <div>
          <a
            href={value.trim()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center text-xs font-semibold text-blue-700 hover:underline"
          >
            Xem tệp hiện tại ↗
          </a>
        </div>
      )}
    </div>
  );
}
