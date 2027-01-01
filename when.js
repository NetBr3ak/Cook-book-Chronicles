/* When to start, counted back from the hour of the meal. WHEN is pure and checked by test/when.test.mjs. */

const WHEN = (() => {
    const MINUTE = 60000;
    // The next time the clock shows this hour. A start that has passed is late, and "soonest" is the meal if you begin now.
    const plan = (hour, minutes, now) => {
        const eat = new Date(now);
        eat.setHours(...hour.split(":").map(Number), 0, 0);
        if (eat <= now) eat.setDate(eat.getDate() + 1);
        const start = new Date(eat - minutes * MINUTE);
        const soonest = new Date(Math.ceil((+now + minutes * MINUTE) / (15 * MINUTE)) * 15 * MINUTE);
        return { eat, start, soonest, late: start < now, wait: Math.floor((start - now) / MINUTE) };
    };
    const clock = (date) => [date.getHours(), date.getMinutes()].map((part) => String(part).padStart(2, "0")).join(":");
    const span = (minutes, pl) => {
        const h = Math.floor(minutes / 60), m = minutes % 60;
        return [h && `${h} ${pl ? "godz." : "hr"}`, (m || !h) && `${m} min`].filter(Boolean).join(" ");
    };
    return { plan, clock, span };
})();

/* Digits that change roll, the rest of the number stays. */
const roll = (el, text) => {
    const was = el.textContent;
    if (was === text) return;
    el.textContent = text;
    if (!was || !roll.ready || document.documentElement.hasAttribute("data-still") || document.hidden) return;
    const cut = (value) => value.match(/\d⁄\d|./g) ?? [];
    const old = cut(was), next = cut(text), way = parseFloat(text) < parseFloat(was) ? -1 : 1;
    const digits = next.map((digit, i) => {
        const before = old[old.length - next.length + i] ?? "";
        if (before === digit) return digit;
        const cell = document.createElement("span");
        cell.className = "digit";
        cell.textContent = digit;
        cell.dataset.was = before;
        cell.style.setProperty("--way", way);
        return cell;
    });
    el.replaceChildren(...digits);
    const moves = digits.filter((cell) => cell.animate).map((cell, i) =>
        cell.animate({ transform: [`translateY(${way}em)`, "none"] }, { duration: 320, delay: i * 25, fill: "backwards", easing: "cubic-bezier(.22, 1, .36, 1)" }).finished);
    // Plain text again, so that a screen reader and a copy get one number.
    Promise.allSettled(moves).then(() => { if (el.textContent === text) el.textContent = text; });
};

(() => {
    if (typeof document === "undefined") return;
    const pl = document.documentElement.lang === "pl";
    const read = (key) => { try { return localStorage.getItem(`cook:${key}`); } catch { return null; } };
    const blocks = [...document.querySelectorAll(".when")];
    const { clock } = WHEN;
    const quarters = Array.from({ length: 96 }, (_, i) => clock(new Date(2000, 0, 1, 0, i * 15)));
    let hour = quarters.includes(read("eat")) ? read("eat") : "19:00";
    const before = new Map(blocks.map((block) => [block, block.querySelector("output").previousElementSibling.textContent]));
    let extra = 0, cooking = false;

    const show = () => {
        const now = new Date();
        let first;
        for (const block of blocks) {
            const minutes = Number(block.dataset.total) + extra;
            const plan = WHEN.plan(hour, minutes, now);
            first ??= plan;
            const choice = block.querySelector("select"), out = block.querySelector("output"), hint = block.querySelector(".hint");
            choice.value = hour;
            roll(out, clock(plan.start));
            if (block.dataset.open) out.previousElementSibling.textContent = extra ? block.dataset.open : before.get(block);
            out.classList.toggle("is-late", plan.late && !cooking);
            const day = plan.start.getDate() !== now.getDate();
            const text = cooking ? "" : plan.late
                ? pl ? `Na ${clock(plan.eat)} już za późno.` : `Too late for ${clock(plan.eat)}.`
                : day ? (pl ? "Jutro." : "Tomorrow.")
                : pl ? `Masz jeszcze ${WHEN.span(plan.wait, pl)}.` : `You have ${WHEN.span(plan.wait, pl)} until then.`;
            const open = "open" in block.dataset && !extra;
            const more = open && !cooking && !plan.late ? pl ? " Dolicz czas studzenia ryżu." : " Add the time the rice needs to cool." : "";
            if (hint.dataset.text !== text + more) {
                hint.dataset.text = hint.textContent = text + more;
                if (plan.late && !cooking) {
                    const button = document.createElement("button");
                    button.type = "button";
                    button.textContent = (pl ? `Zacznę teraz, zjem ${open ? "po" : "o"} ` : `Start now, eat ${open ? "after" : "at"} `) + clock(plan.soonest);
                    button.addEventListener("click", () => {
                        block.querySelector("select").focus();
                        set(clock(plan.soonest));
                    });
                    hint.append(button);
                }
            }
        }
        dispatchEvent(new CustomEvent("plan", { detail: first }));
    };
    const set = (value) => {
        hour = value;
        try { localStorage.setItem("cook:eat", value); } catch { /* It holds for this page. */ }
        show();
    };
    for (const block of blocks) {
        const choice = block.querySelector("select");
        choice.replaceChildren(...quarters.map((quarter) => new Option(quarter)));
        choice.addEventListener("change", () => set(choice.value));
    }
    addEventListener("cooking", ({ detail }) => { cooking = detail; show(); });
    addEventListener("cooling", ({ detail }) => { extra = detail; show(); });
    addEventListener("pageshow", (event) => event.persisted && show());
    document.addEventListener("visibilitychange", () => document.hidden || show());
    setInterval(() => document.hidden || show(), 15000);
    show();
    // What the page says at the start is not a change.
    addEventListener("load", () => { roll.ready = true; });
})();
