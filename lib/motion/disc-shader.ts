import { NOISE } from './shader';

// Glass compact disc. The surface spins; the light doesn't: its wedge points at uBeam
export const DISC_FRAGMENT = `#version 300 es
precision highp float;

uniform float uRes;
uniform float uTime;
uniform float uSpin;
uniform float uBeam;
uniform float uGlow;
uniform vec3 uPointer;

out vec4 outColor;
${NOISE}

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }

float wedge(float angle, float width) {
    float c = max(cos(angle), 0.0);
    return pow(c, width);
}

// Diffraction colours kept between aqua, sky blue and lilac
vec3 spectrum(float x) {
    return vec3(0.56, 0.78, 0.93) + vec3(0.26, 0.12, 0.07) * cos(6.2831 * (x + vec3(0.0, 0.36, 0.12)));
}

void main() {
    vec2 p = gl_FragCoord.xy / uRes * 2.0 - 1.0;
    float px = 2.0 / uRes;

    // Water over the surface: slow swell plus a wave around the pointer
    vec2 swell = vec2(snoise(p * 1.3 + uTime * 0.09), snoise(p * 1.3 + 7.0 - uTime * 0.07));
    vec2 toPointer = p - uPointer.xy;
    float d = length(toPointer);
    vec2 wave = uPointer.z * toPointer / max(d, 0.05) * sin(d * 22.0 - uTime * 4.0) * exp(-d * 4.5);
    vec2 q = p + swell * 0.045 + wave * 0.05;

    float edge = length(p);
    float r = length(q);
    float a = atan(q.y, q.x);

    float mask = smoothstep(0.985, 0.985 - px * 2.0, edge) * smoothstep(0.14, 0.14 + px * 2.0, edge);
    float data = smoothstep(0.375, 0.385, edge) * smoothstep(0.955, 0.945, edge);

    // Written tracks: arcs of different reflectivity that turn with the disc
    float band = floor(r * 34.0);
    float turn = a - uSpin;
    float arcs = smoothstep(-0.3, 0.5, sin(turn * (1.0 + floor(hash(band) * 3.0)) + hash(band + 9.0) * 6.2831));
    float tracks = mix(0.72, 1.0, arcs) * (0.94 + 0.06 * sin(r * 420.0));

    float off = a - uBeam;
    float main_ = wedge(off, 26.0) + 0.55 * wedge(off + 3.14159, 18.0);
    float side = 0.30 * wedge(off - 1.15, 34.0) + 0.24 * wedge(off + 1.35, 40.0) + 0.2 * wedge(off - 2.2, 30.0);
    float core = wedge(off, 260.0);
    float wrapped = atan(sin(off), cos(off));
    vec3 rainbow = spectrum(wrapped * 1.9 + r * 1.35 + swell.x * 0.12);

    // Soft caustics, as if the disc lay under shallow water
    float n1 = snoise(q * 1.1 + swell * 0.35 + vec2(uTime * 0.06, 0.0));
    float n2 = snoise(q * 1.5 - swell * 0.3 - vec2(0.0, uTime * 0.05) + 13.0);
    float caustic = 0.6 * exp(-n1 * n1 * 14.0) + 0.7 * exp(-(n1 * n1 + n2 * n2) * 12.0);

    vec3 glass = mix(vec3(0.045, 0.16, 0.23), vec3(0.09, 0.27, 0.37), 0.5 + 0.5 * q.y);
    vec3 col = glass * tracks;
    col += rainbow * (main_ * 0.72 + side) * tracks * (0.85 + 0.35 * uGlow);
    col += vec3(0.85, 0.97, 1.0) * core * 0.34 * smoothstep(0.35, 0.95, r);
    col += vec3(0.45, 0.78, 0.92) * caustic * 0.16;

    // Clear plastic around the hub
    vec3 clear = glass * 0.7 + rainbow * main_ * 0.16 + vec3(0.5, 0.8, 0.92) * caustic * 0.1;
    float ring = smoothstep(0.008, 0.0, abs(edge - 0.3)) * 0.3 + smoothstep(0.006, 0.0, abs(edge - 0.375)) * 0.4;
    clear += vec3(0.6, 0.86, 0.96) * ring * (0.35 + main_);
    col = mix(clear, col, data);

    // Rims catch the light where the wedge lands
    float rim = smoothstep(0.016, 0.0, abs(edge - 0.972)) + smoothstep(0.012, 0.0, abs(edge - 0.152));
    col += vec3(0.66, 0.9, 1.0) * rim * (0.16 + 0.85 * main_ + side);

    float alpha = mask * mix(0.62, 0.94, data);
    outColor = vec4(min(col, 1.0) * mask * mix(0.8, 1.0, data), alpha);
}`;
