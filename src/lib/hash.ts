import { createHash } from "crypto";

export interface CertificateHashInput {
  title: string;
  issuer: string;
  issueDate: string | Date;
  credentialCode?: string | null;
  credentialUrl?: string | null;
  evidenceFileSha256?: string | null;
}

function normalizeIssueDate(issueDate: string | Date): string {
  if (issueDate instanceof Date) {
    return issueDate.toISOString().slice(0, 10);
  }
  const trimmed = issueDate.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 10);
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return trimmed;
}

export function computeCertificateContentSha256(
  input: CertificateHashInput,
): string {
  const canonical = [
    input.title.trim(),
    input.issuer.trim(),
    normalizeIssueDate(input.issueDate),
    (input.credentialCode ?? "").trim(),
    (input.credentialUrl ?? "").trim(),
    (input.evidenceFileSha256 ?? "").trim().toLowerCase(),
  ].join("\n");

  return createHash("sha256").update(canonical, "utf8").digest("hex");
}
