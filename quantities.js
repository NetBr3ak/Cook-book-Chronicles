/* Pure quantity maths for the servings scaler. No DOM. Checked by test/qty.test.mjs and test/polish.test.mjs. */

const QTY = (() => {
    // Polish forms: one, two to four, many, a part, and one after a verb.
    const UNITS = {
        tsp: { en: ["teaspoon", "teaspoons"], pl: ["łyżeczka", "łyżeczki", "łyżeczek", "łyżeczki", "łyżeczkę"], ml: 4.92892 },
        tbsp: { en: ["tablespoon", "tablespoons"], pl: ["łyżka", "łyżki", "łyżek", "łyżki", "łyżkę"], ml: 14.7868 },
        cup: { en: ["cup", "cups"], ml: 236.588 },
        lb: { en: ["pound", "pounds"], g: 453.592 },
        bunch: { en: ["bunch", "bunches"], pl: ["pęczek", "pęczki", "pęczków", "pęczka"] },
        can: { en: ["can", "cans"], pl: ["puszka", "puszki", "puszek", "puszki", "puszkę"], whole: true },
        sheet: { en: ["sheet", "sheets"], pl: ["arkusz", "arkusze", "arkuszy"], whole: true },
        slice: { en: ["slice", "slices"], pl: ["plaster", "plastry", "plastrów"], whole: true },
    };

    // Only fractions the site fonts carry: precomposed vulgar glyphs, else U+2044.
    const FRACTIONS = [
        [1 / 8, "1⁄8"], [1 / 6, "1⁄6"], [1 / 4, "¼"], [1 / 3, "1⁄3"],
        [3 / 8, "3⁄8"], [1 / 2, "½"], [5 / 8, "5⁄8"], [2 / 3, "2⁄3"],
        [3 / 4, "¾"], [5 / 6, "5⁄6"], [7 / 8, "7⁄8"],
    ];

    // A cookbook says "1 1/4", never "1.25".
    const fmtQty = (n) => {
        if (n === 0) return "0";
        const whole = Math.floor(n);
        const rest = n - whole;
        if (rest > 0.94) return String(whole + 1);
        // Below every fraction it reads "1/8 bunch", never "0.04 bunch" or nothing.
        if (rest < 0.06) return whole ? String(whole) : FRACTIONS[0][1];
        const hit = FRACTIONS.reduce((best, f) =>
            Math.abs(rest - f[0]) < Math.abs(rest - best[0]) ? f : best);
        if (Math.abs(rest - hit[0]) > 0.055) return String(Math.round(n * 100) / 100);
        return whole ? `${whole} ${hit[1]}` : hit[1];
    };

    // Volume and weight only. Cans, sheets and bare counts have no metric form.
    const metric = (unit, qty) => {
        const u = UNITS[unit];
        if (!u || !(u.ml || u.g)) return null;
        const raw = (u.ml || u.g) * qty;
        const step = raw < 20 ? 1 : raw < 100 ? 5 : 10;
        return `${Math.round(raw / step) * step} ${u.ml ? "ml" : "g"}`;
    };

    // The word follows the number that the reader sees, not the one before rounding.
    const form = (forms, qty) => {
        if (forms.length < 3) return forms[qty <= 1 ? 0 : 1];
        const n = Number(fmtQty(qty));
        if (!Number.isInteger(n)) return forms[3];
        return forms[n === 1 ? 0 : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 1 : 2];
    };

    // Whole units cannot be halved in a shop, so they round up. Polish kitchens have no cup and no pound.
    const label = (unit, qty, lang = "en", afterVerb = false) => {
        const u = UNITS[unit];
        if (!u) return fmtQty(qty);
        const n = u.whole ? Math.ceil(qty - 1e-9) : qty;
        if (!u[lang]) return metric(unit, n);
        const word = form(u[lang], n);
        return `${fmtQty(n)} ${afterVerb && word === u[lang][0] && u[lang][4] || word}`;
    };

    return { fmtQty, metric, label, form };
})();
