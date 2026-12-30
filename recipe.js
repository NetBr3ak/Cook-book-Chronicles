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

    const bar = document.querySelector(".controls");
    const note = document.querySelector(".note");

    const render = () => {
        const factor = servings / base;
        for (const li of items) {
            const { unit } = li.dataset;
            const qty = li.dataset.qty * ("noscale" in li.dataset ? Math.min(1, factor) : factor);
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
        count.value = servings;
        unitWord.textContent = servings === 1 ? noun : `${noun}s`;
        table.style.setProperty("--servings", servings);
        for (const button of bar.querySelectorAll("[data-delta]")) {
            const next = servings + Number(button.dataset.delta);
            button.setAttribute("aria-disabled", next < 1 || next > 24);
        }
        note.classList.toggle("is-on", servings !== base);
    };

    const wakeBtn = bar.querySelector("[data-wake]");
    let lock = null;
    let wantWake = false;
    let wakeRequest = 0;

    const setWake = async (on) => {
        wantWake = on;
        const request = ++wakeRequest;
        wakeBtn.setAttribute("aria-pressed", on);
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
                if (!document.hidden) wantWake = false;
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
            if (wantWake && !lock && !document.hidden) setWake(true);
        });
    }

    bar.addEventListener("click", (event) => {
        const btn = event.target.closest("button");
        if (!btn || btn.getAttribute("aria-disabled") === "true") return;
        if (btn.dataset.delta) {
            servings += Number(btn.dataset.delta);
            save("servings", servings);
            breathe();
            render();
        } else if ("units" in btn.dataset) {
            useMetric = !useMetric;
            save("metric", useMetric ? "1" : null);
            btn.setAttribute("aria-pressed", useMetric);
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
        bar.querySelector("[data-units]").setAttribute("aria-pressed", useMetric);
        for (const { input, key } of boxes) {
            const checked = stored(key);
            if (checked !== undefined) input.checked = checked === "1";
        }
        render();
    };
    restorers.unshift(restoreRecipe);
    restorers.forEach(restore => restore());
    ready = true;

    const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

    const { title } = document;
    const running = new Set();
    let audio;

    const back = () => {
        if (document.hidden) return;
        document.title = title;
        audio?.resume();
    };

    // Sound may start only in a press; for touch that is its end.
    const press = () => {
        if (running.size) audio ??= new AudioContext();
        back();
        for (const ring of running) ring();
    };

    for (const type of ["focus", "visibilitychange"]) addEventListener(type, back);
    for (const type of ["pointerdown", "pointerup", "keydown", "click"]) addEventListener(type, press);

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
        let sound = null;
        let due = 0;

        const hush = () => {
            sound?.disconnect();
            sound = null;
        };

        // A hidden tab ticks once a minute, so the audio clock rings. Sleep stops it, so each tick compares.
        const ring = () => {
            if (!audio) return;
            const at = audio.currentTime + (deadline - Date.now()) / 1000;
            if (sound && Math.abs(at - due) < 0.3) return;
            hush();
            due = at;
            const from = Math.max(at, audio.currentTime);
            const osc = audio.createOscillator();
            sound = audio.createGain();
            sound.gain.value = 0;
            for (const gap of [0, 0.3, 0.6]) {
                sound.gain.setTargetAtTime(0.3, from + gap, 0.005);
                sound.gain.setTargetAtTime(0, from + gap + 0.08, 0.03);
            }
            osc.frequency.value = 880;
            osc.connect(sound).connect(audio.destination);
            osc.start(from);
            osc.stop(from + 1);
        };

        const show = (left) => {
            out.value = mmss(left);
            leg.style.setProperty("--walked", (total - left) / 60);
        };

        const state = (label, on = false) => {
            btn.textContent = label;
            reset.hidden = label === "Start";
            if (on) running.add(ring);
            else running.delete(ring);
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
            ring();
            const left = Math.ceil((deadline - Date.now()) / 1000);
            if (left > 0) return show(left);
            finish();
            document.title = message.textContent;
        };

        const start = () => {
            message.textContent = "";
            state("Pause", true);
            id = setInterval(tick, 250);
            tick();
        };

        const pause = (ms) => {
            hush();
            idle();
            paused = ms;
            show(Math.ceil(ms / 1000));
            state("Resume");
        };

        reset.addEventListener("click", () => {
            hush();
            idle();
            save(key, null);
            btn.focus();
        });

        btn.addEventListener("click", () => {
            if (id !== null) {
                const remaining = deadline - Date.now();
                if (remaining <= 0) return tick();
                save(key, -remaining);
                return pause(remaining);
            }
            deadline = Date.now() + (paused || total * 1000);
            save(key, deadline);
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
