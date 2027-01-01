/* The leaf of the open book. The pages are ordinary HTML; only the sheet that turns is drawn, on a WebGL mesh that
   curls round a cylinder. The cylinder follows the finger. Without WebGL or without motion the pages change at once. */

(() => {
    const root = document.documentElement;
    const book = document.querySelector(".book");
    const spreads = [...book.querySelectorAll(".spread")];
    const tabs = [...book.querySelectorAll(".tabs a")];
    const wide = matchMedia("(min-width: 900px), (min-width: 640px) and (orientation: landscape)");
    const night = matchMedia("(prefers-color-scheme: dark)");
    const still = () => root.hasAttribute("data-still");
    let at = Math.max(0, spreads.findIndex((spread) => `#${spread.id}` === location.hash));

    const settle = () => {
        spreads.forEach((spread, i) => { spread.inert = i !== at; });
        tabs.forEach((tab, i) => i === at ? tab.setAttribute("aria-current", "true") : tab.removeAttribute("aria-current"));
    };
    const open = (next) => {
        const held = document.activeElement === tabs[next];
        at = next;
        settle();
        // The tab of the open page is hidden, so the hand stays on the tab of the other one.
        if (held) tabs[next ? 0 : 1].focus({ preventScroll: true });
        // The way back from a recipe leads to the page that was open.
        history.replaceState(null, "", at ? `#${spreads[at].id}` : location.pathname);
    };
    settle();
    if (location.hash) scrollTo(0, 0);

    /* Drawing of a page: the browser has laid it out, this only copies places, colours and words. */
    const RATIO = () => Math.min(devicePixelRatio, wide.matches ? 2 : 1.5);
    const paint = (page) => {
        const sheet = document.createElement("canvas"), pen = sheet.getContext("2d"), from = page.getBoundingClientRect(), ratio = RATIO();
        sheet.width = Math.round(from.width * ratio);
        sheet.height = Math.round(from.height * ratio);
        pen.scale(ratio, ratio);
        pen.translate(-from.left, -from.top);
        const block = (el, style, box) => {
            const line = parseFloat(style.borderTopWidth);
            pen.beginPath();
            pen.roundRect(box.left + line / 2, box.top + line / 2, box.width - line, box.height - line, Math.max(0, parseFloat(style.borderTopLeftRadius) - line / 2) || 0);
            pen.fillStyle = style.backgroundColor;
            pen.fill();
            if (!line) return;
            pen.lineWidth = line;
            pen.strokeStyle = style.borderTopColor;
            pen.stroke();
        };
        const write = (text, style, left, top) => {
            pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
            if ("letterSpacing" in pen) pen.letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
            pen.fillStyle = style.color;
            pen.fillText(text, left, top + pen.measureText(text).fontBoundingBoxAscent);
        };
        const range = document.createRange();
        const copy = (el) => {
            const style = getComputedStyle(el), box = el.getBoundingClientRect();
            if (!box.width) return;
            block(el, style, box);
            if (el.matches("img")) {
                if (!el.complete || !el.naturalWidth) return;
                const scale = Math.max(box.width / el.naturalWidth, box.height / el.naturalHeight), [x, y] = style.objectPosition.split(" ").map((v) => parseFloat(v) / 100);
                const w = el.naturalWidth * scale, h = el.naturalHeight * scale;
                pen.save();
                pen.beginPath();
                pen.rect(box.left, box.top, box.width, box.height);
                pen.clip();
                pen.drawImage(el, box.left + (box.width - w) * x, box.top + (box.height - h) * y, w, h);
                pen.restore();
            } else if (el.matches("select")) {
                // The same arrow as in styles.css.
                const em = parseFloat(style.fontSize), right = box.right - 2 - .34 * em, foot = box.top + 2 + .54 * (box.height - 4 - .23 * em) + .23 * em;
                pen.beginPath();
                pen.moveTo(right, foot - .23 * em);
                pen.lineTo(right - .46 * em, foot - .23 * em);
                pen.lineTo(right - .23 * em, foot);
                pen.fillStyle = style.color;
                pen.fill();
                return write(el.value, style, box.left + parseFloat(style.paddingLeft) + 2, box.top + (box.height - parseFloat(style.fontSize) * 1.41) / 2);
            }
            for (const node of el.childNodes) {
                if (node.nodeType === 1) copy(node);
                else if (node.nodeType === 3) for (const word of node.data.matchAll(/\S+/g)) {
                    range.setStart(node, word.index);
                    range.setEnd(node, word.index + word[0].length);
                    const place = range.getClientRects()[0];
                    if (place) write(word[0], style, place.left, place.top);
                }
            }
        };
        copy(page);
        return sheet;
    };

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    const gl = canvas.getContext("webgl2", { antialias: true, powerPreference: "low-power", failIfMajorPerformanceCaveat: false });

    /* A point q of the sheet with s = q.n - fold: before the fold it lies, then it goes round the cylinder, then it lies on its back. */
    const SHARED = `#version 300 es
precision highp float;
uniform vec2 view, origin, size; uniform vec3 fold; uniform float radius, side, flat_, dark;
const float PI = 3.14159265;
float away(vec2 q) { vec2 d = abs(q - size * .5) - size * .5; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
/* How dark the part that lies on its back makes the paper below at p. */
float under(vec2 p) {
    float roll = PI * radius, lift = 2. * radius;
    vec2 q = p + vec2(-.25, -.45) * lift;
    float s = fold.z + roll - dot(q, fold.xy);
    vec2 u = q + fold.xy * (2. * s - roll);
    return .42 * smoothstep(roll * .1, roll * .95, s) * (1. - smoothstep(-lift * .5, lift * .8 + 2., away(u))) * smoothstep(0., 6., radius);
}
/* And how dark it is beside the cylinder. */
float beside(vec2 p) {
    float t = dot(p, fold.xy) - fold.z;
    vec2 e = abs(p - size * .5) - size * .5;
    return smoothstep(-radius, 0., t) * .5 * (1. - smoothstep(radius * .6, radius * 2.8, t)) * (1. - smoothstep(0., 30., max(e.x, e.y))) * smoothstep(0., 6., radius);
}
float gutter(float x) { x /= size.x; return 1. - (.3 * (1. - smoothstep(0., .03, x)) + .12 * (1. - smoothstep(0., .12, x))); }
`;
    const SHADERS = {
        leaf: [`${SHARED}
in vec2 at; out vec2 q;
void main() {
    q = at * size;
    float s = dot(q, fold.xy) - fold.z, roll = PI * radius, z = 0.;
    float turn = clamp(s / radius, 0., PI);
    vec2 p = q;
    if (s > roll) { p -= fold.xy * (2. * s - roll); z = 2. * radius + .6; }
    else if (s > 0.) { p += fold.xy * (radius * sin(turn) - s); z = radius * (1. - cos(turn)); }
    vec2 middle = vec2(0., size.y * .5);
    p = middle + (p - middle) * (1. + z / 2600.);
    vec2 place = (vec2(p.x * side, p.y) + origin) / view * 2. - 1.;
    gl_Position = vec4(place.x, -place.y, -z / 1000., 1.);
}`, `${SHARED}
in vec2 q; out vec4 colour; uniform sampler2D front, back;
void main() {
    float turn = clamp((dot(q, fold.xy) - fold.z) / radius, 0., PI);
    if (flat_ > .5 && turn <= 0.) discard;
    vec2 uv = q / size;
    float up = cos(turn);
    vec2 face = side > 0. ? uv : vec2(1. - uv.x, uv.y), behind = vec2(1. - face.x, face.y);
    vec3 ink;
    if (up > 0.) ink = texture(front, face).rgb * (1. - under(q) * (1. - smoothstep(0., .9, turn))) * (mix(.68, 1., smoothstep(-.1, .9, up)) + .05 * smoothstep(.1, .5, turn) * (1. - smoothstep(.5, 1., turn)));
    else {
        float through = dot(texture(front, face, 1.5).rgb, vec3(.3, .6, .1));
        ink = texture(back, behind).rgb * mix(dark > .5 ? 1. : .9, 1., through);
        ink *= mix(.62, 1., smoothstep(0., .95, -up)) + .08 * (1. - smoothstep(0., .25, abs(up + .6)));
        // Dark paper shows its bend by the lamp on it, not by its shade.
        ink += dark * smoothstep(0., 6., radius) * vec3(.75, 1., .98) * (.05 + .1 * through + .17 * (1. - smoothstep(0., .5, abs(up + .55))));
    }
    colour = vec4(ink * gutter(q.x), 1.);
}`],
        shadow: [`${SHARED}
in vec2 at; out vec2 p;
void main() { vec2 w = at * view; p = vec2((w.x - origin.x) * side, w.y - origin.y); gl_Position = vec4(at.x * 2. - 1., 1. - at.y * 2., .9, 1.); }`,
        `${SHARED}
in vec2 p; out vec4 colour;
void main() { colour = vec4(.0, .035, .045, 1.) * max(under(p), flat_ > .5 && away(p) < 0. && dot(p, fold.xy) < fold.z + 2. ? 0. : beside(p)); }`],
    };
    const COLUMNS = 90, ROWS = 24;
    let programs, pages = new Map(), stale = true, box, leaf = null, asked = 0;

    const build = () => {
        programs = {};
        for (const [name, sources] of Object.entries(SHADERS)) {
            const program = gl.createProgram();
            sources.forEach((source, i) => {
                const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
                gl.shaderSource(shader, source);
                gl.compileShader(shader);
                gl.attachShader(program, shader);
            });
            gl.bindAttribLocation(program, 0, "at");
            gl.linkProgram(program);
            if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return programs = null;
            const places = {};
            for (const key of ["view", "origin", "size", "fold", "radius", "side", "flat_", "dark", "front", "back"]) places[key] = gl.getUniformLocation(program, key);
            programs[name] = { program, places };
        }
        const points = [], order = [];
        for (let y = 0; y <= ROWS; y++) for (let x = 0; x <= COLUMNS; x++) {
            points.push(x / COLUMNS, y / ROWS);
            if (x < COLUMNS && y < ROWS) {
                const i = y * (COLUMNS + 1) + x;
                order.push(i, i + 1, i + COLUMNS + 1, i + 1, i + COLUMNS + 2, i + COLUMNS + 1);
            }
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(order), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        pages = new Map();
        stale = true;
    };

    const MARGIN = 90;
    const measure = () => {
        const outer = book.getBoundingClientRect(), inner = spreads[at].getBoundingClientRect();
        box = { left: inner.left, top: inner.top - outer.top, width: wide.matches ? inner.width / 2 : inner.width, height: inner.height, view: root.clientWidth, tall: inner.height + 2 * MARGIN };
        const ratio = Math.min(RATIO(), Math.sqrt(3.2e6 / (box.view * box.tall)));
        canvas.width = Math.round(box.view * ratio);
        canvas.height = Math.round(box.tall * ratio);
        Object.assign(canvas.style, { left: `${-outer.left}px`, top: `${box.top - MARGIN}px`, width: `${box.view}px`, height: `${box.tall}px` });
    };
    const upload = (key, source) => {
        const texture = pages.get(key) ?? gl.createTexture();
        pages.set(key, texture);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        gl.generateMipmap(gl.TEXTURE_2D);
        for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    };
    const blank = () => {
        const sheet = document.createElement("canvas"), pen = sheet.getContext("2d");
        sheet.width = sheet.height = 4;
        pen.fillStyle = getComputedStyle(spreads[0]).backgroundColor;
        pen.fillRect(0, 0, 4, 4);
        return sheet;
    };
    const prepare = () => {
        if (!stale || !gl || gl.isContextLost()) return;
        if (!canvas.isConnected) book.append(canvas);
        measure();
        const [one, two] = spreads;
        upload("front", paint(wide.matches ? one.children[1] : one));
        upload("back", wide.matches ? paint(two.children[0]) : blank());
        stale = false;
    };

    /* Where the grabbed corner is gives the fold: its line halves the way, and it may never cross the spine. */
    const bend = ({ grip, hand }) => {
        const { width: w, height: h } = box;
        let x = w - hand.x, y = grip - hand.y;
        const gone = Math.hypot(x, y) || .001, done = Math.min(1, gone / (2 * w));
        const ease = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
        const radius = Math.max(.01, w * .24 / Math.PI * ease(gone / (w * .5)) * 1.5 * (1 - ease((done - .62) / .38)) + Math.min(gone * .14, 14) * (1 - ease(done * 3)));
        const reach = Math.min(w, (gone + Math.PI * radius) / 2);
        let tilt = Math.atan2(y, x), nx, ny;
        for (let i = 0; i < 24; i++, tilt *= .8) {
            nx = Math.cos(tilt);
            ny = Math.sin(tilt);
            if (Math.max(-grip * ny, (h - grip) * ny) <= w * nx - reach + .5) break;
            if (i === 23) { nx = 1; ny = 0; }
        }
        return { nx, ny, fold: w * nx + grip * ny - reach, radius };
    };
    const draw = () => {
        asked = 0;
        if (!programs || gl.isContextLost()) return;
        if (leaf?.step) leaf.step(performance.now());
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const page = spreads[at].children[leaf?.side < 0 ? 0 : 1];
        for (const el of book.querySelectorAll(".page")) if (el !== page) el.style.clipPath = "";
        if (!leaf) return page.style.clipPath = "";
        const { nx, ny, fold, radius } = bend(leaf), { width: w, height: h } = box;
        const spine = wide.matches ? box.left + w : box.left;
        for (const name of ["shadow", "leaf"]) {
            const { program, places } = programs[name];
            gl.useProgram(program);
            gl.uniform2f(places.view, box.view, box.tall);
            gl.uniform2f(places.origin, spine, MARGIN);
            gl.uniform2f(places.size, w, h);
            gl.uniform3f(places.fold, nx, ny, fold);
            gl.uniform1f(places.radius, radius);
            gl.uniform1f(places.side, leaf.side);
            gl.uniform1f(places.flat_, leaf.corner ? 1 : 0);
            gl.uniform1f(places.dark, (root.dataset.theme ? root.dataset.theme === "dark" : night.matches) ? 1 : 0);
            gl.uniform1i(places.front, 0);
            gl.uniform1i(places.back, 1);
            const faces = leaf.side > 0 ? ["front", "back"] : ["back", "front"];
            faces.forEach((face, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, pages.get(face)); });
            if (name === "shadow") { gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST); } else { gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); }
            gl.drawElements(gl.TRIANGLES, COLUMNS * ROWS * 6, gl.UNSIGNED_SHORT, 0);
        }
        if (leaf.corner) {
            // The lying part stays HTML, cut along the fold, a pixel under the sheet so that no seam shows.
            const right = Math.max(0, (fold + 1 - w * nx) / ny), foot = Math.max(0, (fold + 1 - h * ny) / nx);
            const cut = [[0, 0], [w, 0], [w, right], [foot, h], [0, h]].map(([px, py]) => `${leaf.side > 0 ? px : w - px}px ${py}px`);
            page.style.clipPath = `polygon(${cut.join()})`;
        } else page.style.clipPath = "";
        if (leaf?.step) ask();
    };
    const ask = () => { asked ||= requestAnimationFrame(draw); };

    /* While a sheet is in the air its own page is hidden, and the page below it shows. */
    const lift = (on) => {
        const [one, two] = spreads;
        for (const el of book.querySelectorAll(".is-off")) el.classList.remove("is-off");
        if (!on) return;
        if (!wide.matches) { if (at === 0) one.classList.add("is-off"); }
        else spreads[at].children[at ? 0 : 1].classList.add("is-off");
    };
    const inOut = (t) => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, out = (t) => 1 - (1 - t) ** 3;
    const resting = () => {
        const { width: w, height: h } = box, room = Math.min(w * .15, 84);
        return { x: w - room, y: h - room * .62 };
    };
    // At rest the corner of the page that can turn stands up a little.
    const rest = (time = 0) => {
        if (!programs || stale) return;
        lift(false);
        if (at && !wide.matches) { leaf = null; return ask(); }
        const end = resting(), from = { x: box.width, y: box.height }, begun = performance.now();
        leaf = { side: at ? -1 : 1, grip: box.height, hand: time ? from : end, corner: true };
        if (time) leaf.step = (now) => {
            const t = Math.min(1, (now - begun) / time);
            leaf.hand = { x: from.x + (end.x - from.x) * out(t), y: from.y + (end.y - from.y) * out(t) };
            if (t === 1) leaf.step = null;
        };
        ask();
    };
    /* From where the hand is to the other side, or back. On a phone the sheet always turns to the left and returns from there. */
    const fly = (to, time, curve) => {
        const w = box.width, back = !wide.matches && at === 1;
        const from = { ...leaf.hand }, begun = performance.now(), turned = to !== at;
        const end = { x: turned !== back ? -w : w, y: leaf.grip };
        const arc = Math.min(box.height * .16, Math.abs(end.x - from.x) * .12) * (leaf.grip > box.height / 2 ? -1 : 1);
        leaf.step = (now) => {
            const t = Math.min(1, (now - begun) / time), e = curve(t);
            leaf.hand = { x: from.x + (end.x - from.x) * e, y: from.y + (end.y - from.y) * e + arc * Math.sin(Math.PI * e) };
            if (t < 1) return;
            leaf = null;
            if (turned) open(to);
            rest(420);
            draw();
        };
        ask();
    };
    const take = (grip, hand) => {
        const back = !wide.matches && at === 1;
        leaf = { side: wide.matches && at ? -1 : 1, grip, hand: hand ?? { x: back ? -box.width : box.width, y: grip } };
        lift(true);
    };
    const ready = () => {
        if (still() || !programs || gl.isContextLost()) return false;
        prepare();
        return !stale;
    };
    const turn = (to) => {
        if (to < 0 || to >= spreads.length || (to === at && !leaf?.step)) return;
        if (!ready()) { leaf = null; lift(false); open(to); return rest(); }
        if (leaf?.step && !leaf.corner) return;
        if (to === at) return;
        take(box.height, leaf?.corner && wide.matches || leaf?.corner && !at ? leaf.hand : undefined);
        fly(to, 420, inOut);
    };

    tabs.forEach((tab, i) => tab.addEventListener("click", (event) => { event.preventDefault(); turn(i); }));
    addEventListener("keydown", (event) => {
        const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (!way || event.altKey || event.ctrlKey || event.metaKey || event.target.matches("select")) return;
        turn(at + way);
    });
    addEventListener("hashchange", () => {
        const i = spreads.findIndex((spread) => `#${spread.id}` === location.hash);
        if (i >= 0 && i !== at) turn(i);
    });

    /* The finger. A sideways move turns the sheet, an upright one scrolls the page. */
    let finger = null;
    book.addEventListener("pointerdown", (event) => {
        if (event.button || event.target.closest("a, button, select, label") || still()) return;
        finger = { id: event.pointerId, x: event.clientX, y: event.clientY, last: event.clientX, time: event.timeStamp, speed: 0, on: false };
    });
    addEventListener("pointermove", (event) => {
        if (event.pointerId !== finger?.id) return;
        const dx = event.clientX - finger.x, dy = event.clientY - finger.y;
        if (!finger.on) {
            if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) return finger = null;
            if (Math.abs(dx) < 8) return;
            if ((dx < 0 ? 1 : -1) + at < 0 || (dx < 0 ? 1 : -1) + at >= spreads.length || (leaf?.step && !leaf.corner) || !ready()) return finger = null;
            finger.on = true;
            finger.x = event.clientX;
            book.setPointerCapture(event.pointerId);
            const top = spreads[at].getBoundingClientRect().top, y = event.clientY - top;
            // Near the middle the sheet bends evenly; near a corner the corner comes first.
            finger.grip = y > box.height * .5 ? box.height : 0;
            finger.pull = y - finger.grip;
            take(finger.grip);
            const room = wide.matches ? finger.x - (at ? box.left : box.left + 2 * box.width) : finger.x - (at ? box.left + box.width * 1.02 : box.left - 20);
            finger.from = leaf.hand.x;
            finger.gain = 2 * box.width / Math.max(box.width * .5, wide.matches ? 2 * box.width - Math.abs(room) : Math.abs(room));
            return;
        }
        const way = wide.matches && at ? -1 : 1;
        finger.speed = finger.speed * .6 + .4 * (event.clientX - finger.last) / Math.max(1, event.timeStamp - finger.time);
        finger.last = event.clientX;
        finger.time = event.timeStamp;
        const x = finger.from + (event.clientX - finger.x) * way * finger.gain;
        leaf.hand = { x: Math.max(-box.width, Math.min(box.width, x)), y: finger.grip + (event.clientY - finger.y) * .6 + (finger.grip ? -1 : 1) * Math.min(Math.abs(event.clientX - finger.x) * .12, box.height * .12) };
        ask();
    });
    const release = (event) => {
        if (event.pointerId !== finger?.id) return;
        const { on, speed, x: fromX, y: fromY } = finger;
        finger = null;
        if (!on) {
            // A tap on the corner that stands up.
            const page = spreads[at].getBoundingClientRect(), near = Math.min(box?.width * .15, 84) || 0;
            const side = leaf?.corner && leaf.side < 0 ? fromX - page.left : page.right - fromX;
            if (leaf?.corner && event.type === "pointerup" && side < near && page.bottom - fromY < near) turn(at ? 0 : 1);
            return;
        }
        const to = at ? 0 : 1, way = wide.matches && at ? -1 : 1, back = !wide.matches && at === 1;
        const fast = Math.abs(speed) > .35, left = fast ? speed * way < 0 : leaf.hand.x < 0;
        const turned = left !== back, end = left ? -box.width : box.width;
        fly(turned && event.type !== "pointercancel" ? to : at, Math.max(180, 420 * Math.abs(end - leaf.hand.x) / (2 * box.width)), out);
    };
    for (const type of ["pointerup", "pointercancel"]) addEventListener(type, release);
    book.addEventListener("dragstart", (event) => event.target.matches("img") && event.preventDefault());

    if (!gl) return;
    build();
    canvas.addEventListener("webglcontextlost", (event) => { event.preventDefault(); leaf = null; programs = null; lift(false); for (const el of book.querySelectorAll(".page")) el.style.clipPath = ""; });
    canvas.addEventListener("webglcontextrestored", () => { build(); refresh(); });
    let waiting;
    const refresh = () => {
        stale = true;
        clearTimeout(waiting);
        waiting = setTimeout(() => {
            if (leaf?.step || finger?.on) return refresh();
            prepare();
            rest();
        }, 450);
    };
    for (const type of ["resize", "look"]) addEventListener(type, refresh);
    let words;
    addEventListener("plan", () => { if (words !== (words = book.textContent)) refresh(); });
    wide.addEventListener("change", () => { leaf = null; lift(false); draw(); });
    const begin = async () => {
        await Promise.allSettled([document.fonts.ready, ...[...book.querySelectorAll("img")].map((img) => img.decode())]);
        prepare();
        rest(still() ? 0 : 600);
    };
    if (document.readyState === "complete") begin();
    else addEventListener("load", begin);
})();
