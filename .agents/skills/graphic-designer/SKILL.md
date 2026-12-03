---
name: graphic-designer
description: >-
  Senior Graphic Designer & UI Stylist skill for QReating. Use whenever the user
  asks to design new QR templates, posters, standees, stickers, SVG vector
  elements, color palettes, typography pairings, or polish visual UI layouts so
  every design looks clean, original, balanced, and studio-grade.
---

# QReating Graphic Designer Skill (100% Free Studio Playbook)

Apply professional graphic design craft whenever creating or upgrading templates,
vector elements, posters, stickers, or UI components in QReating.

---

## 1. Core Graphic Design Principles (Mandatory)

1. **100% Original Craft — Never Copy:**
   - Study reference compositions for *layout geometry, visual hierarchy, color harmony, and rhythm*, then construct brand-new original layouts, original copy, and original geometric SVGs from scratch.
2. **Clear 3-Level Visual Hierarchy:**
   - **Level 1 (Hero Focal Point):** Either the **Headline** (`24–42px`, bold/display) or the **QR Code** (`146–214px` visual width) commands immediate attention.
   - **Level 2 (Action / Context):** Short CTA pill, sub-headline, or icon (`12–16px`, medium/bold) explains *why* to scan in under 5 words.
   - **Level 3 (Micro-Details):** Account pills, handle, website, or verification note (`10–12px`, `charSpacing: 60–140` for uppercase/editorial labels).
3. **Breathing Room & QR Quiet Zone:**
   - Always surround `live-qr-object` with a clean high-contrast backing plate (`#ffffff` or `#f7f5dc`) with at least **12–16px padding** so phone cameras lock onto the QR code instantly.
   - Keep outer card margins balanced (`16–24px` inset) and align elements along strong central or split axes.
4. **60-30-10 Color Harmony:**
   - **60% Base Canvas / Card:** Soft neutral (`#ffffff`, `#ece6df`, `#faf6f5`, `#f7f5dc`, `#ecfdf5`) or intentional bold poster field.
   - **30% Structural Accent:** Framing block, organic blob, wave curve, or inner plate.
   - **10% Focal Pop:** CTA pill, scan-corner brackets, badge icon, or starburst seal.
   - **Contrast Guard:** Never place white text (`#ffffff`) directly on light cards; dark text (`#18181b`, `#27272a`) on light surfaces, white/cream text on saturated or dark surfaces.

---

## 2. Thai + English Typography Pairing Matrix

Use fonts already preloaded in `src/features/design-workspace/elements.ts` (`Prompt`, `Kanit`, `Sarabun`, `Inter`, `Mali`, `Sriracha`, `Playfair Display`, plus the 24-font catalog):

| Aesthetic Direction | Headline Font | Body / Sub Font | Best Used For |
| :--- | :--- | :--- | :--- |
| **Editorial Luxury** | `Playfair Display` (EN) / `Prompt` (TH) | `Sarabun` / `Inter` | Boutiques, studios, premium payment standees |
| **Modern Bold / Neo-Brutalist** | `Kanit` (`800`) | `Prompt` (`600–700`) | Menus, two-block checkouts, surveys, 4-side stickers |
| **Cute / Pastel Cafe** | `Mali` (`700`) | `Mali` (`600`) / `Sarabun` | Dessert shops, pastel bank transfer cards, thank-you cards |
| **Playful / Pop Sticker** | `Kanit` (`800` + stroke) + `Sriracha` | `Prompt` (`700`) | Event stickers, promos, social campaigns |
| **Clean Corporate / Minimal** | `Prompt` (`700–800`) | `Sarabun` / `Inter` | Business cards, split horizontal cards, hotel Wi-Fi |

- **Thai Vowel & Tone Mark Rule:** Keep `lineHeight >= 1.08` on multi-line Thai `IText` blocks and leave at least `8px` vertical clearance above Thai headlines so upper tone marks (`ไม้เอก`, `ไม้โท`, `สระอี`) never collide with borders or pills.

---

## 3. Proven Layout Archetypes to Mix & Innovate

1. **Editorial Stone Card:** Warm neutral backdrop + thin hairline top/bottom dividers + angled long-shadow white QR card.
2. **Two-Block Stacked Standee:** Bold colored header block with dark outline stacked over a rounded white QR card with `scan-corners-sharp`.
3. **Organic Retro Poster:** Cream field + `cloud-blob` backdrop + overlapping oval pill + `starburst` corner accents.
4. **Boutique Wave Split:** Ivory top + `ornament-divider` + smooth `wave-curve` bottom + floating shadowed QR card with `scan-corners`.
5. **Pastel Transfer Standee:** Soft pastel outer frame + white inner card + `scan-corners` + 2 editable pill rows (Account Name & Number).
6. **4-Side Square Sticker:** Vibrant square backing + rotated edge labels on all 4 sides + nested `scan-corners`.
7. **Horizontal Split Card:** Crisp white landscape card divided by clean vertical & horizontal hairlines (left headline, right QR, bottom footer).
8. **Survey / Feedback Standee:** White-stroked bold Thai headline (`paintFirst: 'stroke'`) + thick colored rounded QR frame + verified/thumbs-up badge.

---

## 4. Creating New Reusable Vector Elements (`elements.ts`)

Whenever a template needs a new graphic motif (frame, badge, divider, ribbon, icon, botanical accent), **always add it as a reusable sticker** so users can also insert and customize it freely in Canvas:

1. Add the new ID to `StickerIconId` and its SVG builder to `WORKSPACE_STICKERS` in `src/features/design-workspace/elements.ts`.
   - Use clean geometric SVG primitives (`path`, `rect`, `circle`, `polygon`, `ellipse`, `line`).
   - Parameterize the primary color with `${c}` so Canvas color pickers recolor it cleanly.
   - Keep `viewBox` centered and balanced (e.g., `0 0 64 64`, `0 0 120 120`, or `0 0 160 160`).
2. Add short, clear bilingual labels under `workspace.elements.stickers.<id>` in BOTH:
   - `messages/en.json`
   - `messages/th.json`

---

## 5. Creating New Unified Templates (Single-Engine Architecture)

Every template in QReating renders through **one single Fabric.js engine** (`applyUnifiedTemplateToCanvas` / `renderUnifiedTemplatePreview` / `renderUnifiedTemplateThumbnail`) so Generator previews, Template Gallery thumbnails, and Canvas editing are **100% pixel-identical**.

Checklist when adding a new modular template:
1. **Deconstructable Objects Only:** Spawn every background, border, pill, sticker (`spawnSvgSticker`), and text (`fabric.IText`) as separate unlocked objects so users can drag, recolor, resize, or delete any piece in Canvas.
2. **`StaticCanvas` Safe:** Never call `canvas.discardActiveObject()` without checking `typeof (canvas as fabric.Canvas).discardActiveObject === 'function'`, because offscreen preview & thumbnail rendering uses `fabric.StaticCanvas`.
3. **Wire All 3 Files:**
   - `src/features/design-workspace/types.ts` — add ID to `ModularTemplateId`.
   - `src/features/design-workspace/templates.ts` — add to `MODULAR_TEMPLATE_CATALOG`, implement the layout in `applyModularTemplate`, and add preset defaults in `buildStyleFromModularTemplate`.
   - `src/features/design-workspace/unifiedTemplates.ts` — add bilingual `nameEn`, `nameTh`, `descEn`, `descTh` in `MODULAR_LABELS`.
4. **Verify:** Run `npm run typecheck` and confirm 0 TypeScript errors.

---

## 6. QReating UI & Modal Visual Standard

- **Bright Clean White Aesthetic:** Keep modals, docks, popovers, and panels on crisp `bg-white` / `bg-zinc-50` / `bg-orange-50/40` surfaces with `border-zinc-200/90` or `border-orange-100/90` and `orange-500` active states — never dark/black modals unless explicitly requested.
- **Visual-First Galleries:** Show real live template thumbnails (`UnifiedTemplateThumbnail`) in spacious 2-column grids (`h-44 sm:h-48`) with a single clean title line underneath.
- **Zero Clutter:** Prefer icons, clean spacing, and 1-line labels over dense paragraphs.
