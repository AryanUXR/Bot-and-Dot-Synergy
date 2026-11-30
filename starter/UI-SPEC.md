# Dots template UI: the standard every prototype follows

This is the look and behaviour of every Dots prototype, whatever builds it: Lovable, another app builder, or the plain-code `starter/`. Give this file, `personas.json` and `dots.json` to any builder, and the result should match.

## Shared
- **One colour per programme** for the map and the top of the page (the bot page's persona cards each have their own colour; see below): a primary and a darker shade (Pink `#C2185B` / `#6A1B4D`, Red `#DC143C` / `#8B0000`, Green `#2D6A2E` / `#1F4D21`, Orange `#E8731A` / `#8B3A1A`). Everything else is white, slate grey and the colour.
- **Fonts:** Titillium Web for headings, Public Sans for text (the library's fonts).
- **Works at 375 px wide** with no sideways scroll. Text contrast at least WCAG AA.
- **No login anywhere.**

## Bot page

**The standard is code, not this description.** `starter/library/` holds the bot page exactly as the Dots library builds it: copied on 30 Nov 2026 from `saathi-seva-bot-pune` (Lovable project `3acb5e84`, commit `f979b7d`). The same `PersonasSection`, `PersonaCard`, `PersonaModal`, `CallForm`, `Nav` and `Footer` run in all six November bot projects: Saathi Seva, Pet Saathi, Sakhi, Sahayika, Kisaan Saathi and Parivar Saathi. Any builder (Lovable, the assistant, the viewer, plain code) copies these files and changes only the data. Don't redesign them.

### The persona data every card needs (`src/data/personas.ts`)

| Field | What it is | Example |
|---|---|---|
| `name` | First name and initial | Arjun M. |
| `location` | The chip: a short role, 1 to 4 words, shown in capitals. Not the occupation and area | SON IN ANOTHER CITY · RETIRED · CAREGIVER |
| `locationColor` | This persona's own colour, different for each card in a row: `#2563EB` blue, `#0D9488` teal, `#7C3AED` purple, then `#D97706` amber | #0D9488 |
| `gradientCSS` | `linear-gradient(135deg, #0A3D8F 0%, <locationColor> 100%)`: the card's top bar and the modal header | |
| `traits` | 3 or 4 short facts, each under about 50 characters: age and where, the situation, the want | 38, works in Bengaluru |
| `about` | Three short paragraphs for the modal: who and where; the situation; "He calls <bot> to …" | |
| `questions` | Three questions in the bot's language | |
| `dropdownLabel` | `<name> · <role> (<why they call>)` for the "Call as Persona" picker | Arjun M. · Son in another city (Attendant for his mother) |
| `imagePosition` | Optional photo focus, so the face isn't cut | 40% 20% |

### What the page looks like (from the code)
1. **Nav:** fixed, `#0B63CE` to `#0A3D8F` gradient, the Blue Dots AI logo, a divider, the bot name in Titillium Web bold and the tagline under it. A "See the map" link may sit on the right.
2. **Heading and subheading:** Titillium Web bold, 3xl to 5xl, in `#1F2937`. The library uses two kinds of heading: a count ("Two farmers. One mechanic. Three calls.") or a short promise ("Care for the people who cared for us, close to home.", "One call. The right helper nearby."). The subheading gives each persona one short sentence on what they need, then "Call <bot> as any of them."
3. **Persona cards:** three across on desktop. White, 20 px corners, soft shadow, lift 8 px on hover. A 6 px top bar in the persona's gradient, a 280 px photo with a dark fade at the bottom, the name at 28 px, the pale chip (the persona colour at 12% behind `#1F2937` text, with a dot in the colour), then the traits with grey arrows.
4. **Modal** on a card click: the photo blurred under the persona gradient, with the name and role on dark labels. On the left, "About <name>" and "Questions they might ask" in a grey box edged in the persona colour. On the right, the **call form**.
5. **Call form:** dark slate gradient (`#1F2937` to `#374151`), "Call as <name>", the country code and phone number, the **"Call as Persona" picker**, a full-width "Call me →" button, and a note: "<Bot> will call you in <language>. Talk as this person for 2 to 3 minutes."
6. **Footer:** "<Programme> · <what it covers>" on the left, "Voice AI Powered by Raya" on the right.
7. **Fonts:** Titillium Web for headings, Public Sans for body text. Colours: ink `#1F2937`, text `#334155`, arrows and rules `#94A3B8`, lines `#E2E8F0`.

**Animation:** entrance is opacity only. Never animate the card's `y` with framer while CSS `transition-all` or `hover:-translate-y` also moves it, because the two fight and cards stop at different heights.

## Dot map
1. **Full-screen map.** It opens fitted to the dots around the "You" marker (within about 25 km). Far dots stay on the map for panning.
2. **Filter panel,** top left: a 3 × 3 grid of sector buttons, each with an icon and a short label. All are on by default, and they fill with the colour when on. It can be collapsed to a "Filters" pill.
3. **Pins:**
   - providers: filled colour circle with a white icon;
   - requests: white circle with a coloured border and coloured icon;
   - "You": a white pin with a pulsing ring.
4. **Map / List toggle,** a pill at the bottom centre. The list shows name · area, the sector in colour, and the first offer.
5. **Dot card** (bottom sheet on a phone):
   - a colour gradient header with a tag (org type, "Request · Needs X", or "You"), the name and the area;
   - offers as chips;
   - an About text;
   - a small grey line: "Sample listing for this prototype." or "Sample request for this prototype.";
   - for providers: Call (greyed out when there's no number) and Directions buttons.
6. **Programme-specific notes,** only where needed. For example, health and ambulance cards show "Medical emergency? Call 108 first."
