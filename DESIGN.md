# Equator design direction

The homepage of a creative and technical agency that works in design, development, film and campaigns. It is one page in plain HTML, CSS and JavaScript, with no build step. Every value below is the value in the code.

**Equator is a working name.** It is set once, at the top of `script.js`. See [Before you publish](#14-before-you-publish).

| File | What it holds |
| --- | --- |
| `index.html` | All content, in page order |
| `styles.css` | One block of tokens, then shared parts, then one block per section |
| `script.js` | The lamp, navigation, studies, services, film, campaign, enquiry and entrance motion |
| `motion.js` | Scroll: turns native scrolling into progress values that the page and the scenes read |
| `lab.js` | The five studio experiments |
| `scenes/` | The 3D scenes, one file each, and the engine that draws them |
| `assets/vendor/` | The libraries, each with its licence. Nothing loads from another website |
| `assets/` | Pictures, typefaces and icons, each with its licence |

The page needs a web server, because browsers block 3D modules opened straight from a folder. Opened from a folder it shows its still pictures instead.

---

## 1. The idea

**A dark studio with one lamp in it, and the visitor carries the lamp.**

Large rounded black panels sit inside a thin warm-white page edge. The work waits in low light. Moving the pointer brings it up out of the dark. Headlines, labels and buttons stay bright and still while the light does the performing. Light sections between the panels rest the eye and carry the reading.

The character comes from one contrast: slow, dark, atmospheric scenes against crisp, bright, fast controls.

| The page is | It is not |
| --- | --- |
| Cinematic: real scenes with a believable light source | Murky, or hard to read |
| Confident: a few large words, set tight, on the left | Shouting, all capitals or extra bold |
| Playful to touch: work and experiments answer the visitor | A game, a puzzle or a hidden menu |
| Exact: shared corners, aligned edges, instant controls | Technical decoration such as fake coordinates |

### Where it comes from

- **Lain** (first influence): near-black surfaces, a calm statement, small monospace labels and a lot of empty space. Its bracketed buttons, wording and logo style are not used.
- **Griflan Labs** (second influence): cream text on black, one red action, and a studio that shows its experiments. Its line globe, ruled grid and mascot are not used.
- **The approved lead reference**: panel shape, type scale, spacing and the order of light and dark sections. Its teal, photographs and company facts are replaced.

## 2. The lamp

This is the page's signature. A dim picture and a lit picture of the same scene are rebuilt in depth from a third picture that stores distance. The lamp is a point in that space, so it lights the near side of things, and objects throw soft shadows as it passes.

Without 3D, a soft round mask shows the lit picture where the lamp is. Both versions use the same position, so they always agree.

- It appears twice, in the opening and on the film title. Do not add it anywhere else. The Stack experiment has a lamp of its own, which cannot be moved.
- One light per panel, always inside a black panel with the large corner.
- It reveals real detail in a real scene. It is never a glow on an empty background.
- At rest it sits on the main subject, so the panel is complete before anyone touches it.
- The light is warm white. Orange-red belongs to actions and artwork.
- It follows a pointer, a sideways drag on touch, and the arrow keys. When the pointer leaves, it returns in 700ms.
- On load it glides in from the side for 800ms and settles on the Saltpan carton. Scrolling draws it to the boat's lantern in the opening.
- In the opening, the words Design, Development, Film and Campaigns move it to Saltpan, Canopy, Night Ferry and Long Dusk.
- With reduced motion it ignores the pointer, and the words switch it at once.

In the still version the lamp radius is 27% of the panel width, or 40 to 42% on phones.

## 3. Colour

The page has a fixed order of light and dark sections. There is no theme switch. A section picks its set with `data-theme`.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--color-canvas` | `#FBF6ED` | `#070503` | Page and panels |
| `--color-surface` | `#FFFDFA` | `#120F0B` | Cards and fields |
| `--color-surface-alt` | `#EFEBE1` | `#1D1A16` | Chips, question rows, the navigation bar, empty frames |
| `--color-text` | `#14110B` | `#EFEAE4` | Text, secondary button |
| `--color-text-muted` | `#504D45` | `#A29E98` | Supporting text |
| `--color-divider` | `#DBD7CE` | `#312D29` | Dotted rules |
| `--color-control-border` | `#6C6860` | `#8A8580` | Control outlines, large resting words |
| `--color-accent` | `#F0441C` | `#F0441C` | Primary action, selected state |
| `--color-accent-hover` | `#DA370E` | `#FF6A49` | Primary action under a pointer |
| `--color-on-accent` | `#000000` | `#000000` | Text on the accent |
| `--color-accent-text` | `#7B1700` | `#F87A5E` | Small accent text, plus signs, errors |
| `--color-focus-ring` | `#A92400` | `#F96C4D` | Keyboard focus |

Rules:

- Orange-red marks something you can do or something you have chosen. The only exceptions are the small square in each label, the plus signs and the artwork.
- Text on orange-red is always black.
- The four services share one accent. Do not give each its own colour.
- Sections use tokens only, never a colour value. The resting service words in the enquiry are an even mix of the text and supporting text colours, so they read as choices and not as disabled words.

## 4. Type

Two families, both served from `assets/fonts` under the SIL Open Font License.

- **Syne** for everything people read.
- **Spline Sans Mono** for labels, times, distances and other figures. Syne's default figures are old-style and sit unevenly, so important numbers use the mono.

| Style | Size | Weight | Line height | Tracking |
| --- | --- | --- | --- | --- |
| Display | `clamp(2.5rem, 1.5rem + 5.8vw, 8rem)` | 600 | 1 | -0.045em |
| H1 | `clamp(2.375rem, 1.5rem + 3.9vw, 5.75rem)` | 600 | 1 | -0.045em |
| H2 | `clamp(2.125rem, 1.4rem + 3vw, 4.5rem)` | 500 | 1.06 | -0.03em |
| H3 | `clamp(1.375rem, 1.15rem + 0.95vw, 2.125rem)` | 500 | 1.2 | -0.02em |
| Body | `clamp(1.0625rem, 1rem + 0.25vw, 1.25rem)` | 400 | 1.5 | 0 |
| Small | `0.9375rem` | 400 to 500 | varies | 0 |
| Label (mono, capitals) | `clamp(0.8125rem, 0.78rem + 0.12vw, 0.9375rem)` | 500 | 1.1 | 0.02em |

The footer name is the one exception. It is measured and scaled to fill the width of its panel, so any name fits.

Spline Sans appears only as lettering inside the concept artwork. The page does not load it. Its files and licence stay in the project because the artwork uses it.

## 5. Shape and space

| Token | Value | Use |
| --- | --- | --- |
| `--radius-1` | 4px | Small marks |
| `--radius-2` | 20px | Cards, frames, fields |
| `--radius-3` | 28px | Black panels, question rows |
| `--radius-pill` | 999px | Buttons, labels, chips, round controls |
| `--space-section` | `clamp(5rem, 2.5rem + 7vw, 9.5rem)` | Above and below sections |
| `--space-gutter` | `clamp(1.25rem, 0.85rem + 1.7vw, 2.75rem)` | Inside edges |
| `--space-stack` | `clamp(1.25rem, 1rem + 1vw, 2.25rem)` | Between related blocks |
| `--edge` | 8px, 12px from 768px, 16px from 1200px | The page edge around panels |
| `--content` | 90rem | Widest content |
| `--tap` | 2.75rem (44px) | Smallest control |
| `--control` | 3.25rem | Buttons |
| `--round` | 3.5rem | Round buttons |

There are no shadows on the page and no thin outlines around cards. Depth comes from the pictures and from light against dark.

## 6. Shared parts

- **Primary button.** Orange-red pill, black text. One per view where possible. "Start a project" is always the main action.
- **Secondary button.** Pill in the section's text colour: black on light, warm white on dark.
- **Round button.** Icon only, with a spoken name. Outlined, or filled for the most useful one in a group.
- **Label.** Mono capitals in a pill with a small orange-red square. It names the kind of thing below it. "Concept work" is a label and must stay visible. Do not put one above every heading out of habit.
- **Chip and switch.** Chips filter, and switches choose one of two or three. The selected one turns orange-red.
- **Card.** 20px corners. Pictures carry their caption underneath. Ways to work cards use the surface colour.
- **Close-up.** The class `close-up` enlarges a picture inside its frame to show one part of it. `--zoom` sets how much, `--from` the corner that stays put and `--at` the crop. The Design and Campaigns tiles in the services heading use it, and so does the second Design preview.
- **Text box.** The project field starts at 9.5rem and grows with the text up to 22rem, then scrolls. It has no resize handle. Browsers that cannot grow a field keep it at its starting size and scroll inside it.
- **Icons.** Phosphor Light only, from the font file. Do not draw new ones.
- **Rules between rows.** 2px dotted, in the divider colour.

Pressing a control scales it to 0.98. Hover effects apply only to devices with a real pointer.

## 7. Section by section

| # | Section | Surface | What it does |
| --- | --- | --- | --- |
| 1 | Opening | Dark panel, held | The lamp over a studio table holding all four concept studies. Scrolling moves the camera in, slides loose salt across the table and takes the light to the boat |
| 2 | Agency statement | Light | Words come forward and brighten in reading order. A paper boat turns into its film frame, from bow to stern |
| 3 | Selected work | Dark panel, held | Four solid pictures on a shallow arc. The row travels as you scroll. Arrows and Tab move it too |
| 4 | Services | Dark panel | Four names that open one at a time. The preview is a solid board that turns round to its next service |
| 5 | Interactive lab | Light, dark stage | Salt, Weight, Wake, Shadow and Stack |
| 6 | Film showcase | Dark panel, held | Low over dark water, then up towards the boat while the mist parts and the lantern takes hold. The player opens in the same panel |
| 7 | Campaign in focus | Light | Long Dusk in five formats, dealt from one stack. Choosing an evening changes every one, and a marker points to that evening's fold on the programme |
| 8 | Process | Dark panel, held | One printed sheet folds into a closed Saltpan carton in three steps |
| 9 | Ways to work | Light | Three cards that turn over between what you get and what we need. "Start a project" carries the choice into the enquiry |
| 10 | Questions | Light | Five answers. More than one can be open |
| 11 | Enquiry | Dark panel | A sentence made of the four services, which doubles as the form's choices |
| 12 | Footer | Dark panel | The concept work statement, links and the name as solid letters you can push over. They stand up again |

**Held panels.** A held panel stays in place while its scene plays, using CSS `position: sticky`. The page still scrolls normally.

| Panel | Extra scroll | On phones |
| --- | --- | --- |
| Opening, film | 120% of the window height | 60% |
| Selected work | 200%, or 150% below 1200px | Not held. Pictures stack and lie flat as they arrive |
| Process | 180% | 90% |

Nothing is held in windows under 620px tall or with reduced motion.

**Navigation.** The full set of links sits in the opening. After that, a small pill bar appears when you scroll up and hides when you scroll down. Below 600px it fills the width and its menu button shows only the icon. The menu fills the screen, keeps focus inside, closes with Escape and returns focus to the button that opened it.

**The studies.** Saltpan and Canopy open as full-size dialogs. Canopy is a working trail guide with filters, and the same guide runs inside the Development preview. Night Ferry and Long Dusk link to their own sections.

**The tile in the services heading** shows the open service: a paper boat, a map, a lantern or a chair. It must read as a photograph. A flat orange-red shape at this size looks like an on/off switch.

### The experiments

| Name | What you do | Keys |
| --- | --- | --- |
| Salt | Press and hold to pour. Each grain finds its own slope | Space pours, arrows move the spout |
| Weight | Type a word of up to ten letters. Letters grow heavier near the pointer | Left and right arrows move the weight |
| Wake | Draw across the water and watch ripples meet | Enter drops a ripple |
| Shadow | Drag the sun to stretch the chair's shadow. At 0° it gets dark | Arrows move the sun |
| Stack | Pick up a salt carton, let it go and build. Six cartons have weight and friction | Left and right arrows choose a carton. Space picks it up and drops it. While it is held, arrows move it and Page Up and Page Down move it further |

Each one draws only while something is moving, it is on screen and it is not paused. The small tiles are drawn by the same code, except the Stack tile, which is a picture. A still copy of a finished drawing stays behind the live one, so the stage never goes blank.

### The film

Twelve stills, 3.5 seconds each, 42 seconds in total, with no sound. It never starts by itself. It pauses when it leaves the screen and ends with "Play again". It has previous, play and next buttons, a marker for every shot, a slider below 1100px and a full-screen button.

## 8. The 3D scenes

| File | Scene | Library parts |
| --- | --- | --- |
| `engine.js` | One renderer for the whole page | Three.js |
| `relief.js` | Studio table and Night Ferry lake | Three.js, postprocessing |
| `finish.js` | Bloom, focus blur and grain for those two | postprocessing |
| `pair.js` | Paper boat to film frame | Three.js |
| `work.js`, `board.js`, `slab.js` | The work row, the services board and the solid board both are made from | Three.js |
| `process.js`, `carton.js` | The folding carton, from its own printed sheet of 360 × 288mm | Three.js |
| `stack.js` | Six cartons on a table | Three.js, cannon-es |
| `name.js` | Footer letters | Three.js, cannon-es |

| Library | Version | Job | Licence |
| --- | --- | --- | --- |
| Three.js | 0.187.0 | 3D | MIT |
| postprocessing | 6.39.6 | Film-like finish | Zlib |
| cannon-es | 0.20.0 | Weight, friction and collisions | MIT |
| GSAP with ScrollTrigger and SplitText | 3.15.1 | Scroll progress and word splitting | GSAP Standard License, not open source |

How they behave:

- One renderer draws each scene in turn and copies the frame to that scene's own canvas. Browsers limit how many 3D canvases a page may have, and this uses one.
- A scene loads shortly before it is needed and is removed when it is far away.
- A scene draws only while something in it changes. At rest only the film's water moves.
- If frames stay slow, the finish goes first, then the number of pixels.
- Every scene stands exactly over a still picture or real text. If 3D is missing, fails or is taken away by the browser, the still shows again.
- **Handover.** The first frame of a scene is prepared before it reaches the screen. `is-live` starts the canvas, `is-covered` hides the still, and only once the canvas is fully opaque. In the opening and the paper boat the canvas fades in over 600ms. Where the live outline differs from the still (work, film, carton, footer name) both swap in one frame. Never hide a still on `is-live`, or the panel blinks dark.
- Salt never lies behind words. Crystals shrink away near text and buttons, and the table keeps 28px clear above the supporting line.

## 9. Motion

One curve for most movement: `cubic-bezier(0.22, 1, 0.36, 1)`. Things that turn over use `cubic-bezier(0.65, 0, 0.35, 1)`, because they start and stop at rest.

| Movement | Value | Used for |
| --- | --- | --- |
| Opening lines | 24px rise, 720ms, 80ms apart | Headline, line, buttons |
| Opening light | 800ms | The lamp |
| Rise | 24px, 600ms | Headings, cards |
| Slide | 32px, 560ms | Service names, questions, menu links |
| Picture | From 1.06 to full size, 740ms | Large pictures |
| Letters | 28px, 620ms, at most 240ms apart | Footer name without 3D |
| Turn | 620 to 640ms | Ways cards, services board |
| Study | 600ms open, 420ms close | A picture grows into its study |
| Controls | 120 to 320ms | Colour, position and opacity |
| Scroll | Follows within 350ms | Held scenes and scroll-linked movement |

Rules:

- Every entrance plays once. Scrolling back up, resizing or reloading halfway down the page never replays or hides anything.
- Entrances move only position, size and opacity. The finished state is the default, so nothing depends on a script to become visible.
- Scrolling is never taken over. Vertical swipes always scroll the page, even over the lamp and the experiments.
- Page positions are measured again only after scrolling has ended. Measuring earlier stops a smooth scroll halfway.
- With reduced motion, everything is in place at once, no 3D scene moves, the film opens as stills and the experiments change in single steps. Switching the setting while the page is open works immediately.

## 10. Small and unusual screens

- **Below 768px** the opening uses its own tall picture, with the scene at the top and the headline below it. Work pictures stack in one column, and each has a text link instead of a round button. Services become a normal list.
- **Portrait tablets** use the tall opening and film pictures and the phone layout for the process, with the words above the carton.
- **Below 1024px** the links in the opening become a menu button.
- **Low windows** (under 780px tall and wider than they are tall) take the H1 size for the opening headline, so both buttons still fit on the first screen. The camera moves less there, so the cartons stay below the menu.
- **Squarer windows** keep the whole width of the opening scene and fade its lower edge, so the scene never slides under the headline.
- **Lettering is never cut at the end of a camera move.** `scenes/relief.js` works out the last frame of the opening for each window. In the wide picture the right edge falls between the orange ticket and the trail leaflet, and the poster title has gone dark before it leaves the frame. In the tall picture the camera stops while the boat and the leaflet are both whole.
- **The whole boat stays in the film panel** for the whole hold, with at least 22px of water beside both ends.
- **Very wide windows** let the opening text move out to 108rem, so it stays clear of the boat.

Checked at 320, 360, 390, 768, 1024, 1280, 1440 and 1920px wide, at 1440 × 700 and at 844 × 390.

## 11. Accessibility

- Text contrast is at least 4.5:1, and 3:1 for large text. On pictures it was measured against the real pixels behind the words.
- The film's lower edge is darkened because the lantern's reflection sits behind the note there. Keep that if the picture changes.
- Every control is at least 44 × 44px and works by keyboard.
- 3D canvases are hidden from screen readers. The real text, links and picture descriptions stay in the page beneath them.
- Focus is a 2px ring with a gap. A skip link comes first.
- Dragging always has a button or key alternative.
- Form errors are written beside the field, linked to it, and the first one receives focus.
- Without JavaScript all text, services, studies and film stills are readable, and controls that need the script are inactive or hidden. The experiments and sending an enquiry need JavaScript, and the page says so.

## 12. Pictures and voice

**Pictures.** All scenes were made for this project with a local renderer, apart from one photograph. Lamps, plants, wood and similar parts come from Poly Haven (CC0). The Canopy leaves are a CC0 photograph by Jaimie Phillips on Wikimedia Commons. New pictures should have one light source, deep shadow, real materials and one clear subject. Small versions for phones are in `assets/images/small`.

A crop must never cut through lettering. In small frames, show an object or a detail without words. The programme and ticket sit at 78% down the picture in portrait frames and at 93% in 4:3 frames. If that crop changes, move the evening marker too: the folds are at 9, 22 and 36% of the frame, set in `script.js`.

A lamp scene needs six files: lit, dim and depth, each wide and tall. All three must match in size, camera and crop, and the camera values at the top of `scenes/relief.js` must match the picture. The points listed there as `marks` and `whole` decide how the view may be cut, so measure them again for a new picture. The lake shares one smooth depth across the boat, post and lantern, so that they move as one piece.

**Voice.** Short, plain sentences that say what a thing is or does. Say "you" and "we". Use curved apostrophes (’) in page copy. Every concept project is called concept work. Do not invent clients, quotes, awards, people, prices, schedules or results.

## 13. Differences from the reference layout

The page follows the approved references' proportions closely. These differences are deliberate:

| Where | Difference | Why |
| --- | --- | --- |
| Opening | Text sits wider on very wide windows, and the headline is smaller in low ones | Keeps words off the scene and buttons on the first screen |
| Services | The panel is taller | The preview keeps the 4:5 shape of the artwork |
| Campaign | The section is taller | Captions sit under the pictures, so the artwork is never covered |
| Campaign, Social card | Any lettering drawn by the page is Syne, not Spline Sans | The page loads two text families only |
| Process | Portrait tablets use the phone layout | A carton beside the words would be too small to follow |
| Ways to work | Taller cards | Each has a back with the same amount of content |
| Enquiry | The sentence is wider, at about 87% of the panel instead of 73% | Each service carries its own choice mark at full headline size |
| Footer | Taller | The name fills the full width and needs room to fall |

## 14. Before you publish

The page still contains placeholders for real facts. Check each one.

1. **Name and logo.** "Equator" is a working name set in type, not a logo. Change `name` at the top of `script.js`, and also the name in `index.html`, which search engines and visitors without JavaScript see.
2. **Enquiries go nowhere yet.** Set `enquiryEndpoint` at the top of `script.js` to an address that accepts a POST request. Until then the form sends nothing, says so, keeps the text and offers to copy it. "Thank you" appears only after the address confirms it received the enquiry.
3. **Contact details.** No email, phone, address, social links or privacy notice were supplied, so none are shown. The form collects a name and an email address, so you will probably need a privacy notice.
4. **Concept projects.** Saltpan, Canopy, Night Ferry and Long Dusk are invented. So are the trail names and distances, the film titles, evenings and start times. Keep the concept labels until real work replaces them.
5. **What you offer.** The service lists, the three ways to work, the process and the five answers are sensible drafts. Confirm that they match how you work, especially the answers about price and working with a client's team.
6. **GSAP licence.** GSAP is free to use on websites, including commercial ones, but under its own terms: https://gsap.com/standard-license. Read them if the site ever becomes part of a product that builds animations without code.
