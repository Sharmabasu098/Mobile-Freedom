# M13 — Initial Android Home Screen Product UX & Acceptance v1.1

**Status:** ASSISTANT-RECOMMENDED PRODUCT DIRECTION — OWNER DELEGATED DESIGN DECISION — NOT IMPLEMENTATION AUTHORIZATION  
**Repository:** `Sharmabasu098/Mobile-Freedom`  
**Branch:** `asm-test-preparation-v1.4`  
**Related device evidence:** `docs/asm/ANDROID_PHASE1_DEVICE_TEST_EVIDENCE_2026-12-09.md`  
**Scope:** Define a useful, trustworthy, inclusive first screen for a broad global audience while keeping M13 limited to Android foundation and avoiding premature implementation of M14–M16.

## 1. Product decision

The initial screen should be a **Home dashboard for a practical mobile toolkit**, not a blank Activity, not a storage dashboard with invented numbers, and not a clone of the website.

The experience should help a first-time user answer three questions immediately:
1. What can Mobile Freedom help me do?
2. Where do I find the right tool?
3. Can I trust what the app does with my device and files?

The design must prioritize clarity, speed, accessibility, privacy, localization, and honest capability status over visual decoration or feature count. “Built for a broad global audience” is the design goal; no single screen can literally satisfy every user's needs, so the layout must adapt to language, screen size, font scale, accessibility settings, and feature availability.

## 2. Recommended first-screen structure

Use this hierarchy on the Home screen:

### A. Top app bar
- Mobile Freedom identity and app icon.
- A simple Settings entry.
- No forced sign-in, account creation, or profile setup at first launch.

### B. Welcome and purpose
- Short headline: **“Your everyday mobile toolkit”**
- Supporting line: **“Useful tools. Clear choices. You stay in control.”**
- Keep copy brief, translatable, and understandable to non-technical users.

### C. Search tools
- A clearly labelled search field: **“Search tools”**.
- Search only tools that are genuinely available in this app build.
- Provide an empty state and typo-tolerant matching when search is implemented.
- Do not present a search field that looks functional before it is wired to real results.

### D. Quick actions / available tools
- Show a small, adaptive grid of the most-used tools that are actually implemented and tested in the Android experience.
- Initial candidate tool families from the Mobile Freedom product scope: image tools, PDF tools, QR tools, unit conversion, password generation, and text utilities.
- These are product candidates, not a claim that they are currently implemented natively on Android.
- Never make a card tappable unless it leads to a working, tested destination. Do not show dead buttons.

### E. Discover tools
- Group real tools under understandable categories such as Images, PDF, Productivity, and Utilities.
- Show only categories with at least one available tool.
- Clearly distinguish “Available” from “Coming soon” if future roadmap items are shown. Coming-soon items must not look actionable.

### F. Trust and privacy
- A compact, accessible privacy note: **“You stay in control. Permissions are requested only when a feature needs them.”**
- State local-only processing or no-upload claims only for features whose actual implementation has been verified.
- No permission request on first launch merely to populate the Home screen.
- Explain why and when a permission is needed at the point of use, before triggering the system prompt.

### G. Bottom navigation
- Keep navigation minimal: **Home**, **Tools**, **Settings**.
- Include a destination only when it has meaningful content and working navigation.
- Do not add empty Activity, Profile, Storage, or Monitoring tabs just to fill space.

## 3. Progressive feature exposure across M13–M16

The Home screen must reflect actual shipped capability, not the roadmap as if it were already implemented.

| Roadmap | Home-screen treatment | Gate |
|---|---|---|
| M13 — Android App Foundation | Establish app shell, Home/Tools/Settings navigation, design system, localization and accessibility baseline. | No storage data or feature claims. |
| M14 — Device Storage Analyzer | Add a Storage Insights entry only after real-device API/permission behavior and supported file access pass. | No fake storage values or premature permission prompts. |
| M15 — Safe Cleanup Engine | Add review/cleanup entry only after selection, estimate, explicit confirmation, scoped deletion and result verification pass. | No auto-delete; no cleanup action from a summary card. |
| M16 — Android Storage Monitoring | Add monitoring status and controls only after consent, scheduling, pause/stop, battery and persistence behavior pass. | Never imply continuous monitoring unless actual state confirms it. |

Website tools may be shared where technically and safely appropriate, but the Android app must not assume every website feature can be copied directly. Each tool needs a platform capability and privacy review before appearing as Available.

## 4. Global usability requirements

- **Mobile-first and responsive:** adapt from narrow phones to larger screens; avoid fixed-width layouts.
- **Accessibility:** screen-reader labels and logical focus order; scalable text; sufficient contrast; controls with comfortable touch targets (target at least 48dp where practical); do not rely on color alone.
- **Localization:** launch language should follow the device/app language where supported; prepare layouts for long translations and right-to-left languages. English/Hindi are initial candidates, not the limit of the architecture.
- **Low-friction:** no mandatory account, onboarding questionnaire, or permission request before a user chooses a feature that needs it.
- **Performance:** render a stable first screen promptly; avoid blocking launch on network access; provide clear loading, empty, and error states where data is genuinely required.
- **Honesty:** no placeholder metrics, fabricated storage figures, misleading “protected/cleaned/optimized” claims, or inactive controls.
- **Consistency:** use familiar Android interaction patterns and preserve user control, back navigation, and system accessibility settings.

## 5. Acceptance criteria proposed for test-first work

| ID | Assertion | Verification / expected result |
|---|---|---|
| M13-UI-01 | Home screen communicates app identity and purpose. | First launch shows “Mobile Freedom”, a short toolkit purpose statement, and clear hierarchy. |
| M13-UI-02 | No accidental blank screen. | Main content contains the approved Home structure or a deliberate, informative empty state; never a blank content area. |
| M13-UI-03 | Only real capabilities are actionable. | Every visible actionable card/search result navigates to an implemented, tested feature; unavailable features are absent or explicitly non-actionable. |
| M13-UI-04 | Search is honest. | Search is present only when it returns real available tools; empty/no-match states are understandable. |
| M13-UI-05 | Navigation is meaningful. | Home, Tools, and Settings destinations work; no empty tabs or dead ends. |
| M13-UI-06 | First launch is permission-minimal. | No storage/media/location/notification permission prompt solely to render Home; permissions are requested only at relevant feature use. |
| M13-UI-07 | Privacy wording matches implementation. | No local-only/no-upload claim unless verified for the specific feature and data path. |
| M13-UI-08 | Accessibility baseline is met. | Screen-reader labels, focus order, text scaling, contrast, and touch-target checks pass. |
| M13-UI-09 | Localization layout is resilient. | Supported language strings do not clip or overlap; RTL layout is prepared and tested when RTL language is enabled. |
| M13-UI-10 | Responsive layout works. | No clipping/overlap on supported phone sizes and font scales; portrait and landscape behavior is defined. |
| M13-UI-11 | Launch and relaunch remain stable. | Cold launch and relaunch show a valid Home state without crash or stuck loading. |
| M13-UI-12 | No future milestone is misrepresented. | Storage Analyzer, Cleanup, and Monitoring are not shown as available before M14/M15/M16 gates pass. |

## 6. Explicit exclusions and safety boundaries

This UX direction does not authorize:
- storage collection, file/media scanning, or storage metrics before M14;
- cleanup, deletion, or file mutation before M15;
- background monitoring, WorkManager scheduling, or monitoring claims before M16;
- Room persistence, consent persistence, or WebView bridge implementation without their own test-first scope;
- forced account creation, analytics, ads, cloud sync, or data upload;
- website-to-Android feature copying without per-feature feasibility and privacy review.

## 7. Current evidence versus proposed design

Observed on the supplied physical-device screenshots:
- app identity/title is visible;
- app launches and relaunches;
- main content area is blank.

Therefore:
- Existing install/launch smoke checks remain PASS for their limited assertions.
- M13-UI-01 is only partially met by the current screen (identity visible; purpose not communicated).
- M13-UI-02 is NOT PASS (blank content area observed).
- M13-UI-03 through M13-UI-12 are not yet verified; do not infer PASS from the current scaffold.
- Overall M13 remains NOT PASS.

## 8. Test-first next gate

Before any UI implementation:
1. Review and lock the product structure and acceptance criteria.
2. Write individual UI acceptance tests for M13-UI-01 through M13-UI-12, including accessibility, localization, permission, and negative/dead-control cases.
3. Run tests against the current baseline and record exact RED evidence.
4. Only after the test matrix is reviewed and explicitly authorized, implement the smallest UI slice on the isolated branch.
5. Verify the exact commit with Android CI and physical-device tests.

**No application source code was changed by this product UX decision. This document is a design/acceptance proposal and does not authorize implementation, PR creation, merge, or M13 PASS.**
