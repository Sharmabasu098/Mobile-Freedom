# M13 — Native Android Home Dashboard Acceptance Tests v1.0

> Catalogue-count correction: the authoritative Android catalogue contains **11 tools**. Image ↔ PDF Converter was missing from the original written inventory; this correction aligns the specification with the implemented catalogue and existing 11-tool test contract. AI Storage Assistant remains a separate destination.

**Status:** Integration branch — implementation and verification in progress  
**Repository:** Sharmabasu098/Mobile-Freedom  
**Base:** asm-test-preparation-v1.4 @ 778b88b308b4e4d0fd9e6c87b5e66d2dbd28d879  
**Working branch:** m13-home-dashboard-test-first  
**Scope:** Native Java Android Home Dashboard, complete eleven-tool catalogue entry points, separate AI Storage Assistant entry, bilingual/theme foundations, responsive/accessibility behavior.

## 1. Product and visual direction

Create a polished, premium mobile-first dashboard using a restrained deep-navy / royal-blue / mint palette, clear typography, consistent iconography, generous spacing, rounded cards, subtle elevation, and a stable bottom navigation. The visual design must remain functional and readable at small phone widths and increased font scale. Avoid visual clutter, fake metrics, decorative dead controls, and oversized hero sections that push useful tools below the fold.

Visual intent:
- App identity and concise purpose at the top, with a real Settings destination.
- Search field with a clear hint and accessible label.
- A visually prominent but distinct AI Storage Assistant card.
- A complete, grouped, searchable eleven-tool catalogue with consistent icons and concise descriptions.
- Bottom navigation: Home, Tools, AI Assistant, Settings; enable only destinations with real screens.
- Clear status chips for tools that are not yet implemented. Do not present disabled tools as active.
- Premium visual finish: aligned baselines, consistent card heights, spacing scale, readable contrast, touch targets >=48dp where practical, no text clipping/overlap.

## 2. Authoritative catalogue

The following exact names and Hindi labels must be preserved:
1. Image Compressor — इमेज कंप्रेसर
2. Image Converter — इमेज कन्वर्टर
3. Image Resizer — इमेज रिसाइज़र
4. PDF Merger — PDF मर्जर
5. PDF Splitter — PDF स्प्लिटर
6. Image ↔ PDF Converter — इमेज ↔ PDF कन्वर्टर
7. QR Code Generator — QR कोड जनरेटर
8. Password Generator — पासवर्ड जनरेटर
9. Unit Converter — यूनिट कन्वर्टर
10. Text Utilities — टेक्स्ट टूल्स
11. File Analysis — फाइल विश्लेषण

AI Storage Assistant is a separate assistant destination and is not part of the eleven-tool catalogue.

## 3. Acceptance tests

| ID | Test | Expected result / evidence |
|---|---|---|
| M13-HD-01 | Launch Home | App launches to a purposeful, non-empty Home screen; no title-only placeholder. |
| M13-HD-02 | Identity and hierarchy | Mobile Freedom identity, concise toolkit purpose, search and assistant are visually ordered and readable. |
| M13-HD-03 | Catalogue completeness | Exactly the eleven authoritative tool IDs/names exist once each; no omission, duplicate, or substituted name. |
| M13-HD-04 | Catalogue labels | English and Hindi labels match the authoritative inventory exactly, including QR Code Generator. |
| M13-HD-05 | Search | Search filters the same eleven-tool data set; supports partial/case-insensitive English and Hindi query matching; empty and no-result states are clear. |
| M13-HD-06 | Category filters | Each category shows only its mapped tools; clearing filters restores all eleven. |
| M13-HD-07 | Honest availability | No tool is marked Available unless its tap opens a real, tested Android-compatible flow. Unimplemented tools show a clear unavailable/coming-soon state and do not launch dead actions. |
| M13-HD-08 | Assistant separation | AI Storage Assistant has a distinct prominent Home card and separate navigation destination; it is not part of the eleven-tool count. |
| M13-HD-09 | Assistant evidence safety | Empty/partial data states do not invent file names, sizes, duplicates, savings, storage totals, or predictions; no deletion action exists. |
| M13-HD-10 | Permission minimization | Home, search and catalogue render without requesting media/storage permissions. |
| M13-HD-11 | English/Hindi switching | Visible strings update correctly; long Hindi labels wrap without clipping, overlap, or truncation that hides meaning. |
| M13-HD-12 | Dark/Light themes | Both themes maintain contrast, readable status chips, card hierarchy, icons, and system bar legibility. |
| M13-HD-13 | Responsive width | Small and large phone widths show no horizontal overflow, clipped cards, or overlapping text; grid adapts to available width. |
| M13-HD-14 | Font scaling | At 1.0x and 1.3x system font scale, labels and controls remain visible and usable; content scrolls rather than clips. |
| M13-HD-15 | Touch and accessibility | Interactive targets aim for >=48dp; meaningful content descriptions, logical traversal order, and visible focus are present. |
| M13-HD-16 | Navigation | Home, Tools, AI Assistant, Settings and Back navigation reach real screens without dead ends or crashes. |
| M13-HD-17 | Lifecycle | Rotation/recreation and app relaunch preserve a stable screen state and do not crash. |
| M13-HD-18 | Privacy and roadmap honesty | No fake storage meter/scan summary, no cloud/remote AI promise, no unapproved WebView bridge, and no M14/M15/M16 feature presented as available. |
| M13-HD-19 | Visual quality review | Screenshots at small and large phone sizes show balanced whitespace, consistent spacing, aligned cards, readable labels, no overlap, and clear primary action hierarchy. |
| M13-HD-20 | Build and regression | Android unit tests, app assemble, existing project identity tests and Android CI pass on the exact tested commit; website/Vite CI remains unaffected. |

## 4. Required test evidence

- Unit tests: catalogue IDs, exact names, Hindi labels, category mapping, search, filtering, and availability gating.
- UI/instrumentation tests: launch, navigation, search/filter interactions, assistant empty state, and no-permission prompt on Home.
- Configuration/device checks: English/Hindi, Dark/Light, narrow/wide viewport, font scaling, portrait/landscape, and accessibility.
- Visual evidence: screenshots from actual Android emulator/device for Home and Tools at small and large widths in both themes. Record device/API, font scale, locale, commit SHA.
- Build/CI evidence: exact HEAD SHA, Gradle task output, test reports, and GitHub Actions result.

## 5. Safety and implementation boundaries

- This milestone creates the Android product shell and truthful navigation only.
- No storage scan, file mutation, deletion, background monitoring, Room database, WorkManager, or broad storage permission is introduced by this dashboard work.
- No remote AI, network request, or unrestricted WebView is implied.
- Website tool names being visible does not mean website tool execution is implemented natively. Unimplemented tools remain clearly unavailable.
- AI Storage Assistant is deterministic/evidence-grounded and must not invent results or initiate destructive actions.
- Main branch must remain untouched. Work stays on m13-home-dashboard-test-first until reviewed; no merge without explicit approval.

## 6. Test-first gate

1. Lock this acceptance specification.
2. Add executable tests that express the catalogue, search/filter, availability, assistant separation, and safe Home behavior.
3. Run tests before implementation and record RED evidence against the current title-only Activity.
4. Only after RED evidence, implement the smallest Native Java UI slice.
5. Re-run targeted tests, full Android tests, build, CI, and device visual checks against the same exact commit.
6. Do not declare M13 PASS or APK ready until all required evidence is present.


---

## Final status reconciliation — 2026-12-27

**M13 final status: PASS.** The project owner has confirmed completion of all M13 manual acceptance checks and supplied screenshots/screen recording in the project conversation. The detailed evidence inventory, exact CI run/commit boundaries, the historical a11y1001 failures and later isolated PASS, and all 20 acceptance dispositions are recorded in [M13_FINAL_EVIDENCE_RECONCILIATION.md](M13_FINAL_EVIDENCE_RECONCILIATION.md).

Status labels distinguish owner-verified manual acceptance from code review and CI evidence. Missing device/API/viewport/font-scale metadata on some conversation screenshots is recorded as a non-blocking documentation limitation, not as a failed test or request to repeat testing. No old PASS tests were rerun for this reconciliation.

Do not change existing PASS tests or production UI for this documentation update. PR #72 remains closed and unmerged.
