# M13 Integration Verification Log

- Integration branch: `m13-integration-test-first`
- Target base: `main` at `745de273eb501d40255731f44e8c77f988337612` (2026-12-18)
- Draft PR: #67
- Scope: native Android shell, dashboard catalogue, Hindi/English labels, themes, Settings, AI Storage Assistant safe empty state, unit tests, accessibility instrumentation and CI.
- Main branch: unchanged.
- Historical accessibility run on 2026-12-10: SUCCESS, but not accepted as evidence for this integration head.
- First integration CI finding: `android/gradlew` lacked executable mode. Corrected to Git mode `100755` in commit `92d24c6fe0264c3dfaf8c0fe92855b8286463361`.
- Current gate: rerun Android build, dashboard unit tests and emulator accessibility instrumentation on the updated PR head.
- Real-device Hindi + Dark Mode + largest-font screenshots remain required before M13 PASS.
- No merge authorized or performed.

## Navigation Design Clarification — Website vs Android APK

**Decision: CONFIRMED. The Website and Android APK have separate navigation requirements.**

### Android APK
- Keep all four Bottom Navigation buttons: **Home, Tools, AI, and Settings**.
- Do not remove or hide any of these four buttons from the Android APK.
- The four-button Bottom Navigation shown in the Android APK screenshot is intentional and is not a defect.
- No APK navigation-removal change is authorized by the Website navigation decision.

### Website
- Remove **Home** and **Tools** from the Website Bottom Navigation.
- Place **AI** and **Settings** in the Website Header.
- Keep the Website navigation change isolated to the Website; do not apply it to the Android APK.

### Evidence and acceptance boundary
- Visual reference: Android APK screenshot supplied on 2026-12-23 (Mobile Freedom Home screen showing Home, Tools, AI, and Settings in the Bottom Navigation).
- Evaluate Website and Android APK navigation against their own respective requirements. Do not use one platform's navigation criteria to fail the other.
- Catalogue-count correction: Android has 11 tools, including Image ↔ PDF Converter, plus a separate AI Storage Assistant. The M13 Home Dashboard acceptance inventory and user-facing Tools-page count must reflect all 11 tools; the assistant is not counted as a tool.
- Existing 11-tool catalogue unit assertions are retained; the assistant-separation test name now explicitly refers to eleven tools.
- The Website/Android navigation clarification remains independent of this catalogue-count correction.
- Preserve already-passing Android tests; do not modify them unnecessarily.
- PR #67 remains Draft and must not be merged without explicit authorization.

**Clarification status:** CONFIRMED  
**M13 overall status:** NOT YET FINAL PASS. Remaining acceptance evidence is still required.
