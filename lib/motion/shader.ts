export interface Shader {
    gl: WebGL2RenderingContext;
    uniform: (name: string) => WebGLUniformLocation | null;
    // Buffer px per CSS px
    scale: () => number;
    resize: (quality?: number) => void;
    draw: (setUniforms: () => void) => void;
    dispose: () => void;
}

const VERTEX = `#version 300 es
void main() {
    vec2 pos = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
    gl_Position = vec4(pos * 2.0 - 1.0, 0.0, 1.0);
}`;

// Simplex noise by Ian McEwan and Stefan Gustavson (MIT)
export const NOISE = `
vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }

float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod(i, 289.0);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
}`;

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        if (process.env.NODE_ENV !== 'production') console.warn(gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
    }
    return shader;
}

// Canvas-wide fragment shader; null without WebGL2, so callers keep their CSS fallback
export function createShader(canvas: HTMLCanvasElement, source: string): Shader | null {
    const gl = canvas.getContext('webgl2', { antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) return null;

    let program: WebGLProgram | null = null;
    let locations = new Map<string, WebGLUniformLocation | null>();
    let lost = false;
    let scale = 1;

    const build = () => {
        const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
        const fragment = compile(gl, gl.FRAGMENT_SHADER, source);
        const next = gl.createProgram();
        if (!vertex || !fragment || !next) return false;
        gl.attachShader(next, vertex);
        gl.attachShader(next, fragment);
        gl.linkProgram(next);
        gl.deleteShader(vertex);
        gl.deleteShader(fragment);
        if (!gl.getProgramParameter(next, gl.LINK_STATUS)) {
            gl.deleteProgram(next);
            return false;
        }
        program = next;
        locations = new Map();
        gl.useProgram(next);
        gl.viewport(0, 0, canvas.width, canvas.height);
        return true;
    };
    if (!build()) return null;

    const onLost = (event: Event) => {
        event.preventDefault();
        lost = true;
    };
    const onRestored = () => {
        lost = !build();
    };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    return {
        gl,
        uniform(name) {
            if (!locations.has(name)) locations.set(name, program && gl.getUniformLocation(program, name));
            return locations.get(name) ?? null;
        },
        scale: () => scale,
        resize(quality = 1) {
            const dpr = Math.min(window.devicePixelRatio || 1, 1.5) * quality;
            canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
            canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
            scale = canvas.width / Math.max(canvas.clientWidth, 1);
            if (!lost) gl.viewport(0, 0, canvas.width, canvas.height);
        },
        draw(setUniforms) {
            if (lost || !program) return;
            setUniforms();
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        dispose() {
            canvas.removeEventListener('webglcontextlost', onLost);
            canvas.removeEventListener('webglcontextrestored', onRestored);
            if (program) gl.deleteProgram(program);
            program = null;
        },
    };
}
