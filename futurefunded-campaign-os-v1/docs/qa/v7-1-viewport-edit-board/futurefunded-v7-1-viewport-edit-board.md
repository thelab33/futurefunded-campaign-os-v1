# FutureFunded Atlas V7.1 — Viewport Precision Edit Board

Scope: `src/app/ff-component-authority.css` only.

Rules:
- No new sections.
- No payment logic changes.
- No checkout endpoint edits.
- No class drift.
- No append-only override file.
- Test at 390, 768, 1024, 1280, and 1440.

## Viewport Matrix

| Viewport | Device class | Primary risk | Target outcome |
|---:|---|---|---|
| 390 | Mobile | Hero/drawer density, dock overlap, CTA stacking | Feels like a premium mobile donation page, not a squeezed desktop page |
| 768 | Tablet | Two-column hero and grids getting cramped | Strong stacked campaign story with clean 2-column support surfaces |
| 1024 | Tablet/desktop edge | Hero/media/hub crowding | Intentional breakpoint with no compressed hub labels |
| 1280 | Desktop | Density and visual hierarchy | Flagship desktop composition with readable trust/copy systems |
| 1440 | Wide desktop | Over-expanded whitespace or tiny center content | Premium wide layout with controlled max-width and cinematic balance |

---

## 390 Mobile Board

### P0 acceptance criteria

| Area | Current risk | Required edit | Selector family |
|---|---|---|---|
| Topbar | Nav/brand/action can crowd | Hide nav, keep brand + give CTA, compact sticky height | `.ffTopbar`, `.ffTopbar__inner`, `.ffNav`, `.ffBrand`, `.ffTopbar__actions` |
| Hero | Headline can crush viewport | Max headline around 48–58px, cleaner line-height | `.ffHero`, `.ffHero h1`, `.ffHero__copy` |
| Hero lede | Copy gets tiny/low contrast | Increase readability, max 2–4 short lines visible | `.ffHero__lede` |
| Hero actions | Buttons can feel cramped | Full-width stacked actions with 44px+ tap targets | `.ffHero__actions`, `.ffBtn--lg` |
| Hero media/hub | Hub labels collide | Media full-width, hub below as compact vertical list | `.ffHeroDash--command`, `.ffCampaignHub`, `.ffCampaignHub article` |
| Metrics | Cards can overflow | 2x2 grid, no horizontal scroll | `.ffMetrics--hero` |
| Progress | Goal label too small | Labels readable; bar visible and not edge-clipped | `.ffHeroProgress` |
| Trust strip | Four cards too tight | 1-column trust cards | `.ffTrustStrip` |
| Giving | Impact cards squeezed | Pulse card + impact cards single column | `.ffGiving__grid`, `.ffPulseCard`, `.ffImpactGrid` |
| Drawer | Side drawer feels wrong | Bottom sheet, 92dvh max, rounded top corners, scrollable body | `.ffDrawer`, `.ffDrawer__panel`, `.ffGivingForm` |
| Sponsor modal | Desktop modal too small/tight | Full-screen-ish modal with safe-area padding | `.ffModal__card` |
| Share CTA | QR/buttons compete | Stack copy, tools, buttons, smaller QR | `.ffShare`, `.ffShare__tools`, `.ffShare__actions`, `.ffQrCard` |
| FAQ | Touch target too small | 1 column, 44px+ summary target | `.ffFaqGrid`, `.ffFaq details`, `.ffFaq summary` |
| Mobile dock | Can cover bottom content | Add page bottom padding and safe-area support | `.ffPage`, `.ffMobileDock` |

### 390 screenshot pass/fail

- Pass if no text collision inside campaign hub.
- Pass if hero CTA pair is tappable and visually primary.
- Pass if the drawer reads as a mobile bottom sheet.
- Pass if the mobile dock does not cover FAQ/footer.
- Fail if any horizontal scrolling appears.

---

## 768 Tablet Board

### P0 acceptance criteria

| Area | Current risk | Required edit | Selector family |
|---|---|---|---|
| Hero | Two columns become cramped | Stack hero copy above hero media | `.ffHero`, `.ffHero--atlasCommand` |
| Hero media/hub | Media + hub side-by-side too tight | Stack media, then 3-column mini hub if space allows | `.ffHeroDash--command`, `.ffCampaignHub` |
| Metrics | Four cards get skinny | 2x2 metrics | `.ffMetrics--hero` |
| Trust strip | Trust copy too compressed | 2x2 trust grid | `.ffTrustStrip` |
| Giving | Pulse + impact grid squeezed | Pulse full-width above impact grid | `.ffGiving__grid` |
| Impact cards | Body text too small | 2-column cards with consistent min-height | `.ffImpactGrid` |
| Ledger | Totals + ledger cramped | Stack or use strong 1fr/1.35fr only if readable | `.ffLedgerGrid` |
| Story/gallery | Mosaic can compress | Story intro above gallery, gallery 2-column/mosaic preserved | `.ffStory`, `.ffTeamMosaic` |
| Sponsors | Three columns too tight | 2-column layout or featured full-width | `.ffSponsorGrid` |
| Share CTA | QR/actions compete | Two-column CTA until 820px; stack below | `.ffShare` |

### 768 screenshot pass/fail

- Pass if all section headings are readable without zoom.
- Pass if cards do not look like desktop columns squeezed into tablet.
- Pass if sponsor cards keep pricing/CTA hierarchy.
- Fail if the hero hub text wraps into collisions.

---

## 1024 Tablet/Desktop Edge Board

### P0 acceptance criteria

| Area | Current risk | Required edit | Selector family |
|---|---|---|---|
| Hero | Awkward in-between layout | Use breakpoint before crowding; either balanced 2-column or intentional stacked | `.ffHero` |
| Hero dashboard | Hub card too narrow | Ensure hub min width or stack hub below media | `.ffHeroDash--command`, `.ffCampaignHub` |
| Hero headline | Oversized relative to column | Slightly reduce upper clamp | `.ffHero h1` |
| Nav | Tiny but usable | Increase nav size; keep spacing restrained | `.ffNav a` |
| Metrics/trust | Can remain 4-col if readable | 4-col allowed only if text does not compress | `.ffMetrics--hero`, `.ffTrustStrip` |
| Giving | Grid should feel premium | Pulse left / impact right if enough room; otherwise stack | `.ffGiving__grid` |
| Share CTA | Strong horizontal flagship block | Copy/tools/buttons/QR balanced with no cramped button stack | `.ffShare` |

### 1024 screenshot pass/fail

- Pass if it looks deliberately designed, not like a half-broken desktop.
- Pass if campaign hub text is clean.
- Fail if `Preparation` and `Equip & train` visually merge.

---

## 1280 Desktop Board

### P0 acceptance criteria

| Area | Current risk | Required edit | Selector family |
|---|---|---|---|
| Hero | Strong but slightly dense | Keep premium two-column; reduce headline max slightly | `.ffHero`, `.ffHero h1` |
| Hero lede | Too small under headline | Improve contrast and rhythm | `.ffHero__lede` |
| Campaign hub | Cramped labels | More gap; b/small block display; calmer type | `.ffCampaignHub article b`, `.ffCampaignHub article small` |
| Metrics | Icon/value alignment | Slightly reduce icon dominance and align value rhythm | `.ffMetrics--hero article`, `.ffIcon` |
| Trust strip | Small body copy | Darken small text, improve line-height | `.ffTrustStrip small` |
| Impact cards | Good but body copy tiny | More readable paragraphs and consistent card height | `.ffImpactGrid article p` |
| Drawer | Compact card feeling | Desktop panel width ~520px, stronger rhythm | `.ffDrawer__panel`, `.ffGivingForm` |
| Share CTA | Strong section | Improve QR spacing and button alignment | `.ffShare`, `.ffQrCard` |
| Footer | Too quiet | Add breathing room and cleaner separator | `.ffFooter` |

### 1280 screenshot pass/fail

- Pass if the page feels premium SaaS, not crowded dashboard.
- Pass if donor path is obvious from hero and giving section.
- Pass if proof/trust copy is readable.

---

## 1440 Wide Desktop Board

### P0 acceptance criteria

| Area | Current risk | Required edit | Selector family |
|---|---|---|---|
| Shell width | Layout can feel too narrow or too spread | Keep controlled shell, no uncontrolled stretching | `.ffShell` |
| Hero | Needs cinematic balance | Maintain strong left headline and polished right media card | `.ffHero` |
| Section rhythm | Too much or too little whitespace | Increase vertical rhythm without making page sparse | `.ffMain`, section blocks |
| Cards | Cards may feel tiny on wide canvas | Slightly stronger card padding/visual mass | Metrics, trust, impact, sponsor cards |
| Share CTA | Should be flagship moment | Keep it wide, balanced, and high-confidence | `.ffShare` |
| Footer | Should close professionally | Wider breathing room, clearer nav alignment | `.ffFooter` |

### 1440 screenshot pass/fail

- Pass if wide desktop feels intentional and premium.
- Pass if content does not look pinned too high or too narrow.
- Fail if the shell feels like mobile/tablet content floating in a huge canvas.

---

## Capture Checklist

Capture these after each CSS replacement:

```txt
/c/connect-atx-elite @ 390x1200
/c/connect-atx-elite @ 768x1400
/c/connect-atx-elite @ 1024x1400
/c/connect-atx-elite @ 1280x1800
/c/connect-atx-elite @ 1440x2000
```

For each viewport, capture:
1. Page top/hero.
2. Giving/proof.
3. Ledger/story.
4. Sponsors/share/FAQ/footer.
5. Drawer open.
6. Sponsor modal open.

---

## V7.1 CSS Edit Order

1. Fix campaign hub text collision.
2. Tune hero headline and lede.
3. Tune desktop drawer and mobile bottom sheet.
4. Tune 768/1024 stacking behavior.
5. Tune mobile dock and page bottom padding.
6. Tune trust/impact/proof readable copy.
7. Tune share CTA and footer close.
8. Run QA gate.

---

## QA Gate

```bash
pnpm lint
pnpm lint:css
pnpm spellcheck
pnpm typecheck
pnpm build
```
