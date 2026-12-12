/* Stove-side controls. Progressive enhancement: every page reads correctly without this file. */

(() => {
    const list = document.querySelector(".ingredients[data-yield]");
    if (!list) return;

    const items = [...list.querySelectorAll("li[data-qty]")];
    const base = Number(list.dataset.yield);
    const noun = list.dataset.yieldNoun;
    const unitLabel = list.dataset.yieldLabel;
    const yieldOut = document.querySelector("[data-yield-out]");
    const seasoned = list.querySelector("[data-noscale]");

    // Keep a cooking session in this tab, not in a permanent cross-tab profile.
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

    const boxes = [...document.querySelectorAll("main input[type=checkbox]")].map((input) => {
        // The original label survives reordering; changed instructions start unchecked.
        const key = `check:${input.labels[0].textContent.trim().replace(/\s+/g, " ")}`;
        input.addEventListener("change", () => save(key, input.checked ? "1" : null));
        return { input, key };
    });

    let servings = base;
    let useMetric = false;

    /* ---- Servings and units ------------------------------------------- */

    const bar = document.createElement("div");
    bar.className = "cookbar";
    bar.innerHTML = `
        <div class="cookbar-group">
            <span class="label">${unitLabel}</span>
            <button class="ctl ctl--step" type="button" data-delta="-1"
                aria-label="Fewer ${unitLabel.toLowerCase()}">&minus;</button>
            <output class="cookbar-out" aria-live="polite"></output>
            <button class="ctl ctl--step" type="button" data-delta="1"
                aria-label="More ${unitLabel.toLowerCase()}">+</button>
        </div>
        <div class="cookbar-group">
            <span class="label">Units</span>
            <button class="ctl" type="button" data-units aria-pressed="false">Metric</button>
        </div>`;
    list.before(bar);

    const servingsOut = bar.querySelector(".cookbar-out");

    let note = null;
    if (seasoned) {
        note = document.createElement("p");
        note.className = "note";
        note.hidden = true;
        note.textContent = "Seasoning is held at the written amount. Taste as you go.";
        bar.after(note);
    }

    const render = () => {
        const factor = servings / base;
        for (const li of items) {
            const unit = li.dataset.unit;
            const qty = Number(li.dataset.qty) * (li.hasAttribute("data-noscale") ? 1 : factor);
            li.querySelector(".qty").textContent =
                (useMetric && QTY.metric(unit, qty)) || QTY.label(unit, qty);
            // Counted things carry their own plural ending: one avocado, two avocados.
            for (const s of li.querySelectorAll(".s")) s.hidden = qty <= 1;
        }
        servingsOut.value = String(servings);
        for (const button of bar.querySelectorAll("[data-delta]")) {
            const next = servings + Number(button.dataset.delta);
            button.setAttribute("aria-disabled", String(next < 1 || next > 24));
        }
        if (yieldOut) {
            yieldOut.textContent = noun
                ? `${servings} ${servings === 1 ? noun : `${noun}s`}`
                : String(servings);
        }
        if (note) note.hidden = servings === base;
    };

    /* ---- Screen wake lock: released whenever the tab hides ------------- */

    let wakeBtn = null;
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
            wakeBtn.textContent = "Screen lock blocked. Retry";
        }
    };

    if ("wakeLock" in navigator) {
        const group = document.createElement("div");
        group.className = "cookbar-group";
        group.innerHTML =
            `<button class="ctl" type="button" data-wake aria-pressed="false">Keep screen on</button>`;
        bar.append(group);
        wakeBtn = group.querySelector("button");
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
    restoreRecipe();
    restorers.push(restoreRecipe);

    /* ---- Per-step timers ---------------------------------------------- */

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

    for (const li of document.querySelectorAll(".steps li[data-timer]")) {
        const total = Number(li.dataset.timer);
        const step = [...li.parentElement.children].indexOf(li) + 1;
        const key = `timer:${total}:${li.querySelector("label").textContent.trim().replace(/\s+/g, " ")}`;
        const box = document.createElement("div");
        box.className = "timer";
        box.setAttribute("role", "group");
        box.setAttribute("aria-label", `Step ${step} timer`);
        box.innerHTML =
            `<button class="ctl" type="button"></button><span><output aria-live="off"></output><span role="status"></span></span><button class="ctl" type="button" hidden>Reset</button><progress aria-label="Step ${step} elapsed time" max="${total}" value="0" hidden></progress>`;
        li.querySelector(".step").append(box);

        const btn = box.querySelector("button");
        const reset = box.querySelector("button[hidden]");
        const progress = box.querySelector("progress");
        const out = box.querySelector("output");
        const message = box.querySelector("[role=status]");
        let id = null;
        let deadline = 0;
        let paused = 0;

        const idle = () => {
            clearInterval(id);
            id = null;
            paused = 0;
            reset.hidden = progress.hidden = true;
            btn.textContent = `Start ${mmss(total)}`;
            out.value = "";
            message.textContent = "";
            box.classList.remove("is-done");
        };

        const finish = () => {
            idle();
            box.classList.add("is-done");
            reset.hidden = progress.hidden = false;
            progress.value = total;
            message.textContent = `Step ${step}: time is up`;
        };

        const tick = () => {
            const left = Math.ceil((deadline - Date.now()) / 1000);
            if (left > 0) {
                out.value = mmss(left);
                progress.value = total - left;
                return;
            }
            finish();
            try { beep(); } catch { /* Audio may be unavailable. */ }
        };

        const start = () => {
            box.classList.remove("is-done");
            message.textContent = "";
            btn.textContent = "Pause";
            reset.hidden = progress.hidden = false;
            id = setInterval(tick, 250);
            tick();
        };

        const pause = (ms) => {
            idle();
            reset.hidden = progress.hidden = false;
            paused = ms;
            out.value = mmss(Math.ceil(ms / 1000));
            progress.value = total - ms / 1000;
            btn.textContent = "Resume";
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
                else finish(); // Show an elapsed timer without replaying its sound.
            } else if (Number.isSafeInteger(deadline) && deadline < 0 && deadline >= -total * 1000) {
                pause(-deadline);
            }
        };
        restoreTimer();
        restorers.push(restoreTimer);
    }

    /* ---- Ingredient and step cross-highlight --------------------------- */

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
