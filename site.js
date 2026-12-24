/* Loaded before the first paint: theme, motion, and the dish that travels between pages. */

(() => {
    const root = document.documentElement;
    const read = (key) => { try { return localStorage.getItem(`cook:${key}`); } catch { return null; } };
    const write = (key, value) => { try { localStorage.setItem(`cook:${key}`, value); } catch { /* It holds for this page. */ } };
    const lessMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const darkSystem = matchMedia("(prefers-color-scheme: dark)");
    let motionChoice = read("motion");

    const isDark = () => root.dataset.theme ? root.dataset.theme === "dark" : darkSystem.matches;
    const applyMotion = () => root.toggleAttribute("data-still", motionChoice ? motionChoice === "still" : lessMotion.matches);
    const applyTheme = (theme) => {
        root.dataset.theme = theme;
        for (const meta of document.querySelectorAll("meta[name=theme-color]")) {
            meta.dataset.theme ??= meta.media.includes("dark") ? "dark" : "light";
            meta.media = meta.dataset.theme === theme ? "all" : "not all";
        }
    };
    if (read("theme")) applyTheme(read("theme"));
    applyMotion();
    root.dataset.js = "";
    lessMotion.addEventListener("change", applyMotion);

    /* ---- Page change: the chosen dish and its name travel --------------- */

    const turn = ({ viewTransition }, url) => {
        if (!viewTransition) return;
        if (root.hasAttribute("data-still")) return viewTransition.skipTransition();
        const chosen = [...document.querySelectorAll(".go")].find((link) => link.href === url)?.parentElement;
        if (!chosen) return;
        const named = [...document.querySelectorAll(".dish, h1, h2")];
        for (const el of named) el.style.viewTransitionName = el.parentElement !== chosen ? "none" : el.matches(".dish") ? "dish" : "name";
        viewTransition.finished.finally(() => { for (const el of named) el.style.viewTransitionName = ""; });
    };
    addEventListener("pageswap", (event) => turn(event, event.activation?.entry.url));
    addEventListener("pagereveal", (event) => document.querySelector(".home") && turn(event, window.navigation?.activation?.from?.url));

    /* ---- Switches ------------------------------------------------------ */

    addEventListener("DOMContentLoaded", () => {
        const bar = document.querySelector(".bar");
        bar.insertAdjacentHTML("beforeend",
            `<button type="button" aria-label="Motion"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="on" d="M8 5v14m8-14v14"/><path class="off" d="M7 5v14l12-7z"/></svg></button>
            <button type="button" aria-label="Dark theme"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="bowl" d="M2 9h20a10 10 0 0 1-20 0z"/></svg></button>`);
        const [motion, theme] = bar.querySelectorAll("button");
        let latest;
        const show = () => {
            motion.setAttribute("aria-pressed", String(!root.hasAttribute("data-still")));
            theme.setAttribute("aria-pressed", String(isDark()));
        };
        motion.addEventListener("click", () => {
            motionChoice = root.hasAttribute("data-still") ? "moving" : "still";
            write("motion", motionChoice);
            applyMotion();
            show();
        });
        theme.addEventListener("click", () => {
            const next = isDark() ? "light" : "dark";
            const change = () => { applyTheme(next); show(); };
            write("theme", next);
            if (!document.startViewTransition || root.hasAttribute("data-still")) return change();
            root.dataset.turn = "";
            const turning = latest = document.startViewTransition(change);
            turning.finished.finally(() => { if (turning === latest) delete root.dataset.turn; });
        });
        // While the theme changes, every press lands on the root. The bar lies over the page; a table in the list is one link.
        root.addEventListener("click", ({ target, clientX: x, clientY: y }) => {
            if (target !== root) return;
            const under = (el) => {
                const box = el.getBoundingClientRect();
                return x > box.left && x < box.right && y > box.top && y < box.bottom;
            };
            const hit = [...(under(bar) ? bar : document).querySelectorAll("a, button, label, article, aside")].find(under);
            (hit?.querySelector(".go") ?? hit)?.click();
        });
        darkSystem.addEventListener("change", show);
        lessMotion.addEventListener("change", show);
        show();
    });
})();
