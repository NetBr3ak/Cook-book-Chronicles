# Design

One bowl, one table. The rules below are what is true now.

- **Picture.** Each dish is one full circle, cut hard, on a table of lacquer. Its only shadow lies where it meets the table. The soup is one round crop of the real photograph, with nothing cut out or drawn; the sushi is one slice of a roll. In the light theme the far side of the table is darker, so the table has depth and the steam shows against it.
- **List.** One table per window. On wide windows the circle is fixed and each table clips its own dish, so scrolling changes what is in the circle. The next table shows its upper edge, which is the sign that there is more. Under the name of a dish stand its main ingredients; its time comes with what the recipe serves or makes.
- **Recipe.** The dish and its name travel from the list. They stay on the left while the sheet scrolls. The number of servings changes the size of the circle a little, with its logarithm, in both recipes the same way.
- **Time.** One stone is one minute. Every stated time has its own row of stones and its own timer.
- **Air.** Steam means heat: the soup has it, the sushi only while a timer runs. It is always lighter than the table. Beside it only the light of a window moves over the lacquer. Words are always above both.
- **Form.** The bowl, a flat rim over a half circle: tick box, theme switch, hover of a red block, change of theme, icon and the 404 page.
- **Colour.** Soup table #c6bba5 to #ddd6c8 / #0a0807, sushi table #baad92 to #cfc4ae / #1c0f0c, sheet #faf8f3 / #161110, ink #17110f / #f4eee4. Red lacquer #ae2116 / #d33527 is for actions, passed minutes and focus only.
- **Letters.** Libre Bodoni for names and numbers, Archivo for the rest. One very large thing per screen, then 17 px text.
- **Measures.** Bar 56 px and margin 48 px on wide windows, 52 px and 20 px on phones. Square corners, 1 px rules.
- **Motion.** 160 ms press, 280 ms state, 480 ms size of the dish, 900 ms change of page or theme. The theme changes along one hard edge. `prefers-reduced-motion` stops all of it, and the switch in the bar wins over the system.
