import json
import os
import sys
from pathlib import Path
import pymupdf


def fail(code: str, message: str, exit_code: int) -> None:
    sys.stderr.write(f"{code}: {message}\n")
    sys.exit(exit_code)


def strip_metadata(input_path: str, output_path: str) -> None:
    if Path(input_path).resolve() == Path(output_path).resolve():
        fail("INVALID_PATHS", "Output path must not overwrite input path.", 4)

    try:
        doc = pymupdf.open(input_path)
    except Exception as exc:
        msg = str(exc).lower()
        if "password" in msg or "encrypt" in msg:
            fail(
                "ENCRYPTED_PDF",
                "This PDF is password-protected. Please unlock it before stripping metadata.",
                2,
            )
        fail("CORRUPTED_PDF", f"Unable to open PDF: {exc}", 3)

    try:
        if doc.needs_pass:
            fail(
                "ENCRYPTED_PDF",
                "This PDF is password-protected. Please unlock it before stripping metadata.",
                2,
            )
        total_pages = doc.page_count
        if total_pages <= 0:
            fail("CORRUPTED_PDF", "PDF contains no pages.", 3)

        doc.set_metadata({})
        try:
            doc.del_xml_metadata()
        except Exception:
            pass

        doc.save(output_path, garbage=4, deflate=True, clean=True)
    finally:
        doc.close()

    if not os.path.exists(output_path) or os.path.getsize(output_path) == 0:
        fail("CORRUPTED_PDF", "Metadata removal produced an empty PDF file.", 3)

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
    if len(sys.argv) != 3:
        fail(
            "INVALID_ARGS",
            "Usage: strip_metadata.py <input.pdf> <output.pdf>",
            4,
        )
    strip_metadata(sys.argv[1], sys.argv[2])
