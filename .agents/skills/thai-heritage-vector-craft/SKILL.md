---
name: thai-heritage-vector-craft
description: End-to-end workflow for creating authentic, museum-grade Thai Heritage (ชุดไทย / ลายไทย) editable SVG vector elements and modular QR Canvas templates for QReating. Use whenever the user asks to create new Lai Thai SVG ornaments, convert Thai artwork into recolorable vector stickers/frames/borders, or build modular Thai Heritage Canvas templates.
---

# Thai Heritage Vector Craft Skill (งานช่างสิบหมู่ → Editable SVG)

This skill defines the exact **Art-to-Vector Pipeline** used in **QReating** to produce authentic, museum-grade Thai Traditional Dress (ชุดไทย) & Lai Thai (ลายไทย) elements that look like real Rattanakosin craftsmanship — **never crude geometric clip-art** — while remaining **100% selectable, movable, resizable, and color-editable SVGs** on the Fabric.js Canvas.

---

## 1. Two Proven Workflows: Photorealistic Transparent Layers (Recommended) vs. Editable SVG

Hand-typing raw `<path>` coordinates produces stiff geometric wireframes instead of authentic Thai brushwork (`ลายกนกเปลว`, `ลายพุ่มข้าวบิณฑ์`, `ลายประจำยาม`, `ลายกระจังตาอ้อย`).

**Choose the right pipeline based on the visual goal:**

### Workflow A — Photorealistic Transparent WebP Layers (RECOMMENDED for 100% Museum Fidelity)
Preserves **100% of real 24K gold-leaf metallic shading, woven Thai silk sheen, freshwater pearls, and multi-color Praewa/Mudmee threads** while keeping every frame, corner, Sabai, and woven hem **separately selectable, movable, resizable, and deletable on Canvas**:
1. **Generate Full-Bleed 3:4 Master Art** via `image-generator` (flat 2D luxury card, zero wrinkles, zero text/QR, calm center opening).
2. **Separate Pure Silk Base + 1:1 Transparent Ornaments (Python `PIL` + `cv2` + `numpy`):**
   - Sample the clean center silk patch → expand to `900×1200` seamless `public/assets/thai-art/silk-*.jpg`.
   - Extract exact 1:1 aligned frames, corners, pleated Sabai, and woven hems with soft smooth alpha matting → save as high-quality transparent `.webp` (`quality=90`) in `public/assets/thai-ornaments/*.webp`.
3. **Register & Layer on Canvas:**
   - Register ornaments in `THAI_IMAGE_ORNAMENTS` (`src/features/design-workspace/elements.ts`) so users can drag them from **Elements → 👑 ชุดไทย**.
   - Layer `silk-*.jpg` + `spawnOrnamentImage(..., clipRx)` in `src/features/design-workspace/templates.ts` with rounded `clipPath` matching the card radius so zero corners poke out.

### Workflow B — Recolorable Monochrome SVG Tracing (For Single-Color Vector Stickers)
1. **Generate High-Contrast Master Art** via `image-generator` (pure 24K gold on obsidian black, or crisp solid black ink on pure white paper, flat 2D orthographic view).
2. **Isolate & Trace to Clean SVG Vector** via Python (`cv2.RETR_CCOMP`) with `fill-rule="evenodd"` so inner cutouts stay transparent, keeping each SVG lightweight (5–35 KB).
3. **Register as Recolorable Canvas Assets** (`currentColor` / `${c}`) in `public/assets/thai/` and `WORKSPACE_STICKERS` (`collection: 'thai'`).

---

## 2. Authentic Thai Heritage Reference Palette & Motifs

### A. 8 Royal Thai Dresses (ชุดไทยพระราชนิยม 8 แบบ) + Regional Crafts
| Style | Key Textile & Motifs | Signature Palette |
|---|---|---|
| **จักรพรรดิ (Chakkraphat)** | ลายรดน้ำลงรักปิดทอง, ย่อมุมไม้สิบสอง, กนกเปลว, ยอดพุ่มข้าวบิณฑ์ | Obsidian `#141414` + 24K Gold `#E5C158` |
| **จักรี (Chakri)** | ผ้าไหมงาช้างทอมือ, สไบจีบยกทอง, เชิงผ้าซิ่นดอกพิกุล | Ivory `#FAF6EE` + Antique Gold `#C5A059` |
| **ศิวาลัย (Siwalai)** | ผ้าไหมยกดอกสีแดงชาด, ซุ้มเรือนแก้วปลายแหลม, ยอดชฎา | Vermilion `#6E1619` + Gold `#F2D272` |
| **บรมพิมาน (Boromphiman)** | ผ้าไหมสีน้ำเงินครามหลวง, ดอกประจำยาม 4 มุม, เชิงซิ่นยกทอง | Royal Navy `#182745` + Champagne `#DFC78C` |
| **ดุสิต (Dusit)** | ผ้าไหมชมพูกลีบบัว, ลายปักดิ้นทองดอกพิกุลและไข่มุก | Rose Pearl `#F4E4E7` + Dusty Rose `#A65D6A` |
| **จิตรลดา (Chitralada)** | ผ้าไหมเขียวศิลาดล, กรอบตัดมุม, เชิงผ้าซิ่นยกดอก | Celadon `#E4EFE9` + Emerald `#24423A` |
| **เรือนต้น (Ruean Ton)** | ผ้าฝ้าย-ไหมธรรมชาติ, เชิงซิ่นทอขวางมัดหมี่สกลนคร | Raw Cotton `#F4EFE2` + Siam Indigo `#264653` |
| **อมรินทร์ (Amarin)** | ผ้าไหมม่วงเม็ดมะปราง, มุมกระจังตาอ้อย, กรอบดอกพิกุลยกทอง | Royal Plum `#3E1F3A` + Gold `#E5C158` |
| **มัดหมี่ & แพรวาอีสาน** | ลายผ้าขิด/แพรวากาฬสินธุ์, ลายนาค/ลายขอแบบทอขั้นบันได | Cream `#F5EFE0` + Lac Red `#7F1D1D` |
| **เบญจรงค์ / สยามป๊อป** | ลายดอกบัวหลวง, เถากนกเบญจรงค์ร่วมสมัย | Warm Ivory `#FBF3DF` + Terracotta `#B45324` + Emerald `#2E4E35` |

### B. Essential Modular SVG Building Blocks
Design reusable single pieces that users can freely mix & match in the Canvas Elements panel (`collection: 'thai'`):
- **Corners (`1:1`):** `corner-kanok-flame` (กนกเปลวเข้ามุม — flip X/Y for all 4 corners), `corner-prachayam` (มุมประจำยาม), `corner-krajang` (มุมกระจังตาอ้อย), `corner-pikul-vine` (มุมดอกพิกุลเถา)
- **Crests / Finials:** `crest-phum-khaobin` (ยอดพุ่มข้าวบิณฑ์), `crest-chada` (ยอดชฎา/รัดเกล้า), `emblem-lotus-royal` (ดอกบัวหลวงลายไทย), `emblem-pikul-8` (ดอกพิกุล 8 กลีบ)
- **Horizontal Borders / Dividers:** `border-yokdok-hem` (เชิงผ้าซิ่นยกดอก), `border-praewa-khit` (แถบลายผ้าขิดแพรวา), `divider-lukkaew-royal` (เส้นคั่นลูกแก้วและพุ่มข้าวบิณฑ์)
- **Full Frames (`3:4`):** `frame-lairondnam-yomum` (กรอบลายรดน้ำย่อมุมไม้สิบสอง), `frame-suem-thai` (ซุ้มโค้งปลายแหลมไทยแท้)

---

## 3. Stage 1 — Prompting Master Art for Clean Vectorization

When generating a new motif with `image-generator` for SVG tracing:
- **Require flat 2D monochrome contrast:**
  > *"Flat 2D vector-style traditional Thai Rattanakosin ornament, pure solid black ink (`#000000`) on a pure solid white (`#FFFFFF`) background, crisp clean edges, intricate authentic Lai Thai filigree with clear negative-space cutouts, zero gradients, zero 3D shadows, zero paper texture, zero text, centered with generous white margin."*
- **Or extract directly from existing museum-grade 24K gold-on-dark artworks** (`public/assets/thai-art/*.jpg`) by cropping a corner/crest/border strip and isolating the gold channel (`r - b`).

---

## 4. Stage 2 — Python Image-to-SVG Vectorization Pipeline

Use Python with OpenCV (`cv2`), NumPy, and Pillow (already installed in the workspace) or `vtracer` to convert any isolated Thai motif into a clean, color-editable `<svg>`:

1. **Mask Extraction:**
   - For black-on-white art: `gray < 140` (Otsu threshold + slight Gaussian blur to remove JPEG ringing).
   - For gold-on-dark art (e.g., `thai-chakkraphat.jpg`): `gold_mask = ((r - b) > 28) & (lum > 70)`.
2. **Noise Cleanup:** Remove tiny contour islands below `min_area` (e.g., `< 12 px²`) so the SVG stays lightweight.
3. **Hierarchy-Aware Tracing (`cv2.RETR_CCOMP`):**
   - Combine outer contours + inner hole contours into a single `<path fill-rule="evenodd" fill="${c}" d="..." />`.
   - Apply `cv2.approxPolyDP` (epsilon `0.7–1.2px`) and optionally smooth with quadratic Bézier midpoints (`Q`) for fluid Thai Kanok curves!
4. **Normalize ViewBox:** Crop tightly to the motif bounding box + 4% padding, and scale coordinates to a clean integer `viewBox` (e.g. `0 0 240 240` for corners/emblems, `0 0 360 80` for borders, `0 0 320 426` for full frames).
5. **Size Budget:** Target **5 KB – 35 KB per SVG** so Fabric.js `loadSVGFromString` renders instantaneously and Canvas export stays crisp.

---

## 5. Stage 3 — Wiring Into QReating Canvas (100% Editable)

1. Save standalone SVGs in `public/assets/thai/<id>.svg` using `fill="currentColor"`.
2. Register each asset in `src/features/design-workspace/elements.ts` inside `WORKSPACE_STICKERS` with:
   - `id`, `defaultColor`, `collection: 'thai'`
   - `buildSvg: (c) => '<svg ...><path fill-rule="evenodd" fill="' + c + '" d="..."/></svg>'`
3. Add the new ID to `StickerIconId` in `src/features/design-workspace/types.ts`.
4. Add Thai & English labels in `messages/th.json` and `messages/en.json` under `workspace.stickers.<id>`.
5. In `src/features/design-workspace/templates.ts`, compose modular templates by layering:
   - Editable background `Rect` (solid or royal silk gradient)
   - Modular Thai SVG elements (`spawnSvgSticker(...)`) positioned cleanly at corners, apex, and borders (every piece remains selectable, movable, resizable, and recolorable!)
   - High-contrast QR plate with generous Quiet Zone + `positionQr(...)`
   - Editable `Noto Serif Thai` / `Prompt` typography (`IText`)

---

## 6. Verification Checklist

- [ ] Every traced SVG uses `fill="${c}"` (never hardcoded `#000000` or `#d4af37`) so the Canvas color/gradient picker recolors it live.
- [ ] Every modular template keeps a clean Quiet Zone around `live-qr-object` so QR scans reliably.
- [ ] Run `npm run typecheck` (`tsc --noEmit`) — zero errors.
- [ ] Never commit or deploy unless the user explicitly asks.
