# M13 — Mobile Freedom Android Product UX & Acceptance v1.2

**Status:** PRODUCT DIRECTION UPDATED — CANVA VISUAL DESIGN PENDING — NOT IMPLEMENTATION AUTHORIZATION  
**Repository:** `Sharmabasu098/Mobile-Freedom`  
**Branch:** `asm-test-preparation-v1.4`  
**Website source reviewed:** `PRODUCT_SPEC.md`, `src/main.ts`, `docs/M11-AI-STORAGE-ASSISTANT-PLAN.md` at main commit `26852361130d781b6fbfbc890e820e162e898c5b`.  
**Scope:** Design the Android experience to surface the website's complete ten-tool catalogue plus the AI Storage Assistant, while clearly distinguishing what is actually functional on Android. This is product design and acceptance definition only.

## 1. Product direction

Mobile Freedom Android should feel like one coherent, trustworthy mobile toolkit, not an empty shell and not a collection of decorative shortcuts.

The product must make these capabilities easy to discover:
- all ten website tools listed in Section 2;
- a distinct AI Storage Assistant entry;
- a clear indication of which capabilities are working in the current Android build.

The product must not imply that website functionality automatically works natively on Android. Every tool must be connected to a real, tested Android-compatible flow before it is marked Available. Where a website-backed flow is chosen, its WebView/origin/security/data-handling architecture must be separately reviewed and approved; no bridge or unrestricted web access is implied.

## 2. Authoritative ten-tool catalogue

The ten tool names below are taken from the website's `src/main.ts` tool catalogue at the reviewed main commit. Preserve these product identities in the Android design; do not substitute or omit tools.

| # | Website tool | Hindi label in website | Proposed catalogue category |
|---:|---|---|---|
| 1 | Image Compressor | इमेज कंप्रेसर | Images |
| 2 | Image Converter | इमेज कन्वर्टर | Images |
| 3 | Image Resizer | इमेज रिसाइज़र | Images |
| 4 | PDF Merger | PDF मर्जर | PDF & Documents |
| 5 | PDF Splitter | PDF स्प्लिटर | PDF & Documents |
| 6 | QR Code Generator | QR कोड जनरेटर | Utilities |
| 7 | Password Generator | पासवर्ड जनरेटर | Security & Utilities |
| 8 | Unit Converter | यूनिट कन्वर्टर | Utilities |
| 9 | Text Utilities | टेक्स्ट टूल्स | Text & Productivity |
| 10 | File Analysis | फाइल विश्लेषण | Files & Storage |

These are the ten website catalogue entries. This table is the design inventory; it is not evidence that all ten are implemented or verified in the Android application.

## 3. AI entry — separate from the ten tools

Show **AI Storage Assistant** as a distinct, prominent assistant destination, not as an eleventh ordinary utility card and not as a replacement for any of the ten tools.

The current M11 plan defines the assistant's approved foundation scope:
- explain user-provided storage information;
- interpret supported file-analysis results;
- identify and explain large files;
- distinguish exact duplicates from visually similar photos;
- estimate potential savings only when exact-duplicate scan results are available;
- provide review-first cleanup suggestions;
- explain risks, uncertainty, and unavailable information;
- interpret trends only when sufficient trend data is supplied.

M11.1 foundation is evidence-grounded, deterministic, bilingual English/Hindi, and has no remote requests. Remote AI is not enabled by that foundation. Do not design a generic always-online chatbot or promise capabilities beyond the approved M11 plan. The assistant must never invent scan results, storage statistics, savings, or predictions, and must never initiate deletion.

## 4. Recommended information architecture

### Home
- Mobile Freedom identity and Settings.
- Clear purpose statement: “Your everyday mobile toolkit”.
- Search entry for the actual ten tools.
- A prominent AI Storage Assistant card with a short explanation of what it can help with.
- Tool category shortcuts and selected quick actions.
- A visible “Explore all 10 tools” route.
- Privacy/permission explanation that matches verified implementation.
- No fabricated storage meter, storage percentage, scan summary, or “clean now” CTA.

### Tools catalogue
- All ten tools must be discoverable in one complete catalogue, with stable names, icons, concise descriptions, and category grouping.
- On a phone, use a readable two-column card grid where it fits; adapt to one column at narrow widths or large font scale.
- The catalogue may scroll vertically. All ten entries must remain discoverable without pagination hiding tools.
- Search and category filters must operate on the same real catalogue.
- Do not show a card as Available unless tapping it reaches a working, tested tool flow.
- If a tool is not yet Android-ready, show an honest status such as “Not available in this Android build” or “Coming soon”; do not make a dead card appear enabled.

### AI Storage Assistant
- A distinct assistant screen/card with a clear scope statement.
- Entry points from Home and relevant File Analysis results.
- Support only evidence/context actually supplied to the assistant.
- Provide understandable empty, partial-data, unavailable, and error states.
- No deletion action. Cleanup suggestions remain review-only and are gated by M15 implementation and confirmation rules.

### Navigation
- Recommended bottom navigation: Home, Tools, AI Assistant, Settings.
- Every destination must have real content and working navigation before being enabled.
- Avoid adding empty tabs simply to fill space.

## 5. Functional integration principle

The design must make the ten tools and AI visible, but visibility is not the same as implementation.

For each tool, the implementation plan must record:
1. its actual website route/entry point and current website capability;
2. whether it can run natively, via a safe website-backed experience, or needs a platform-specific implementation;
3. file picker / Android API / permission needs, if any;
4. data processing location and any network transfer;
5. failure, cancellation, and result-saving behavior;
6. individual automated and physical-device acceptance tests.

No assumption that all website tools can be copied directly into Android. A website-backed experience must not be added until origin allowlisting, navigation/redirect rules, bridge exposure (if any), file transfer, and privacy boundaries have a separate security review. Do not request broad storage permission just to display the catalogue.

## 6. Visual and interaction quality

- Mobile-first responsive layouts; support small phones and larger screens.
- Clear hierarchy, predictable icons, concise descriptions, and consistent card interaction.
- Accessible touch targets (aim for at least 48dp where practical), screen-reader labels, logical focus order, scalable text, and sufficient contrast.
- English/Hindi localization foundation, with flexible layouts for longer strings and future languages.
- Clear loading, empty, unavailable, success, and error states.
- Avoid forced sign-in, unnecessary onboarding, ads, fake metrics, or unnecessary network dependency at first launch.
- Do not claim local-only processing, encryption, or no-upload behavior unless the actual feature path verifies it.

## 7. Proposed acceptance criteria — test-first

| ID | Assertion | Expected evidence |
|---|---|---|
| M13-UI-01 | App identity and purpose are clear on Home. | Physical-device screenshot; readable identity and short toolkit purpose. |
| M13-UI-02 | No accidental blank Home screen. | Home has deliberate, useful content and stable empty/loading/error states. |
| M13-UI-03 | Complete website tool catalogue is represented. | Automated catalogue assertion confirms exact ten names/IDs; physical-device Tools screen shows all ten discoverable. |
| M13-UI-04 | Tool names and categories are accurate. | Test verifies all ten labels and category mappings against the authoritative inventory. |
| M13-UI-05 | Search and filters cover all ten tools. | Tests for each tool name, empty query, no match, category filter, and localized labels. |
| M13-UI-06 | No dead tool controls. | Each Available card opens the correct verified Android-compatible tool; unavailable items are clearly disabled/status-labelled. |
| M13-UI-07 | AI Storage Assistant is prominent and distinct. | Home and navigation expose a separate AI entry, not counted among the ten tools. |
| M13-UI-08 | AI claims are grounded in M11. | Empty/partial/stale data, exact-vs-similar duplicate, estimate and trend limitations tested; no fabricated values or deletion. |
| M13-UI-09 | Permission minimization. | No storage/media permission prompt merely to render Home or Tools catalogue. |
| M13-UI-10 | Website-backed/native boundary is honest. | Every tool has a documented execution mode and data path; no unreviewed WebView bridge or unrestricted origin. |
| M13-UI-11 | Accessibility and localization. | Screen-reader, focus, text scaling, contrast, touch-target and English/Hindi layout tests. |
| M13-UI-12 | Responsive behavior. | Small/large phone, portrait/landscape and increased font-scale checks show no clipping/overlap. |
| M13-UI-13 | Navigation and lifecycle. | Home, Tools, AI Assistant, Settings and back/relaunch flows work without dead ends or crashes. |
| M13-UI-14 | No roadmap feature is falsely advertised. | M14 Storage Analyzer, M15 Cleanup and M16 Monitoring are not presented as available before their gates pass. |

## 8. Roadmap and safety boundaries

- M13 establishes Android application foundation and a truthful, navigable product shell.
- M14 separately authorizes device storage analysis after its test-first scope and Android permission/API review.
- M15 separately authorizes safe cleanup, explicit confirmation, and deletion-result verification.
- M16 separately authorizes monitoring, consent, scheduling, pause/stop, and battery controls.
- M11 AI Storage Assistant remains grounded in supplied evidence and does not independently authorize destructive actions.
- No remote AI, cloud file upload, background scan, broad storage permission, cleanup, or monitoring is implied by this UX document.

## 9. Current evidence and status

The current Android scaffold has a title-only Activity and blank main content area. The owner-provided device evidence confirms installation and launch/relaunch, but not a functional Home screen.

The current Android source does not yet implement the ten-tool catalogue or the AI Storage Assistant UI. Do not mark any of them Available in the Android app until each route is implemented and tested.

**Overall UI acceptance: NOT YET PASS.**  
**Design status:** recommended product direction ready for visual design.  
**Canva visual design:** pending Canva connection.  
**Implementation status:** not authorized by this document.

## 10. Design handoff and test-first gate

1. Create a Canva mobile-app product design with Home, complete Tools catalogue, AI Storage Assistant, and Settings screens, including empty/unavailable/error states.
2. Review visual hierarchy, readability, accessibility, and responsive behavior.
3. Convert the approved design into individual acceptance tests for M13-UI-01 through M13-UI-14.
4. Run baseline tests and record exact RED evidence before changing app code.
5. Obtain explicit implementation authorization for the isolated branch.
6. Implement the smallest verified slice; do not merge to main without separate approval.

**No application source code is changed or implementation approved by this specification.**
