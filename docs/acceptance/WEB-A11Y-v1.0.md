# WEB-A11Y v1.0 — Website Bottom Navigation Acceptance Matrix

**Status:** LOCKED  
**Lock scope:** Website Bottom Navigation only  
**Baseline:** `main` at `26852361130d781b6fbfbc890e820e162e898c5b`  
**Branch:** `web-a11y-v1.0-acceptance-lock`  
**Implementation status:** Not started. This commit records the approved acceptance criteria only.

## 1. Scope

Validate and, where necessary, improve the website Bottom Navigation items:

- Home
- Tools
- AI
- Settings

The matrix covers Light and Dark themes, English and Hindi languages, selected and unselected states, contrast, label readability, large-font behavior, and navigation behavior.

## 2. Locked acceptance criteria

- Text contrast ratio: **at least 4.5:1** for every navigation label in its applicable state and theme.
- Necessary UI icon contrast ratio: **at least 3:1**.
- Measure actual foreground and background colors; screenshots alone are not sufficient evidence for contrast PASS.
- Selected and unselected states must each be measured and verified.
- Hindi and English labels must remain complete and readable.
- Large-font display must have no clipping or overlap.
- All four navigation items must open their correct sections.
- Preserve existing navigation height, insets, and working functionality except where a scoped change is necessary to meet these criteria.

## 3. Test matrix

| Test ID | Test | PASS criteria |
|---|---|---|
| WEB-A11Y-01 | Light Selected Text | Selected label contrast is at least 4.5:1. |
| WEB-A11Y-02 | Light Unselected Text | Unselected label contrast is at least 4.5:1. |
| WEB-A11Y-03 | Dark Selected Text | Selected label contrast is at least 4.5:1. |
| WEB-A11Y-04 | Dark Unselected Text | Unselected label contrast is at least 4.5:1. |
| WEB-A11Y-05 | Navigation Icons | Necessary UI icon contrast is at least 3:1. |
| WEB-A11Y-06 | Hindi Labels | Home, Tools, AI, and Settings Hindi labels (as rendered by the product) are complete and readable. |
| WEB-A11Y-07 | English Labels | Home, Tools, AI, and Settings labels are complete and readable. |
| WEB-A11Y-08 | Selected State | Selected item is clearly distinguishable from unselected items. |
| WEB-A11Y-09 | Large Font | No navigation label is clipped or overlapped at the largest supported website font setting. |
| WEB-A11Y-10 | Navigation Regression | Home, Tools, AI, and Settings each open the correct section. |

## 4. Required theme-language combinations

Run the applicable label, state, and navigation checks across all four combinations:

1. Light + English
2. Light + Hindi
3. Dark + English
4. Dark + Hindi

For contrast, verify selected and unselected states separately. Record measured foreground/background values and calculated ratios as evidence.

## 5. Explicitly out of scope

No changes or acceptance claims for:

- Homepage Hero
- AI Storage Assistant
- Search
- Category Filters
- Tool Cards
- PDF or Image tools
- Android Native Navigation

This matrix applies only to the **Website Bottom Navigation**.

## 6. Execution and PASS rules

- Tests must be prepared and run before implementation changes (Test First).
- A test passes only with recorded evidence meeting its stated criterion.
- A screenshot may support visual review but cannot replace measured contrast evidence.
- Do not declare WEB-A11Y v1.0 implementation PASS until all applicable tests WEB-A11Y-01 through WEB-A11Y-10 pass.
- This lock does not authorize merging to `main`; any future implementation remains isolated until separately reviewed and explicitly approved.

## 7. Change control

The scope and acceptance criteria above are locked. Any proposed change to this matrix requires explicit review and approval before implementation.
