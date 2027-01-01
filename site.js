(() => {
    const root = document.documentElement;
    const pl = root.lang === "pl";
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

    for (const type of ["pageswap", "pagereveal"]) addEventListener(type, ({ viewTransition }) => {
        if (root.hasAttribute("data-still")) viewTransition?.skipTransition();
    });

    addEventListener("DOMContentLoaded", () => {
        const bar = document.querySelector(".bar");
        bar.insertAdjacentHTML("beforeend",
            `<button type="button" aria-label="${pl ? "Ruch" : "Motion"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="on" d="M8.5 5v14m7-14v14"/><path class="off" d="M8 5v14l11-7z"/></svg></button>
            <button type="button" aria-label="${pl ? "Ciemny motyw" : "Dark theme"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v5M4 16a8 8 0 0 1 16 0zM10 16a2 2 0 0 0 4 0"/><path class="off" d="M5 20l-1 2m8-2v2m7-2l1 2"/></svg></button>`);
        const [motion, theme] = bar.querySelectorAll("button");
        const show = () => {
            motion.setAttribute("aria-pressed", String(!root.hasAttribute("data-still")));
            theme.setAttribute("aria-pressed", String(isDark()));
            dispatchEvent(new Event("look"));
        };
        motion.addEventListener("click", () => {
            motionChoice = root.hasAttribute("data-still") ? "moving" : "still";
            write("motion", motionChoice);
            applyMotion();
            show();
        });
        theme.addEventListener("click", () => {
            const next = isDark() ? "light" : "dark";
            write("theme", next);
            applyTheme(next);
            show();
        });
        darkSystem.addEventListener("change", show);
        lessMotion.addEventListener("change", () => { applyMotion(); show(); });
        show();
    });
})();
