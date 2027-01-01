const QTY = (() => {
    // Polish: one, two to four, many, a part, one after a verb.
    const UNITS = {
        tsp: { en: ["teaspoon", "teaspoons"], pl: ["łyżeczka", "łyżeczki", "łyżeczek", "łyżeczki", "łyżeczkę"], ml: 4.92892 },
        tbsp: { en: ["tablespoon", "tablespoons"], pl: ["łyżka", "łyżki", "łyżek", "łyżki", "łyżkę"], ml: 14.7868 },
        cup: { en: ["cup", "cups"], ml: 236.588 },
        lb: { en: ["pound", "pounds"], g: 453.592 },
        bunch: { en: ["bunch", "bunches"], pl: ["pęczek", "pęczki", "pęczków", "pęczka"] },
        can: { en: ["can", "cans"], pl: ["puszka", "puszki", "puszek", "puszki", "puszkę"], whole: true },
        sheet: { en: ["sheet", "sheets"], pl: ["arkusz", "arkusze", "arkuszy", "arkusza"], whole: true },
        slice: { en: ["slice", "slices"], pl: ["plaster", "plastry", "plastrów", "plastra"], whole: true },
    };

    const FRACTIONS = [
        [1 / 24, "1⁄24"], [1 / 12, "1⁄12"],
        [1 / 8, "1⁄8"], [1 / 6, "1⁄6"], [1 / 4, "¼"], [1 / 3, "1⁄3"],
        [3 / 8, "3⁄8"], [1 / 2, "½"], [5 / 8, "5⁄8"], [2 / 3, "2⁄3"],
        [3 / 4, "¾"], [5 / 6, "5⁄6"], [7 / 8, "7⁄8"],
    ];

    const fmtQty = (n) => {
        if (n === 0) return "0";
        const whole = Math.floor(n);
        const rest = n - whole;
        if (rest > 0.94) return String(whole + 1);
        if (whole && rest < 0.06) return String(whole);
        const hit = FRACTIONS.reduce((best, f) =>
            Math.abs(rest - f[0]) < Math.abs(rest - best[0]) ? f : best);
        if (Math.abs(rest - hit[0]) > 0.055) return String(Math.round(n * 100) / 100);
        return whole ? `${whole} ${hit[1]}` : hit[1];
    };

    const metric = (unit, qty) => {
        const u = UNITS[unit];
        if (!u || !(u.ml || u.g)) return null;
        const raw = (u.ml || u.g) * qty;
        const step = raw < 20 ? 1 : raw < 100 ? 5 : 10;
        return `${Math.round(raw / step) * step} ${u.ml ? "ml" : "g"}`;
    };

    const form = (forms, qty) => {
        if (forms.length < 3) return forms[qty <= 1 ? 0 : 1];
        const n = Number(fmtQty(qty));
        if (!Number.isInteger(n)) return forms[3];
        return forms[n === 1 ? 0 : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 1 : 2];
    };

    const cook = (unit, qty, lang = "en", afterVerb = false) => {
        const u = UNITS[unit];
        if (!u) return fmtQty(qty);
        if (!u[lang]) return metric(unit, qty);
        const word = form(u[lang], qty);
        return `${fmtQty(qty)} ${afterVerb && word === u[lang][0] && u[lang][4] || word}`;
    };
    // What to buy: no shop sells half a can.
    const label = (unit, qty, ...rest) => cook(unit, UNITS[unit]?.whole ? Math.ceil(qty - 1e-9) : qty, ...rest);
    const buy = (unit, qty, lang) => UNITS[unit]?.whole && Math.abs(qty - Math.round(qty)) > 1e-9 ? label(unit, qty, lang, true) : "";

    // A can holds about 400 ml, as the list says.
    const litres = (cans, pl) => {
        const ml = cans * 400, l = Math.round(ml / 100) / 10;
        return ml < 950 ? `${Math.round(ml / 10) * 10} ml` : pl ? `${String(l).replace(".", ",")} l` : `${l} ${l === 1 ? "litre" : "litres"}`;
    };

    return { fmtQty, metric, label, cook, buy, litres, form };
})();
