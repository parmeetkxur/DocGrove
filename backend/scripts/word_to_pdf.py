import base64
import html
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
import docx
import pymupdf


def fail(code: str, message: str, exit_code: int) -> None:
    sys.stderr.write(f"{code}: {message}\n")
    sys.exit(exit_code)


def render_runs_html(paragraph: docx.text.paragraph.Paragraph) -> str:
    parts: list[str] = []
    for run in paragraph.runs:
        text = html.escape(run.text or "")
        if not text:
            continue
        if run.bold:
            text = f"<strong>{text}</strong>"
        if run.italic:
            text = f"<em>{text}</em>"
        if run.underline:
            text = f"<u>{text}</u>"
        parts.append(text)
    if not parts:
        return html.escape(paragraph.text or "") or "&nbsp;"
    return "".join(parts)


def docx_to_html(doc: docx.document.Document) -> str:
    blocks: list[str] = []

    for para in doc.paragraphs:
        style_name = (para.style.name or "").lower() if para.style else ""
        content = render_runs_html(para)
        if style_name.startswith("heading 1"):
            blocks.append(f"<h1>{content}</h1>")
        elif style_name.startswith("heading 2"):
            blocks.append(f"<h2>{content}</h2>")
        elif style_name.startswith("heading 3"):
            blocks.append(f"<h3>{content}</h3>")
        elif "list" in style_name:
            blocks.append(f"<p class='list-item'>&bull; {content}</p>")
        else:
            blocks.append(f"<p>{content}</p>")

    for table in doc.tables:
        rows_html: list[str] = []
        for r_idx, row in enumerate(table.rows):
            tag = "th" if r_idx == 0 else "td"
            cells_html = "".join(
                f"<{tag}>{html.escape(cell.text or '').replace(chr(10), '<br/>')}</{tag}>"
                for cell in row.cells
            )
            rows_html.append(f"<tr>{cells_html}</tr>")
        if rows_html:
            blocks.append(f"<table>{''.join(rows_html)}</table>")

    # Append embedded images from the docx package if present
    for rel in doc.part.rels.values():
        if "image" in rel.reltype:
            try:
                img_part = rel.target_part
                ctype = getattr(img_part, "content_type", "image/png")
                b64 = base64.b64encode(img_part.blob).decode("ascii")
                blocks.append(
                    f'<p><img src="data:{ctype};base64,{b64}" style="max-width:100%;" /></p>'
                )
            except Exception:
                continue

    body = "\n".join(blocks) if blocks else "<p>&nbsp;</p>"
    return f"""<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  body {{ font-family: sans-serif; font-size: 11pt; line-height: 1.45; color: #111; }}
  h1 {{ font-size: 18pt; margin: 12pt 0 6pt; }}
  h2 {{ font-size: 14pt; margin: 10pt 0 5pt; }}
  h3 {{ font-size: 12pt; margin: 8pt 0 4pt; }}
  p {{ margin: 0 0 7pt; }}
  p.list-item {{ margin-left: 14pt; }}
  table {{ width: 100%; border-collapse: collapse; margin: 10pt 0; }}
  th, td {{ border: 1px solid #888; padding: 4pt 6pt; font-size: 10pt; text-align: left; }}
  th {{ background: #eef2f0; font-weight: bold; }}
</style>
</head>
<body>
{body}
</body>
</html>"""


def convert_with_libreoffice(input_path: str, output_path: str) -> bool:
    soffice = shutil.which("soffice") or shutil.which("libreoffice")
    if not soffice:
        return False
    out_dir = tempfile.mkdtemp(prefix="docgrove-lo-")
    try:
        proc = subprocess.run(
            [soffice, "--headless", "--convert-to", "pdf", "--outdir", out_dir, input_path],
            timeout=90,
            capture_output=True,
            check=False,
        )
        if proc.returncode != 0:
            return False
        produced = Path(out_dir) / (Path(input_path).stem + ".pdf")
        if not produced.exists() or produced.stat().st_size == 0:
            return False
        shutil.copyfile(produced, output_path)
        return True
    except (subprocess.TimeoutExpired, OSError):
        return False
    finally:
        shutil.rmtree(out_dir, ignore_errors=True)


def convert_word_to_pdf(input_path: str, output_path: str) -> None:
    if Path(input_path).resolve() == Path(output_path).resolve():
        fail("INVALID_PATHS", "Output path must not overwrite input path.", 4)

    try:
        word_doc = docx.Document(input_path)
    except Exception as exc:
        fail("CORRUPTED_DOCX", f"Unable to open Word document: {exc}", 3)

    if not convert_with_libreoffice(input_path, output_path):
        html_content = docx_to_html(word_doc)
        story = pymupdf.Story(html=html_content)
        mediabox = pymupdf.paper_rect("a4")
        where = mediabox + (54, 54, -54, -54)
        tmp_dir = tempfile.mkdtemp(prefix="docgrove-w2p-raw-")
        raw_pdf = os.path.join(tmp_dir, "raw.pdf")
        try:
            writer = pymupdf.DocumentWriter(raw_pdf)
            try:
                more = 1
                while more:
                    device = writer.begin_page(mediabox)
                    more, _ = story.place(where)
                    story.draw(device, None)
                    writer.end_page()
            finally:
                writer.close()

            with pymupdf.open(raw_pdf) as raw_doc:
                try:
                    raw_doc.subset_fonts()
                except Exception:
                    pass
                try:
                    raw_doc.rewrite_images(
                        dpi_threshold=200,
                        dpi_target=175,
                        quality=88,
                        lossy=True,
                        lossless=True,
                        bitonal=False,
                        color=True,
                        gray=True,
                    )
                except Exception:
                    pass
                raw_doc.save(
                    output_path,
                    garbage=4,
                    deflate=True,
                    deflate_images=True,
                    deflate_fonts=True,
                    use_objstms=True,
                )
        finally:
            shutil.rmtree(tmp_dir, ignore_errors=True)

    if not os.path.exists(output_path) or os.path.getsize(output_path) == 0:
        fail("CORRUPTED_DOCX", "Conversion produced an empty PDF file.", 3)

    with pymupdf.open(output_path) as pdf_doc:
        pages = pdf_doc.page_count
        if pages <= 0:
            fail("CORRUPTED_DOCX", "Converted PDF contains no pages.", 3)

    sys.stdout.write(
        json.dumps({"pages": pages, "output_size": os.path.getsize(output_path)}) + "\n"
    )


if __name__ == "__main__":
    if len(sys.argv) != 3:
        fail("INVALID_ARGS", "Usage: word_to_pdf.py <input.docx> <output.pdf>", 4)
    convert_word_to_pdf(sys.argv[1], sys.argv[2])
