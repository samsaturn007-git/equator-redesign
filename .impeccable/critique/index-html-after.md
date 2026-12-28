---
target_identity: index.html
total_score: 35
max_score: 40
p0_count: 0
p1_count: 0
p2_count: 1
p3_count: 1
---
# Equator after the redesign

One reviewer performed both the visual critique and technical checks at the user's request. This is a comparison with the [original review](index-html-before.md), not an independent assessment or a usability study.

The opening now shows the studio's craft before anyone scrolls. Its strongest feature is the way the light grazes individual ribs as the object turns. That same idea becomes a control on the studio table and a way to compare the paper ferry with the finished frame. The four covers give a visitor a much faster way to find a specific project.

## Human review

| Heuristic | Before | After | Observed change |
|---|---:|---:|---|
| Visibility | 3 | 4 | Local delivery status is visible before a visitor types. Playback controls show time and state. |
| Familiar language | 3 | 4 | Named projects, disciplines and explicit light controls replace ambiguous selectors. |
| Control | 3 | 4 | Native scrolling, Escape, history, playback seeking and removable choices. |
| Consistency | 2 | 3 | Shared controls and alignment. The interactive pieces still need several different control patterns. |
| Error prevention | 2 | 3 | Drafts omit required contact details. A browser can still lose a draft on reload. |
| Recognition | 2 | 4 | All four project names remain visible with their covers. |
| Efficiency | 2 | 3 | Work and Lab are direct links. Lower sections still make a long linear read on phones. |
| Hierarchy | 2 | 4 | A single opening object, then named work and demonstrations, then practical questions. |
| Recovery | 3 | 3 | Failed delivery retains the text and offers copy. There is no saved draft history. |
| Guidance | 3 | 3 | The lab gives instructions. A client still needs a real contact route before a public launch. |

The scores are judgments using the same ten heuristics on both passes. Impeccable's detector reports flags separately.

## Resolution of the original findings

| Before | Result |
|---|---|
| F1 | Local copy and download work without a destination. Sending remains a launch dependency. |
| F2 | Four direct covers. The two dialogs have shareable fragment links and support browser history. |
| F3 | Lab has its own navigation item, a dark section following the work and five named experiments. |
| F4 | The lighting controls live with the studio table. The top links navigate directly. |
| F5 | The paper model and final frame now sit beside the explanation. |
| F6 | The five applications of Long Dusk have separate captions. Selection uses color and a rule. |
| F7 | Experiment links sit below each drawing. |
| F8, F9 | More space between body lines and a shorter film note. |

## Remaining findings

1. **P2 for public launch.** No receiving endpoint or verified public contact details were provided. A local brief is useful preparation. To accept new business, supply the real receiving service, confirm privacy language and test delivery against it.
2. **P3 for mobile reading.** The five live experiments and two project demonstrations add substantial length. The menu skips directly to services and the brief. Revisit the order with observed client and peer sessions.

## Technical evidence

- Inspected the complete page at 1440 × 900 and 390 × 844. Checked the opening from 320 × 568 through desktop, tablet and phone landscape. The Impeccable first-viewport check reported full wordmark visibility, a complete project action and a successful click on both main sizes.
- The source scan returned 19 warnings. The Canopy text needed a dark fallback behind the photograph and the introduction needed looser leading. The full-bleed containers have inset text in their inner wrappers. Six alternate slides appear on selection. Each selector was tested on the page. The font-frequency warning is a style heuristic. The custom paths define the identity.
- Both optical checks returned zero findings. The two initial desktop alignment suggestions came from a 10px selected-state shift in the campaign. The final alignment pass returned zero on desktop and phone.
- Tested both motion preferences in Chromium on desktop and phone. Checked the showreel, film player, studies, trail filters, five experiments, campaign selection, lighting, service previews, process, accordion, engagement choice, brief validation, copy and download. Also checked WebGL disabled, JavaScript disabled, switching motion preference and shared study links. No live enquiry was sent. An intercepted test endpoint exercised rejection, retained text and retry.
- Under the same uncompressed local HTTP test, the initial resource transfer fell from 5.24 to 3.68 MB at 1440 × 900 and from 5.05 to 0.99 MB at 390 × 844 with reduced motion. Actual device pixel density and server compression will affect those numbers.
- Verified the 16-second silent export at 1600 × 900 and 24 fps. Its 384 frames are rendered from the same timeline as the site. The review export is separate from the site's payload.

## Finish review

disposition: ship

### persistence

The product brief, code-first direction, updated design guide and stamped sidecar are present. The opening still records its source. Existing images retain their original files and project history.

### fidelity

| Element | Result | Evidence |
|---|---|---|
| Type | Match | Original tightly spaced black lettering and small navigation. |
| Material | Match | The ribs, highlights and inner occlusion are rendered from instanced geometry. |
| Ground | Match | Pale neutral gray behind the opening, ink under the films and demonstrations. |
| First view | Adaptation | The phone layout reduces the overlap for readability and moves navigation into a menu. |
| Story | Match | Signature, reel, work, lab, studio practice and brief all have direct entry points. |

### ceiling

The concept projects show craft. Documented client outcomes, final studio information and tests with real visitors remain outside this review.

### material_fixes

The final layout resolved the campaign alignment issue, restored the circular sun in the reel and gave the project action and reel room on short screens. No further visual blocker remains for local review.

### keep

Keep the large lettering, sculptural light, model comparison and honest concept labels.

### verdict

The design and interaction changes are ready for local review. Public enquiry delivery remains unconfigured.
