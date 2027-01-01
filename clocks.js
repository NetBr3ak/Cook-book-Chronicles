/* A clock for every time that stands in a step. It keeps its deadline, so a reload does not stop it. */
(() => {
    const { $, $$, pl, strip, status, stored, save, restore, progress, stayAwake } = COOK;
    const say = pl
        ? { start: "Start", pause: "Wstrzymaj", resume: "Wznów", again: "Jeszcze raz", reset: "Wyzeruj", step: "Krok", up: (m) => `minęło ${m} minut`, clock: "minutnik", sound: "Dźwięk", over: "Czas minął" }
        : { start: "Start", pause: "Pause", resume: "Resume", again: "Again", reset: "Reset", step: "Step", up: (m) => `${m} minutes are up`, clock: "timer", sound: "Sound", over: "Time is up" };
    const table = $(".table"), clocks = $("ul", strip), [, soundButton] = $$("button", strip);

    let sound = true;
    $("span", soundButton).textContent = say.sound;
    soundButton.hidden = false;
    try { sound = localStorage.getItem("cook:sound") !== "off"; } catch { /* On for this page. */ }
    soundButton.setAttribute("aria-pressed", sound);
    soundButton.addEventListener("click", () => {
        sound = !sound;
        try { localStorage.setItem("cook:sound", sound ? "on" : "off"); } catch { /* It holds for this page. */ }
        soundButton.setAttribute("aria-pressed", sound);
        for (const ring of running) ring();
    });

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

    for (const leg of $$("[data-timer]")) {
        const li = leg.closest("li");
        const total = Number(leg.dataset.timer);
        const key = `clock:${leg.dataset.clock}`;
        const step = `${say.step} ${[...li.parentElement.children].indexOf(li) + 1}`;
        const box = document.createElement("div");
        box.className = "timer";
        box.id = leg.dataset.clock;
        box.setAttribute("role", "group");
        box.setAttribute("aria-label", `${leg.dataset.name}, ${say.clock}, ${total / 60} min`);
        box.innerHTML = `<time></time><output aria-live="off"></output><button type="button"></button><button type="button" hidden>${say.reset}</button>`;
        leg.append(box);
        const [button, reset] = $$("button", box), out = $("output", box);
        const chip = document.createElement("li");
        chip.innerHTML = `<a href="#${box.id}">${leg.dataset.name} <b></b></a>`;
        const link = chip.firstChild;
        let id = null, deadline = 0, paused = 0, note = null, due = 0;

        const hush = () => { note?.disconnect(); note = null; };
        // A hidden tab ticks once a minute, so the audio clock rings. Sleep stops it, so each tick compares.
        const ring = () => {
            if (!audio) return;
            if (!sound) return hush();
            const at = audio.currentTime + (deadline - Date.now()) / 1000;
            if (note && Math.abs(at - due) < 0.3) return;
            hush();
            due = at;
            const from = Math.max(at, audio.currentTime);
            const tone = audio.createOscillator();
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
        };
        const state = (label, on = false) => {
            button.textContent = label;
            reset.hidden = label === say.start;
            link.classList.toggle("up", label === say.again);
            if (label === say.start) chip.remove();
            else if (!chip.isConnected) clocks.append(chip);
            if (on) running.add(ring);
            else running.delete(ring);
            table.classList.toggle("is-hot", running.size > 0);
        };
        const idle = () => {
            clearInterval(id);
            id = null;
            paused = 0;
            show(total);
            state(say.start);
        };
        const finish = () => {
            idle();
            show(0);
            state(say.again);
            link.lastChild.textContent = say.over;
        };
        const tick = () => {
            ring();
            const left = Math.ceil((deadline - Date.now()) / 1000);
            if (left > 0) return show(left);
            finish();
            document.title = status.textContent = `${step}: ${say.up(total / 60)}`;
        };
        const start = () => {
            status.textContent = "";
            state(say.pause, true);
            id = setInterval(tick, 250);
            tick();
        };
        const pause = (ms) => {
            hush();
            idle();
            paused = ms;
            show(Math.ceil(ms / 1000));
            state(say.resume);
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
                return pause(remaining);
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
            else if (deadline > 0) finish(); // No sound for a time that passed before.
            else if (deadline >= -total * 1000) pause(-deadline);
        });
        $(".done button").addEventListener("click", () => { hush(); idle(); save(key, null); });
    }
    progress();
})();
