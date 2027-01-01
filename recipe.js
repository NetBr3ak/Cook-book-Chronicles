const COOK = (() => {
    const pl = document.documentElement.lang === "pl";
    const say = pl
        ? { wake: "Nie gaś ekranu", awake: "Ekran nie zgaśnie", dark: "Ta przeglądarka nie trzyma ekranu. Może zgasnąć.", locked: "Zablokowany telefon może nie zadzwonić.", end: "Koniec o", ready: (n) => `. Na stole: ${n}. Smacznego!` }
        : { wake: "Keep screen on", awake: "Screen stays on", dark: "The browser did not hold the screen. It may turn off.", locked: "A locked phone may not ring.", end: "Finished at", ready: (n) => `. On the table: ${n}. Enjoy your meal!` };
    const $ = (selector, from = document) => from.querySelector(selector);
    const $$ = (selector, from = document) => [...from.querySelectorAll(selector)];
    const portions = $(".portions"), bar = $(".controls"), note = $(".note"), strip = $(".strip");
    const count = $("output", portions);
    const items = $$("[data-qty]");
    const base = Number(portions.dataset.yield);

    const prefix = `cook:${document.body.dataset.recipe}:`;
    const stored = (key) => { try { return sessionStorage.getItem(prefix + key); } catch { return undefined; } };
    const save = (key, value) => {
        try {
            if (value === null) sessionStorage.removeItem(prefix + key);
            else sessionStorage.setItem(prefix + key, value);
        } catch { }
    };

    const restore = (how) => {
        how();
        addEventListener("pageshow", (event) => event.persisted && how());
    };
    const breathe = () => dispatchEvent(new Event("breath"));

    const boxes = $$("main input[type=checkbox]").map((input) => {
        const item = input.closest("[data-qty]"), { part, was } = input.closest(".leg")?.dataset ?? {};
        const key = `check:${item ? item.dataset.ing : [...input.closest("ol").children].indexOf(input.closest("li")) + 1}`;
        return { input, key, step: !item, part, was: was ?? input.labels[0].textContent.trim() };
    });
    const steps = boxes.filter((box) => box.step).map((box) => box.input);

    // Keys of the first version held the text of the step. One goes only when all that replace it are there.
    try {
        const before = `cook:${location.pathname}:`;
        for (const old of Object.keys(sessionStorage).filter((key) => key.startsWith(before))) {
            const [, name, rest] = /^(\w+):?(.*)$/s.exec(old.slice(before.length));
            const to = name === "check" ? boxes.filter((box) => box.step ? rest.startsWith(box.was) : rest === box.was).map((box) => box.key)
                : name === "timer" ? $$(`[data-timer="${parseInt(rest)}"]`).map((leg) => `clock:${leg.dataset.clock}`) : [name];
            for (const key of to) if (stored(key) === null) save(key, name === "check" ? Date.now() : sessionStorage.getItem(old));
            if (to.length && to.every(stored)) sessionStorage.removeItem(old);
        }
    } catch { }

    const lanes = $$(".lanes [data-from]:not(.free)");
    const parts = () => lanes.map((lane, n) => {
        const own = boxes.filter((box) => box.part === String(n)).map(({ input, at }) => input.checked && at);
        const ends = Number(stored(`clock:${lane.dataset.clock}`)) || 0;
        return { len: lane.matches(".cool") ? null : Number(lane.dataset.len), done: own.every(Boolean) && Math.max(...own), ends: ends < 0 ? Date.now() - ends : ends };
    });

    let servings = base, useMetric = false;

    const render = () => {
        const factor = servings / base;
        for (const { dataset } of items) {
            const { unit, ing } = dataset;
            const qty = dataset.qty * ("noscale" in dataset ? Math.min(1, factor) : factor);
            for (const out of $$(`[data-ing="${ing}"] .qty`)) {
                const text = (useMetric && QTY.metric(unit, qty)) || QTY.cook(unit, qty, pl ? "pl" : "en", Boolean(out.closest(".path")));
                const [, number, word] = /^([\d.,\s¼½¾⁄]*[\d¼½¾])(.*)$/.exec(text);
                roll(out.firstChild, number);
                while (out.childNodes.length > 1) out.lastChild.remove();
                out.append(word);
                const rest = out.parentElement;
                for (const s of $$(".s", rest)) s.hidden = qty <= 1;
                for (const noun of $$(".noun", rest)) noun.textContent = QTY.form(noun.dataset.forms.split("|"), qty);
            }
        }
        for (const item of items) {
            const { unit, qty } = item.dataset, buy = QTY.buy(unit, qty * factor, pl ? "pl" : "en");
            let tip = $(".buy", item);
            if (!tip && buy) $("label > span", item).append(tip = Object.assign(document.createElement("small"), { className: "buy" }));
            if (tip) tip.textContent = buy && ` ${pl ? "Kup" : "Buy"} ${buy}.`;
        }
        for (const out of $$(".litres")) out.textContent = `${pl ? "około" : "about"} ${QTY.litres(items.find((item) => item.dataset.unit === "can").dataset.qty * factor, pl)}`;
        $(".guess").hidden = servings === base;
        const many = ({ dataset }) => QTY.form(dataset.forms.split("|"), servings);
        roll(count, String(servings));
        $("output + span", portions).textContent = many(portions);
        for (const el of $$(".yield")) el.textContent = `${servings} ${many(el)}`;
        for (const button of $$("[data-delta]", bar)) {
            const next = servings + Number(button.dataset.delta);
            button.setAttribute("aria-disabled", next < 1 || next > 24);
        }
        note.classList.toggle("is-on", servings > base);
        progress();
    };

    bar.addEventListener("click", ({ target }) => {
        const button = target.closest("button");
        if (!button || button.getAttribute("aria-disabled") === "true") return;
        if (button.dataset.delta) {
            servings += Number(button.dataset.delta);
            save("servings", servings);
            breathe();
        } else {
            useMetric = !useMetric;
            save("metric", useMetric ? "1" : null);
            button.setAttribute("aria-pressed", useMetric);
        }
        render();
    });

    const icon = (paths) => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
    strip.insertAdjacentHTML("beforeend", `<ul></ul><p class="say" role="status"></p>
        <button type="button" aria-pressed="false">${icon('<rect x="6" y="2.5" width="12" height="19" rx="2"/><path class="off" d="M3 3l18 18"/><path class="on" d="M12 9v5m-2.5-2.5h5"/>')}<span></span></button>
        <button type="button" hidden>${icon('<path d="M4 9.5v5h4l5 4.5v-14l-5 4.5z"/><path class="on" d="M16.5 9a4.5 4.5 0 0 1 0 6m2.5-8.5a8 8 0 0 1 0 11"/><path class="off" d="M17 9.5l5 5m0-5l-5 5"/>')}<span></span></button>
        <small>${say.locked}</small>`);
    const status = $(".say", strip), wakeButton = $("button", strip);

    const progress = () => {
        $$(".strip > a").forEach((link, i) => {
            const list = boxes.filter((box) => box.step === Boolean(i));
            $("span", link).textContent = `${list.filter((box) => box.input.checked).length}/${list.length}`;
        });
        const done = $(".done");
        done.hidden = !steps.every((input) => input.checked);
        const end = new Date(Math.max(...boxes.map((box) => box.step ? box.at : 0)));
        if (!done.hidden) $("p", done).textContent = `${WHEN.phrase(say.end, WHEN.day(end, new Date(), pl))} ${WHEN.clock(end)}` + say.ready(`${count.textContent} ${$("output + span", portions).textContent}`);
        const cooking = steps.some((input) => input.checked) || lanes.some(({ dataset }) => stored(`clock:${dataset.clock}`));
        if (!cooking) save("meal", null);
        dispatchEvent(new CustomEvent("cooking", { detail: cooking ? { parts, stored, save } : null }));
    };
    for (const box of boxes) box.input.addEventListener("change", () => {
        const { input, key } = box;
        box.at = Date.now();
        save(key, input.checked ? box.at : null);
        if (input.checked) breathe();
        progress();
    });

    const served = $(".table .dish").cloneNode(true);
    served.setAttribute("aria-hidden", "true");
    $(".done").append(served);

    let lock = null, want = false, refused = false;
    const stayAwake = () => { want ||= !refused; wake(); };
    const showWake = () => {
        wakeButton.setAttribute("aria-pressed", Boolean(lock));
        $("span", wakeButton).textContent = lock ? say.awake : say.wake;
    };
    const wake = async () => {
        save("awake", want ? "1" : null);
        if (!want || lock || document.hidden) return;
        try {
            const given = await navigator.wakeLock.request("screen");
            if (!want || lock) return given.release();
            lock = given;
            status.textContent = "";
            given.addEventListener("release", () => { lock = null; showWake(); });
        } catch {
            want = !(refused = true);
            status.textContent = say.dark;
        }
        showWake();
    };
    wakeButton.hidden = !("wakeLock" in navigator);
    wakeButton.addEventListener("click", () => {
        want = !lock;
        lock?.release();
        wake();
    });
    document.addEventListener("visibilitychange", wake);
    want = stored("awake") === "1" && !wakeButton.hidden;
    showWake();
    // Some browsers hold the screen only after a press.
    if (want) wake().then(() => lock || addEventListener("pointerup", () => { refused = false; stayAwake(); }, { once: true }));

    $(".done button").addEventListener("click", () => {
        for (const { input, key } of boxes) { input.checked = false; save(key, null); }
        status.textContent = "";
        progress();
        if (steps[0].checkVisibility()) steps[0].focus();
    });

    restore(() => {
        const saved = Number(stored("servings"));
        if (Number.isInteger(saved) && saved >= 1 && saved <= 24) servings = saved;
        useMetric = stored("metric") === "1";
        $("[data-units]", bar).setAttribute("aria-pressed", useMetric);
        for (const box of boxes) {
            const at = stored(box.key);
            if (at !== undefined) box.input.checked = Boolean(box.at = Number(at));
        }
        render();
    });

    for (const [name, el] of [["--strip", strip], ["--list", $("#ingredients > div")]])
        new ResizeObserver(() => document.documentElement.style.setProperty(name, `${el.offsetHeight}px`)).observe(el);

    const main = $("main");
    const light = ({ target }) => {
        const token = location.hash !== "#cook" && target.closest?.("[data-ing]")?.dataset.ing;
        for (const el of $$("[data-ing]")) el.classList.toggle("is-lit", el.dataset.ing === token);
    };
    for (const type of ["pointerover", "focusin"]) main.addEventListener(type, light);
    main.addEventListener("pointerleave", () => light({ target: main }));

    return { $, $$, pl, strip, status, steps, stored, save, restore, progress, stayAwake };
})();
