# WEB-A11Y v1.2 — Mobile AI Placement and Header Settings Acceptance Matrix

**Status:** USER-APPROVED DESIGN REVISION — tests-first, implementation pending  
**Supersedes:** WEB-A11Y v1.1 header AI/Settings navigation layout  
**Scope:** Mobile website layout, header settings access, AI assistant placement, and typography only  
**Branch:** `web-a11y-v1.0-test-first`

## 1. Approved design

- Header contains the Mobile Freedom brand and exactly one prominent **Settings** button on the right. Remove the separate AI header action completely.
- Settings opens an accessible compact panel anchored to the header. Language, theme, and font-size controls live inside this panel.
- Remove the standalone Settings section from the page. There must not be a second Settings panel below the AI section or tools.
- Move the complete AI Assistant section to immediately after the hero and before the Tools section.
- Preserve AI command submission, voice input, transcript confirmation/cancel, speech output/stop, and command status behavior.
- Preserve all ten tool cards, search, category filters, and tool behavior.
- Preserve English/Hindi, Light/Dark, and Normal/Large/Largest font settings.
- Do not introduce fixed bottom navigation or reserved bottom-navigation space.

## 2. Accessibility and responsive requirements

- Settings button text contrast >= 4.5:1 in Light and Dark themes; icon contrast >= 3:1.
- Settings button is clearly labelled and at least 44 x 44 CSS px.
- Settings panel is keyboard accessible; button exposes `aria-expanded` and `aria-controls`, Escape closes it, and focus remains usable.
- English and Hindi labels are complete and readable.
- Largest font causes no clipping, overlap, or horizontal page overflow at 320 CSS px.
- Settings panel controls remain reachable and usable at 320 CSS px and Largest font.
- AI Assistant appears after Hero and before Tools in DOM order and visual flow.
- AI heading, command input, Run Command, Speak, confirmation/cancel, and speech controls remain present and usable.
- There is exactly one settings control panel; no standalone lower Settings section remains.
- No bottom navigation landmark, fixed bottom navigation element, or reserved bottom-nav padding remains.
- Voice status and stop controls use the same visual language as primary controls: rounded corners, theme-aware border/background/text, visible focus, and comfortable spacing.
- Tool grid uses two columns on compact mobile widths around 390 CSS px and one column at 320 CSS px, with no card clipping or horizontal overflow.

## 3. Test matrix

| Test ID | Test | PASS criteria |
|---|---|---|
| WEB-A11Y-01 | Light Settings button contrast | Header Settings text contrast >= 4.5:1. |
| WEB-A11Y-02 | Dark Settings button contrast | Header Settings text contrast >= 4.5:1. |
| WEB-A11Y-03 | Settings icon contrast | Settings icon contrast >= 3:1 in both themes. |
| WEB-A11Y-04 | English Settings label | Header button is labelled Settings and fully readable. |
| WEB-A11Y-05 | Hindi Settings label | Header button is labelled सेटिंग्स and fully readable. |
| WEB-A11Y-06 | Settings panel interaction | Button opens/closes panel, updates aria-expanded, Escape closes it. |
| WEB-A11Y-07 | Largest font | Header button and open settings panel have no clipping/overflow at Largest. |
| WEB-A11Y-08 | Settings controls | Language, theme, and font-size controls work from header panel. |
| WEB-A11Y-09 | AI Assistant placement and behavior | AI is between Hero and Tools; command and voice controls remain available. |
| WEB-A11Y-10 | Single Settings location | No lower Settings section; exactly one Settings panel exists in header. |
| WEB-A11Y-11 | Touch targets | Header Settings button and key settings controls meet 44 x 44 CSS px minimum. |
| WEB-A11Y-12 | Narrow viewport | Header and open settings panel remain usable at 320 CSS px without horizontal overflow. |

## 4. Required combinations

Run theme/language checks in:
1. Light + English
2. Light + Hindi
3. Dark + English
4. Dark + Hindi

Also exercise Largest font with the Settings panel open in English and Hindi.

## 5. Test-first and change control

- This revision is explicitly approved by the user and supersedes the previous header AI action and standalone Settings section requirements.
- Update acceptance tests first, then run the tests against the current implementation to establish RED evidence before implementation changes.
- Keep tests aligned with this matrix; do not weaken assertions to manufacture a pass.
- Preserve unrelated tool, AI command, voice, language, theme, and settings behavior.
- Keep work on the isolated branch. Do not merge to `main` without separate explicit permission.
- Do not declare PASS until exact-commit CI and Android mobile visual verification pass.
