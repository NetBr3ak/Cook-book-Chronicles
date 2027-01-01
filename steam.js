/* Steam over the photograph of the hot soup, one WebGL2 shader at 30 frames a second. It rests in a hidden tab, out of
   sight and with motion off, and it is not there without WebGL2 or on a machine that draws it slowly. */

(() => {
    const root = document.documentElement;
    const dish = document.querySelector(".table .dish"), table = document.querySelector(".table");
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    const gl = canvas.getContext("webgl2", { antialias: false, depth: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
    if (!gl) return;

    // The canvas is as wide as the dish and half as high again; "at" counts in radiuses from the middle of the dish.
    const FRAGMENT = `#version 300 es
precision highp float;
in vec2 at; out vec4 colour; uniform float time, heat;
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
    float up = at.y + .35, wide = .7 + .1 * up;
    float across = (at.x - .13 * up * sin(time * .17 + up * 1.4)) / wide;
    vec2 q = vec2(across * wide * 1.15, at.y * .62 - time * .15);
    vec2 bend = vec2(cloud(q + vec2(0, -time * .04)), cloud(q + vec2(5.2, 1.3 - time * .03)));
    float body = cloud(q * 1.15 + bend * 2.3 - vec2(0, time * .06));
    float thread = pow(1. - abs(2. * cloud(q * vec2(1.5, .8) + bend * 3.1) - 1.), 7.);
    float place = smoothstep(1., .2, abs(across)) * smoothstep(-.45, .5, up) * smoothstep(2.1, .7, up);
    float a = (smoothstep(.36, .8, body) * .75 + thread * .55 * smoothstep(.25, .6, body)) * place * heat;
    a = .5 * (1. - exp(-2.2 * a)) + (hash(gl_FragCoord.xy + time) - .5) / 200.;
    colour = vec4(vec3(1., .985, .96) * a, a);
}`;
    const VERTEX = `#version 300 es
in vec2 p; out vec2 at;
void main() { at = vec2(p.x * 2. - 1., p.y * 3. - 1.); gl_Position = vec4(p * 2. - 1., 0, 1); }`;
    const program = gl.createProgram();
    for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
        const shader = gl.createShader(kind);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, "p");
    gl.linkProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 2, 0, 0, 2]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    let scale = .6, asked = 0, drawn = 0, clock = 20, heat = 0, seen = true, time, warmth;
    const resize = () => {
        const width = Math.round(dish.clientWidth * Math.min(devicePixelRatio, 1.5) * scale);
        canvas.width = width;
        canvas.height = width * 1.5;
        gl.viewport(0, 0, canvas.width, canvas.height);
        ask();
    };
    const draw = () => {
        gl.uniform1f(time, clock);
        gl.uniform1f(warmth, heat);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const ask = () => { asked ||= requestAnimationFrame(frame); };
    const frame = (now) => {
        asked = 0;
        if (document.hidden || !seen || gl.isContextLost()) return;
        const moves = !root.hasAttribute("data-still");
        if (moves) ask();
        if (moves && now - drawn < 30) return;
        const step = Math.min(100, now - drawn) / 1000, target = Number(getComputedStyle(table).getPropertyValue("--heat"));
        heat += moves ? (target - heat) * (1 - Math.exp(-step * 1.6)) : target - heat;
        clock += moves ? step * (.7 + heat * .4) : 0;
        drawn = now;
        draw();
    };
    const begin = () => {
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
        gl.useProgram(program);
        time = gl.getUniformLocation(program, "time");
        warmth = gl.getUniformLocation(program, "heat");
        resize();
        // Three frames tell the cost of one; an empty read shows what the reading costs.
        const spent = (paint) => {
            const from = performance.now();
            paint?.();
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
            return performance.now() - from;
        };
        const reading = spent(), cost = Math.min(...[draw, draw, draw].map(spent)) - reading;
        if (cost > 14) return;
        if (cost < 4) scale = 1;
        dish.append(canvas);
        resize();
        new ResizeObserver(resize).observe(dish);
        new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; ask(); }).observe(canvas);
        // A change in the recipe lifts the lid for a moment.
        addEventListener("breath", () => { heat = Math.min(2, heat + .9); ask(); });
        addEventListener("look", ask);
        document.addEventListener("visibilitychange", ask);
    };
    // Asking for the shader before it is ready would block the page. A lost context never answers.
    const parallel = gl.getExtension("KHR_parallel_shader_compile");
    const wait = () => gl.isContextLost() || (!parallel || gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR) ? begin() : requestAnimationFrame(wait));
    if (document.readyState === "complete") wait();
    else addEventListener("load", wait);
})();
