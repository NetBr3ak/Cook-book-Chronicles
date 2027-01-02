/* The clocks keep their deadlines, so a reload does not stop them. */
(() => {
    const { $, $$, pl, strip, status, stored, save, restore, progress, stayAwake } = COOK;
    const say = pl
        ? { start: "Start", pause: "Wstrzymaj", resume: "Wznów", again: "Jeszcze raz", reset: "Wyzeruj", step: "Krok", up: (m) => `minęło ${m} minut`, clock: "minutnik", sound: "Dźwięk", ask: "Włącz dźwięk", over: "Czas minął", of: "z" }
        : { start: "Start", pause: "Pause", resume: "Resume", again: "Again", reset: "Reset", step: "Step", up: (m) => `${m} minutes are up`, clock: "timer", sound: "Sound", ask: "Turn on sound", over: "Time is up", of: "of" };
    const table = $(".table"), clocks = $("ul", strip), [, soundButton] = $$("button", strip);

    const { title } = document;
    const running = new Set();
    let sound = KEEP.read("sound") !== "off", audio, asleep = false;

    // After a reload sound needs a press.
    const mute = () => sound && running.size > 0 && audio?.state !== "running";
    const showSound = () => {
        soundButton.setAttribute("aria-pressed", sound && !mute());
        $("span", soundButton).textContent = mute() ? say.ask : say.sound;
    };
    soundButton.hidden = false;
    soundButton.addEventListener("click", () => {
        if (!asleep) sound = !sound;
        KEEP.write("sound", sound ? "on" : "off");
        for (const tick of running) tick();
        showSound();
    });

    const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

    const back = () => {
        if (document.hidden) return;
        document.title = title;
        audio?.resume();
        for (const tick of running) tick();
    };
    // Sound may start only in a press; for touch that is its end.
    const press = ({ type }) => {
        if (/down/.test(type)) asleep = mute();
        if (running.size && !audio) {
            audio = new AudioContext();
            audio.addEventListener("statechange", showSound);
        }
        back();
    };
    for (const type of ["focus", "visibilitychange"]) addEventListener(type, back);
    for (const type of ["pointerdown", "pointerup", "keydown", "click"]) addEventListener(type, press);

    for (const leg of $$("[data-timer]")) {
        const li = leg.closest("li"), { name } = leg.dataset;
        const total = Number(leg.dataset.timer);
        const key = `clock:${leg.dataset.clock}`;
        const step = `${say.step} ${[...li.parentElement.children].indexOf(li) + 1}`;
        const box = document.createElement("div");
        box.className = "timer";
        box.id = leg.dataset.clock;
        box.setAttribute("role", "group");
        box.setAttribute("aria-label", `${name}, ${say.clock}, ${total / 60} min`);
        const stones = '<circle cx="50" cy="50" r="44" pathLength="100"/>';
        box.innerHTML = `<div class="dial"><svg viewBox="0 0 100 100" aria-hidden="true">${stones}${stones}</svg><svg viewBox="0 0 100 100" aria-hidden="true">${stones}</svg><output aria-live="off"></output><small></small></div><p><b>${name}</b> <time></time></p><button type="button"></button><button type="button" hidden>${say.reset}</button>`;
        leg.append(box);
        const [button, reset] = $$("button", box), out = $("output", box), walked = $("small", box);
        const chip = document.createElement("li");
        chip.innerHTML = `<a href="#${box.id}">${name} <b></b></a>`;
        const link = chip.firstChild;
        let id = null, deadline = 0, paused = 0, note = null, tone = null, due = 0;

        const hush = () => { tone?.stop(); note?.disconnect(); tone = note = null; };
        // A hidden tab ticks once a minute, so the audio clock rings. Sleep stops it, so each tick compares.
        const ring = () => {
            if (!audio) return;
            if (!sound) return hush();
            const at = audio.currentTime + (deadline - Date.now()) / 1000;
            if (note && Math.abs(at - due) < 0.3) return;
            hush();
            due = at;
            const from = Math.max(at, audio.currentTime);
            tone = audio.createOscillator();
            note = audio.createGain();
            note.gain.value = 0;
            for (const gap of [0, 0.3, 0.6]) {
                note.gain.setTargetAtTime(0.3, from + gap, 0.005);
                note.gain.setTargetAtTime(0, from + gap + 0.08, 0.03);
            }
            tone.frequency.value = 880;
            tone.connect(note).connect(audio.destination);
            tone.start(from);
            tone.stop(from + 1);
        };

        const show = (left) => {
            out.value = link.lastChild.textContent = mmss(left);
            box.style.setProperty("--walked", (total - left) / 60);
            walked.textContent = left < total ? `${Math.floor((total - left) / 60)} ${say.of} ${total / 60} min` : `${total / 60} min`;
        };
        const state = (label, on = false) => {
            button.textContent = label;
            reset.hidden = on || label === say.start;
            link.classList.toggle("up", label === say.again);
            if (label === say.start) chip.remove();
            else if (!chip.isConnected) clocks.append(chip);
            if (on) running.add(tick);
            else running.delete(tick);
            box.classList.toggle("on", on);
            showSound();
            table.classList.toggle("is-hot", running.size > 0);
        };
        const stop = (left, label) => {
            clearInterval(id);
            id = null;
            paused = 0;
            state(label);
            show(left);
        };
        const idle = () => stop(total, say.start);
        const finish = () => {
            stop(0, say.again);
            link.lastChild.textContent = say.over;
            document.title = status.textContent = `${step}: ${say.up(total / 60)}`;
        };
        const tick = () => {
            ring();
            const left = Math.ceil((deadline - Date.now()) / 1000);
            if (left > 0) return show(left);
            finish();
            progress();
        };
        const start = () => {
            status.textContent = "";
            state(say.pause, true);
            id = setInterval(tick, 250);
            tick();
        };
        const pause = (ms) => {
            hush();
            stop(Math.ceil(ms / 1000), say.resume);
            paused = ms;
        };

        reset.addEventListener("click", () => {
            hush();
            idle();
            status.textContent = "";
            save(key, null);
            button.focus();
            progress();
        });
        button.addEventListener("click", () => {
            if (id !== null) {
                const remaining = deadline - Date.now();
                if (remaining <= 0) return tick();
                save(key, -remaining);
                pause(remaining);
                return progress();
            }
            deadline = Date.now() + (paused || total * 1000);
            save(key, deadline);
            start();
            stayAwake();
            progress();
        });
        restore(() => {
            const saved = stored(key);
            if (saved === undefined && button.textContent) return;
            idle();
            deadline = Number(saved);
            if (!Number.isSafeInteger(deadline) || !deadline) return;
            if (deadline > Date.now()) start();
            else if (deadline > 0) finish();
            else if (deadline >= -total * 1000) pause(-deadline);
        });
        $(".done button").addEventListener("click", () => { hush(); idle(); save(key, null); progress(); });
    }
    progress();
})();
(() => {
    const { $, $$, pl } = COOK, lanes = $(".lanes");
    const parts = $$("[data-from]", lanes);
    const cooling = $(".cooling");
    const open = "open" in lanes.dataset;
    const total = Number(lanes.dataset.total);
    const { clock, day } = WHEN;
    let cool = WHEN.cooling();

    addEventListener("plan", ({ detail: { start, eat, meal, at, begin, end, cooking, now } }) => {
        const gap = open ? cool || 6 : 0, minute = (date) => (date - start) / 60000;
        const late = cooking ? minute(meal) - minute(eat) : 0;
        const wide = (minutes) => Math.round(Math.min(30, minutes));
        lanes.style.setProperty("--all", total + gap + wide(late));
        let n = 0, said = "", moved = 0;
        for (const part of parts) {
            const isCool = part.matches(".cool"), after = open && part.matches(".board"), free = part.matches(".free");
            const from = Number(part.dataset.from), long = isCool ? gap : Number(part.dataset.len);
            const real = from + (after ? cool : 0);
            const me = free ? open ? 0 : parts.length - 2 : n++;
            const shift = me < at ? 0 : me > at ? late : Math.min(late, Math.max(0, minute(begin) - real));
            part.style.setProperty("--from", from + (after ? gap : 0) + wide(shift));
            part.style.setProperty("--m", long);
            const gone = me < at && cooking ? long : me > at ? 0 : Math.max(0, Math.min(long, cooking ? long - (end - now) / 60000 : minute(now) - real));
            part.style.setProperty("--walked", isCool && !cool || part.matches(".open") ? 0 : gone);
            if (isCool) part.classList.toggle("open", !cool);
            const label = part.lastElementChild;
            if (gone && gone < long && !free && (!isCool || cool)) label.dataset.now = `${Math.floor(gone)} ${pl ? "z" : "of"} ${long} min`;
            else delete label.dataset.now;
            if (free) continue;
            const date = new Date(+start + (real + shift) * 60000), word = day(date, now, pl);
            const text = open && !cool && isCool ? "" : (word !== said ? `${word} ` : "") + (open && !cool && part.dataset.clock ? pl ? "przed " : "before " : "") + clock(date);
            said = word;
            roll($("time", part), text);
            const own = part.dataset.clock && $(`#${part.dataset.clock} time`);
            if (own) roll(own, text);
        }
        const word = day(meal, now, pl);
        roll($(".end time", lanes), (word && `${word} `) + clock(meal));
    });

    if (!cooling) return dispatchEvent(new CustomEvent("cooling", { detail: 0 }));
    const show = () => {
        const out = $("output", cooling), text = cool ? `${cool} min` : pl ? "nie wiem" : "not set";
        if (cool && parseInt(out.value)) roll(out, text);
        else out.value = text;
        for (const button of $$("button", cooling)) {
            const next = cool + Number(button.dataset.cool);
            button.setAttribute("aria-disabled", next < 0 || next > 60);
        }
        dispatchEvent(new CustomEvent("cooling", { detail: cool }));
    };
    cooling.addEventListener("click", ({ target }) => {
        const button = target.closest("button");
        if (!button || button.getAttribute("aria-disabled") === "true") return;
        cool += Number(button.dataset.cool);
        KEEP.write("cooling", cool);
        show();
    });
    show();
})();
/* The address #cook shows one step of the same list, as large as the window allows. */
(() => {
    const { $, $$, pl, icon, strip, status, steps, stored, save, progress, stayAwake } = COOK;
    const say = pl
        ? { back: "Wstecz", next: "Dalej", end: "Gotowe", shut: "Zamknij", step: (n) => `Krok ${n} z ${steps.length}`, eat: "Zjesz o", later: "Zjesz dopiero o" }
        : { back: "Back", next: "Next", end: "Done", shut: "Close", step: (n) => `Step ${n} of ${steps.length}`, eat: "Eat at", later: "Eat later, at" };
    const root = document.documentElement, list = $(".path"), items = [...list.children], done = $(".done");
    const open = () => location.hash === "#cook";
    let at = 0;

    const head = document.createElement("p");
    head.className = "head";
    head.innerHTML = `<span role="heading" aria-level="1"></span> <span></span>`;
    list.before(head);
    const button = (name, where) => {
        const el = document.createElement("button");
        el.type = "button";
        el.className = name;
        el.innerHTML = `${name === "shut" ? icon('<path d="M5 5l14 14m0-14l-14 14"/>') : ""}<span>${say[name]}</span>`;
        strip[where](el);
        return el;
    };
    const back = button("back", "prepend"), shut = button("shut", "append"), next = button("next", "append");

    const fit = () => {
        const label = $("label", items[at] ?? done);
        if (!open() || !label) return;
        let low = 20, high = 120;
        while (high - low > 1) {
            const size = (low + high) / 2;
            label.style.fontSize = `${size}px`;
            if (label.scrollHeight > label.clientHeight || label.scrollWidth > label.clientWidth) high = size;
            else low = size;
        }
        label.style.fontSize = `${low}px`;
    };
    const others = () => {
        for (const link of $$("li a", strip)) {
            const item = $(link.hash).closest("li");
            link.parentElement.hidden = open() && item === items[at] || $("input", item).checked && !$(".timer.on", item);
        }
    };
    addEventListener("cooking", others);
    const show = (to) => {
        root.toggleAttribute("data-back", to < at);
        at = to;
        others();
        items.forEach((item, n) => {
            item.classList.toggle("now", n === at);
            $("label", item).style.fontSize = "";
        });
        root.toggleAttribute("data-cook", open());
        root.toggleAttribute("data-end", at === items.length);
        list.ariaLive = open() ? "polite" : "off";
        if (!open()) return;
        save("view", at);
        status.textContent = "";
        back.setAttribute("aria-disabled", !at);
        next.hidden = at === items.length;
        next.textContent = at === items.length - 1 ? say.end : say.next;
        head.firstChild.textContent = at < items.length ? say.step(at + 1) : "";
        if (next.hidden) $(".done h2").focus();
        fit();
    };
    // Going on ticks the step, unless its clock still runs. The last press goes back to that clock.
    const go = () => {
        const clock = at === items.length - 1 && $(".timer.on");
        if (clock) {
            show(items.indexOf(clock.closest("li")));
            return $("button", clock).focus();
        }
        steps.slice(0, at + 1).forEach((input, n) => {
            if (input.checked || $(".timer.on", items[n])) return;
            input.checked = true;
            input.dispatchEvent(new Event("change"));
        });
        show(at + 1);
    };
    // A wet hand on the words must not tick the step.
    list.addEventListener("click", (event) => open() && event.target.closest("label") && event.preventDefault());
    next.addEventListener("click", go);
    back.addEventListener("click", () => at && show(at - 1));
    shut.addEventListener("click", () => location.replace("#directions"));
    addEventListener("keydown", ({ key, target }) => {
        if (!open() || target.matches("select")) return;
        if (key === "ArrowRight" && at < items.length) go();
        if (key === "ArrowLeft" && at) show(at - 1);
        if (key === "Escape") shut.click();
    });
    $(".done button").addEventListener("click", () => {
        if (!open()) return;
        show(0);
        next.focus();
    });

    addEventListener("plan", ({ detail }) => {
        head.lastChild.textContent = `${WHEN.phrase(detail.meal > detail.eat ? say.later : say.eat, WHEN.day(detail.meal, detail.now, pl))} ${WHEN.clock(detail.meal)}`;
    });
    new ResizeObserver(fit).observe($(".work"));
    document.fonts.ready.then(fit);

    const turn = () => {
        const was = root.hasAttribute("data-cook"), kept = stored("view");
        if (!open()) {
            if (!was) return;
            const item = items[at] ?? done;
            show(at);
            save("view", null);
            item.scrollIntoView({ block: "center" });
            return $("input, button", item).focus({ preventScroll: true });
        }
        const first = steps.findIndex((input) => !input.checked);
        show(kept ? Number(kept) : first < 0 ? 0 : first);
        next.focus({ preventScroll: true });
        stayAwake();
        progress();
    };
    addEventListener("hashchange", turn);
    turn();
    $("ul", strip).addEventListener("click", (event) => {
        const link = open() && event.target.closest("a");
        if (!link) return;
        event.preventDefault();
        show(items.indexOf($(link.hash).closest("li")));
    });
    progress();
})();
