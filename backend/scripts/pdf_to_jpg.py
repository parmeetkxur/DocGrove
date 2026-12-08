import json
import os
import sys
import zipfile
from pathlib import Path
import pymupdf


def fail(code: str, message: str, exit_code: int) -> None:
    sys.stderr.write(f"{code}: {message}\n")
    sys.exit(exit_code)


def convert_pdf_to_jpg(input_path: str, output_path: str, dpi: int = 150) -> None:
    if Path(input_path).resolve() == Path(output_path).resolve():
        fail("INVALID_PATHS", "Output path must not overwrite input path.", 4)

    clamped_dpi = max(72, min(300, dpi))

    try:
        doc = pymupdf.open(input_path)
    except Exception as exc:
        msg = str(exc).lower()
        if "password" in msg or "encrypt" in msg:
            fail(
                "ENCRYPTED_PDF",
                "This PDF is password-protected. Please unlock it before converting.",
                2,
            )
        fail("CORRUPTED_PDF", f"Unable to open PDF: {exc}", 3)

    try:
        if doc.needs_pass:
            fail(
                "ENCRYPTED_PDF",
                "This PDF is password-protected. Please unlock it before converting.",
                2,
            )
        total_pages = doc.page_count
        if total_pages <= 0:
            fail("CORRUPTED_PDF", "PDF contains no pages.", 3)

        with zipfile.ZipFile(output_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            for idx in range(total_pages):
                page = doc[idx]
                pix = page.get_pixmap(dpi=clamped_dpi, alpha=False)
                jpg_bytes = pix.tobytes("jpeg", jpg_quality=88)
                zf.writestr(f"page-{idx + 1:03d}.jpg", jpg_bytes)
    finally:
        doc.close()

    if not os.path.exists(output_path) or os.path.getsize(output_path) == 0:
        fail("CORRUPTED_PDF", "Conversion produced an empty ZIP archive.", 3)

    sys.stdout.write(
        json.dumps(
            {
                "pages": total_pages,
                "output_size": os.path.getsize(output_path),
            }
        )
        + "\n"
    )


if __name__ == "__main__":
    if len(sys.argv) < 3:
        fail("INVALID_ARGS", "Usage: pdf_to_jpg.py <input.pdf> <output.zip> [dpi]", 4)
    dpi_arg = int(sys.argv[3]) if len(sys.argv) > 3 and sys.argv[3].isdigit() else 150
    convert_pdf_to_jpg(sys.argv[1], sys.argv[2], dpi_arg)
