# Cook Book Chronicles

Read this in English: [README.md](README.md)

Strona z dwoma przepisami: zuppa toscana i futomaki. Statyczny HTML, CSS i trochę JavaScriptu.
Bez kroku budowania (build) i bez zależności.

Strona na żywo: <https://netbr3ak.github.io/Cook-book-Chronicles/>

<img src="docs/screenshot.webp" width="640" alt="Strona zuppa toscana przy szerokości 1280 px: okrągła miska zupy widziana z góry pod tytułem, mniej pełna niż zwykle, a obok bardzo duża cyfra 3 i lista składników przeliczona na 3 porcje w jednostkach metrycznych.">

## Spis treści

- [Co robi](#co-robi)
- [Jak jest zbudowana](#jak-jest-zbudowana)
- [Jak uruchomić](#jak-uruchomić)
- [Testy](#testy)
- [Źródła](#źródła)
- [Licencja](#licencja)

## Co robi

- Strona główna pokazuje listę przepisów, jedno danie na ekran. Przy przewijaniu w szerokim oknie okrąg dania stoi
  w miejscu, a zmienia się tylko jego zawartość. Wybrane danie i jego nazwa przechodzą do przepisu, jeśli przeglądarka to obsługuje.
- Każdy przepis ma swoją stronę ze składnikami i krokami.
- Możesz przeliczyć porcje i przełączyć jednostki amerykańskie na metryczne.
- Możesz odhaczać składniki i kroki w trakcie gotowania.
- Każdy czas podany w kroku ma własny minutnik i własną ścieżkę, na której jeden kamień oznacza jedną minutę. Możesz go
  włączyć, wstrzymać i wyzerować, a kamienie, które już minęły, robią się czerwone. Odświeżenie karty zachowuje stan odliczania.
- Danie rośnie i maleje razem z liczbą porcji, a im więcej zupy, tym wyżej sięga w misce. Zupa paruje.
  Sushi jest zimne, więc paruje tylko wtedy, gdy działa minutnik ryżu.
- Możesz nie pozwolić ekranowi zgasnąć, jeśli przeglądarka to obsługuje.
- Wskaż składnik kursorem albo ustaw na nim fokus, żeby zobaczyć, gdzie występuje w krokach.
- Możesz wybrać jasny albo ciemny stół i zatrzymać cały ruch. Dopóki nie wybierzesz, strona trzyma się ustawień systemu.

Każdą stronę da się przeczytać w całości z wyłączonym JavaScriptem. Skrypty dokładają do tego przyciski, minutniki i podświetlanie.

## Jak jest zbudowana

| Plik | Co zawiera |
|---|---|
| `index.html` | Listę przepisów. |
| `recipes_list/*.html` | Po jednej stronie na przepis. Każdy składnik ma ilość i jednostkę w `data-qty` i `data-unit`, więc skrypt może je przeliczyć. |
| `quantities.js` | Przeliczanie ilości: porcje, ułamki, jednostki metryczne. Nie dotyka strony, więc testy uruchamiają go w Node. |
| `recipe.js` | Przyciski na stronie przepisu: porcje, jednostki, blokada wygaszania ekranu, minutniki, podświetlanie składników. |
| `site.js` | Przełączniki motywu i ruchu oraz wybór dania, które przechodzi między stronami. |
| `steam.js` | Parę i światło na stole: jeden shader WebGL2. Zatrzymuje się, gdy karta jest ukryta, a bez WebGL2 nic nie robi. |
| `404.html` | Stronę dla adresu, który nie istnieje. |
| `styles.css` | Jeden arkusz stylów dla wszystkich stron, razem z układem do druku. |
| `DESIGN.md` | Zasady wyglądu (po angielsku). |

## Jak uruchomić

1. Sklonuj repozytorium:
   `git clone https://github.com/NetBr3ak/Cook-book-Chronicles.git`
2. Udostępnij folder dowolnym serwerem plików statycznych, na przykład:
   `cd Cook-book-Chronicles && python3 -m http.server 8000`
3. Otwórz <http://localhost:8000/> w przeglądarce.

## Testy

Testy w `test/` sprawdzają przeliczanie ilości, zgodność przepisu na stronie z danymi strukturalnymi, zgodność minutników
z czasem w kroku oraz to, że żadnego pliku nie brakuje i żaden nie jest zbędny. Uruchom je komendą `node --test` w głównym folderze repozytorium.
GitHub Actions uruchamia tę samą komendę na Node.js 26 przy każdym pushu i pull requeście.
Pliki `styles.css`, `quantities.js` i `recipe.js` mają łączny limit 10 KiB po kompresji gzip. Limit nie obejmuje
`site.js` i `steam.js` (razem około 5 KiB), HTML, fontów ani obrazów, więc nie jest pomiarem czasu ładowania całej strony.

## Źródła

- Zuppa Toscana powstała na podstawie przepisu „Super-Delicious Zuppa Toscana” z Allrecipes. Składniki są te same,
  kroki napisano od nowa, a obok szpinaku można użyć jarmużu. Przepis na futomaki nie ma jednego źródła.
- Zdjęcia, oba na licencji [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Oba są zmienione.
  Zupa jest pokazana z góry i bez łyżki, część kawałków się powtarza, żeby wypełnić okrąg, a miska wokół niej jest narysowana.
  Rolka jest wycięta i zaokrąglona, jej zasłonięty dół wypełnia ryż z tego samego plastra, a wodorost wokół jest narysowany.
  Obrazki do udostępniania (`images/og-*.jpg`) pokazują zmienione zdjęcia:
  - Zuppa toscana: [Zuppa Tosacana](https://commons.wikimedia.org/wiki/File:Zuppa_Tosacana.jpg), fot. Joy.
  - Futomaki: [Futomaki (half order)](https://commons.wikimedia.org/wiki/File:Futomaki_(half_order)_(4408590378).jpg),
    fot. Geoff Peters.
- Fonty: Libre Bodoni i Archivo, hostowane lokalnie w `fonts/` jako podzbiory znaków łacińskich.
  Używamy ich na licencji SIL Open Font License, wersja 1.1. Licencja i noty copyright są w `fonts/OFL.txt`.

## Licencja

Kod i tekst są na licencji [MIT](LICENSE). Zdjęcia mają własną licencję CC BY 2.0, a fonty SIL Open Font
License 1.1, jak podaje sekcja [Źródła](#źródła).
