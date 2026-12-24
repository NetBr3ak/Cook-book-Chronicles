/* Loaded before the first paint: theme, motion, and the dish that travels between pages. */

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
            const turning = latest = document.startViewTransition(change);
            turning.finished.finally(() => { if (turning === latest) delete root.dataset.turn; });
        });
        // While the theme changes the browser gives every press to the root, so the switch under the pointer is found here.
        root.addEventListener("click", ({ target, clientX, clientY }) => {
            if (target !== root) return;
            [motion, theme].find((button) => {
                const { left, right, top, bottom } = button.getBoundingClientRect();
                return clientX > left && clientX < right && clientY > top && clientY < bottom;
            })?.click();
        });
        darkSystem.addEventListener("change", show);
        lessMotion.addEventListener("change", show);
        show();
    });
})();
