"""Developer helper: renders the pages of a PDF to PNG so the layout can be looked at (needs PyMuPDF: pip install pymupdf).
   python scripts/pdf-to-png.py .preview/analysis-broken.pdf [zoom]   ->  .preview/png/analysis-broken-1.png, -2.png, ..."""
import sys, os, fitz

src = sys.argv[1]
zoom = float(sys.argv[2]) if len(sys.argv) > 2 else 1.4
out = os.path.join(os.path.dirname(src), "png")
os.makedirs(out, exist_ok=True)
name = os.path.splitext(os.path.basename(src))[0]
doc = fitz.open(src)
print(f"{name}: {len(doc)} pages")
for i, page in enumerate(doc, 1):
    page.get_pixmap(matrix=fitz.Matrix(zoom, zoom)).save(os.path.join(out, f"{name}-{i}.png"))
