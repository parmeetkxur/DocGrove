import json
import os
import sys
import zipfile
from pathlib import Path
import pymupdf


def fail(code: str, message: str, exit_code: int) -> None:
    sys.stderr.write(f"{code}: {message}\n")
    sys.exit(exit_code)


def parse_page_ranges(ranges_str: str, total_pages: int) -> list[int]:
    """Parse 1-based page ranges like '1-3, 5, 7-9' into 0-based page indices."""
    cleaned = (ranges_str or "").strip()
    if not cleaned:
        fail("INVALID_PAGE_RANGE", "Please enter a page range (e.g. 1-3, 5).", 4)

    indices: list[int] = []
    seen: set[int] = set()

    for token in cleaned.split(","):
        part = token.strip()
        if not part:
            continue
        if "-" in part:
            bounds = part.split("-", 1)
            if len(bounds) != 2 or not bounds[0].strip().isdigit() or not bounds[1].strip().isdigit():
                fail("INVALID_PAGE_RANGE", f"Invalid page range '{part}'.", 4)
            start = int(bounds[0].strip())
            end = int(bounds[1].strip())
            if start < 1 or end < start or end > total_pages:
                fail(
                    "INVALID_PAGE_RANGE",
                    f"Page range '{part}' is out of bounds (1-{total_pages}).",
                    4,
                )
            for p in range(start - 1, end):
                if p not in seen:
                    seen.add(p)
                    indices.append(p)
        else:
            if not part.isdigit():
                fail("INVALID_PAGE_RANGE", f"Invalid page number '{part}'.", 4)
            p = int(part)
            if p < 1 or p > total_pages:
                fail(
                    "INVALID_PAGE_RANGE",
                    f"Page {p} is out of bounds (1-{total_pages}).",
                    4,
                )
            if (p - 1) not in seen:
                seen.add(p - 1)
                indices.append(p - 1)

    if not indices:
        fail("INVALID_PAGE_RANGE", "Please enter at least one valid page number.", 4)
    return indices


def split_pdf(input_path: str, output_path: str, mode: str, ranges_str: str = "") -> None:
    if Path(input_path).resolve() == Path(output_path).resolve():
        fail("INVALID_PATHS", "Output path must not overwrite input path.", 4)

    try:
        doc = pymupdf.open(input_path)
    except Exception as exc:
        msg = str(exc).lower()
        if "password" in msg or "encrypt" in msg:
            fail(
                "ENCRYPTED_PDF",
                "This PDF is password-protected. Please unlock it before splitting.",
                2,
            )
        fail("CORRUPTED_PDF", f"Unable to open PDF: {exc}", 3)

    try:
        if doc.needs_pass:
            fail(
                "ENCRYPTED_PDF",
                "This PDF is password-protected. Please unlock it before splitting.",
                2,
            )
        total_pages = doc.page_count
        if total_pages <= 0:
            fail("CORRUPTED_PDF", "PDF contains no pages.", 3)

        if mode == "range":
            indices = parse_page_ranges(ranges_str, total_pages)
            out_doc = pymupdf.open()
            try:
                for p in indices:
                    out_doc.insert_pdf(doc, from_page=p, to_page=p)
                out_doc.save(output_path, garbage=4, deflate=True, use_objstms=True)
            finally:
                out_doc.close()
            extracted_pages = len(indices)
            output_format = "pdf"
        elif mode == "all":
            with zipfile.ZipFile(output_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
                for p in range(total_pages):
                    single = pymupdf.open()
                    try:
                        single.insert_pdf(doc, from_page=p, to_page=p)
                        pdf_bytes = single.tobytes(garbage=4, deflate=True, use_objstms=True)
                        zf.writestr(f"page-{p + 1:03d}.pdf", pdf_bytes)
                    finally:
                        single.close()
            extracted_pages = total_pages
            output_format = "zip"
        else:
            fail("INVALID_MODE", "Split mode must be 'all' or 'range'.", 4)
    finally:
        doc.close()

    if not os.path.exists(output_path) or os.path.getsize(output_path) == 0:
        fail("CORRUPTED_PDF", "Split produced an empty output file.", 3)

    sys.stdout.write(
        json.dumps(
            {
                "pages": extracted_pages,
                "total_pages": total_pages,
                "output_size": os.path.getsize(output_path),
                "output_format": output_format,
            }
        )
        + "\n"
    )


if __name__ == "__main__":
    if len(sys.argv) < 4:
        fail(
            "INVALID_ARGS",
            "Usage: split_pdf.py <input.pdf> <output_path> <all|range> [ranges]",
            4,
        )
    split_mode = sys.argv[3]
    split_ranges = sys.argv[4] if len(sys.argv) > 4 else ""
    split_pdf(sys.argv[1], sys.argv[2], split_mode, split_ranges)
