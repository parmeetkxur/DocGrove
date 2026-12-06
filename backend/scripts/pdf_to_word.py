import contextlib
import io
import json
import os
import sys
from pathlib import Path
import pymupdf
from pdf2docx import Converter


def fail(code: str, message: str, exit_code: int) -> None:
    sys.stderr.write(f"{code}: {message}\n")
    sys.exit(exit_code)


def convert_pdf_to_word(input_path: str, output_path: str) -> None:
    if Path(input_path).resolve() == Path(output_path).resolve():
        fail("INVALID_PATHS", "Output path must not overwrite input path.", 4)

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
        if doc.page_count <= 0:
            fail("CORRUPTED_PDF", "PDF contains no pages.", 3)
        page_count = doc.page_count
    finally:
        doc.close()

    try:
        # pdf2docx prints progress to stdout; silence it so stdout remains clean JSON
        with contextlib.redirect_stdout(io.StringIO()):
            cv = Converter(input_path)
            try:
                cv.convert(output_path)
            finally:
                cv.close()
    except Exception as exc:
        fail("CORRUPTED_PDF", f"Failed to convert PDF to Word: {exc}", 3)

    if not os.path.exists(output_path) or os.path.getsize(output_path) == 0:
        fail("CORRUPTED_PDF", "Conversion produced an empty DOCX file.", 3)

    with open(output_path, "rb") as f:
        if f.read(2) != b"PK":
            fail("CORRUPTED_PDF", "Conversion did not produce a valid DOCX archive.", 3)

    sys.stdout.write(
        json.dumps(
            {
                "pages": page_count,
                "output_size": os.path.getsize(output_path),
            }
        )
        + "\n"
    )


if __name__ == "__main__":
    if len(sys.argv) != 3:
        fail("INVALID_ARGS", "Usage: pdf_to_word.py <input.pdf> <output.docx>", 4)
    convert_pdf_to_word(sys.argv[1], sys.argv[2])
