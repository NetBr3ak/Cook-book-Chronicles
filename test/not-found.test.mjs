import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../404.html", import.meta.url), "utf8");

test("the missing page links to the book independently of the requested path", () => {
    const nested = new URL("https://netbr3ak.github.io/Cook-book-Chronicles/recipes_list/missing/recipe.html");
    const paths = [...page.matchAll(/href="([^"]+)"/g)].map(match => match[1]);
    const links = paths.filter(path => path === "/Cook-book-Chronicles/");
    assert.ok(links.length > 0);
    assert.equal(new URL(links[0], nested).href, "https://netbr3ak.github.io/Cook-book-Chronicles/");
    assert.ok(paths.includes("/Cook-book-Chronicles/styles.css"));
    assert.doesNotMatch(page, /<script\b/i);
    assert.match(page, /<h1>Page not found<\/h1>/);
});
