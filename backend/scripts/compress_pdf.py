import os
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


def recompress_images_in_place(
    doc: pymupdf.Document, quality: int, max_dim: int
) -> int:
    """Fallback pass for PDFs whose images sit below rewrite_images' DPI threshold."""
    replaced = 0
    seen_xrefs: set[int] = set()

    for page in doc:
        for img_info in page.get_images(full=True):
            xref = img_info[0]
            smask = img_info[1]
            if xref in seen_xrefs or smask > 0:
                continue
            seen_xrefs.add(xref)

            try:
                base = doc.extract_image(xref)
                orig_bytes = base.get("image")
                if not orig_bytes:
                    continue

                pix = pymupdf.Pixmap(doc, xref)
                try:
                    if pix.alpha:
                        continue
                    if pix.colorspace is None or pix.colorspace.n not in (1, 3):
                        pix_converted = pymupdf.Pixmap(pymupdf.csRGB, pix)
                        pix.close() if hasattr(pix, "close") else None
                        pix = pix_converted

                    if max(pix.width, pix.height) > max_dim:
                        scale = max_dim / max(pix.width, pix.height)
                        new_w = max(1, int(pix.width * scale))
                        new_h = max(1, int(pix.height * scale))
                        pix = pymupdf.Pixmap(pix, new_w, new_h, None)

                    jpeg_bytes = pix.tobytes("jpeg", jpg_quality=quality)
                    if len(jpeg_bytes) < len(orig_bytes):
                        page.replace_image(xref, stream=jpeg_bytes)
                        replaced += 1
                finally:
                    pix = None
            except Exception:
                continue

    return replaced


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

        orig_size = os.path.getsize(input_path)
        save_opts = build_save_options(level, doc.page_count)

        if level == "low":
            # Lossless: preserve all original images & resolution; optimize structure & streams only.
            doc.save(output_path, **save_opts)
            return

        if level == "recommended":
            # Balanced: downsample images > 160 DPI to 150 DPI at JPEG quality 86.
            doc.rewrite_images(
                dpi_threshold=160,
                dpi_target=150,
                quality=86,
                lossy=True,
                lossless=True,
                bitonal=False,
                color=True,
                gray=True,
            )
            doc.save(output_path, **save_opts)

            if os.path.getsize(output_path) >= orig_size * 0.92:
                replaced = recompress_images_in_place(doc, quality=85, max_dim=1600)
                if replaced > 0:
                    doc.save(output_path, **save_opts)
            return

        if level == "high":
            # Aggressive: downsample images > 115 DPI to 105 DPI at JPEG quality 68.
            doc.rewrite_images(
                dpi_threshold=115,
                dpi_target=105,
                quality=68,
                lossy=True,
                lossless=True,
                bitonal=True,
                color=True,
                gray=True,
            )
            doc.save(output_path, **save_opts)

            if os.path.getsize(output_path) >= orig_size * 0.92:
                replaced = recompress_images_in_place(doc, quality=68, max_dim=1200)
                if replaced > 0:
                    doc.save(output_path, **save_opts)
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
