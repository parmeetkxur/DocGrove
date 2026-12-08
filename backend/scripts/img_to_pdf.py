import json
import os
import sys
from pathlib import Path
import pymupdf


def fail(code: str, message: str, exit_code: int) -> None:
    sys.stderr.write(f"{code}: {message}\n")
    sys.exit(exit_code)


def images_to_pdf(output_path: str, input_paths: list[str]) -> None:
    if len(input_paths) < 1:
        fail("MISSING_FILE", "Please attach at least 1 image file.", 4)

    out_resolved = Path(output_path).resolve()
    for p in input_paths:
        if Path(p).resolve() == out_resolved:
            fail("INVALID_PATHS", "Output path must not overwrite an input path.", 4)

    out_doc = pymupdf.open()
    try:
        for idx, img_path in enumerate(input_paths, start=1):
            try:
                img_doc = pymupdf.open(img_path)
            except Exception as exc:
                fail("INVALID_IMAGE", f"Unable to open image #{idx}: {exc}", 3)

            try:
                if img_doc.page_count <= 0:
                    fail("INVALID_IMAGE", f"Image #{idx} has no readable frames.", 3)
                pdf_bytes = img_doc.convert_to_pdf()
                page_doc = pymupdf.open("pdf", pdf_bytes)
                try:
                    out_doc.insert_pdf(page_doc)
                finally:
                    page_doc.close()
            except SystemExit:
                raise
            except Exception as exc:
                fail("INVALID_IMAGE", f"Failed to convert image #{idx}: {exc}", 3)
            finally:
                img_doc.close()

        if out_doc.page_count <= 0:
            fail("INVALID_IMAGE", "Conversion produced no PDF pages.", 3)

        total_pages = out_doc.page_count
        out_doc.save(output_path, garbage=4, deflate=True, use_objstms=True)
    finally:
        out_doc.close()

    if not os.path.exists(output_path) or os.path.getsize(output_path) == 0:
        fail("INVALID_IMAGE", "Conversion produced an empty PDF file.", 3)

    sys.stdout.write(
        json.dumps(
            {
                "pages": total_pages,
                "output_size": os.path.getsize(output_path),
                "images_converted": len(input_paths),
            }
        )
        + "\n"
    )


if __name__ == "__main__":
    if len(sys.argv) < 3:
        fail(
            "INVALID_ARGS",
            "Usage: img_to_pdf.py <output.pdf> <image1> [image2 ...]",
            4,
        )
    images_to_pdf(sys.argv[1], sys.argv[2:])
