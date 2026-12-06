import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
import pymupdf


GS_PRESETS = {
    "recommended": "/ebook",
    "high": "/screen",
    "extreme": "/screen",
}


def find_gs_binary() -> str | None:
    if shutil.which("gs"):
        return "gs"
    if sys.platform == "win32" and shutil.which("gswin64c"):
        return "gswin64c"
    return None


def is_valid_pdf(file_path: str) -> bool:
    try:
        if not os.path.exists(file_path) or os.path.getsize(file_path) == 0:
            return False
        with open(file_path, "rb") as f:
            return f.read(5) == b"%PDF-"
    except OSError:
        return False


def fail(code: str, message: str, exit_code: int) -> None:
    sys.stderr.write(f"{code}: {message}\n")
    sys.exit(exit_code)


def compress_pdf(input_path: str, output_path: str, level: str) -> None:
    normalized = level.lower().strip()
    if normalized not in ("low", "light", "lossless", "recommended", "high", "extreme"):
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

    temp_dir = tempfile.mkdtemp(prefix="docgrove-hybrid-")
    pymupdf_out = os.path.join(temp_dir, "pymupdf.pdf")
    gs_out = os.path.join(temp_dir, "ghostscript.pdf")

    try:
        if doc.needs_pass:
            fail(
                "ENCRYPTED_PDF",
                "This PDF is password-protected. Please unlock it before compressing.",
                2,
            )

        if doc.page_count <= 0:
            fail("CORRUPTED_PDF", "PDF contains no pages.", 3)

        # Step 1: PyMuPDF lossless structural cleanup & metadata stripping
        doc.set_metadata({})
        try:
            doc.del_xml_metadata()
        except Exception:
            pass

        doc.save(pymupdf_out, garbage=4, deflate=True, clean=True)
        doc.close()
        doc = None

        candidates: list[tuple[str, str, int]] = []
        orig_size = os.path.getsize(input_path)
        candidates.append(("original", input_path, orig_size))

        if is_valid_pdf(pymupdf_out):
            candidates.append(("pymupdf", pymupdf_out, os.path.getsize(pymupdf_out)))

        # Step 2: Ghostscript for recommended / high / extreme
        gs_preset = GS_PRESETS.get(normalized)
        if gs_preset and is_valid_pdf(pymupdf_out):
            gs_bin = find_gs_binary()
            if gs_bin:
                gs_cmd = [
                    gs_bin,
                    "-sDEVICE=pdfwrite",
                    "-dCompatibilityLevel=1.4",
                    f"-dPDFSETTINGS={gs_preset}",
                    "-dNOPAUSE",
                    "-dQUIET",
                    "-dBATCH",
                    "-dSAFER",
                    "-dDetectDuplicateImages=true",
                    "-dCompressFonts=true",
                    "-dSubsetFonts=true",
                    f"-sOutputFile={gs_out}",
                    pymupdf_out,
                ]
                try:
                    proc = subprocess.run(
                        gs_cmd,
                        timeout=60,
                        capture_output=True,
                        check=False,
                    )
                    if proc.returncode == 0 and is_valid_pdf(gs_out):
                        candidates.append(
                            ("ghostscript", gs_out, os.path.getsize(gs_out))
                        )
                except (subprocess.TimeoutExpired, OSError):
                    # Safely fall back to PyMuPDF output
                    pass

        # Step 3: Size-Guard Check — pick strictly smallest
        best_engine, best_path, best_size = min(candidates, key=lambda item: item[2])
        already_optimized = best_engine == "original"

        shutil.copyfile(best_path, output_path)
        sys.stdout.write(
            json.dumps(
                {
                    "engine": best_engine,
                    "already_optimized": already_optimized,
                    "original_size": orig_size,
                    "compressed_size": best_size,
                }
            )
            + "\n"
        )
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
        if doc is not None:
            doc.close()
        shutil.rmtree(temp_dir, ignore_errors=True)


if __name__ == "__main__":
    if len(sys.argv) != 4:
        fail("INVALID_ARGS", "Usage: compress_pdf.py <input> <output> <level>", 4)
    compress_pdf(sys.argv[1], sys.argv[2], sys.argv[3])
