-- Anti-tamper PostgreSQL trigger for M5 (certificates)
-- Enforces verification hash lock and auto-resets VERIFIED -> PENDING when audited fields change.

CREATE OR REPLACE FUNCTION enforce_certificate_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status = 'VERIFIED' THEN
    IF (
      NEW.title IS DISTINCT FROM OLD.title OR
      NEW.issuer IS DISTINCT FROM OLD.issuer OR
      NEW.issue_date IS DISTINCT FROM OLD.issue_date OR
      NEW.credential_code IS DISTINCT FROM OLD.credential_code OR
      NEW.credential_url IS DISTINCT FROM OLD.credential_url OR
      NEW.evidence_file_url IS DISTINCT FROM OLD.evidence_file_url OR
      NEW.evidence_file_sha256 IS DISTINCT FROM OLD.evidence_file_sha256 OR
      NEW.content_sha256 IS DISTINCT FROM OLD.content_sha256
    ) THEN
      NEW.status := 'PENDING';
      NEW.verified_sha256 := NULL;
      NEW.verified_by_id := NULL;
      NEW.verified_at := NULL;
      NEW.verifier_note := 'Tự động đặt lại PENDING do nội dung chứng chỉ bị chỉnh sửa sau khi đã xác thực.';

      INSERT INTO verification_logs (
        id,
        certificate_id,
        actor_id,
        action,
        previous_hash,
        new_hash,
        note,
        created_at
      ) VALUES (
        gen_random_uuid(),
        NEW.id,
        NULL,
        'EDITED_RESET_PENDING',
        OLD.verified_sha256,
        NEW.content_sha256,
        'PostgreSQL trigger phát hiện chỉnh sửa chứng chỉ đã duyệt và tự động reset về PENDING.',
        NOW()
      );
    END IF;
  END IF;

  IF NEW.status = 'VERIFIED' AND (
    NEW.verified_sha256 IS NULL OR
    NEW.verified_sha256 IS DISTINCT FROM NEW.content_sha256
  ) THEN
    RAISE EXCEPTION 'Cannot mark certificate as VERIFIED without matching verified_sha256';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_certificate_integrity ON certificates;

CREATE TRIGGER trg_certificate_integrity
BEFORE INSERT OR UPDATE ON certificates
FOR EACH ROW
EXECUTE FUNCTION enforce_certificate_integrity();
