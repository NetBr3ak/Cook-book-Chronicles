/* The air of the table: steam over a hot dish, and the light of a window on the lacquer beside it. One canvas
   between the dish and the words: 30 frames a second, every frame after a touch, none while hidden. */

(() => {
    const root = document.documentElement;
    const tables = [...document.querySelectorAll(".table")];
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    const gl = canvas.getContext("webgl2", { antialias: false, depth: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
    if (!gl) return;

    const FRAGMENT = `#version 300 es
precision highp float;
in vec2 at; out vec4 colour;
uniform vec2 screen; uniform float time;
uniform vec4 dish;  // centre and radius in heights of the canvas; then the heat
uniform vec4 hand;  // pointer, and how far it pushes the air
uniform float light;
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
float steam(vec2 p) {
    float up = (p.y - dish.y) / dish.z, wide = .74 + .16 * max(up, 0.);
    float across = (p.x - dish.x) / dish.z / wide - .12 * up * sin(time * .17 + up * 1.4);
    vec2 q = vec2(across * wide * dish.z * 2.7, p.y * 1.35 - time * .11);
    vec2 bend = vec2(cloud(q + vec2(0, -time * .04)), cloud(q + vec2(5.2, 1.3 - time * .03)));
    float body = cloud(q * 1.15 + bend * 2.3 - vec2(0, time * .06));
    float thread = pow(1. - abs(2. * cloud(q * vec2(1.5, .8) + bend * 3.1) - 1.), 7.);
    float place = smoothstep(1., .25, abs(across)) * smoothstep(-.8, .1, up) * smoothstep(1.9, .3, up);
    float a = (smoothstep(.34, .78, body) * .8 + thread * .5 * smoothstep(.25, .6, body)) * place * dish.w;
    return mix(.34, .44 + light * .9, smoothstep(.5, 1., distance(p, dish.xy) / dish.z)) * (1. - exp(-2.2 * a));
}
float window(vec2 p) {
    float x = p.x + p.y * .62 + .07 * noise(p * 1.7 + time * .03) - .84 - .22 * sin(time * .045);
    float pane = smoothstep(.31, .295, abs(x)) - smoothstep(.022, .012, abs(x - .06));
    return pane * smoothstep(1., .7, p.y) * (.4 + .6 * p.y);
}
void main() {
    vec2 p = vec2(at.x * screen.x / screen.y, at.y), near = p - hand.xy;
    vec2 air = p - hand.zw * exp(-dot(near, near) * 22.);
    float outside = smoothstep(0., 2.5 / screen.y, distance(p, dish.xy) - dish.z);
    float a = dish.w > .004 ? steam(air) : 0., shine = window(p) * light * outside;
    a += shine * (1. - a);
    a += (hash(gl_FragCoord.xy + time) - .5) / 200. * step(.004, a);
    colour = vec4(vec3(1., .985, .955) * a, a);
}`;
    const VERTEX = `#version 300 es
out vec2 at;
void main() { at = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(at * 2. - 1., 0, 1); }`;
    const program = gl.createProgram();
    for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
        const shader = gl.createShader(kind);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    const place = {};

    let table, box, scale = .3, asked = 0, drawn = 0, awake = 0, clock = 20, last = 0;
    const air = { heat: 0, light: 0 };
    const hand = { x: -9, y: 0, toX: 0, toY: 0, nowX: 0, nowY: 0 };

    // The table that fills more of the window has the air.
    const settle = () => {
        const seen = tables.map((el) => {
            const { top, bottom } = el.getBoundingClientRect();
            return Math.min(bottom, innerHeight) - Math.max(top, 0);
        });
        const best = seen.indexOf(Math.max(...seen));
        if (table !== tables[best]) {
            table = tables[best];
            table.append(canvas);
            air.heat = air.light = 0;
            resize();
        }
        return Math.max(0, seen[best] / table.clientHeight);
    };
    const draw = () => {
        const dish = table.querySelector(".dish").getBoundingClientRect(), high = box.height, radius = dish.width / 2;
        gl.uniform2f(place.screen, canvas.width, canvas.height);
        gl.uniform1f(place.time, clock);
        gl.uniform4f(place.dish, (dish.left + radius - box.left) / high, 1 - (dish.top + radius - box.top) / high, radius / high, air.heat);
        gl.uniform4f(place.hand, hand.x, hand.y, hand.nowX, hand.nowY);
        gl.uniform1f(place.light, air.light);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const wake = () => { awake = performance.now(); ask(); };
    const ask = () => { asked ||= requestAnimationFrame(frame); };
    const frame = (now) => {
        asked = 0;
        if (!canvas.isConnected) return;
        const share = settle();
        if (document.hidden || gl.isContextLost() || !share) return;
        const moves = !root.hasAttribute("data-still"), recent = now - awake < 300;
        if (moves || recent) ask();
        if (!recent && now - drawn < 30) return;
        const step = Math.min(100, now - last) / 1000, style = getComputedStyle(table);
        for (const kind of ["heat", "light"]) {
            const target = Number(style.getPropertyValue(`--${kind}`)) * Math.max(0, share * 2 - 1);
            air[kind] += moves ? (target - air[kind]) * (1 - Math.exp(-step * 2.2)) : target - air[kind];
        }
        clock += moves ? step * (.7 + air.heat * .5) : 0;
        for (const axis of ["X", "Y"]) {
            hand[`now${axis}`] += (hand[`to${axis}`] - hand[`now${axis}`]) * (1 - Math.exp(-step * 7));
            hand[`to${axis}`] *= Math.exp(-step * 2.4);
        }
        last = drawn = now;
        box = canvas.getBoundingClientRect();
        draw();
    };
    const resize = () => {
        box = canvas.getBoundingClientRect();
        const density = Math.min(Math.min(devicePixelRatio, 1.5) * scale, Math.sqrt(1.6e6 / (box.width * box.height)));
        canvas.width = box.width * density;
        canvas.height = box.height * density;
        gl.viewport(0, 0, canvas.width, canvas.height);
        wake();
    };

    const begin = () => {
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
        gl.useProgram(program);
        for (const name of ["screen", "time", "dish", "hand", "light"]) place[name] = gl.getUniformLocation(program, name);
        settle();
        draw();
        const first = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        until(() => gl.getSyncParameter(first, gl.SYNC_STATUS) === gl.SIGNALED, start);
    };
    const start = () => {
        // Three small frames tell the cost of a full one; an empty read shows what the reading costs.
        const spent = (paint) => {
            const from = performance.now();
            paint?.();
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
            return performance.now() - from;
        };
        const reading = spent(), cost = Math.max(.1, Math.min(...[draw, draw, draw].map(spent)) - reading) / scale ** 2;
        if (cost > 45) return canvas.remove();
        scale = Math.max(.5, Math.min(1, Math.sqrt(9 / cost)));
        resize();
        addEventListener("resize", resize);
        // Only a hot dish breathes out.
        addEventListener("breath", () => { if (air.heat > .1) air.heat = Math.min(2.2, air.heat + .9); wake(); });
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
    // Asking for the shader or its first frame before they are ready would block the page. A lost context never answers.
    const until = (done, next) => gl.isContextLost() || (done() ? next() : requestAnimationFrame(() => until(done, next)));
    const parallel = gl.getExtension("KHR_parallel_shader_compile");
    until(() => !parallel || gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR), begin);
})();
