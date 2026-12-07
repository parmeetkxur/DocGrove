import json
import os
import sys
from pathlib import Path
import pymupdf


def fail(code: str, message: str, exit_code: int) -> None:
    sys.stderr.write(f"{code}: {message}\n")
    sys.exit(exit_code)


def merge_pdfs(output_path: str, input_paths: list[str]) -> None:
    if len(input_paths) < 2:
        fail("MIN_FILES_REQUIRED", "At least 2 PDF files are required to merge.", 4)

    out_resolved = Path(output_path).resolve()
    for p in input_paths:
        if Path(p).resolve() == out_resolved:
            fail("INVALID_PATHS", "Output path must not overwrite an input path.", 4)

    merged = pymupdf.open()
    try:
        for idx, input_path in enumerate(input_paths, start=1):
            try:
                src = pymupdf.open(input_path)
            except Exception as exc:
                msg = str(exc).lower()
                if "password" in msg or "encrypt" in msg:
                    fail(
                        "ENCRYPTED_PDF",
                        f"File #{idx} is password-protected. Please unlock all PDFs before merging.",
                        2,
                    )
                fail("CORRUPTED_PDF", f"Unable to open PDF #{idx}: {exc}", 3)

            try:
                if src.needs_pass:
                    fail(
                        "ENCRYPTED_PDF",
                        f"File #{idx} is password-protected. Please unlock all PDFs before merging.",
                        2,
                    )
                if src.page_count <= 0:
                    fail("CORRUPTED_PDF", f"PDF #{idx} contains no pages.", 3)
                merged.insert_pdf(src)
            finally:
                src.close()

        if merged.page_count <= 0:
            fail("CORRUPTED_PDF", "Merged PDF contains no pages.", 3)

        total_pages = merged.page_count
        merged.save(output_path, garbage=4, deflate=True, use_objstms=True)
    finally:
        merged.close()

    if not os.path.exists(output_path) or os.path.getsize(output_path) == 0:
        fail("CORRUPTED_PDF", "Merge produced an empty PDF file.", 3)

    sys.stdout.write(
        json.dumps(
            {
                "pages": total_pages,
                "output_size": os.path.getsize(output_path),
                "files_merged": len(input_paths),
            }
        )
        + "\n"
    )


if __name__ == "__main__":
    if len(sys.argv) < 4:
        fail(
            "INVALID_ARGS",
            "Usage: merge_pdfs.py <output.pdf> <input1.pdf> <input2.pdf> [...]",
            4,
        )
    merge_pdfs(sys.argv[1], sys.argv[2:])
