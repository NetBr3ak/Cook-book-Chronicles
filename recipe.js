/* A recipe: amounts, ticks, the strip at the foot, the screen that stays on. */
const COOK = (() => {
    const pl = document.documentElement.lang === "pl";
    const say = pl
        ? { wake: "Nie gaś ekranu", awake: "Ekran nie zgaśnie", dark: "Przeglądarka nie zablokowała wygaszania. Ekran może zgasnąć.", ready: (t, n) => `Koniec o ${t}. Na stole: ${n}. Smacznego!` }
        : { wake: "Keep screen on", awake: "Screen stays on", dark: "The browser did not hold the screen. It may turn off.", ready: (t, n) => `Finished at ${t}. On the table: ${n}. Enjoy your meal!` };
    const $ = (selector, from = document) => from.querySelector(selector);
    const $$ = (selector, from = document) => [...from.querySelectorAll(selector)];
    const portions = $(".portions"), bar = $(".controls"), note = $(".note"), strip = $(".strip");
    const count = $("output", portions);
    const items = $$("[data-qty]");
    const base = Number(portions.dataset.yield);

    // One key for both languages. Keys of the first version held the address and the text of the step.
    const prefix = `cook:${document.body.dataset.recipe}:`;
    const stored = (key) => { try { return sessionStorage.getItem(prefix + key); } catch { return undefined; } };
    const save = (key, value) => {
        try {
            if (value === null) sessionStorage.removeItem(prefix + key);
            else sessionStorage.setItem(prefix + key, value);
        } catch { /* The current recipe still works without storage. */ }
    };
    try {
        const before = `cook:${location.pathname}:`;
        for (const old of Object.keys(sessionStorage).filter((key) => key.startsWith(before))) {
            const [name, seconds] = old.slice(before.length).split(":");
            const key = name === "timer" ? `clock:${$(`[data-timer="${seconds}"]`)?.dataset.clock}` : name;
            if (name !== "check" && stored(key) === null) save(key, sessionStorage.getItem(old));
            sessionStorage.removeItem(old);
        }
    } catch { /* No storage, nothing to move. */ }

    // Runs now, and again when the browser shows the page from its memory.
    const restore = (how) => {
        how();
        addEventListener("pageshow", (event) => event.persisted && how());
    };
    const breathe = () => dispatchEvent(new Event("breath"));

    const boxes = $$("main input[type=checkbox]").map((input) => {
        const item = input.closest("[data-qty]");
        const key = `check:${item ? item.dataset.ing : [...input.closest("ol").children].indexOf(input.closest("li")) + 1}`;
        return { input, key, step: !item };
    });
    const steps = boxes.filter((box) => box.step).map((box) => box.input);

    let servings = base, useMetric = false, cooking = false;

    const render = () => {
        const factor = servings / base;
        for (const { dataset } of items) {
            const { unit, ing } = dataset;
            const qty = dataset.qty * ("noscale" in dataset ? Math.min(1, factor) : factor);
            for (const out of $$(`[data-ing="${ing}"] .qty`)) {
                const text = (useMetric && QTY.metric(unit, qty)) || QTY.label(unit, qty, pl ? "pl" : "en", Boolean(out.closest(".path")));
                const [, number, word] = /^([\d.,\s¼½¾⁄]*[\d¼½¾])(.*)$/.exec(text);
                roll(out.firstChild, number);
                while (out.childNodes.length > 1) out.lastChild.remove();
                out.append(word);
                const rest = out.parentElement;
                for (const s of $$(".s", rest)) s.hidden = qty <= 1;
                for (const noun of $$(".noun", rest)) noun.textContent = QTY.form(noun.dataset.forms.split("|"), qty);
            }
        }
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

    // The binding at the foot of the window.
    const icon = (paths) => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
    strip.insertAdjacentHTML("beforeend", `<ul></ul><p class="say" role="status"></p>
        <button type="button" aria-pressed="false">${icon('<rect x="6" y="2.5" width="12" height="19" rx="2"/><path class="off" d="M3 3l18 18"/><path class="on" d="M12 9v5m-2.5-2.5h5"/>')}<span></span></button>
        <button type="button" hidden>${icon('<path d="M4 9.5v5h4l5 4.5v-14l-5 4.5z"/><path class="on" d="M16.5 9a4.5 4.5 0 0 1 0 6m2.5-8.5a8 8 0 0 1 0 11"/><path class="off" d="M17 9.5l5 5m0-5l-5 5"/>')}<span></span></button>`);
    const status = $(".say", strip), wakeButton = $("button", strip);

    const progress = () => {
        $$(".strip > a").forEach((link, i) => {
            const list = boxes.filter((box) => box.step === Boolean(i));
            $("span", link).textContent = `${list.filter((box) => box.input.checked).length}/${list.length}`;
        });
        const ready = steps.every((input) => input.checked);
        const done = $(".done");
        if (ready && !stored("ready")) save("ready", Date.now());
        if (!ready) save("ready", null);
        if (ready) {
            const at = WHEN.clock(new Date(Number(stored("ready")) || Date.now()));
            $("p", done).textContent = say.ready(at, `${servings} ${QTY.form(portions.dataset.forms.split("|"), servings)}`);
        }
        done.hidden = !ready;
        const now = steps.some((input) => input.checked) || $$("[data-clock]").some(({ dataset }) => stored(`clock:${dataset.clock}`));
        if (now !== cooking) dispatchEvent(new CustomEvent("cooking", { detail: cooking = now }));
    };
    for (const { input, key } of boxes) input.addEventListener("change", () => {
        save(key, input.checked ? "1" : null);
        if (input.checked) breathe();
        progress();
    });

    // The dish comes to the table when the last step is ticked.
    const served = $(".table .dish").cloneNode(true);
    served.setAttribute("aria-hidden", "true");
    $(".done").append(served);

    // The screen. The button says what is true now, not what was asked for.
    let lock = null, want = false;
    const showWake = () => {
        wakeButton.setAttribute("aria-pressed", Boolean(lock));
        $("span", wakeButton).textContent = lock ? say.awake : say.wake;
    };
    const wake = async () => {
        if (!want || lock || document.hidden) return;
        try {
            const given = await navigator.wakeLock.request("screen");
            if (!want || lock) return given.release();
            lock = given;
            status.textContent = "";
            given.addEventListener("release", () => { lock = null; showWake(); });
        } catch {
            want = false;
            status.textContent = say.dark;
        }
        showWake();
    };
    wakeButton.hidden = !("wakeLock" in navigator);
    wakeButton.addEventListener("click", () => {
        want = !lock;
        if (want) wake();
        else lock.release();
    });
    document.addEventListener("visibilitychange", wake);
    showWake();

    $(".done button").addEventListener("click", () => {
        for (const { input, key } of boxes) { input.checked = false; save(key, null); }
        status.textContent = "";
        progress();
        steps[0].focus();
    });

    restore(() => {
        const saved = Number(stored("servings"));
        if (Number.isInteger(saved) && saved >= 1 && saved <= 24) servings = saved;
        useMetric = stored("metric") === "1";
        $("[data-units]", bar).setAttribute("aria-pressed", useMetric);
        for (const { input, key } of boxes) {
            const checked = stored(key);
            if (checked !== undefined) input.checked = checked === "1";
        }
        render();
    });

    // Point at an ingredient and see where it is used.
    const main = $("main");
    const light = ({ target }) => {
        const token = target.closest?.("[data-ing]")?.dataset.ing;
        for (const el of $$("[data-ing]")) el.classList.toggle("is-lit", el.dataset.ing === token);
    };
    for (const type of ["pointerover", "focusin"]) main.addEventListener(type, light);
    main.addEventListener("pointerleave", () => light({ target: main }));

    return { $, $$, pl, strip, status, stored, save, restore, progress, stayAwake: () => { want = true; wake(); } };
})();
