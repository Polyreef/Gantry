# Gantry road sign studio

> [!IMPORTANT]
> **This was a one-time experiment with Claude (Anthropic's AI), and nothing more.** It is not a serious project and there are no plans to take it any further. Have a look around, but please don't rely on it for real road signs.

Open **Gantry.html** in a current browser (tested in Chromium and Firefox). It is one file, needs no installation and works offline.

## What it does

| Mode | Use |
| --- | --- |
| Design | Draw and edit signs at real size in mm, cm, m, inches or feet |
| Drive test | Drive up to the sign by day, dusk, night, rain or fog, with reading distance and time |
| Drawing | Dimensioned A4/A3 sheet with colours, areas, weight and wind load |
| Batch | One sign plus a CSV table gives a whole series (street names, km posts) |

- **Signs**: 343 ready-made signs and direction templates, drawn in the style of 31 countries.
- **Build**: direction signs and gantries, junction diagrams, flags, lane signs, standard signs with plates, LED boards, route markers, town signs, street names, distance markers, countdown markers, chevrons.
- **Symbols**: 455 pictograms, plus your own.
- **Draw**: shapes, pen, text, images, SVG import, your own fonts (TTF, OTF, WOFF), union/subtract/intersect, contour lines.
- **Export**: SVG, PDF (1:1, to scale, A4/A3), PNG, JPG, DXF, PLT (HPGL), EPS, project file, or everything in a ZIP.
- **Own styles**: the pencil beside the country list makes a new style with your colours, lettering and spacing.

Double-click any text on a sign to change it. Press `?` for the line codes (`[A 9]`, `{airport}`, `<motorway: ...>`, `| 24`) and all shortcuts.

## Saving

Work is kept in the browser automatically. Use File > Save for a `.gantry.json` file you can move to another computer; it includes imported images and fonts.

## Before making a real sign

The country styles follow each country's colours, lettering and layout habits. They are not certified copies of national standards, and the lettering is a look-alike of the official alphabets. Check against the manual in force. Reading times and wind loads are rules of thumb.

## Changing the program

`node build.mjs` joins `src/` and `vendor/` into `Gantry.html`. No packages are needed. `tools/` holds the scripts that made the embedded fonts, icons and shields. Licences of everything included are in `licenses/`.
