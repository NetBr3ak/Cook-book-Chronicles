# Cook Book Chronicles

Read this in Polish: [README.pl.md](README.pl.md)

A recipe website with two recipes: zuppa toscana and futomaki sushi. Static HTML, CSS and a little JavaScript.
No build step and no dependencies.

Live site: <https://netbr3ak.github.io/Cook-book-Chronicles/>

<img src="docs/screenshot.webp" width="640" alt="The zuppa toscana page at 1280 px: a round bowl of soup seen from above under the title, less full than usual, and beside it a very large 3 with the ingredient list scaled to 3 servings in metric units.">

## Contents

- [What it does](#what-it-does)
- [How it is built](#how-it-is-built)
- [How to run it](#how-to-run-it)
- [Tests](#tests)
- [Credits](#credits)
- [License](#license)

## What it does

- The home page lists the recipes, one dish per screen. While you scroll on a wide window, the circle of the dish stays in
  place and only its content changes. The chosen dish and its name move into the recipe, where the browser supports it.
- Each recipe has its own page with ingredients and steps.
- Scale the servings, and switch between US and metric units.
- Tick off ingredients and steps as you cook.
- Every time that a step states has its own timer and its own path with one stone per minute. Start, pause or reset it,
  and the stones that have passed turn red. Timers keep their state when you reload the tab.
- The dish grows and shrinks with the number of servings, and more soup rises higher in the bowl. The soup steams.
  The sushi is cold, so it steams only while the timer of its rice runs.
- Keep the screen awake while you cook, where the browser supports it.
- Point at an ingredient, or move focus to it, to see where it is used in the directions.
- Switch between a light and a dark table, and stop all motion. Both follow the system settings until you choose.

Every page reads in full with JavaScript turned off. The scripts add the controls on top.

## How it is built

| File | What it holds |
|---|---|
| `index.html` | The list of recipes. |
| `recipes_list/*.html` | One page per recipe. Each ingredient keeps its amount and unit in `data-qty` and `data-unit`, so the script can rescale it. |
| `quantities.js` | The quantity maths: scaling, fractions, metric units. It does not touch the page, so the tests run it in Node. |
| `recipe.js` | The controls on a recipe page: servings, units, screen lock, step timers, ingredient highlight. |
| `site.js` | The theme and motion switches, and the choice of the dish that moves between pages. |
| `steam.js` | The steam and the light on the table: one WebGL2 shader. It stops when the tab is hidden and does nothing without WebGL2. |
| `404.html` | The page for an address that does not exist. |
| `styles.css` | One stylesheet for every page, the print layout included. |
| `DESIGN.md` | The rules of the look. |

## How to run it

1. Clone the repository:
   `git clone https://github.com/NetBr3ak/Cook-book-Chronicles.git`
2. Serve the folder with any static file server, for example:
   `cd Cook-book-Chronicles && python3 -m http.server 8000`
3. Open <http://localhost:8000/> in a web browser.

## Tests

The tests in `test/` check the quantity maths, that the page and its structured data give the same recipe, that every timer
matches the time in its step, and that no file is missing or left over. Run them with `node --test` from the repository root.
GitHub Actions runs the same command on Node.js 26 for every push and pull request.
`styles.css`, `quantities.js` and `recipe.js` have a combined 10 KiB gzip budget. It excludes `site.js` and
`steam.js` (about 5 KiB together), HTML, fonts and images, so it is not a measure of full page load time.

## Credits

- Zuppa Toscana is adapted from "Super-Delicious Zuppa Toscana" on Allrecipes. The ingredients follow it; the
  steps are written fresh, and kale is offered beside the spinach. The futomaki recipe follows no single published source.
- Photographs, both under [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Both are changed.
  The soup is turned to a view from above without its spoon, some pieces are repeated to fill the circle, and the bowl
  around it is drawn. The roll is cut out and made round, its hidden lower edge is filled with rice from the same slice,
  and the seaweed around it is drawn. The share images (`images/og-*.jpg`) show the changed pictures:
  - Zuppa toscana: [Zuppa Tosacana](https://commons.wikimedia.org/wiki/File:Zuppa_Tosacana.jpg) by Joy.
  - Futomaki: [Futomaki (half order)](https://commons.wikimedia.org/wiki/File:Futomaki_(half_order)_(4408590378).jpg)
    by Geoff Peters.
- Fonts: Libre Bodoni and Archivo, both self-hosted in `fonts/` as latin subsets. They are used under
  the SIL Open Font License, Version 1.1. The licence and the copyright lines are in `fonts/OFL.txt`.

## License

The code and the text are under the [MIT license](LICENSE). The photographs keep their CC BY 2.0 licence and the
fonts keep the SIL Open Font License 1.1, as listed in [Credits](#credits).
