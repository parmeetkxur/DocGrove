import sys
from pathlib import Path
import pymupdf


def build_save_options(level: str, page_count: int) -> dict:
    # For large multi-page/image PDFs or lossy modes, skip expensive content-stream
    # cleaning and full stream byte-deduplication to stay fast on low-CPU hosts.
    use_heavy_dedup = level == "low" and page_count <= 30
    return {
        "garbage": 4 if use_heavy_dedup else 3,
        "clean": use_heavy_dedup,
        "deflate": True,
        "deflate_images": level == "low",
        "deflate_fonts": True,
        "use_objstms": True,
    }


def fail(code: str, message: str, exit_code: int) -> None:
    sys.stderr.write(f"{code}: {message}\n")
    sys.exit(exit_code)


def compress_pdf(input_path: str, output_path: str, level: str) -> None:
    if level not in ("low", "recommended", "high"):
        fail("INVALID_LEVEL", f"Unsupported compression level: {level}", 4)

    if Path(input_path).resolve() == Path(output_path).resolve():
        fail("INVALID_PATHS", "Output path must not overwrite input path.", 4)

    try:
        doc = pymupdf.open(input_path)
    except Exception as exc:
        msg = str(exc).lower()
        if "password" in msg or "encrypt" in msg:
            fail(
                "ENCRYPTED_PDF",
                "This PDF is password-protected. Please unlock it before compressing.",
                2,
            )
        fail("CORRUPTED_PDF", f"Unable to open PDF: {exc}", 3)

    try:
        if doc.needs_pass:
            fail(
                "ENCRYPTED_PDF",
                "This PDF is password-protected. Please unlock it before compressing.",
                2,
            )

        if doc.page_count <= 0:
            fail("CORRUPTED_PDF", "PDF contains no pages.", 3)

        if level == "low":
            # Lossless: preserve all original images & resolution; optimize structure & streams only.
            pass
        elif level == "recommended":
            # Balanced: downsample images > 200 DPI to 175 DPI at JPEG quality 87.
            doc.rewrite_images(
                dpi_threshold=200,
                dpi_target=175,
                quality=87,
                lossy=True,
                lossless=True,
                bitonal=False,
                color=True,
                gray=True,
            )
        elif level == "high":
            # Aggressive: downsample images > 120 DPI to 110 DPI at JPEG quality 70.
            doc.rewrite_images(
                dpi_threshold=120,
                dpi_target=110,
                quality=70,
                lossy=True,
                lossless=True,
                bitonal=True,
                color=True,
                gray=True,
            )

        doc.save(output_path, **build_save_options(level, doc.page_count))
    except SystemExit:
        raise
    except Exception as exc:
        msg = str(exc).lower()
        if "password" in msg or "encrypt" in msg:
            fail(
                "ENCRYPTED_PDF",
                "This PDF is password-protected. Please unlock it before compressing.",
                2,
            )
        fail("CORRUPTED_PDF", f"Failed to process PDF: {exc}", 3)
    finally:
        doc.close()


if __name__ == "__main__":
    if len(sys.argv) != 4:
        fail("INVALID_ARGS", "Usage: compress_pdf.py <input> <output> <level>", 4)
    compress_pdf(sys.argv[1], sys.argv[2], sys.argv[3])
