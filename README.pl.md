# Cook Book Chronicles

Wersja angielska: [README.md](README.md)

Książka kucharska z dwoma przepisami, na zupę toskańską (zuppa toscana) i na futomaki, po polsku i po angielsku.
Przewracasz kartkę palcem, mówisz, o której chcesz jeść, a ona podaje, o której zacząć.
Statyczny HTML, CSS i JavaScript. Bez kompilacji i bez zależności.

Adres strony: <https://netbr3ak.github.io/Cook-book-Chronicles/>

<img src="docs/screenshot.webp" width="640" alt="Otwarta książka przy szerokości 1280 px na turkusowych kafelkach: na lewej stronie zdjęcie zupy, a prawa kartka w połowie obrotu, ze zdjęciem futomaki na odwrocie.">

## Spis treści

- [Co robi](#co-robi)
- [Jak jest zbudowana](#jak-jest-zbudowana)
- [Jak uruchomić](#jak-uruchomić)
- [Testy](#testy)
- [Źródła](#źródła)
- [Licencja](#licencja)

## Co robi

- Strona główna to otwarta książka, jeden przepis na rozkładówkę. Przeciągnij kartkę, naciśnij strzałkę albo użyj zakładki:
  kartka zwija się na walcu i pokazuje to, co ma na odwrocie. Danie i jego nazwa przechodzą potem do przepisu,
  jeśli przeglądarka to obsługuje.
- Powiedz, o której chcesz jeść. Przepis odlicza wstecz i pokazuje, kiedy zacząć każdą pracę, na osobnych torach deski,
  garnka i przerw. Używa tylko czasów z przepisu. Przepis na futomaki każe ostudzić ryż „najlepiej w ciągu godziny”, więc plan
  zaczyna od 60 minut, a ty możesz ustawić mniej.
- Gdy zaczniesz gotować, dzień posiłku się nie zmienia. Spóźniony krok przesuwa resztę planu, a strona podaje nową godzinę posiłku.
- Gotuj krok po kroku: jedno polecenie wypełnia ekran razem z ilościami i odliczaniem, literami czytelnymi z drugiego końca kuchni.
  „Wstecz” i „Dalej” leżą pod kciukiem.
- Każdy czas podany w kroku ma własny minutnik i krąg kamieni, po jednym na minutę: pełne to minuty, które zostały, puste to
  te, które minęły. Działające minutniki widać też na pasku u dołu okna. Odświeżenie karty zachowuje ich stan.
  Dźwięk jest włączony, dopóki go nie wyłączysz. Po odświeżeniu przeglądarka czeka na jedno dotknięcie, zanim pozwoli zadzwonić.
- Możesz przeliczyć porcje i przełączyć jednostki. Ilości w krokach zmieniają się razem z listą.
  Kroki podają dokładną część, a lista dodaje, ile kupić: „2 1/2 puszki, kup 3”.
- Możesz odhaczać składniki i kroki. Wskaż składnik, żeby zobaczyć, gdzie występuje w krokach.
- Możesz zablokować wygaszanie ekranu, jeśli przeglądarka to obsługuje. Przycisk pokazuje, co przeglądarka naprawdę zrobiła.
  Zablokowany telefon może nie zadzwonić.
- Możesz wybrać jasną albo ciemną kuchnię i zatrzymać cały ruch. Dopóki nie wybierzesz, strona stosuje ustawienia systemu.

Każdą stronę da się przeczytać w całości z wyłączonym JavaScriptem. Skrypty dokładają do tego przyciski, minutniki i podświetlanie.

### Bezpieczeństwo jedzenia

Kroki podają temperatury z oficjalnych zaleceń:

- kiełbasa wieprzowa 71 °C, drobiowa i odgrzewane resztki 74 °C, zupa w płytkich pojemnikach w lodówce w ciągu dwóch godzin:
  [FDA](https://www.fda.gov/food/buy-store-serve-safe-food/safe-food-handling) i
  [CDC](https://www.cdc.gov/food-safety/prevention/index.html);
- ugotowany ryż ostudzony najlepiej w ciągu godziny i zjedzony w ciągu 24 godzin:
  [GOV.UK](https://www.gov.uk/government/publications/home-food-fact-checker/home-food-fact-checker).

## Jak jest zbudowana

| Plik | Co zawiera |
|---|---|
| `index.html`, `pl/index.html` | Książkę po angielsku i po polsku. |
| `recipes_list/*.html`, `pl/*.html` | Po jednej stronie na przepis i język. Ilość ma liczbę i jednostkę w `data-qty` i `data-unit`, krok z czasem ma sekundy w `data-timer`, a tor planu minuty w `data-from` i `data-len`. |
| `build/pages.py` | Program, który zapisuje sześć stron wymienionych wyżej. Tekst zmieniaj tutaj, nie w HTML. |
| `book.js` | Kartkę, która się przewraca: siatkę WebGL2 z rysunkiem strony HTML. Bez WebGL2 albo bez ruchu strona zmienia się od razu. |
| `when.js` | Godzinę startu liczoną wstecz od posiłku i cyfry, które się obracają. |
| `cooking.js` | Tory planu, minutniki kroków z dźwiękiem i widok krok po kroku. |
| `quantities.js` | Przeliczanie ilości: porcje, ułamki, jednostki metryczne, polska odmiana. |
| `recipe.js` | Resztę strony przepisu: porcje, jednostki, odhaczanie, blokadę wygaszania ekranu, podświetlanie składników. |
| `site.js` | Przełączniki motywu i ruchu. |
| `steam.js` | Parę nad zupą. Zatrzymuje się, gdy jej nie widać. |
| `404.html` | Stronę dla adresu, który nie istnieje. |
| `styles.css` | Arkusz stylów wszystkich stron, razem z książką. |
| `recipe.css` | To, czego potrzebuje tylko strona przepisu: plan, kroki, widok krok po kroku i układ do druku. |
| `DESIGN.md` | Zasady wyglądu (po angielsku). |

## Jak uruchomić

1. Sklonuj repozytorium:
   `git clone https://github.com/NetBr3ak/Cook-book-Chronicles.git`
2. Udostępnij folder dowolnym serwerem plików statycznych, na przykład:
   `cd Cook-book-Chronicles && python3 -m http.server 8000`
3. Otwórz <http://localhost:8000/> w przeglądarce.

Żeby zmienić tekst, ilość albo krok, popraw `build/pages.py` i uruchom `python3 build/pages.py`. Wystarczy Python 3.
`python3 build/pages.py --check` niczego nie zapisuje i kończy się błędem, gdy strona różni się od tego, co zapisałby program.

## Testy

Testy w `test/` sprawdzają przeliczanie ilości, liczenie wstecz od posiłku, spóźnione kroki i dzień posiłku, zgodność
sześciu stron z programem `build/pages.py`, zgodność przepisu na stronie z danymi
strukturalnymi, te same ilości i czasy w obu językach, zgodność minutników z czasem w kroku oraz to, że żadnego pliku nie
brakuje i żaden nie jest zbędny. Uruchom je komendą `node --test` w głównym folderze repozytorium.
GitHub Actions uruchamia tę samą komendę na Node.js 26 przy każdym pushu i pull requeście.
Wszystkie arkusze i skrypty mają razem limit 36 KiB po kompresji gzip. Dwa mniejsze limity, 11,25 i 15,75 KiB, obowiązują dla
plików, które wymieniają. Żaden nie obejmuje HTML, fontów ani obrazów.

## Źródła

- Zuppa Toscana powstała na podstawie przepisu „Super-Delicious Zuppa Toscana” z Allrecipes. Składniki są te same,
  kroki napisano od nowa, a obok szpinaku można użyć jarmużu. Przepis na futomaki nie ma jednego źródła.
- Zdjęcia, oba na licencji [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Oba są zmienione.
  W książce są przycięte i rozjaśnione. Na stronach przepisów zupa jest przycięta do okręgu, trochę rozjaśniona i wyostrzona.
  Rolka jest wycięta i zaokrąglona, jej zasłonięty dół wypełnia ryż z tego samego plastra, a wodorost wokół jest narysowany.
  Obrazki do udostępniania (`images/og-*.jpg`) pokazują książkę z tymi zdjęciami:
  - Zuppa toscana: [Zuppa Tosacana](https://commons.wikimedia.org/wiki/File:Zuppa_Tosacana.jpg), fot. Joy.
  - Futomaki: [Futomaki (half order)](https://commons.wikimedia.org/wiki/File:Futomaki_(half_order)_(4408590378).jpg),
    fot. Geoff Peters.
- Zamkniętą książkę w wieczornym słońcu (`images/dusk-*.webp`) obliczył program śledzący światło napisany dla tej strony.
- Fonty: Young Serif i Ysabeau, w folderze `fonts/`, ograniczone do znaków łacińskich, z cyframi równej wysokości.
  Są na licencji SIL Open Font License, wersja 1.1. Licencja i noty o prawach autorskich są w `fonts/OFL.txt`.

## Licencja

Kod i tekst są na licencji [MIT](LICENSE). Zdjęcia mają własną licencję CC BY 2.0, a fonty SIL Open Font
License 1.1, jak podaje sekcja [Źródła](#źródła).
