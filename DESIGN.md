---
name: Equator
description: A studio portfolio built around a vermilion sculpture, four projects and a hands-on lab.
colors:
  canvas: "#F8F8F6"
  sweep: "#EBEBE9"
  surface: "#FFFFFF"
  ink: "#10110F"
  muted: "#51524E"
  divider: "#CDCFCA"
  accent: "#FF4A1F"
  accent-hover: "#EF4015"
  on-accent: "#000000"
  accent-text: "#B32609"
  focus: "#A92400"
  brief: "#FF5228"
  brief-rule: "#521605"
  control-border: "#70716E"
  dark-control-border: "#8A8580"
  process: "#EFEEEB"
  process-stage: "#E6A699"
  film-ground: "#0D141D"
  film-caption: "#D1D7E0"
  forest: "#172512"
  dark-studio: "#060705"
  night-surface-alt: "#292A27"
  night-surface: "#1E1F1D"
  night-muted: "#BBBCB7"
  night-divider: "#3E403C"
  night-accent-text: "#F87A5E"
typography:
  feature:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "clamp(2.8rem, 7.6vw, 9rem)"
    fontWeight: 550
    lineHeight: 1
    letterSpacing: "-0.04em"
  film:
    fontFamily: "Bodoni Moda, serif"
    fontSize: "clamp(80px, 9vw, 174px)"
    fontWeight: 500
    lineHeight: 1.12
    letterSpacing: "-0.04em"
  metadata:
    fontFamily: "Spline Sans Mono, monospace"
    fontSize: "clamp(0.8125rem, 0.78rem + 0.12vw, 0.9375rem)"
    fontWeight: 500
    lineHeight: 1.4
  caption:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.45
  compact:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.3
  closing:
    fontFamily: "Syne, sans-serif"
    fontSize: "calc(100cqi / var(--fit, 3.86))"
    fontWeight: 600
    lineHeight: 1.02
    letterSpacing: "-0.045em"
  display:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "clamp(2.625rem, 2rem + 4.4vw, 6rem)"
    fontWeight: 550
    lineHeight: 0.97
    letterSpacing: "-0.04em"
  h1:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "clamp(2.375rem, 1.625rem + 3.9vw, 5.75rem)"
    fontWeight: 550
    lineHeight: 1.01
    letterSpacing: "-0.04em"
  h2:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "clamp(2.125rem, 1.4rem + 3vw, 4.5rem)"
    fontWeight: 600
    lineHeight: 1.06
    letterSpacing: "-0.035em"
  h3:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "clamp(1.375rem, 1.15rem + 0.95vw, 2.125rem)"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "clamp(1.0625rem, 1rem + 0.25vw, 1.25rem)"
    fontWeight: 400
    lineHeight: 1.45
  control:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.01em"
rounded:
  small: "4px"
  frame: "8px"
  dialog: "10px"
  panel: "0px"
  pill: "999px"
spacing:
  gutter: "clamp(1.25rem, 3.45vw, 5.5rem)"
  stack: "clamp(1.25rem, 1rem + 1vw, 2.25rem)"
  section: "clamp(5rem, 2.5rem + 7vw, 9.5rem)"
  tap: "max(44px, 2.75rem)"
  control: "3rem"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.control}"
    rounded: "{rounded.pill}"
    padding: "8px 24px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-secondary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.canvas}"
    typography: "{typography.control}"
    rounded: "{rounded.pill}"
    padding: "8px 24px"
  navigation:
    backgroundColor: "{colors.sweep}"
    textColor: "{colors.ink}"
  chip:
    backgroundColor: "{colors.sweep}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 12px"
  chip-active:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
  field:
    rounded: "{rounded.panel}"
    padding: "8px 2px"
    textColor: "{colors.ink}"
  field-focus:
    backgroundColor: "{colors.brief}"
    textColor: "{colors.ink}"
  project:
    rounded: "{rounded.panel}"
    textColor: "{colors.ink}"
  brief:
    backgroundColor: "{colors.brief}"
    textColor: "{colors.ink}"
---

# Equator design system

## Overview

**Studio lighting test**

A black wordmark and one sculpted orange loop share a pale photographic sweep. Move the pointer and light travels across the ribs. Further down, visitors can light a model, inspect a route or see how the model became a film frame.

Give clients a clear route to a project brief and creative peers a direct route to the lab. Both audiences should be able to judge the work from the first four covers. Keep the names and disciplines visible while the work moves.

- Custom lettering and a slotted globe
- A loop and question mark built from the same vermilion fins
- Full-width film, campaign proofs and hands-on experiments
- Plain language and visible concept labels

## Colors

The pale gray sweep belongs to the signature. Use the slightly lighter canvas for reading and the ink background for the lab, film, services and footer. Keep the colors in the project images intact. Use the muted rose ground only for the cream carton demonstration. A blue-black ground holds Night Ferry and a deep green holds Canopy while images load.

**The accent rule.** Reserve the strongest orange for the sculpture, active controls and the final brief. Use dark red for small accent text on light backgrounds and coral for small accent text on dark ones.

The brief uses a warmer orange field with near-black text and an ink focus outline. Other surfaces use the focus ring from their own theme. Match the browser theme color to the opening sweep.

## Typography

The opening uses the original paths in `assets/icons/wordmark.svg`. Preserve the long descender of the q and the space around the globe. Keep Equator in the accessible heading.

- Instrument Sans carries headings, descriptions and controls. Keep headings tight and balance the lines. Give the shorter introduction more room than a display heading.
- Use Bodoni Moda 500 italic only for Night Ferry and its paper-to-film story. It belongs to the artwork. Pair it with the regular sans for controls and captions.
- Spline Sans Mono distinguishes the route data and selected technical labels. Use tabular figures for changing time displays.
- Syne in the footer matches the existing 3D letter outlines. Changing the typeface there also requires new outlines.
- The role names in the tokens describe styles. Preserve the semantic order of headings independently.

## Layout

The opening uses the small viewport height. Navigation spans the top edge. The work link and the film thumbnail sit in opposite bottom corners. An overlap between the loop and the lower part of the wordmark is deliberate on wide screens. On phones, leave room for the copy below the loop.

The content width stops at 104rem. Project covers use a twelve-column grid. The first row divides seven and five, the next five and seven. Align captions along the same baseline. Artwork can extend to the edges of the film and studio panels. All reading text returns to the common gutter.

Bring the film and campaign together immediately after the covers. The studio lab then opens on the chrome casting opposite five experiment rows. Keep the studio table, paper-boat comparison and services together. Follow with the folding carton, the engagement options, questions and the brief.

Below 1200px the 3D services board gives way to its image sequence and the campaign strip gains previous and next controls. Below 768px the menu opens as a dialog. Projects form one column, Alloy moves above the list, and each lab row opens in place. Short landscape screens use a shallower opening.

## Elevation & Depth

The physical objects cast the shadows. The opening has a soft contact shadow below the fins. The lamp uses matched dim, lit and depth images. Print covers and captions sit directly on their page surface. Use a dark backdrop for dialogs.

### Motion and rendering

- The lettering reveals over 840ms. The loop settles over 1150ms and its 144 instanced fins make a single 3.6s turn of light. Pointer movement changes the pose and lighting. Scrolling rotates and recedes the object.
- The project images uncover from the bottom edge over 900ms. Text rises 22px over 640ms. Only play an entrance once. Do not hide content while scripts load.
- The silent studio reel is an on-demand 16-second canvas sequence. Scrubbing, playback and exports use the same timeline. The separate Night Ferry player holds each of twelve shots for 3.5s.
- Use pointer position to reveal a close-up on the Saltpan and Long Dusk covers. Essential details remain in the project pages. Long Dusk changes five applications in sequence, starting 60ms apart.
- Alloy turns once over three seconds, settles and wakes on input. Use a damped rotation, with highlights from the simulated studio reflected across the fluted profile. The question mark uses the same fins as the signature and settles after each response.
- Native scrolling drives the paper-boat comparison and the folding carton. Range inputs give direct control. A selected stage takes 680ms and holds until the visitor scrolls again. GSAP and ScrollTrigger are local.
- Respect reduced motion on load and when it changes. Keep the still composition, make transitions immediate and leave the films under user control. Stack identifies when live physics is unavailable.
- One shared WebGL renderer serves the visible scenes. Release distant scenes, skip stationary frames and pause hidden tabs. Keep the image or text in place until a live frame exists. Restore it on context loss.

## Shapes

Use square edges for work covers, full-width surfaces and campaign layouts. Small radii belong to contained media. Keep brief fields on underlines. Pill shapes indicate controls, filters or selected choices. A circle holds a single playback, navigation or close icon.

## Components

| Part | Behavior |
| --- | --- |
| Header | Text links, current-section underline and a high-contrast project action. Return the bar on upward scrolling and keyboard focus. Cmd/Ctrl + K opens the grouped section menu. Arrows move between links and Escape dismisses it. |
| Project | Offer both gallery and compact index layouts. One link wraps the image, title, discipline and arrow. The first two studies have shareable dialog links. The last two link directly to their working examples. |
| Studio lab | Drag Alloy or use arrow keys. Home resets it. Each of the five rows opens an experiment with controls and a short instruction. Escape returns to its row. |
| Service preview | Show the active picture with labeled selectors. Support swiping and direct selection. Each expanded service explains its scope and can preselect a discipline in the brief. |
| Campaign | Keep the five applications readable. A day change travels across them in 60ms steps. Mark the active format with a colored rule and title. Open it to inspect the original artwork in a dialog with previous and next buttons. Return focus to the caption on close. |
| Process | The range displays the folding percentage. Three named stages work independently, including in still mode. |
| Questions | Native disclosures let visitors compare answers. Keep the interactive sculpture decorative. |
| Brief | Service checkboxes, a removable working arrangement and an editable description. Focus the first invalid field. In local mode save the draft for the tab, with Clear and Undo. If storage is blocked keep editing and downloading available. |
| Controls | Provide at least 44px touch targets. Use a visible focus outline. Preserve labels on hover and expose selected or disabled state to assistive technology. |

### Files and assets

Serve the root over HTTP with `python3 -m http.server 4277 --bind 127.0.0.1`. The page needs no build step. Static content lives in `index.html`, tokens and states in `styles.css`, interactions in `script.js`, movement in `motion.js`, film editing in `reel.js` and experiments in `lab.js`.

| Module in scenes | Responsibility |
| --- | --- |
| main, engine | Deferred startup, shared renderer, adaptive resolution and fallbacks |
| orbit, question | Instanced fins and lighting for the signature and the questions section |
| alloy | Fluted trefoil, baked vertex occlusion, chrome shader and rotation |
| relief, finish | Studio table, Night Ferry lake and finishing pass |
| pair | Boat comparison |
| board, slab | Services preview |
| process, carton | Folding carton |
| stack, name | Carton and footer physics |

The two orbit WebPs come from the same original 1600 × 1400 render of `scenes/orbit.js`, with an 800 × 700 derivative. The lab casting and question mark use renders from their own scenes. The three fold WebPs come from the process scene at progress 0.24, 0.51 and 1.0. Each new render has a JSON source record. Other raster assets are inherited from this project at commit `0b59b80` under the same paths in `assets/images`. The reel draws on that imagery and the new vector wordmark. The original artwork sources outside the repository are unverified.

Instrument Sans, Bodoni Moda, Spline Sans Mono and Syne are local fonts. Keep their licenses with the files. Preserve the supplied vendor licenses for Three.js, postprocessing, cannon-es and GSAP. The [GSAP Standard License](https://gsap.com/standard-license) applies to GSAP and ScrollTrigger.

The import map points at a compact bundle of the supplied Three.js sources. To rebuild it after a library change, run `npx -y esbuild@0.28.2 assets/vendor/three/three.module.js --bundle --format=esm --minify --legal-comments=inline --outfile=assets/vendor/three/three.module.min.js`. Keep the matching source modules beside the bundle.

### Before publishing

Confirm the working name, the service and pricing language, process, engagement options, and rights to the artwork. Renaming requires updating the SVGs, static HTML, metadata, reel and the name in `script.js`. Confirm contact and privacy details before collecting enquiries.

The endpoint in `script.js` is empty. The default form copies text or downloads a local file. When available, sessionStorage holds the current draft including optional contact details in this tab under `equator.brief.v1`. Clearing the draft removes the saved copy. A configured endpoint disables local autosave. A configured endpoint must accept a multipart POST and return a successful HTTP status on receipt. Test both success and retry before launch.

## Do's and Don'ts

### Do

- **Do** identify concept work at the point where people encounter it.
- **Do** keep project names and controls outside the moving artwork.
- **Do** verify the signature at rest, during motion and with WebGL disabled.

### Don't

- **Don't** add client credits, sales results or contact details without evidence.
- **Don't** require dragging, hovering or scrolling through a sequence to reach a project.
- **Don't** show a delivery confirmation until the receiving service accepts the brief.
