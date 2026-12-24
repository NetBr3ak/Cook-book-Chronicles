(() => {
    const table = document.querySelector(".table");
    const portions = document.querySelector(".portions");
    const count = portions.querySelector("output");
    const unitWord = portions.querySelector("span");
    const items = [...document.querySelectorAll("[data-qty]")];
    const base = Number(portions.dataset.yield);
    const noun = portions.dataset.noun;

    const prefix = `cook:${location.pathname}:`;
    const stored = (key) => {
        try { return sessionStorage.getItem(prefix + key); }
        catch { return undefined; } // Browsers can deny storage even for a readable page.
    };
    const save = (key, value) => {
        try {
            if (value === null) sessionStorage.removeItem(prefix + key);
            else sessionStorage.setItem(prefix + key, value);
        } catch { /* The current recipe still works without storage. */ }
    };
    const restorers = [];
    window.addEventListener("pageshow", (event) => {
        if (event.persisted) restorers.forEach((restore) => restore());
    });

    const breathe = () => dispatchEvent(new Event("breath"));
    const boxes = [...document.querySelectorAll("main input[type=checkbox]")].map((input) => {
        // The original label survives reordering; changed instructions start unchecked.
        const key = `check:${input.labels[0].textContent.trim().replace(/\s+/g, " ")}`;
        input.addEventListener("change", () => {
            save(key, input.checked ? "1" : null);
            if (input.checked) breathe();
        });
        return { input, key };
    });

    // Capture the original list items before the timer controls are inserted.
    for (const link of document.querySelectorAll("nav a")) {
        const list = document.querySelector(link.hash).closest("section");
        const inputs = [...list.querySelectorAll("input[type=checkbox]")];
        const update = () => {
            link.querySelector("span").textContent = inputs.filter(input => input.checked).length + "/" + inputs.length;
        };
        list.addEventListener("change", update);
        restorers.push(update);
    }

    let servings = base;
    let useMetric = false;
    let ready = false;

    // Servings and units

    const bar = document.querySelector(".controls");
    const note = document.querySelector(".note");

    const render = () => {
        const factor = servings / base;
        for (const li of items) {
            const { unit } = li.dataset;
            const qty = Number(li.dataset.qty) * (li.hasAttribute("data-noscale") ? 1 : factor);
            const text = (useMetric && QTY.metric(unit, qty)) || QTY.label(unit, qty);
            const out = li.querySelector(".qty");
            if (out.textContent !== text) {
                const [, number, word] = /^([\d.,\s¼½¾⁄]*[\d¼½¾])(.*)$/.exec(text);
                const strong = document.createElement("b");
                strong.textContent = number;
                out.replaceChildren(strong, word);
                if (ready) strong.className = "fresh";
            }
            for (const s of li.querySelectorAll(".s")) s.hidden = qty <= 1;
        }
        count.value = String(servings);
        unitWord.textContent = servings === 1 ? noun : `${noun}s`;
        table.style.setProperty("--servings", servings);
        for (const button of bar.querySelectorAll("[data-delta]")) {
            const next = servings + Number(button.dataset.delta);
            button.setAttribute("aria-disabled", String(next < 1 || next > 24));
        }
        note.classList.toggle("is-on", servings !== base);
    };

    // Screen wake lock: released whenever the tab hides

    const wakeBtn = bar.querySelector("[data-wake]");
    let lock = null;
    let wantWake = false;
    let wakeRequest = 0;

    const setWake = async (on) => {
        wantWake = on;
        const request = ++wakeRequest;
        wakeBtn.setAttribute("aria-pressed", String(on));
        wakeBtn.textContent = "Keep screen on";
        if (!on) {
            const activeLock = lock;
            lock = null;
            await activeLock?.release();
            return;
        }
        try {
            const requestedLock = await navigator.wakeLock.request("screen");
            if (request !== wakeRequest || !wantWake) {
                await requestedLock.release();
                return;
            }
            lock = requestedLock;
            lock.addEventListener("release", () => {
                if (lock !== requestedLock) return;
                lock = null;
                wakeBtn.setAttribute("aria-pressed", "false");
                if (document.visibilityState === "visible") wantWake = false;
            });
        } catch {
            if (request !== wakeRequest) return;
            wantWake = false;
            wakeBtn.setAttribute("aria-pressed", "false");
            wakeBtn.textContent = "The screen may turn off. Try again";
        }
    };

    wakeBtn.hidden = !("wakeLock" in navigator);
    if (!wakeBtn.hidden) {
        document.addEventListener("visibilitychange", () => {
            if (wantWake && !lock && document.visibilityState === "visible") setWake(true);
        });
    }

    bar.addEventListener("click", (event) => {
        const btn = event.target.closest("button");
        if (!btn || btn.getAttribute("aria-disabled") === "true") return;
        if (btn.dataset.delta) {
            servings = Math.min(24, Math.max(1, servings + Number(btn.dataset.delta)));
            save("servings", String(servings));
            breathe();
            render();
        } else if ("units" in btn.dataset) {
            useMetric = !useMetric;
            save("metric", useMetric ? "1" : null);
            btn.setAttribute("aria-pressed", String(useMetric));
            render();
        } else if ("wake" in btn.dataset) {
            setWake(!wantWake);
        }
    });

    const restoreRecipe = () => {
        const count = Number(stored("servings"));
        if (Number.isInteger(count) && count >= 1 && count <= 24) servings = count;
        const metric = stored("metric");
        if (metric !== undefined) useMetric = metric === "1";
        bar.querySelector("[data-units]").setAttribute("aria-pressed", String(useMetric));
        for (const { input, key } of boxes) {
            const checked = stored(key);
            if (checked !== undefined) input.checked = checked === "1";
        }
        render();
    };
    restorers.unshift(restoreRecipe);
    restorers.forEach(restore => restore());
    ready = true;

    // Per-step timers

    const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

    const beep = () => {
        if (!window.AudioContext) return;
        const ac = new AudioContext();
        const gain = ac.createGain();
        gain.gain.value = 0.0001;
        gain.connect(ac.destination);
        for (const at of [0, 0.3, 0.6]) {
            const osc = ac.createOscillator();
            osc.frequency.value = 880;
            osc.connect(gain);
            gain.gain.setValueAtTime(0.0001, ac.currentTime + at);
            gain.gain.exponentialRampToValueAtTime(0.3, ac.currentTime + at + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + 0.2);
            osc.start(ac.currentTime + at);
            osc.stop(ac.currentTime + at + 0.22);
        }
        setTimeout(() => ac.close(), 1400);
    };

    const running = new Set();

    for (const leg of document.querySelectorAll("[data-timer]")) {
        const li = leg.closest("li");
        const total = Number(leg.dataset.timer);
        const step = [...li.parentElement.children].indexOf(li) + 1;
        const key = `timer:${total}:${li.querySelector("label").textContent.trim().replace(/\s+/g, " ")}`;
        const box = document.createElement("div");
        box.className = "timer";
        box.setAttribute("role", "group");
        box.setAttribute("aria-label", `Step ${step} timer, ${total / 60} minutes`);
        box.innerHTML =
            `<output aria-live="off"></output><button type="button"></button><button class="quiet" type="button" hidden>Reset</button><span role="status"></span>`;
        leg.prepend(box);

        const [btn, reset] = box.querySelectorAll("button");
        const out = box.querySelector("output");
        const message = box.querySelector("[role=status]");
        let id = null;
        let deadline = 0;
        let paused = 0;

        const show = (left) => {
            out.value = mmss(left);
            leg.style.setProperty("--walked", (total - left) / 60);
        };

        const state = (label, on = false) => {
            btn.textContent = label;
            reset.hidden = label === "Start";
            if (on) running.add(leg);
            else running.delete(leg);
            table.classList.toggle("is-hot", running.size > 0);
        };

        const idle = () => {
            clearInterval(id);
            id = null;
            paused = 0;
            message.textContent = "";
            show(total);
            state("Start");
        };

        const finish = () => {
            idle();
            show(0);
            state("Again");
            message.textContent = `Step ${step}: ${total / 60} minutes are up`;
        };

        const tick = () => {
            const left = Math.ceil((deadline - Date.now()) / 1000);
            if (left > 0) return show(left);
            finish();
            try { beep(); } catch { /* Audio may be unavailable. */ }
        };

        const start = () => {
            message.textContent = "";
            state("Pause", true);
            id = setInterval(tick, 250);
            tick();
        };

        const pause = (ms) => {
            idle();
            paused = ms;
            show(Math.ceil(ms / 1000));
            state("Resume");
        };

        reset.addEventListener("click", () => {
            idle();
            save(key, null);
            btn.focus();
        });

        btn.addEventListener("click", () => {
            if (id !== null) {
                const remaining = deadline - Date.now();
                if (remaining <= 0) return tick();
                save(key, String(-remaining));
                return pause(remaining);
            }
            deadline = Date.now() + (paused || total * 1000);
            save(key, String(deadline));
            start();
        });

        const restoreTimer = () => {
            const saved = stored(key);
            if (saved === undefined && btn.textContent) return;
            idle();
            deadline = Number(saved);
            if (Number.isSafeInteger(deadline) && deadline > 0) {
                if (deadline > Date.now()) start();
                else finish(); // No sound for a time that passed before.
            } else if (Number.isSafeInteger(deadline) && deadline < 0 && deadline >= -total * 1000) {
                pause(-deadline);
            }
        };
        restoreTimer();
        restorers.push(restoreTimer);
    }

    // Ingredient and step cross-highlight

    const main = document.querySelector("main");
    let lit = [];

    const light = (token) => {
        if (lit[0]?.dataset.ing === token) return;
        for (const el of lit) el.classList.remove("is-lit");
        lit = token ? [...main.querySelectorAll(`[data-ing="${token}"]`)] : [];
        for (const el of lit) el.classList.add("is-lit");
    };

    const lightFrom = (event) => light(event.target.closest("[data-ing]")?.dataset.ing);

    main.addEventListener("pointerover", lightFrom);
    main.addEventListener("focusin", lightFrom);
    main.addEventListener("pointerleave", () => light());
    main.addEventListener("focusout", (event) => {
        if (!main.contains(event.relatedTarget)) light();
    });
})();
