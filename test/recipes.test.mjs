import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const css = read("styles.css");
const pages = ["index.html", "404.html", ...readdirSync(new URL("../recipes_list/", import.meta.url)).map((name) => `recipes_list/${name}`)];
const recipes = pages.filter((page) => page.startsWith("recipes_list/"));
const words = (html) => html.replace(/<span class="s" hidden>.*?<\/span>/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

for (const page of recipes) {
    const html = read(page);
    const data = JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/s.exec(html)[1]);
    const steps = [...html.slice(html.indexOf('<ol class="path">'), html.indexOf("</ol>")).matchAll(/<li>(.*?)<\/li>/gs)].map((match) => match[1]);

    test(`${page}: search engines and cooks read the same steps`, () => {
        assert.deepEqual(steps.map(words), data.recipeInstructions.map((step) => step.text));
    });

    test(`${page}: search engines and cooks read the same ingredients`, () => {
        const list = html.slice(html.indexOf('<ul class="ingredients">'), html.indexOf("</ul>"));
        const shown = [...list.matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map((match) => words(match[1]));
        const plain = (text) => text.replace("1 1/4", "1 ¼").replace("1/4", "¼").replace("1/2", "½");
        assert.deepEqual(shown, data.recipeIngredient.map(plain));
    });

    test(`${page}: a reader who jumps to the main part meets the name and the picture of the dish`, () => {
        const main = html.slice(html.indexOf("<main>"), html.indexOf("</main>"));
        assert.match(main, /<h1>/);
        assert.match(main, /<div class="dish">/);
    });

    test(`${page}: every clock runs for a time its step states, and shows one stone a minute`, () => {
        let clocks = 0;
        for (const step of steps) {
            const stated = [...words(step).matchAll(/(\d+) minutes/g)].map((match) => Number(match[1]));
            const timed = [...step.matchAll(/data-timer="(\d+)"/g)].map((match) => Number(match[1]) / 60);
            assert.deepEqual(timed, stated);
            for (const minutes of timed) assert.match(css, new RegExp(`\\[data-timer="${minutes * 60}"\\] \\{ --m: ${minutes}; \\}`));
            clocks += timed.length;
        }
        assert.ok(clocks > 0);
    });
}

test("sushi is cold: no steam at rest, only while a timer runs", () => {
    assert.match(css, /\.roll \{[^}]*--heat: 0;/);
    assert.match(css, /\.is-hot \{ --heat: 1; \}/);
});

test("every picture and font is there, and none is left over", () => {
    const text = [...pages.map(read), css, read("fonts/OFL.txt")].join("\n");
    for (const folder of ["images", "fonts"]) {
        const used = new Set([...text.matchAll(new RegExp(`${folder}/([\\w-]+\\.\\w+)`, "g"))].map((match) => match[1]));
        const kept = readdirSync(new URL(`../${folder}/`, import.meta.url)).filter((name) => name !== "OFL.txt");
        assert.deepEqual([...used].sort(), kept.sort());
    }
});

test("every page keeps the strict content policy and no inline style", () => {
    for (const page of pages) {
        const html = read(page);
        assert.match(html, /http-equiv="Content-Security-Policy" content="default-src 'none';/);
        assert.doesNotMatch(html, /unsafe-|<style|\sstyle="|\son\w+="/);
    }
});

test("every local link and picture leads to a file", () => {
    for (const page of pages) {
        const base = new URL(`../${page}`, import.meta.url);
        const paths = [...read(page).matchAll(/(?:href|src)="([^"#]+)"/g)].map((match) => match[1]).filter((path) => !/^(https?:|\/)/.test(path));
        for (const path of paths) assert.ok(existsSync(new URL(path, base)), `${page} -> ${path}`);
    }
});
