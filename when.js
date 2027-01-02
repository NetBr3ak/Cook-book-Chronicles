const WHEN = (() => {
    const MINUTE = 60000;
    const clock = (date) => [date.getHours(), date.getMinutes()].map((part) => String(part).padStart(2, "0")).join(":");
    // The next time the clock shows this hour. Winter time repeats one that may still come today.
    const next = (hour, now) => {
        const [h, m] = hour.split(":").map(Number);
        const on = (day) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, h, m);
        const today = on(0), again = new Date(+today + 60 * MINUTE);
        return today > now ? today : again > now && clock(again) === hour ? again : on(1);
    };
    const plan = (hour, minutes, now, eat = next(hour, now)) => {
        const at = Math.floor(now / MINUTE) * MINUTE;
        const start = new Date(eat - minutes * MINUTE);
        const soonest = new Date(Math.ceil((at + minutes * MINUTE) / (15 * MINUTE)) * 15 * MINUTE);
        const late = start < at;
        // Out of reach, the plan is laid out for the hour that is offered.
        return { eat, start, soonest, late, wait: (start - at) / MINUTE, first: late ? new Date(soonest - minutes * MINUTE) : start, table: late ? soonest : eat };
    };
    // "ends" is when the clock of a part runs out.
    const follow = (parts, eat, now) => {
        const at = parts.findIndex((part) => !part.done);
        if (at < 0) return { at: parts.length, begin: now, end: now, meal: new Date(Math.max(eat, parts.at(-1).done)) };
        const { ends = 0 } = parts[at], begin = at ? parts[at - 1].done : ends ? Math.min(now, ends - parts[at].len * MINUTE) : +now;
        const rest = parts.slice(at + 1).reduce((sum, part) => sum + part.len, 0);
        const end = Math.max(begin + parts[at].len * MINUTE, ends, now);
        return { at, begin, end, meal: new Date(Math.max(eat, Math.floor(end / MINUTE + rest) * MINUTE)) };
    };
    // One row of the plan: how many minutes it moves and how many of them are done.
    const row = (n, from, len, { start, eat, meal, at, begin, end, cooking, now }) => {
        if (!cooking) return { shift: 0, done: 0 };
        const minute = (date) => (date - start) / MINUTE, late = minute(meal) - minute(eat);
        return {
            shift: n < at ? 0 : n > at ? late : Math.min(late, Math.max(0, minute(begin) - from)),
            done: n < at ? len : n > at ? 0 : Math.max(0, Math.min(len, len - (end - now) / MINUTE))
        };
    };
    const span = (minutes, pl) => {
        const h = Math.floor(minutes / 60), m = minutes % 60;
        return [h && `${h} ${pl ? "godz." : "hr"}`, (m || !h) && `${m} min`].filter(Boolean).join(" ");
    };
    const day = (date, now, pl) => {
        const count = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;
        const way = count(date) - count(now);
        if (!way) return "";
        if (way === 1) return pl ? "jutro" : "tomorrow";
        if (way === -1) return pl ? "wczoraj" : "yesterday";
        return date.toLocaleDateString(pl ? "pl" : "en-GB", { day: "numeric", month: "long" });
    };
    // "Zacznij o" and "jutro" make "Zacznij jutro o": the day stands before the last word.
    const phrase = (text, word) => word ? text.replace(/\s*(\S+\s*)$/, ` ${word} $1`) : text;
    // Cooked rice should not stand longer than an hour, so that hour is the plan until the cook sets less.
    const cooling = () => Math.min(60, Math.max(0, Number(KEEP.read("cooling") ?? 60) || 0));
    return { plan, follow, row, clock, span, day, phrase, cooling };
})();

const roll = (el, text) => {
    const was = el.textContent;
    if (was === text) return;
    el.textContent = text;
    if (!was || !roll.ready || document.documentElement.hasAttribute("data-still") || document.hidden) return;
    const cut = (value) => value.match(/\d⁄\d+|./g) ?? [];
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
        cell.animate({ transform: [`translateY(${way * 100}%)`, "none"] }, { duration: 320, delay: i * 25, fill: "backwards", easing: "cubic-bezier(.22, 1, .36, 1)" }).finished);
    // Plain text again, so that a screen reader and a copy get one number.
    Promise.allSettled(moves).then(() => { if (el.textContent === text) el.textContent = text; });
};

(() => {
    if (typeof document === "undefined") return;
    const pl = document.documentElement.lang === "pl";
    const { clock, day, phrase } = WHEN;
    const quarters = Array.from({ length: 96 }, (_, i) => clock(new Date(2000, 0, 1, 0, i * 15)));
    const blocks = [...document.querySelectorAll(".when")].map((block) => {
        const choice = block.querySelector("select"), out = block.querySelector("output"), button = document.createElement("button");
        button.type = "button";
        block.querySelector(".hint").append("");
        return { block, choice, out, button, hint: block.querySelector(".hint"), want: choice.previousSibling, ask: choice.previousSibling.data, before: out.previousElementSibling, start: out.previousElementSibling.textContent };
    });
    let hour = "19:00", extra, cook = null, meal = 0;
    // Back from a recipe, the browser may show the book as it was.
    const recall = () => {
        const kept = KEEP.read("eat");
        if (quarters.includes(kept)) hour = kept;
        extra = WHEN.cooling();
    };
    recall();

    const count = (block, now = new Date()) => WHEN.plan(hour, Number(block.dataset.total) + ("open" in block.dataset ? extra : 0), now, cook && meal ? new Date(meal) : undefined);
    const show = () => {
        const now = new Date();
        let first;
        meal = cook && (meal || Number(cook.stored("meal")));
        for (const { block, choice, out, button, hint, want, ask, before, start } of blocks) {
            const plan = count(block, now);
            if (cook && !meal) cook.save("meal", meal = +plan.eat);
            const cooking = Boolean(cook), late = plan.late && !cooking;
            const course = cooking ? WHEN.follow(cook.parts().map((part) => ({ ...part, len: part.len ?? extra })), plan.eat, now)
                : { start: plan.first, meal: late ? new Date(Math.ceil((+now + (plan.eat - plan.start)) / 60000) * 60000) : plan.eat };
            first ??= { ...plan, ...course, table: cooking ? course.meal : plan.table, cooking, now };
            // Summer time skips an hour, and the meal with it.
            choice.value = clock(plan.eat);
            want.data = phrase(plan.eat < now ? pl ? "Planowo o " : "I wanted to eat at " : ask, day(plan.eat, now, pl));
            const shown = cooking ? course.meal : plan.start, open = "open" in block.dataset && !extra;
            roll(out, clock(shown));
            before.textContent = phrase(cooking ? course.at === cook.parts().length ? pl ? "Gotowe o" : "Ready at" : pl ? "Zjesz o" : "You will eat at" : extra && block.dataset.open || start, day(shown, now, pl));
            out.classList.toggle("is-late", late);
            const over = cooking ? Math.round((course.meal - plan.eat) / 60000) : 0;
            const then = clock(plan.soonest);
            const text = cooking ? over ? `${WHEN.span(over, pl)} ${pl ? "później" : "later"}` : ""
                : late ? (pl ? `Na ${clock(plan.eat)} już za późno. ` : `Too late for ${clock(plan.eat)}. `)
                    + phrase(pl ? `Zacznij teraz, a zjesz ${open ? "po" : "o"}` : `Start now and eat ${open ? "after" : "at"}`, day(plan.soonest, now, pl)) + ` ${then}.`
                : open || day(plan.start, now) ? ""
                : plan.wait ? `Start ${pl ? "za" : "in"} ${WHEN.span(plan.wait, pl)}` : pl ? "Zacznij teraz" : "Start now";
            if (hint.firstChild.data !== text) hint.firstChild.data = text;
            button.textContent = `${pl ? "Ustaw" : "Set"} ${then}`;
            if (!late) button.remove();
            else if (!button.isConnected) hint.append(button);
        }
        dispatchEvent(new CustomEvent("plan", { detail: first }));
    };
    const set = (value) => {
        hour = value;
        KEEP.write("eat", value);
        if (cook) cook.save("meal", meal = +WHEN.plan(hour, 0, new Date()).eat);
        show();
    };
    for (const { block, choice, button } of blocks) {
        choice.replaceChildren(...quarters.map((quarter) => new Option(quarter)));
        choice.addEventListener("change", () => set(choice.value));
        button.addEventListener("click", () => {
            choice.focus();
            set(clock(count(block).soonest));
        });
    }
    addEventListener("cooking", ({ detail }) => { cook = detail; show(); });
    addEventListener("cooling", ({ detail }) => { extra = detail; show(); });
    addEventListener("pageshow", (event) => event.persisted && (recall(), show()));
    document.addEventListener("visibilitychange", () => document.hidden || show());
    setInterval(() => document.hidden || show(), 15000);
    show();
    addEventListener("load", () => { roll.ready = true; });
})();
