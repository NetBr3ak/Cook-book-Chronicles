/* The recipe as lanes over time. Every length stands in the page; only the cook may set how long the rice cools. */
(() => {
    const lanes = document.querySelector(".lanes");
    const parts = [...lanes.querySelectorAll("[data-from]")];
    const cooling = document.querySelector(".cooling");
    const open = "open" in lanes.dataset;
    const total = Number(lanes.dataset.total);
    const pl = document.documentElement.lang === "pl", { clock } = WHEN;
    let cool = 0;
    try { cool = Math.min(90, Math.max(0, Number(localStorage.getItem("cook:cooling")) || 0)); } catch { /* It starts at nothing. */ }

    addEventListener("plan", ({ detail: { start, eat } }) => {
        // An unknown cooling time still takes a place in the picture, but moves no hour.
        const gap = open ? cool || 10 : 0;
        const now = (Date.now() - start) / 60000;
        lanes.style.setProperty("--all", total + gap);
        for (const part of parts) {
            const isCool = part.matches(".cool"), after = open && part.matches(".board");
            const from = Number(part.dataset.from), long = isCool ? gap : Number(part.dataset.len);
            const real = from + (after ? cool : 0);
            part.style.setProperty("--from", from + (after ? gap : 0));
            part.style.setProperty("--m", long);
            part.style.setProperty("--walked", isCool && !cool ? 0 : Math.max(0, Math.min(long, now - real)));
            part.classList.toggle("open", isCool && !cool);
            // Without a cooling time the rice has only a latest hour, and the cooling none.
            const at = open && !cool && isCool ? "" : (open && !cool && part.dataset.clock ? pl ? "przed " : "before " : "") + clock(new Date(+start + real * 60000));
            // Free time begins somewhere inside a step; only the recipe's own starts get an hour.
            if (!part.matches(".free")) roll(part.querySelector("time"), at);
            const own = part.dataset.clock && document.querySelector(`.path [data-clock="${part.dataset.clock}"] time`);
            if (own) roll(own, at);
        }
        roll(lanes.querySelector(".end time"), clock(eat));
    });

    if (!cooling) return dispatchEvent(new CustomEvent("cooling", { detail: 0 }));
    const show = () => {
        cooling.querySelector("output").value = cool ? `${cool} min` : pl ? "nie wiem" : "not set";
        for (const button of cooling.querySelectorAll("button")) {
            const next = cool + Number(button.dataset.cool);
            button.setAttribute("aria-disabled", next < 0 || next > 90);
        }
        dispatchEvent(new CustomEvent("cooling", { detail: cool }));
    };
    cooling.addEventListener("click", ({ target }) => {
        const button = target.closest("button");
        if (!button || button.getAttribute("aria-disabled") === "true") return;
        cool += Number(button.dataset.cool);
        try { localStorage.setItem("cook:cooling", cool); } catch { /* It holds for this page. */ }
        show();
    });
    show();
})();
