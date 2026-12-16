/** One triangle that covers the whole canvas; needs no vertex buffer. */
export const vertexShader = `#version 300 es
out vec2 vUv;

void main() {
  vUv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(vUv * 2.0 - 1.0, 0.0, 1.0);
}`;

const noise = `
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x),
    mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), f.x),
    f.y
  );
}`;

/** Distance to the obstacle's edge, in canvas heights. Negative inside it. */
const box = `
uniform vec4 uBox; // xy = center, zw = half its size. No width means no obstacle.

float distanceToBox(vec2 p) {
  if (uBox.z <= 0.0) return 1e3;
  vec2 d = abs(p - uBox.xy) - uBox.zw;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}`;

/**
 * Pass 1: how far the mouse and the obstacle have pushed the smoke. It adds no smoke of its own.
 *
 * Texture layout: xy = how far the smoke here has been carried, zw = its velocity.
 * Distances are in canvas heights, so strokes stay round at any aspect ratio.
 */
export const stirShader = `#version 300 es
precision highp float;

uniform sampler2D uState;
uniform float uAspect;
uniform float uDelta;
uniform float uTime;
uniform vec2 uFrom;
uniform vec2 uTo;
uniform vec2 uVelocity;
uniform float uAmount;
uniform vec2 uBoxVelocity;
uniform vec4 uBurst; // xy = center, z = radius of the ring, w = strength.

in vec2 vUv;
out vec4 state;
${noise}
${box}

// Swirls without sources or sinks, so the smoke curls instead of bunching up.
vec2 curl(vec2 p) {
  const float e = 0.1;
  float dx = noise(p + vec2(e, 0.0)) - noise(p - vec2(e, 0.0));
  float dy = noise(p + vec2(0.0, e)) - noise(p - vec2(0.0, e));
  return vec2(dy, -dx) / (2.0 * e);
}

float distanceToStroke(vec2 p) {
  vec2 stroke = uTo - uFrom;
  float along = clamp(dot(p - uFrom, stroke) / max(dot(stroke, stroke), 1e-6), 0.0, 1.0);
  return length(p - uFrom - stroke * along);
}

void main() {
  vec2 scale = vec2(uAspect, 1.0);
  vec2 p = vUv * scale;

  // Moving smoke breaks into small swirls; still smoke is left alone.
  vec2 velocity = texture(uState, vUv).zw;
  velocity += curl(p * 8.0 + uTime * 0.4) * length(velocity) * 0.35;

  // Carry the smoke along, and remember how far it has come.
  vec2 travel = velocity * uDelta;
  vec2 source = (p - travel) / scale;
  state = texture(uState, source);

  // Share movement with the smoke around it; without this, pushes pile up into a hard rim.
  vec2 reach = 0.022 / scale;
  vec4 around = texture(uState, source + vec2(reach.x, 0.0));
  around += texture(uState, source - vec2(reach.x, 0.0));
  around += texture(uState, source + vec2(0.0, reach.y));
  around += texture(uState, source - vec2(0.0, reach.y));
  state = mix(state, around * 0.25, 1.0 - exp(-14.0 * uDelta));
  state.xy += travel;

  // It slows down quickly, then drifts back to where it was.
  state.xy *= exp(-0.6 * uDelta);
  state.zw *= exp(-2.8 * uDelta);

  float d = distanceToStroke(p) / 0.12;
  state.zw = mix(state.zw, uVelocity, exp(-d * d) * uAmount * 0.22);

  // A ring that races outward, throwing smoke away from the center as it passes.
  if (uBurst.w > 0.0) {
    vec2 away = p - uBurst.xy;
    float ring = (length(away) - uBurst.z) / 0.2;
    float force = exp(-ring * ring) * uBurst.w * (1.0 - exp(-18.0 * uDelta));
    state.zw = mix(state.zw, normalize(away + 1e-5) * 1.6, force);
  }

  // The obstacle shoulders smoke outward ahead of it and draws it along behind.
  float speed = length(uBoxVelocity);
  if (speed > 1e-3) {
    vec2 outward = normalize((p - uBox.xy) / max(uBox.zw, vec2(1e-3)) + 1e-5);
    float ahead = smoothstep(-0.6, 0.4, dot(outward, uBoxVelocity / speed));
    vec2 push = uBoxVelocity * 0.25 + outward * speed * ahead;
    float near = max(distanceToBox(p), 0.0) / 0.09;
    state.zw = mix(state.zw, push, exp(-near * near) * (1.0 - exp(-14.0 * uDelta)));
  }
}`;

/** Pass 2: the smoke you see. Layered noise, moved by pass 1. */
export const smokeShader = `#version 300 es
precision highp float;

uniform sampler2D uState;
uniform float uAspect;
uniform float uTime;
uniform vec3 uSmokeColor;

in vec2 vUv;
out vec4 color;
${noise}
${box}

float fbm(vec2 p) {
  const mat2 turn = mat2(1.6, 1.2, -1.2, 1.6);
  float sum = 0.0;
  float gain = 0.5;
  for (int i = 0; i < 5; i++) {
    sum += gain * noise(p);
    p = turn * p;
    gain *= 0.5;
  }
  return sum;
}

void main() {
  // Show the smoke that has been carried to this pixel.
  vec2 scale = vec2(uAspect, 1.0);
  vec2 p = vUv * scale - texture(uState, vUv).xy;

  // Noise bent by noise gives long, folded wisps that rise.
  vec2 q = p * 2.2 - vec2(0.0, uTime * 0.16);
  vec2 fold = vec2(fbm(q + uTime * 0.06), fbm(q + vec2(5.2, 1.3) - uTime * 0.05));
  float wisps = fbm(q + fold * 2.4);

  // Thickest low and to the right, so copy on the left stays easy to read.
  vec2 origin = p / scale;
  float bank = smoothstep(1.0, 0.0, origin.y) * mix(0.25, 1.0, smoothstep(0.2, 0.9, origin.x));
  float density = smoothstep(0.38, 0.8, wisps) * bank * 0.6;

  // Smoke never touches the obstacle: it leaves a ragged gap around the edge.
  density *= smoothstep(0.0, 0.1, distanceToBox(vUv * scale) + (wisps - 0.5) * 0.08);

  // The limit keeps copy at 4.5:1 contrast when smoke is pushed behind it.
  float limit = mix(0.25, 0.4, smoothstep(0.4, 0.9, vUv.x));
  float alpha = min(1.0 - exp(-density), limit);

  // A touch of grain hides banding in the dark gradients.
  alpha = max(alpha + (hash(gl_FragCoord.xy) - 0.5) / 128.0 * step(0.004, alpha), 0.0);
  color = vec4(uSmokeColor * alpha, alpha);
}`;
