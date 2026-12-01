# Gantry road sign studio

An offline road sign design program. `Gantry.html` is the finished app and is generated: edit `src/`, then run `node build.mjs` (no packages needed). README.md describes what the app does.

## How the code fits together

- `src/*.js` are joined in filename order inside one function, so names must be unique across files and a file may only use earlier ones while it loads.
- Generated, do not edit by hand: `10-fonts.js`, `19-icons-cc0.js`, `22-shield-art.js`. The scripts in `tools/` make them (Python with fontTools and brotli, icons and shields also lxml). Their source fonts and icons are not in this folder and have to be downloaded again.
- All sizes are millimetres. Everything on a sign becomes a display list (`12-displaylist.js`), and the screen, SVG, PDF, PNG, EPS, DXF and PLT all draw from it. Add new kinds of drawing there, not in one exporter.
- Country styles are in `30-packs.js`, sign builders in `41-builders.js`, the catalogue and templates in `50-catalog.js`.
- Project files are untrusted input: `cleanEl`/`loadProject` check them and `dlSvg` escapes every value. Keep it that way.

## Rules worth keeping

- Magenta is the only accent colour in the interface, because no road sign uses it.
- The fonts are look-alikes, so their names say "style". The country styles are approximations, not certified standards. Keep saying so.

## Testing

`Gantry.html#debug` exposes `window.gantry`. The first version was tested with puppeteer-core driving the system Chromium and Firefox, and by building every catalogue sign in every country style; those test scripts were temporary and are not in this folder.
