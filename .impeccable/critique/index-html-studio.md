---
target_identity: index-html
title: Equator | Design, development, film and campaigns
target: index.html
total_score: 39
max_score: 40
p0_count: 0
p1_count: 0
p2_count: 1
p3_count: 0
heuristics:
  - {n: 1, score: 4}
  - {n: 2, score: 4}
  - {n: 3, score: 4}
  - {n: 4, score: 4}
  - {n: 5, score: 4}
  - {n: 6, score: 4}
  - {n: 7, score: 4}
  - {n: 8, score: 4}
  - {n: 9, score: 4}
  - {n: 10, score: 3}
---

⚠️ DEGRADED: single-context (one reviewer performed both assessments at the user's request)

# Equator studio review

[Previous review](index-html-after.md) · [Before and after](../review/studio-comparison.jpg) · [Phone layouts](../review/studio-mobile.jpg) · [Motion capture](../review/Equator-interactions.mp4)

## Design health

**39/40 · Excellent.** This is a reviewer's judgment under the Impeccable rubric. The detector flags and rendering checks are recorded separately. All ten criteria apply because visitors can explore the work, operate tools, compare services and prepare a project brief.

| Heuristic | Previous | Current | Evidence |
| --- | ---: | ---: | --- |
| 1. Visibility of status | 4 | 4 | The reel and film show playback position. The fold updates a percentage. A brief reports save, restore, copy, clear and download state. |
| 2. Familiar language | 4 | 4 | Project names and disciplines lead. Plain questions explain collaboration, scope and cost. |
| 3. Control and freedom | 4 | 4 | Back and Forward work on studies. Escape dismisses viewers. Selecting a stage, changing format or undoing a cleared brief keeps the visitor in context. |
| 4. Consistency | 3 | 4 | Shared grid, rules, focus outlines and arrow controls let the imagery change without changing the interaction vocabulary. |
| 5. Error prevention | 3 | 4 | A service carries into the brief. Optional fields are identified, a mistyped email has inline guidance, a reload restores the current tab's draft, and pending submissions reject duplicate clicks. |
| 6. Recognition | 4 | 4 | Four projects have named covers and a compact index. Five named experiment rows sit alongside the sixth experiment, Alloy. All six are directly accessible. |
| 7. Flexibility and efficiency | 3 | 4 | Gallery and index, Cmd/Ctrl + K, arrow navigation, live proof enlargement, step selection and manual range controls offer efficient routes for different visitors. |
| 8. Aesthetics and hierarchy | 4 | 4 | Each major section has one clear subject. The dark film, chrome object and rose carton field set distinct scales and rhythms. |
| 9. Error recovery | 3 | 4 | Inline errors identify the field and suggest a correction. A draft can be restored after reload or undone after clearing. Blocked storage and rejected requests leave a usable copy. |
| 10. Contextual guidance | 3 | 3 | Instructions accompany the experiments, working arrangements and form. F1 still interrupts the handoff to Equator. |
| **Total** | **35** | **39** | **Excellent** |

## Specificity and overall impression

The site feels most like Equator when a visitor can see how something was made. The lantern lights a paper boat in one section and a whole lake in another. Saltpan starts as a printed sheet and finishes as a carton with one red seal. The question mark returns to the opening sculpture's fin construction just before the brief.

The earlier page used similar split layouts for film, services and process. The film now occupies the frame. The lab puts one reflective object next to a list of working instruments. The process invites a visitor to fold an actual package. The closing orange field gives clients a clear change of task.

### What works

- Night Ferry has a recognizable title treatment, a visible playback action and a readable hull on a phone.
- The lab no longer makes visitors page through thumbnails. Alloy demonstrates the studio's rendering skills before any input.
- Long Dusk changes all five formats from one evening selector. The expanded proof preserves the live artwork and returns focus to the chosen caption.

### Attention and interaction

One of eight cognitive-load checks warrants attention. The lab and questions exceed four visible options. They remain easy to scan by name, with instructions and controls revealed in context. The campaign's five objects respond to one choice of three nights. The index and menu shorten the mobile path to the work and the brief.

The emotional progression is curiosity at the opening, immersion in the film, play in the lab, then practical comparison. A prospective client reaches a clear brief but has no confirmed recipient. A creative peer can get directly to the lab. A returning visitor can open the index or jump menu. A keyboard visitor can inspect a format, rotate Alloy and return to the original caption. A motion-sensitive visitor gets registered stills and discrete process steps. These are walkthroughs, not interviews with visitors.

## All findings

| ID | Priority | Heuristic | Location | Finding | Resolution |
| --- | --- | --- | --- | --- | --- |
| F1 | P2 before public launch | 10 | Start a project, script.js, SITE.enquiryEndpoint | The studio has no supplied contact route. A client can save a brief but cannot deliver it to Equator through the site. | Confirm a receiving service and privacy copy, configure the endpoint, then test real receipt and retry in the target environment. Recheck with Impeccable harden and critique. |

F1 is the remaining point for guidance. The local draft is useful for preparing a project. A successful test with a simulated recipient cannot establish real delivery.

## Technical evidence

- Checked the homepage in Chromium at 1440 × 900 and 390 × 844 with Impeccable. The full wordmark and primary action fit and the action responded at both sizes. The page and control overflow sweep passed at 320, 360, 390, 560, 667, 768, 820, 1024, 1199, 1200, 1360, 1600 and 2100 CSS pixels.
- Optical measurement reported zero findings at both main sizes. Corrected a 2.7 px desktop baseline difference at the sunset time and a 1.2 px phone centering difference at the film title. Repeat alignment checks reported zero at both sizes.
- The rendered detector reported two style warnings per viewport. The local browser overlay also reported both. Instrument Sans handles 84% of text. The identity comes from the original wordmark and sculpture. Bodoni Moda italic is limited to Night Ferry and its story. Taste reviewed five widths and raised that same serif choice. Both type decisions are intentional.
- The changed-source scan returned 75 warnings across styles.css (56) and index.html (19). The 46 type-size flags, seven color flags and two icon-font flags show where custom display scales, translucent lighting colors, a form rule and Phosphor glyphs extend beyond the shared tokens. Eleven full-bleed surfaces or grouped elements were flagged for padding. Six initially hidden alternates belong to controlled image sequences. The remaining three warnings cover the type choices above. The rendered review found no remaining contrast or leading warning. These measurements do not constitute a full accessibility audit.
- Exercised normal and reduced motion, switching between them, disabled WebGL, the static no-JavaScript opening and studies, history, keyboard and touch controls, playback, experiment controls, service previews, process scrubbing, questions and the project brief. Tested blocked tab storage at five widths. A browser-intercepted endpoint returned a failure followed by success. No real enquiry was sent.
- With the same local HTTP server and motion enabled, resource transfers measured 1.9 seconds after load changed from 3.63 to 2.25 MB on desktop, 3.63 to 1.93 MB on phone and 4.32 to 2.18 MB on tablet. These are initial resource samples, excluding the HTML document and later interaction, and will vary by browser, density and compression.
- The 11-second silent capture comprises 264 frames at 1280 × 800 and 24 fps. It shows a browser drag on Alloy, a scrub of the carton range and the question mark responding to pointer movement and open answers. The review movie is separate from the page payload.

## Since the last run

The original review scored 25, the first redesign 35 and the current version 39. The earlier mobile length issue is addressed by direct access to sections and experiments and a compact project index. The earlier enquiry issue remains open for launch. The concept work still requires studio approval before public use.

## Verdict

Ready for local design review. Keep the physical demonstrations, direct access to the experiments and the visible concept labels. Verify the client handoff before launch.
