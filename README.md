# Cook Book Chronicles

Read this in Polish: [README.pl.md](README.pl.md)

A cookbook with two recipes, zuppa toscana and futomaki sushi, in English and Polish. You turn its page with a finger,
say when you want to eat, and it tells you when to start. Static HTML, CSS and JavaScript. No dependencies. One script writes the HTML.

Live site: <https://netbr3ak.github.io/Cook-book-Chronicles/>

<img src="docs/screenshot.webp" width="640" alt="The open book at 1280 px on turquoise tiles: a photograph of the soup on the left page, and the right page half turned, with the futomaki photograph on its back.">

## Contents

- [What it does](#what-it-does)
- [How it is built](#how-it-is-built)
- [How to run it](#how-to-run-it)
- [Tests](#tests)
- [Credits](#credits)
- [Licence](#licence)

## What it does

- The home page is an open book with one recipe to a spread. Drag the page, press the arrow keys or use the tabs: the sheet
  bends round a cylinder and shows what is printed on its back. The dish and its name then move into the recipe, where the
  browser supports it.
- Say when you want to eat. The recipe counts back and shows when to start each job, in lanes for the board, the pot and
  your breaks. It uses only the times in the recipe. The futomaki recipe cools the rice "ideally within an hour", so the plan
  starts with 60 minutes, and you can set less.
- Once you start to cook, the day of the meal stays. A step that runs late moves the rest of the plan, and the page shows the
  new time of the meal.
- Cook step by step: one instruction fills the screen with its amounts and its countdown, in letters you can read across the
  kitchen. Back and Next sit under the thumb.
- Each time given in a step has its own timer and a ring of stones, one per minute: full for the minutes left, hollow for the
  minutes gone. Running timers also stand in the strip at the foot of the window and keep their state when you reload the tab.
  Sound is on until you turn it off. After a reload the browser wants one press before it may ring.
- Scale the servings, and switch volumes and weights between US and metric units. The amounts inside the steps follow.
  The steps use the exact share, and the list adds what to buy: "2 1/2 cans, buy 3".
- Tick off ingredients and steps as you cook. Point at an ingredient to see where it is used.
- Keep the screen awake while you cook, where the browser supports it. The switch shows what the browser really did.
  A locked phone may not ring.
- Switch between a light and a dark kitchen, and stop all motion. Both follow the system settings until you choose.

Every page reads in full with JavaScript turned off. The scripts add the controls on top.

### Food safety

The steps name temperatures from official guidance, in Celsius with Fahrenheit in the English text:

- pork sausage 71 °C, poultry sausage and reheated leftovers 74 °C, soup in shallow containers in the fridge within two hours:
  [FDA](https://www.fda.gov/food/buy-store-serve-safe-food/safe-food-handling) and
  [CDC](https://www.cdc.gov/food-safety/prevention/index.html);
- cooked rice cooled ideally within an hour and eaten within 24 hours:
  [GOV.UK](https://www.gov.uk/government/publications/home-food-fact-checker/home-food-fact-checker).

## How it is built

| File | What it holds |
|---|---|
| `index.html`, `pl/index.html` | The book, in English and in Polish. |
| `recipes_list/*.html`, `pl/*.html` | One page per recipe and language. Each amount keeps its number and unit in `data-qty` and `data-unit`, each timed step its seconds in `data-timer`, each lane of the plan its minutes in `data-from` and `data-len`. |
| `build/pages.py` | The program that writes the six pages above. Change a text here, not in the HTML. |
| `book.js` | The page that turns: a WebGL2 mesh that carries a drawing of the HTML page. Without WebGL2 or without motion the page changes at once. |
| `when.js` | The time to start, counted back from the meal, and the digits that roll. |
| `cooking.js` | The lanes of the plan, the step timers with their sound, and the step-by-step view. |
| `quantities.js` | The quantity maths: scaling, fractions, metric units, Polish word forms. |
| `recipe.js` | The rest of a recipe page: servings, units, ticks, screen lock, ingredient highlight. |
| `site.js` | The theme and motion switches. |
| `steam.js` | The steam over the soup. It stops when it is out of sight. |
| `404.html` | The page for an address that does not exist. |
| `styles.css` | The stylesheet of every page, the book included. |
| `recipe.css` | What only a recipe page needs: the plan, the steps, the step-by-step view, its print layout. |
| `DESIGN.md` | The rules of the look. |

## How to run it

1. Clone the repository:
   `git clone https://github.com/NetBr3ak/Cook-book-Chronicles.git`
2. Serve the folder with any static file server, for example:
   `cd Cook-book-Chronicles && python3 -m http.server 8000`
3. Open <http://localhost:8000/> in a web browser.

To change a text, an amount or a step, edit `build/pages.py` and run `python3 build/pages.py`. It needs Python 3 and nothing
else. `python3 build/pages.py --check` writes nothing and fails when a page differs from what the program would write.

## Tests

The tests in `test/` check the quantity maths, the count back from the meal, late steps and the day of the meal, that
the six pages are what `build/pages.py` writes, that the page and its structured data give the
same recipe, that both languages have the same amounts and times, that every timer matches the time in its step, and that no
file is missing or left over. Run them with `node --test` from the repository root.
GitHub Actions runs the same command on Node.js 26 for every push and pull request.
All stylesheets and scripts together have a 36 KiB gzip budget. Two smaller budgets, 11.25 and 15.75 KiB, hold for the files
they name. None of them includes HTML, fonts and images.

## Credits

- Zuppa Toscana is adapted from "Super-Delicious Zuppa Toscana" on Allrecipes. The ingredients follow it; the
  steps are written fresh, and kale is offered beside the spinach. The futomaki recipe follows no single published source.
- Photographs, both under [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Both are changed.
  In the book they are cropped and lightened. On the recipe pages the soup is cropped to a circle, a little lighter and
  sharper. The roll is cut out and made round, its hidden lower edge is filled with rice from the same slice,
  and the seaweed around it is drawn. The share images (`images/og-*.jpg`) show the book with these pictures:
  - Zuppa toscana: [Zuppa Tosacana](https://commons.wikimedia.org/wiki/File:Zuppa_Tosacana.jpg) by Joy.
  - Futomaki: [Futomaki (half order)](https://commons.wikimedia.org/wiki/File:Futomaki_(half_order)_(4408590378).jpg)
    by Geoff Peters.
- The closed book in the evening sun (`images/dusk-*.webp`) is computed with a path tracer written for this site.
- Fonts: Young Serif and Ysabeau, both self-hosted in `fonts/` as latin subsets with lining figures. They are used under
  the SIL Open Font License, Version 1.1. The licence and the copyright lines are in `fonts/OFL.txt`.

## Licence

The code and the text are under the [MIT licence](LICENSE). The photographs keep their CC BY 2.0 licence and the
fonts keep the SIL Open Font License 1.1, as listed in [Credits](#credits).
