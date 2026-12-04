---
name: Secret Santa
description: The family sweet tin. Every relative is a foil-wrapped sweet; each private link is theirs alone to unwrap.
colors:
  tin: "#2b0f4c"
  tin-deep: "#1c0833"
  tin-lift: "#3d1a66"
  night: "#0f0424"
  gold: "#d9ae35"
  gold-bright: "#e6bd48"
  gold-deep: "#a37c14"
  cream: "#f7f0e3"
  cream-line: "#e7dccb"
  field: "#fffaf2"
  plum-soft: "#6e4f92"
  lilac: "#d6c6ec"
  foil-red: "#c7263e"
  foil-green: "#1f8a5b"
  foil-blue: "#2f6fd6"
  foil-orange: "#f08a24"
  foil-gold: "#d9ae35"
  foil-magenta: "#c2338a"
  foil-teal: "#1a9aa0"
  foil-violet: "#8a5cf0"
  caramel-note: "#f3e3bd"
  caramel-ink: "#5a3f05"
  scene-sky-violet: "#4b2a7a"
  scene-sky-dusk: "#6c4f9a"
  scene-hills: "#8a77b3"
  scene-pine-far: "#2a1550"
  scene-pine-near: "#1a0b33"
  scene-moon: "#f6eed6"
  scene-cabin-red: "#8a2c22"
  scene-cabin-seam: "#6a2018"
  scene-chimney: "#5b2620"
  scene-mullion: "#5a1f18"
  scene-roof: "#24122f"
  scene-window: "#ffe29a"
  scene-window-deep: "#ffb04a"
  scene-lamp-glow: "#ffc56b"
  scene-trim: "#f2e8d8"
  scene-fence-cream: "#eadfcc"
  scene-fence-rail: "#d8cab2"
  scene-snow: "#f3eff9"
  scene-snow-bright: "#f8f5fc"
  scene-lilac-snow: "#d6cdea"
  scene-snow-shadow: "#c3b7de"
  scene-door-green: "#1f4d3a"
  scene-wreath: "#2f6b42"
  scene-berry: "#d9302a"
  scene-bench: "#6b4226"
  scene-bench-dark: "#5a3620"
  scene-skin: "#f2c6a5"
  scene-boot: "#1d1020"
  scene-flash: "#ffe3a8"
typography:
  display:
    fontFamily: "Shrikhand, \"Cooper Black\", Georgia, serif"
    fontSize: "clamp(38px, 11.5vw, 76px)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.01em"
  display-intro:
    fontFamily: "Shrikhand, \"Cooper Black\", Georgia, serif"
    fontSize: "clamp(44px, 12vw, 104px)"
    fontWeight: 400
    lineHeight: 1
  headline:
    fontFamily: "Shrikhand, \"Cooper Black\", Georgia, serif"
    fontSize: "clamp(34px, 10vw, 46px)"
    fontWeight: 400
    lineHeight: 1.05
  headline-dialog:
    fontFamily: "Shrikhand, \"Cooper Black\", Georgia, serif"
    fontSize: "30px"
    fontWeight: 400
    lineHeight: 1.1
  drawn-name:
    fontFamily: "Shrikhand, \"Cooper Black\", Georgia, serif"
    fontSize: "42px"
    fontWeight: 400
    lineHeight: 1.12
  title:
    fontFamily: "\"Atkinson Hyperlegible Next\", \"Atkinson Hyperlegible\", system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.2
  name:
    fontFamily: "\"Atkinson Hyperlegible Next\", \"Atkinson Hyperlegible\", system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: "\"Atkinson Hyperlegible Next\", \"Atkinson Hyperlegible\", system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "\"Atkinson Hyperlegible Next\", \"Atkinson Hyperlegible\", system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  state:
    fontFamily: "\"Atkinson Hyperlegible Next\", \"Atkinson Hyperlegible\", system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  focus: "6px"
  hit: "10px"
  control: "12px"
  bar-button: "14px"
  card: "18px"
  rim: "24px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "16px"
  lg: "22px"
  xl: "30px"
  rim: "clamp(6px, 1.6vw, 12px)"
components:
  button-gold:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.tin}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "54px"
  button-gold-hover:
    backgroundColor: "{colors.gold-bright}"
    textColor: "{colors.tin}"
  button-gold-disabled:
    backgroundColor: "{colors.tin-lift}"
    textColor: "{colors.lilac}"
  button-plum:
    backgroundColor: "{colors.tin}"
    textColor: "{colors.cream}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "54px"
  button-plum-hover:
    backgroundColor: "{colors.tin-lift}"
    textColor: "{colors.cream}"
  button-line:
    backgroundColor: "transparent"
    textColor: "{colors.tin}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "48px"
  button-bar:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.tin}"
    rounded: "{rounded.bar-button}"
    height: "62px"
    width: "100%"
  input-name:
    backgroundColor: "{colors.field}"
    textColor: "{colors.tin}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "54px"
  guide-card:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.tin}"
    rounded: "{rounded.card}"
    padding: "22px 20px 20px"
  person-row:
    textColor: "{colors.tin}"
    typography: "{typography.name}"
    height: "60px"
  sticky-bar:
    backgroundColor: "{colors.tin-deep}"
    rounded: "0 0 22px 22px"
    padding: "10px 20px 20px"
  dialog:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.tin}"
    rounded: "{rounded.card}"
    padding: "24px"
  name-slip:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.tin}"
    typography: "{typography.drawn-name}"
    rounded: "14px"
    padding: "14px 12px"
---

# Design System: Secret Santa

## Overview

**Creative North Star: "The Family Sweet Tin"**

The whole screen is the inside of a lacquered purple tin. A gold double rim is fixed around the viewport, the ground is a radial lacquer that glows lighter at the top, and snow falls across everything on a canvas above the content. Inside the tin sits one cream card, the lid guide, which carries the reading work: names, fields, states, hints. Each person on the list owns one flat jewel foil, and that foil is their identity everywhere it appears: as the small wrapped-sweet swatch beside their name, as the colour that floods their row once their link has gone out, and as the large sweet a recipient unwraps.

The system is deliberately warm and family-sized rather than administrative. Two typefaces split the labour: Shrikhand, a fat festive display face, for what is felt (the title, the greeting, dialog titles, the drawn name); Atkinson Hyperlegible Next for everything read. Text and tap targets run large (18px body, 54px controls, 62px primary bar) because the readers span kids to grandparents. Depth is soft and plum-shadowed; nothing is greyed, every neutral is a tint of the tin or of cream.

The first visit in a browser session plays a hand-drawn inline-SVG night scene: the cottage at night, Santa on the porch bench sipping hot chocolate, a glide that frames Santa and the North Pole gate, then a continuous push-in through the opening gate and a warm flash into the app. There is no button to press; a tap starts the glide early and "Skip the intro" is always there. The scene is set in the tin's night (sky stops run through tin purple) with its own scoped illustration palette (cabin red, fence cream, lilac snow), kept separate from the UI tokens.

**Key Characteristics:**
- Purple tin ground with a fixed gold double rim around the viewport.
- One cream lid-guide card per view, carrying all reading content.
- Eight flat jewel foils, one per person, used only to identify people.
- Gold marks the one primary action on each screen.
- Shrikhand for what is felt, Atkinson Hyperlegible Next for what is read.
- Large type and targets for a mixed-age family; reduced motion removes all animation.

## Colors

A jewel-box palette: deep lacquered purple, polished gold, warm cream, and eight saturated foils, with no greys anywhere.

### Primary
- **Lacquered Tin Purple** (tin): the ground of every screen, the ink of all text on cream, and the fill of secondary (plum) buttons. Text on the cream card uses this same purple rather than a black.
- **Deep Tin** (tin-deep): the outer edge of the radial lacquer, the band outside the rim, the sticky action bar, and the "all pairings" box.
- **Lifted Tin** (tin-lift): the bright centre of the lacquer, plum-button hover, disabled gold-button fill, and hairlines on the dark ground.

### Secondary
- **Polished Gold** (gold): the rim, the focus ring on the dark ground, text selection, `accent-color`, and the fill of the single primary action per view (Shake the tin, Unwrap it, dialog confirm).
- **Bright Gold** (gold-bright): hover state of gold buttons only.
- **Antique Gold** (gold-deep): scrollbar thumb.

### Tertiary: the foils
Assigned to people in list order, cycling: **Cranberry Foil** (foil-red), **Holly Foil** (foil-green), **Sapphire Foil** (foil-blue), **Tangerine Foil** (foil-orange), **Gold Foil** (foil-gold), **Fuchsia Foil** (foil-magenta), **Lagoon Foil** (foil-teal), **Amethyst Foil** (foil-violet). Two foils carry a second job that the build relies on: Cranberry is the error ink on cream and Santa's suit in the intro; Holly is the check mark beside a sent state.

### Neutral
- **Lid Cream** (cream): the guide card, dialogs, the name slip, and all text on the dark ground.
- **Cream Seam** (cream-line): row dividers and the paste-area border inside the card.
- **Fresh Cream** (field): input and textarea fill, a shade brighter than the card so fields read as recessed paper.
- **Soft Plum** (plum-soft): secondary text on cream (hints, placeholders, "Not sent yet", remove icon).
- **Lilac Frost** (lilac): secondary text on the dark ground (date line, bar note, tool links, intro subtitle).
- **Caramel Note** (caramel-note, caramel-ink): the single warm notice panel (the offline warning) on the card.
- **North Pole Night** (night): the deepest sky stop of the intro scene and its backing colour.

### Intro Scene Palette (scoped)
Used only inside the intro SVG and its flash; never in the app UI. All `scene-` tokens.
- **Night and hills:** sky stops from North Pole Night through tin into Sky Violet (scene-sky-violet) and Dusk Violet (scene-sky-dusk); Hill Lilac (scene-hills); far and near pines (scene-pine-far, scene-pine-near); Moon Cream (scene-moon).
- **Cabin:** Cabin Red planks (scene-cabin-red) with Plank Seam (scene-cabin-seam), Chimney Brick (scene-chimney), window Mullions (scene-mullion), Roof Shadow (scene-roof), Door Green (scene-door-green) with Wreath (scene-wreath) and Berry (scene-berry) accents, cream window Trim (scene-trim).
- **Warm light:** Window Gold (scene-window to scene-window-deep) and Lamp Glow (scene-lamp-glow), which also tints the arrival Flash (scene-flash).
- **Snow and fence:** Snow (scene-snow), Bright Snow caps (scene-snow-bright), Lilac Snow drifts (scene-lilac-snow), Snow Shadow (scene-snow-shadow), Fence Cream posts and arch (scene-fence-cream) with Fence Rail (scene-fence-rail).
- **Santa:** the suit is Cranberry Foil, mitten and mug band Holly Foil, buckle Polished Gold; Bench Wood (scene-bench, scene-bench-dark), Skin (scene-skin), Boot (scene-boot).

### Named Rules
**The Tin-Tint Rule.** There are no greys. Every neutral is a tint of the tin purple or of cream. Pure white and black appear only as low-opacity shine and crease shading on foils, as snowflakes, and as the darkening mixed into a sent row's foil.

**The One Foil Per Person Rule.** A foil colour belongs to a person, by list index, and follows them from swatch to sent row to unwrapped sweet. Foils never decorate chrome, headings or buttons.

**The Scene Stays in the Scene Rule.** `scene-` colours belong to the intro illustration. The app UI draws only from the tin, gold, cream and foil tokens.

**The Gold Is the Action Rule.** Each view has one gold-filled button, the step the person should take next. Everything else is plum, outlined, or an underlined text link.

## Typography

**Display Font:** Shrikhand (with Cooper Black, Georgia, serif)
**Body Font:** Atkinson Hyperlegible Next (with Atkinson Hyperlegible, system-ui, sans-serif)

**Character:** A round, heavy, celebratory display face set against a typeface engineered for low-vision legibility. The display shouts the occasion; the text face makes sure a grandparent can read the result.

### Hierarchy
- **Display** (400, clamp(38px, 11.5vw, 76px), 1): the "Secret Santa" title at the top inside the rim, cream with a soft plum text-shadow. Intro variant runs clamp(44px, 12vw, 104px).
- **Headline** (400, clamp(34px, 10vw, 46px), 1.05): the recipient greeting. Dialog titles use the same face at 30px/1.1 in plum.
- **Drawn name** (400, 42px stepping to 32 / 25 / 21px by longest word, 1.12): the name on the slip; the only place a person's name is set in Shrikhand.
- **Title** (700, 22px, 1.2): the lid-guide heading ("Who's in the tin").
- **Name** (700, 21px, 1.2): each person's name in the list.
- **Body** (400, 18px, 1.5): default text and button labels (700 on buttons, 17 to 20px by context).
- **Label** (400, 16px): hints, messages, tool links, the slip's "You're buying a present for".
- **State** (400, 15px): per-person "Not sent yet" / "Copied" / "Sent".

### Named Rules
**The Felt and Read Rule.** Shrikhand sets only what is felt: the title, greetings, dialog titles and the drawn name. Every instruction, list, label and button is Atkinson Hyperlegible Next.

**The No-Small-Print Rule.** Nothing a person must read goes below 15px; body is 18px.

## Layout

A single centred column inside the rim: max 540px on phones, 720px from 700px wide. Side padding is the rim width plus 22px; top padding clears the rim by 40px (64px on wide screens). The rim width itself is fluid, clamp(6px, 1.6vw, 12px), and every edge respects safe-area insets.

The phone layout is three stacked zones: the display title at the top, the cream guide card filling the middle, and a sticky action bar fixed inside the rim at the bottom (the main column reserves 150px for it). The bar is an opaque tray inset 2px inside the rim; its inner content caps at 496px.

Spacing is a loose rhythm of 6, 10, 16, 22 and 30px: 10px between field and button, 14 to 16px between card blocks, 22 to 30px between major blocks. Person rows are at least 60px tall. Below 420px wide, send rows tighten: 10px gaps, 12px button side padding, 38px swatches (44px when sent). In landscape the intro title aligns left.

## Elevation & Depth

Depth is soft and plum-tinted. The cream card floats on a long, diffuse shadow; gold buttons get a small one; nothing uses a hard offset. The rim is a border with a thick outer box-shadow ring in tin-deep that masks the content scrolling behind it, which makes the screen read as the inside of a tin.

### Shadow Vocabulary
- **Card float** (`box-shadow: 0 18px 40px -18px rgba(8,0,20,.8)`): the lid-guide card.
- **Gold lift** (`box-shadow: 0 6px 16px -6px rgba(8,0,20,.7)`): gold buttons; removed when disabled.
- **Slip float** (`box-shadow: 0 12px 30px -12px rgba(8,0,20,.8)`): the revealed name slip.
- **Dialog** (`box-shadow: 0 30px 60px -20px rgba(0,0,0,.7)`): modal dialog over a `rgba(16,3,30,.7)` backdrop.
- **Rim mask** (`box-shadow: 0 0 0 calc(var(--rim) + 40px) var(--tin-deep)`): the outer band beyond the rim.

### Named Rules
**The Plum Shadow Rule.** Shadows are tinted toward the tin (rgba(8,0,20)), soft and negative-spread. No hard offset shadows.

## Shapes

Generously rounded and sweet-like. The rim is 24px with an inner 1px line at 18px inset 5px; cards and dialogs are 18px; controls 12px; the bar's gold button 14px; icon hit areas 10px. The foil is the signature silhouette: a rounded capsule (fully rounded body) with two pinched, flared twist ends, drawn as an inline SVG symbol and reused at 44 by 24px in lists, as a dashed outline for empty slots, and at 340px wide for the recipient's sweet. The name slip carries a candy-stripe border at 115 degrees in the person's foil.

## Components

### Buttons
Tactile, chunky and plain-spoken.
- **Shape:** gently rounded (12px); 54px tall, bold 18px label, optional 20px inline SVG icon with an 8px gap.
- **Gold (primary):** gold fill, tin text, gold lift shadow. Hover goes to bright gold. Disabled turns to lifted tin with lilac text and no shadow.
- **Plum (secondary on cream):** tin fill, cream text; hover goes to lifted tin. Used for "Add".
- **Line (tertiary on cream):** transparent with a 2px tin border and tin text; 48px on the send list. Inside a flooded sent row, border and text switch to the row's ink.
- **Bar button:** the gold button at full width, 62px tall, 20px label, 14px radius.
- **Text links:** lilac (on dark) or soft plum (on cream), underlined with 4 to 5px offset, at least 44px hit height.
- **Focus:** 3px gold outline at 3px offset on the dark ground; plum outline inside the guide card and dialogs; the row's ink (cream, or plum on light foils) inside flooded rows.

### Cards / Containers
- **Lid guide:** cream, 18px corners, card-float shadow, 22px by 20px padding (30px by 34px on wide screens). Tin text, 22px bold title, soft-plum hint.
- **All pairings box:** tin-deep fill with a 1px lifted-tin border, 14px corners, on the dark ground.
- **Offline notice:** caramel fill with caramel ink, 12px corners.

### Inputs / Fields
- **Style:** 54px tall, fresh-cream fill, 2px tin border, 12px corners, 19px tin text, soft-plum placeholder at full opacity, tin caret.
- **Paste area:** same fill with a cream-seam border, 120px minimum height.
- **Error:** the message line below turns bold Cranberry; there is no red border.

### Person Row
- **Default:** foil swatch, bold 21px name, and either a 48px remove button (setup) or a state line plus line button (send). Rows divide with a 1px cream-seam top border, at least 60px tall.
- **Sent:** the row floods with the person's foil darkened (foil 74% mixed with black in oklch, which keeps the foil's hue), takes cream ink, 12px corners, and bleeds 12px past the card padding; the swatch sits on a small cream pad. Light foils (tangerine, gold, lagoon) flood with the plain foil and keep tin ink. The state reads "Copied" or "Sent" with a check icon.
- **Empty slots:** remaining unused foils show as dashed outline swatches under the list.

### Sticky Action Bar
An opaque tin-deep tray fixed 2px inside the rim at the bottom, lifted-tin top hairline, bottom corners following the rim (22px), 10px 20px 20px padding. Holds a lilac count note and the full-width gold bar button.

### Dialog
Cream, 18px corners, 24px padding, max 420px. Shrikhand title in tin, soft-plum body, stacked full-width gold confirm and line cancel.

### The Sweet (signature)
The recipient's foil sweet: a 340 by 170px inline SVG in the person's foil, a centred gold "Unwrap it" button directly beneath. On unwrap the twist ends squash, rotate 40 degrees and fade; the top half lifts 118px and the bottom drops 122px; the sweet's box grows to min(380px, 46dvh); the cream name slip scales from 0.8 to 1 between them. All on the unwrap ease, cubic-bezier(.2,.8,.2,1), over 0.8 to 0.9s. The button toggles to "Wrap it back up".

### Intro Scene
Inline SVG at 1600 by 1000, sliced to cover, drawn in the scoped scene palette. Moon upper right, warm window and lamp glows that flicker, chimney smoke, steam from Santa's mug and a 5.5s looping sip; the gate sign "NORTH POLE" is fitted to the sign board with `textLength`. After 4.2s (or a tap on the scene) the view glides for 2s on cubic-bezier(.65,0,.25,1) to frame Santa's bench and the whole gate. At 1.9s it continues on the same pivot without a jump: the gate leaves swing open (.8s) while the view pushes in a further 3.4 times over 1.2s on an accelerating cubic-bezier(.5,0,.75,.35), a warm cream-gold flash fades up at 0.6s, and the app is revealed under it at 1.1s as the flash fades out over .9s. The title and subtitle fade as the glide starts. No button gates entry; "Skip the intro" (bold, underlined, tin on the snow) is always available. Plays on every page load; "Visit Santa again" (lilac underlined link at the foot of the app) replays it without reloading. Under reduced motion the scene stays still for 2.5s and then the app appears.

## Do's and Don'ts

### Do:
- **Do** keep every neutral a tint of tin purple or cream (The Tin-Tint Rule).
- **Do** assign foils by list index and carry each person's foil through swatch, sent row and sweet.
- **Do** give each view exactly one gold-filled action.
- **Do** set reading text in Atkinson Hyperlegible Next at 15px or larger, with 18px body and 54px controls.
- **Do** tint shadows toward the tin, soft and negative-spread.
- **Do** keep the gold double rim and the snow canvas on every screen.
- **Do** honour reduced motion by removing every animation and transition; the intro shows as a still scene, then hands off.
- **Do** keep `scene-` colours inside the intro illustration.

### Don't:
- **Don't** introduce grey neutrals, or black text on cream; ink on cream is tin purple.
- **Don't** use foil colours for chrome, headings or decoration.
- **Don't** set instructions, labels or buttons in Shrikhand.
- **Don't** put a button between a visitor and the app at the end of the intro; the scene carries them through the gate.
- **Don't** use hard offset shadows, eyebrow or kicker labels, or icon-font glyphs; icons are inline SVG symbols.
- **Don't** add raster imagery; art in this world is inline SVG and canvas.
