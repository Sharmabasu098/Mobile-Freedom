# WEB-A11Y v1.1 — Mobile Header Actions Acceptance Matrix

**Status:** APPROVED CHANGE — implementation pending  
**Supersedes:** WEB-A11Y v1.0 bottom-navigation layout requirements  
**Scope:** Mobile website navigation and typography only  
**Branch:** `web-a11y-v1.0-test-first`

## 1. Approved navigation design

Remove the fixed bottom navigation completely, including the Home and Tools items. Move only **AI** and **Settings** navigation actions into the upper site header beside the Mobile Freedom brand.

- Home remains the default page entry and brand mark/link destination.
- Tools remains a normal page section reachable by scrolling and by the search/category UI; it is not a navigation button.
- AI and Settings are the only explicit navigation actions in the header.
- No fixed bottom navigation or bottom reserved navigation space remains.
- Keep AI and Settings destinations reachable by keyboard and touch.
- Preserve language and theme controls in Settings; preserve all tool behavior.

## 2. Accessibility requirements

- Header action text contrast: at least **4.5:1** in Light and Dark themes.
- Necessary header action icon contrast: at least **3:1**.
- English and Hindi action labels are complete and readable.
- Selected destination is clearly indicated when the current hash is #ai or #settings.
- Largest supported font setting causes no clipping, overlap, or horizontal overflow in the header.
- Touch targets for AI and Settings are at least 44 × 44 CSS px.
- Header controls remain usable at 320 CSS px viewport width.
- No bottom navigation landmark or fixed bottom navigation element is present.

## 3. Test matrix

| Test ID | Test | PASS criteria |
|---|---|---|
| WEB-A11Y-01 | Light Header Action Text | AI and Settings action text contrast >= 4.5:1. |
| WEB-A11Y-02 | Dark Header Action Text | AI and Settings action text contrast >= 4.5:1. |
| WEB-A11Y-03 | Header Action Icons | Necessary AI and Settings icons contrast >= 3:1 in both themes. |
| WEB-A11Y-04 | English Labels | AI and Settings labels are complete and readable. |
| WEB-A11Y-05 | Hindi Labels | Hindi AI and Settings labels are complete and readable. |
| WEB-A11Y-06 | Selected Destination | AI and Settings indicate the active destination clearly. |
| WEB-A11Y-07 | Largest Font | Header actions do not clip, overlap, or cause horizontal overflow at Largest. |
| WEB-A11Y-08 | Navigation Destinations | Header AI and Settings actions open the correct sections by touch and keyboard. |
| WEB-A11Y-09 | Home and Tools Structure | Brand returns to Home; Tools is a content section, not a navigation action. |
| WEB-A11Y-10 | Bottom Navigation Removal | No bottom navigation landmark, fixed bottom bar, or reserved bottom-nav padding remains. |
| WEB-A11Y-11 | Mobile Touch Targets | AI and Settings actions each meet 44 × 44 CSS px minimum. |
| WEB-A11Y-12 | Narrow Viewport | Header remains readable and operable at 320 CSS px width. |

## 4. Required combinations

Run theme/language checks in:
1. Light + English
2. Light + Hindi
3. Dark + English
4. Dark + Hindi

## 5. Execution and change control

- This revision is explicitly approved by the user and supersedes the prior four-item bottom-navigation requirement.
- Tests must be updated and run before implementation changes.
- The acceptance document and tests may change only within this approved navigation redesign.
- Preserve unrelated tool, AI command, language, theme, and settings behavior.
- Do not merge to `main` without separate explicit permission.
- Do not declare PASS until CI and Android mobile manual verification both pass.
