/* Steam over the dish: one fragment shader on one transparent canvas between the photograph and the words.
   30 frames a second at rest, every frame after a touch, none while hidden. Without WebGL2 the photograph stays alone. */

(() => {
    const root = document.documentElement;
    const tables = [...document.querySelectorAll(".table")];
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    const gl = canvas.getContext("webgl2", { antialias: false, depth: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
    if (!gl || !tables.length) return;

    const FRAGMENT = `#version 300 es
precision highp float;
in vec2 at; out vec4 colour;
uniform vec2 screen; uniform float time;
uniform vec4 dish;  // centre, soup line and half width in heights of the canvas; then the heat
uniform vec4 hand;  // pointer, and how far it pushes the air
uniform vec3 shade;
float hash(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float noise(vec2 p) {
    vec2 i = floor(p), f = p - i; f *= f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float cloud(vec2 p) {
    float sum = 0., part = .5;
    for (int i = 0; i < 4; i++) { sum += part * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; part *= .5; }
    return sum;
}
void main() {
    vec2 p = vec2(at.x * screen.x / screen.y, 1. - at.y), near = p - hand.xy;
    p -= hand.zw * exp(-dot(near, near) * 22.);
    float up = p.y - dish.y, wide = dish.z * (.62 + .35 * max(up, 0.));
    float across = (p.x - dish.x - .1 * up * sin(time * .17 + up * 2.6)) / wide;
    vec2 q = vec2(across * wide * 2.7, p.y * 1.35 - time * .11);
    vec2 bend = vec2(cloud(q + vec2(0, -time * .04)), cloud(q + vec2(5.2, 1.3 - time * .03)));
    float body = cloud(q * 1.15 + bend * 2.3 - vec2(0, time * .06));
    float thread = pow(1. - abs(2. * cloud(q * vec2(1.5, .8) + bend * 3.1) - 1.), 7.);
    float place = smoothstep(1.15, .1, abs(across)) * smoothstep(-.22, .12, up) * smoothstep(1.05, .1, up);
    float a = (smoothstep(.34, .78, body) * .8 + thread * .5 * smoothstep(.25, .6, body)) * place * dish.w;
    a = .43 * (1. - exp(-2.4 * a)) + (hash(gl_FragCoord.xy + time) - .5) / 160. * step(.004, a);
    // White over the food; over the table it takes the shade, because white steam on a white table is only its shadow.
    float reach = (p.x - dish.x) / dish.z, rim = dish.y + dish.z * (.47 - .39 * reach * reach);
    float table = smoothstep(-.03, .05, p.y - rim);
    a *= .55 + .45 * table;
    colour = vec4(mix(vec3(.96, .94, .9), shade, table) * a, a);
}`;
    const VERTEX = `#version 300 es
in vec2 corner; out vec2 at;
void main() { at = vec2(corner.x, -corner.y) * .5 + .5; gl_Position = vec4(corner, 0, 1); }`;
    const program = gl.createProgram();
    for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
        const shader = gl.createShader(kind);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    const place = {};

    let table, box, photo, scale = .3, asked = 0, drawn = 0, awake = 0, clock = 20, last = 0, heat = 0;
    const hand = { x: -9, y: 0, toX: 0, toY: 0, nowX: 0, nowY: 0 };

    // The table that fills more of the window has the steam.
    const settle = () => {
        const seen = tables.map((el) => {
            const { top, bottom } = el.getBoundingClientRect();
            const next = tables[tables.indexOf(el) + 1]?.getBoundingClientRect().top ?? innerHeight;
            return Math.min(bottom, next, innerHeight) - Math.max(top, 0);
        });
        const best = seen.indexOf(Math.max(...seen));
        if (table !== tables[best]) {
            table = tables[best];
            photo = table.querySelector(".dish");
            table.append(canvas);
            heat = 0;
            resize();
        }
        return Math.max(0, seen[best] / table.clientHeight);
    };
    const draw = () => {
        const dishBox = photo.getBoundingClientRect(), high = box.height, shade = getComputedStyle(root).getPropertyValue("--steam").split(" ");
        gl.uniform2f(place.screen, canvas.width, canvas.height);
        gl.uniform1f(place.time, clock);
        gl.uniform4f(place.dish, (dishBox.left + dishBox.width / 2 - box.left) / high, 1 - (dishBox.top - box.top + dishBox.height * .3) / high, dishBox.width / 2 / high, heat);
        gl.uniform4f(place.hand, hand.x, hand.y, hand.nowX, hand.nowY);
        gl.uniform3f(place.shade, ...shade.map(Number));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const wake = () => { awake = performance.now(); ask(); };
    const ask = () => { asked ||= requestAnimationFrame(frame); };
    const frame = (now) => {
        asked = 0;
        const share = settle();
        if (document.hidden || gl.isContextLost() || !share) return;
        const moves = !root.hasAttribute("data-still"), recent = now - awake < 300;
        if (moves || recent) ask();
        if (!recent && now - drawn < 30) return;
        const step = Math.min(100, now - last) / 1000, warm = Number(getComputedStyle(table).getPropertyValue("--heat"));
        const target = warm * Math.max(0, share * 2 - 1);
        heat += moves ? (target - heat) * (1 - Math.exp(-step * 2.2)) : target - heat;
        clock += moves ? step * (.7 + heat * .5) : 0;
        for (const axis of ["X", "Y"]) {
            hand[`now${axis}`] += (hand[`to${axis}`] - hand[`now${axis}`]) * (1 - Math.exp(-step * 7));
            hand[`to${axis}`] *= Math.exp(-step * 2.4);
        }
        last = drawn = now;
        box = table.getBoundingClientRect();
        draw();
    };
    const resize = () => {
        box = table.getBoundingClientRect();
        const density = Math.min(devicePixelRatio, 1.5) * scale;
        const fit = Math.min(1, Math.sqrt(1_600_000 / (box.width * box.height * density ** 2)));
        canvas.width = Math.max(1, Math.round(box.width * density * fit));
        canvas.height = Math.max(1, Math.round(box.height * density * fit));
        gl.viewport(0, 0, canvas.width, canvas.height);
        wake();
    };

    const begin = () => {
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
        gl.useProgram(program);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(gl.getAttribLocation(program, "corner"), 2, gl.FLOAT, false, 0, 0);
        for (const name of ["screen", "time", "dish", "hand", "shade"]) place[name] = gl.getUniformLocation(program, name);
        settle();
        // Small frames tell the cost of a full one. The first also prepares the program; an empty read shows what the reading costs.
        const spent = (paint) => {
            const from = performance.now();
            paint?.();
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
            return performance.now() - from;
        };
        spent(draw);
        const reading = spent();
        const cost = Math.max(.1, spent(draw) - reading) / scale ** 2;
        if (cost > 45) return canvas.remove();
        scale = Math.max(.5, Math.min(1, Math.sqrt(9 / cost)));
        resize();
        addEventListener("resize", resize);
        // A changed portion or an added ingredient lets out one breath.
        addEventListener("breath", () => { heat = Math.min(2.2, heat + .9); wake(); });
        addEventListener("scroll", wake, { passive: true });
        document.addEventListener("visibilitychange", wake);
        new MutationObserver(wake).observe(root, { attributes: true });
        addEventListener("pointermove", (event) => {
            const x = (event.clientX - box.left) / box.height, y = 1 - (event.clientY - box.top) / box.height;
            if (hand.x > -9) {
                const hold = (v) => Math.max(-.16, Math.min(.16, v));
                hand.toX = hold(hand.toX + (x - hand.x) * .9);
                hand.toY = hold(hand.toY + (y - hand.y) * .9);
            }
            hand.x = x;
            hand.y = y;
            wake();
        }, { passive: true });
    };
    // The shader compiles beside the page; asking for the result early would block it.
    const parallel = gl.getExtension("KHR_parallel_shader_compile");
    const wait = () => !parallel || gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR) ? begin() : requestAnimationFrame(wait);
    wait();
})();
