import { NOISE } from './shader';

export const MAX_RIPPLES = 4;
// Seconds
export const RIPPLE_LIFE = 3.2;

// Light on deep water. Faint on purpose: text sits on top of it
export const WATER_FRAGMENT = `#version 300 es
precision highp float;

uniform vec2 uRes;
uniform float uTime;
uniform float uScroll;
uniform vec3 uPointer;
uniform vec4 uRipples[${MAX_RIPPLES}];

out vec4 outColor;
${NOISE}

void main() {
    vec2 p = gl_FragCoord.xy / uRes.y;
    vec2 uv = gl_FragCoord.xy / uRes;
    vec2 q = p - vec2(0.0, uScroll * 0.2 / uRes.y);

    vec2 dp = p - uPointer.xy / uRes.y;
    float near = uPointer.z * exp(-dot(dp, dp) * 14.0);
    q += dp * near * 0.35;

    float rings = 0.0;
    for (int i = 0; i < ${MAX_RIPPLES}; i++) {
        vec4 ripple = uRipples[i];
        float age = uTime - ripple.z;
        if (ripple.w > 0.5 && age >= 0.0 && age < ${RIPPLE_LIFE.toFixed(1)}) {
            float w = distance(p, ripple.xy / uRes.y) - age * 0.36;
            float env = exp(-w * w * 70.0) * (1.0 - age / ${RIPPLE_LIFE.toFixed(1)});
            q += 0.03 * env * cos(w * 40.0);
            rings += env * (0.5 + 0.5 * cos(w * 60.0));
        }
    }

    // Two warped ridges: bright threads, brighter where they cross
    float t = uTime * 0.05;
    vec2 warp = vec2(snoise(q * 0.9 + t), snoise(q * 0.9 + 5.0 - t)) * 0.28;
    float a = snoise((q + warp) * 1.5 + vec2(t, 0.0));
    float b = snoise((q - warp) * 1.9 - vec2(0.0, t) + 13.0);
    float light = 0.55 * exp(-a * a * 16.0) + 0.35 * exp(-b * b * 20.0) + 0.6 * exp(-(a * a + b * b) * 14.0);

    float depth = mix(0.35, 1.0, smoothstep(0.0, 1.0, uv.y));
    vec3 haze = vec3(0.10, 0.36, 0.50) * exp(-dot(uv - vec2(0.75, 1.1), uv - vec2(0.75, 1.1)) * 1.6) * 0.34;
    vec3 col = haze + vec3(0.36, 0.72, 0.88) * (light * depth * 0.085 + near * light * 0.12 + rings * 0.09);

    // Dither: such dark gradients band in 8 bits
    col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 160.0;
    col = max(col, 0.0);

    outColor = vec4(col, max(col.r, max(col.g, col.b)));
}`;
