# TableBBox — Table Bounding Box Annotation

Browser-based annotation tool for creating **table bbox datasets**. Upload PDFs or images, draw bounding boxes around tables and structure elements (rows, cells, captions), and export training-ready JSON or ZIP archives.

**Repository:** [github.com/AvoCahDoe/AnnotateEverything-table](https://github.com/AvoCahDoe/AnnotateEverything-table)

## Stack

- **Frontend**: React 19, Vite, Tailwind CSS, shadcn/ui, Konva
- **Storage**: IndexedDB (browser local storage)
- **PDF rendering**: pdfjs-dist (in-browser)

## Quick Start

**Prerequisites:** Node.js 20+

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Workflow

1. **Create a project** — default labels are table-structure presets (Table, Header Row, Row, Cell, Caption, Footer Row).
2. **Upload** a PDF or image.
3. **Annotate** — draw boxes on the canvas, assign labels with keyboard shortcuts (1–6).
4. **Export** — JSON (lightweight) or full ZIP (images + annotations + manifest).

## Label presets

| Preset | Labels |
|--------|--------|
| Table Structure (default) | Table, Header Row, Row, Cell, Caption, Footer Row |
| Detection | Table only |
| Cells | Table, Cell |

## Export format

Flat JSON export uses page pixel coordinates with bbox as `[x1, y1, x2, y2]`:

```json
{
  "document_filename": "report.pdf",
  "page_number": 1,
  "width": 2480,
  "height": 3508,
  "annotations": [
    { "layer": "Default", "label": "Table", "bbox": [120, 400, 800, 650] },
    { "layer": "Default", "label": "Cell", "bbox": [130, 410, 200, 450] }
  ]
}
```

ZIP export includes page images, per-page `annotations.json`, and a project manifest.

## Build

```bash
npm run build
npm run preview
```

## Configuration

Set `VITE_STORAGE_MODE=local` in `.env` (default) to always use browser storage. No backend required.
