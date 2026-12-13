# Design System — Incepto Scholars

Single source for visual rules. No colours outside this file.

## Brand tokens
| Token | Hex | Use |
|---|---|---|
| Navy | `#1B2A4A` | Primary, headers, rosette centre, certificate strip |
| Gold | `#C9A84C` | Accent, completed state, rosette ring, CTAs highlights |
| Teal | `#0D5C63` | Secondary accent |
| Background | `#FAFAF8` | Page background |
| Surface | `#EEEAE4` | Cards, panels |

Expose as Tailwind theme tokens / CSS variables in `packages/ui`; never hardcode hex in components.

## Typography
- Headings: **Playfair Display**
- Body/UI: **Inter**
- Load via `next/font` (Google Fonts), no layout shift.

## Programme phase colours (rosette and phase UI)
| Phase | Name | Hex |
|---|---|---|
| P0 | Foundation | `#7B9ED9` |
| P1 | Construct | `#C9A84C` |
| P2 | Develop | `#5BAF8A` |
| P3 | Integrate | `#C97A5B` |
| P4 | Finalise | `#9B6CC9` |

Phase states on the track: active = phase colour, completed = gold, upcoming = grey (locked padlock).
Rosette centre is always navy.

## DBA badge tokens (admin panel)
- `.badge-dba-focus` `#7C3AED`
- `.badge-dba-comp` `#BE185D`
Use on student chips, kanban cards, swimlane legend. PhD tiers (Rise/Climb/Crest/Soar) use brand tokens.

## IS Flower Rosette
- HTML5 Canvas, 12 petals via cubic bezier curves fanning from centre. NOT SVG ellipses.
- Petals = active phase colour; gold outer ring; navy centre disc with gold star.
- Used on progress screen, achievements shelf, certificate. Implement once in `packages/ui` as a shared function; locked phases render as grey silhouettes with lock icon.

## Certificate (approved — match mockup exactly)
- Off-white background, thin border frame, narrow navy left strip with gold gradient line on right edge.
- Left: rosette (phase colour) centred, phase number + name in gold below.
- Right: IS logo top-left, "Certificate of Achievement", "Congratulations,", recipient name large bold navy Playfair, phase/sessions/programme line, description, "Phase achievement" skill tags, two signature blocks "Authorised Signatory / On behalf of Incepto Scholars".
- Instagram square variant: white bg, navy top band with gold bottom edge, large centred rosette, italic Playfair name, programme name, attribution strip.
- No founder names. Download via Canvas `toDataURL()` → PNG; test that `<a download>` works.

## Primary UI/UX Design Tool
- **[pen.dev](https://pen.dev)** (Pencil) is our primary UI/UX design and prototyping tool for Incepto Scholars.
- All layouts, wireframes, page mockups, component hierarchies, and visual specifications are designed, maintained, and validated in pen.dev before implementing in `packages/ui` and `apps/web`.

## UI rules
- Tailwind + shadcn, themed with the tokens above.
- Accessibility: WCAG AA contrast (check gold on off-white), visible focus, keyboard nav, alt text.
- Documents: IS-sent unread = green left border + "New" badge; gold banner for new docs; recycle bin countdown "Deletes in X days".
- Completed phases show "Completed ✓" only — no Revisit button.
- Paused programme banner: "Your programme is currently paused. Please contact your mentor to resume." No button.
- Mockups and prototype iterations are maintained in pen.dev.
