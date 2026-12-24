/* Loaded before the first paint: the stored theme and motion, their switches, and the dish that travels between pages. */

(() => {
    const root = document.documentElement;
    const read = (key) => { try { return localStorage.getItem(`cook:${key}`); } catch { return null; } };
    const write = (key, value) => { try { localStorage.setItem(`cook:${key}`, value); } catch { /* It holds for this page. */ } };
    const lessMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const darkSystem = matchMedia("(prefers-color-scheme: dark)");

    const isDark = () => root.dataset.theme ? root.dataset.theme === "dark" : darkSystem.matches;
    const applyMotion = () => root.toggleAttribute("data-still", (read("motion") ?? (lessMotion.matches ? "still" : "")) === "still");
    const applyTheme = (theme) => {
        root.dataset.theme = theme;
        for (const meta of document.querySelectorAll("meta[name=theme-color]")) meta.content = theme === "dark" ? "#0a0807" : "#ebe6da";
    };
    if (read("theme")) applyTheme(read("theme"));
    applyMotion();
    root.dataset.js = "";
    lessMotion.addEventListener("change", applyMotion);

    /* ---- Page change: only the chosen dish travels --------------------- */

    const turn = ({ viewTransition }, url) => {
        if (!viewTransition) return;
        if (root.hasAttribute("data-still")) return viewTransition.skipTransition();
        const link = url && [...document.links].find((a) => a.href === url && a.closest(".table, .next"));
        const chosen = link?.closest(".table, .next").querySelector(".dish");
        if (!chosen) return;
        const dishes = document.querySelectorAll(".dish");
        for (const dish of dishes) dish.style.viewTransitionName = dish === chosen ? "dish" : "none";
        viewTransition.finished.finally(() => { for (const dish of dishes) dish.style.viewTransitionName = ""; });
    };
    addEventListener("pageswap", (event) => turn(event, event.activation?.entry.url));
    addEventListener("pagereveal", (event) => document.querySelector(".home") && turn(event, window.navigation?.activation?.from?.url));

    /* ---- Switches ------------------------------------------------------ */

    addEventListener("DOMContentLoaded", () => {
        const bar = document.querySelector(".bar");
        bar.insertAdjacentHTML("beforeend",
            `<button type="button" aria-label="Moving steam"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="on" d="M6 20c-4-6 4-10 0-16m6 16c-4-6 4-10 0-16m6 16c-4-6 4-10 0-16"/><path class="off" d="M6 20V4m6 16V4m6 16V4"/></svg></button>
            <button type="button" aria-label="Dark table"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="bowl" d="M2 9h20a10 10 0 0 1-20 0z"/></svg></button>`);
        const [motion, theme] = bar.querySelectorAll("button");
        const show = () => {
            motion.setAttribute("aria-pressed", String(!root.hasAttribute("data-still")));
            theme.setAttribute("aria-pressed", String(isDark()));
        };
        motion.addEventListener("click", () => {
            write("motion", root.hasAttribute("data-still") ? "moving" : "still");
            applyMotion();
            show();
        });
        theme.addEventListener("click", () => {
            const next = isDark() ? "light" : "dark";
            const change = () => { applyTheme(next); show(); };
            write("theme", next);
            if (!document.startViewTransition || root.hasAttribute("data-still")) return change();
            root.dataset.turn = "";
            document.startViewTransition(change).finished.finally(() => delete root.dataset.turn);
        });
        darkSystem.addEventListener("change", show);
        lessMotion.addEventListener("change", show);
        show();
    });
})();
