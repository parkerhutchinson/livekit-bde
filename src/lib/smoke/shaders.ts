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

/** The shape of the smoke, from 0 to 1. Noise bent by noise gives long, folded wisps that rise. */
const wisps = `
const float RISE = 0.073; // Canvas heights a second.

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

float wisps(vec2 p, float time) {
  vec2 q = (p - vec2(0.0, time * RISE)) * 2.2;
  vec2 fold = vec2(fbm(q + time * 0.06), fbm(q + vec2(5.2, 1.3) - time * 0.05));
  return fbm(q + fold * 2.4);
}`;

/**
 * The most opaque smoke may be at a point. It stays thin on the copy's side of the page, and
 * thickens gradually to the right of the copy and below it. The change is wide and never
 * switches off, so it reads as part of the smoke and not as a shape around the copy.
 */
const thickest = `
uniform vec2 uCopyEnd; // The copy's right and bottom edges, in canvas heights.
uniform float uBehindCopy;

float thickest(vec2 p) {
  float right = smoothstep(0.0, 0.35, p.x - uCopyEnd.x);
  float below = smoothstep(0.0, 0.4, uCopyEnd.y - p.y);
  return mix(uBehindCopy, 0.85, 1.0 - (1.0 - right) * (1.0 - below));
}`;

/**
 * Distance to a box's edge, in canvas heights. Negative inside it.
 * A box is xy = center, zw = half its size. No width means there is none.
 */
const box = `
float distanceToBox(vec2 p, vec4 box) {
  if (box.z <= 0.0) return 1e3;
  vec2 d = abs(p - box.xy) - box.zw;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}`;

// Swirls without sources or sinks, so smoke curls instead of bunching up.
const curl = `
vec2 curl(vec2 p) {
  const float e = 0.1;
  float dx = noise(p + vec2(e, 0.0)) - noise(p - vec2(e, 0.0));
  float dy = noise(p + vec2(0.0, e)) - noise(p - vec2(0.0, e));
  return vec2(dy, -dx) / (2.0 * e);
}`;

/**
 * Pass 1: how the air moves, after pushes from the mouse, the burst and the obstacle.
 *
 * Texture layout: xy = its velocity, zw = how far it has been carried.
 * Distances are in canvas heights, so strokes stay round at any aspect ratio.
 */
export const velocityShader = `#version 300 es
precision highp float;

uniform sampler2D uVelocity;
uniform float uAspect;
uniform float uDelta;
uniform float uTime;
uniform vec2 uFrom;
uniform vec2 uTo;
uniform vec2 uPush;
uniform float uAmount;
uniform vec4 uBox; // The obstacle.
uniform vec2 uBoxVelocity;
uniform vec4 uBurst; // xy = center, z = radius of the ring, w = strength.

in vec2 vUv;
out vec4 air;
${noise}
${curl}
${box}

float distanceToStroke(vec2 p) {
  vec2 stroke = uTo - uFrom;
  float along = clamp(dot(p - uFrom, stroke) / max(dot(stroke, stroke), 1e-6), 0.0, 1.0);
  return length(p - uFrom - stroke * along);
}

void main() {
  vec2 scale = vec2(uAspect, 1.0);
  vec2 p = vUv * scale;

  // Moving air breaks into small swirls; still air is left alone.
  vec2 here = texture(uVelocity, vUv).xy;
  here += curl(p * 8.0 + uTime * 0.4) * length(here) * 0.35;

  // Air carries its own movement along.
  vec2 source = (p - here * uDelta) / scale;
  air = texture(uVelocity, source);

  // Share movement with the air around it; without this, pushes pile up into a hard rim.
  vec2 reach = 0.022 / scale;
  vec4 around = texture(uVelocity, source + vec2(reach.x, 0.0));
  around += texture(uVelocity, source - vec2(reach.x, 0.0));
  around += texture(uVelocity, source + vec2(0.0, reach.y));
  around += texture(uVelocity, source - vec2(0.0, reach.y));
  air = mix(air, around * 0.25, 1.0 - exp(-14.0 * uDelta));

  // It slows down quickly, then drifts back to where it was.
  air.zw = (air.zw + here * uDelta) * exp(-0.6 * uDelta);
  vec2 velocity = air.xy * exp(-2.8 * uDelta);

  float d = distanceToStroke(p) / 0.12;
  velocity = mix(velocity, uPush, exp(-d * d) * uAmount * 0.22);

  // A ring that races outward, throwing smoke away from the center as it passes.
  if (uBurst.w > 0.0) {
    vec2 away = p - uBurst.xy;
    float ring = (length(away) - uBurst.z) / 0.2;
    float force = exp(-ring * ring) * uBurst.w * (1.0 - exp(-18.0 * uDelta));
    velocity = mix(velocity, normalize(away + 1e-5) * 0.8, force);
  }

  // The obstacle shoulders smoke aside as it moves.
  float speed = length(uBoxVelocity);
  if (speed > 1e-3) {
    vec2 outward = normalize((p - uBox.xy) / max(uBox.zw, vec2(1e-3)) + 1e-5);
    float ahead = smoothstep(-0.6, 0.4, dot(outward, uBoxVelocity / speed));
    vec2 push = uBoxVelocity * 0.15 + outward * ahead * speed * 0.6;
    float near = max(distanceToBox(p, uBox), 0.0) / 0.09;
    velocity = mix(velocity, push, exp(-near * near) * (1.0 - exp(-14.0 * uDelta)));
  }

  air.xy = velocity;
}`;

/** Random numbers that differ for every particle. */
const random = `
precision highp int;

vec3 random(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return vec3(v) / 4294967295.0;
}

// How long a particle lives, in seconds.
float lifetime(ivec2 id) {
  return mix(3.0, 7.0, random(uvec3(id, 11u)).x);
}`;

/**
 * Runs once for each moon texture and theme: gives every particle its job. Most get a spot on
 * the moon, the rest are loose smoke. Light particles gather where the texture is bright.
 * Ink gathers where it is dark, so the moon looks right on a light page too.
 *
 * Texture layout: xy = its spot, from -1 to 1 across the moon. z = how thickly particles
 * gather there. w = 1 for the moon, 0 for smoke.
 */
export const homeShader = `#version 300 es
precision highp float;

uniform sampler2D uMoonTexture;
uniform float uMoonShare; // 0 to 1. 0 when there is no texture.
uniform bool uIsInk;

out vec4 home;
${random}

void main() {
  ivec2 id = ivec2(gl_FragCoord.xy);
  home = vec4(0.0);
  if (random(uvec3(id, 23u)).x >= uMoonShare) return;

  for (uint i = 0u; i < 40u; i++) {
    vec3 pick = random(uvec3(id, 200u + i));
    vec2 spot = pick.xy * 2.0 - 1.0;
    float amount = texture(uMoonTexture, pick.xy).r;
    // The black around the moon is sky, not shadow, so ink stays inside the circle.
    if (uIsInk) amount = length(spot) < 0.97 ? mix(1.0, 0.06, sqrt(amount)) : 0.0;
    if (pick.z < amount) {
      home = vec4(spot, amount, 1.0);
      return;
    }
  }
}`;

/**
 * Pass 2: moves every particle. Each pixel of the texture is one particle, and
 * xy = its position from 0 to 1 across the canvas.
 *
 * Moon particles are held at their spot by a spring, until the burst knocks them loose.
 * For them, zw = velocity.
 *
 * Smoke particles ride the air until they grow old or leave, then start again somewhere
 * smoky. For them, z = age in seconds.
 */
export const particleShader = `#version 300 es
precision highp float;

uniform highp sampler2D uParticles;
uniform highp sampler2D uHomes;
uniform sampler2D uVelocity;
uniform float uAspect;
uniform float uDelta;
uniform float uDrift; // Like uDelta, but slows to 0 as the smoke settles.
uniform float uTime;
uniform uint uFrame;
uniform bool uSeed; // Start every particle afresh.
uniform bool uScatter; // Start the moon in pieces, so it has to gather.
uniform vec3 uMoon; // xy = center, z = radius.
uniform float uHold; // How firmly the moon holds together: 0 in pieces, 1 whole.
uniform vec4 uBurst; // Same as in pass 1.

out vec4 particle;
${noise}
${wisps}
${curl}
${random}

// How likely a particle is to start here, from 0 to 1.
float smokiness(vec2 uv) {
  vec2 p = uv * vec2(uAspect, 1.0);
  float thickness = smoothstep(0.4, 0.72, wisps(p, uTime));

  // Thickest low and to the right, away from the copy.
  float bank = smoothstep(1.2, 0.2, uv.y) * mix(0.45, 1.0, smoothstep(0.1, 0.8, uv.x));
  return thickness * thickness * bank;
}

vec2 findStart(ivec2 id) {
  for (uint i = 0u; i < 10u; i++) {
    vec3 pick = random(uvec3(id, uFrame * 10u + i + 100u));
    // Some start below the canvas and rise into it, so the bottom edge stays full.
    pick.y = mix(-0.15, 1.0, pick.y);
    if (pick.z < smokiness(pick.xy)) return pick.xy;
  }
  return vec2(-1.0); // No luck. It's off the canvas, so it tries again next frame.
}

vec4 moveMoon(ivec2 id, vec2 home) {
  vec2 scale = vec2(uAspect, 1.0);
  vec3 chance = random(uvec3(id, 29u));

  // The moon breaks into ragged chunks. Particles in a chunk travel together, so each one
  // stays a thick cloud of smoke instead of thinning out into dust.
  vec2 ragged = home * 3.2 + (vec2(noise(home * 6.0), noise(home * 6.0 + 40.0)) - 0.5) * 1.6;
  vec3 chunk = random(uvec3(ivec3(floor(ragged) + 50.0, 43)));
  vec2 target = uMoon.xy + home * uMoon.z;

  if (uSeed) {
    vec2 start = target;
    if (uScatter) start += (random(uvec3(id, 31u)).xy - 0.5) * vec2(1.4, 1.0) * chance.x;
    return vec4(start / scale, 0.0, 0.0);
  }

  vec4 last = texelFetch(uParticles, id, 0);
  vec2 p = last.xy * scale;
  vec2 velocity = last.zw;

  // The spring home. Some particles are slower to return, so the moon gathers in strands.
  velocity += (target - p) * mix(9.0, 34.0, chance.x) * uHold * uHold * uDelta;

  // Air drags them along. Loose particles coast further, and drift like smoke.
  vec2 air = texture(uVelocity, last.xy).xy * mix(0.6, 1.2, chance.y);
  vec2 rising = p - vec2(0.0, uTime * RISE);
  vec2 drift = curl(rising * 2.0 + uTime * 0.08) * 0.07 + curl(rising * 7.0) * 0.03;
  air += drift * (1.0 - uHold) * uDrift / uDelta;
  velocity += (air - velocity) * (1.0 - exp(-mix(2.4, 8.0, uHold) * uDelta));

  // The burst hits as its ring passes. Each chunk flies off at its own speed and angle.
  if (uBurst.w > 0.0) {
    vec2 away = p - uBurst.xy;
    float ring = (length(away) - uBurst.z) / 0.16;
    float force = exp(-ring * ring) * sqrt(uBurst.w) * (1.0 - exp(-22.0 * uDelta));
    float angle = (mix(chunk.z, chance.z, 0.2) - 0.5) * 2.6;
    vec2 direction = mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * normalize(away + 1e-5);
    velocity = mix(velocity, direction * mix(0.5, 3.0, mix(chunk.y, chance.y, 0.2)), force);
  }

  return vec4((p + velocity * uDelta) / scale, velocity);
}

void main() {
  ivec2 id = ivec2(gl_FragCoord.xy);
  vec4 home = texelFetch(uHomes, id, 0);
  if (home.w > 0.5) {
    particle = moveMoon(id, home.xy);
    return;
  }

  float life = lifetime(id);
  if (uSeed) {
    particle = vec4(findStart(id), random(uvec3(id, 13u)).y * life, 0.0);
    return;
  }

  vec4 last = texelFetch(uParticles, id, 0);
  vec2 uv = last.xy;
  float age = last.z + uDrift;
  bool hasLeft = any(lessThan(uv, vec2(-0.02, -0.16))) || any(greaterThan(uv, vec2(1.02)));
  if (age > life || hasLeft) {
    particle = vec4(findStart(id), 0.0, 0.0);
    return;
  }

  vec2 scale = vec2(uAspect, 1.0);
  vec2 p = uv * scale;

  // A slow rise, through large lazy swirls and small quick ones.
  vec2 rising = p - vec2(0.0, uTime * RISE);
  vec2 drift = vec2(0.0, RISE);
  drift += curl(rising * 2.0 + uTime * 0.08) * 0.03;
  drift += curl(rising * 7.0 - uTime * 0.15) * 0.012;

  // Pushed air carries light particles further than heavy ones, and scatters them a little.
  vec2 air = texture(uVelocity, uv).xy;
  float weight = mix(0.65, 1.15, random(uvec3(id, 17u)).z);
  vec2 scatter = (random(uvec3(id, uFrame + 5000u)).xy - 0.5) * length(air);
  p += drift * uDrift + (air * weight + scatter) * uDelta;

  particle = vec4(p / scale, age, 0.0);
}`;

/**
 * Pass 3: how thick the moon's smoke is. Every moon particle adds a soft puff, and together
 * they blur into smoke. Puffs swell as the moon comes apart.
 */
export const puffVertexShader = `#version 300 es
precision highp float;

uniform highp sampler2D uParticles;
uniform highp sampler2D uHomes;
uniform float uSpread; // 0 while the moon is whole, 1 once it has burst into smoke.
uniform float uStrength; // Fades the smoke as it disperses.
uniform float uSize; // Width of a puff while the moon is whole, in pixels.
uniform float uMass; // Makes the whole moon average 1, however many particles it has.

flat out float vMass;
${random}

void main() {
  int width = textureSize(uParticles, 0).x;
  ivec2 id = ivec2(gl_VertexID % width, gl_VertexID / width);
  vec2 position = texelFetch(uParticles, id, 0).xy;
  bool isMoon = texelFetch(uHomes, id, 0).w > 0.5;

  float size = uSize * mix(1.0, 2.4, uSpread) * mix(0.8, 1.2, random(uvec3(id, 41u)).x);
  vMass = uMass * mix(1.0, 2.2, uSpread) * uStrength / (size * size);
  gl_PointSize = size;
  gl_Position = isMoon ? vec4(position * 2.0 - 1.0, 0.0, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;

export const puffFragmentShader = `#version 300 es
precision highp float;

flat in float vMass;
out vec4 thickness;

void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float soft = max(1.0 - dot(p, p), 0.0);
  thickness = vec4(vMass * soft * soft * 3.82); // 3.82 makes a puff add up to its mass.
}`;

/** Pass 4: the smoke you see: drifting wisps, plus the moon from pass 3. */
export const smokeShader = `#version 300 es
precision highp float;

uniform sampler2D uVelocity;
uniform sampler2D uPuffs;
uniform float uAspect;
uniform float uTime;
uniform vec3 uMoon; // xy = center, z = radius.
uniform float uSpread; // 0 while the moon is whole, 1 once it has burst into smoke.
uniform vec3 uSmokeColor;

in vec2 vUv;
out vec4 color;
${noise}
${wisps}
${thickest}

vec2 carried(vec2 uv) {
  return texture(uVelocity, uv).zw;
}

// How squeezed the smoke is here: above 1 where it piles up, below 1 where it was blown thin.
float squeeze(vec2 uv, vec2 scale) {
  const float e = 0.012;
  vec2 dx = (carried(uv + vec2(e, 0.0) / scale) - carried(uv - vec2(e, 0.0) / scale)) / (2.0 * e);
  vec2 dy = (carried(uv + vec2(0.0, e) / scale) - carried(uv - vec2(0.0, e) / scale)) / (2.0 * e);
  return clamp((1.0 - dx.x) * (1.0 - dy.y) - dx.y * dy.x, 0.12, 2.6);
}

void main() {
  vec2 scale = vec2(uAspect, 1.0);
  vec2 here = vUv * scale;

  // Wisps: show the smoke that has been carried to this pixel.
  vec2 p = here - carried(vUv);
  float shape = wisps(p, uTime);
  vec2 origin = p / scale;
  float bank = smoothstep(1.15, 0.2, origin.y) * mix(0.55, 1.0, smoothstep(0.1, 0.8, origin.x));
  float drifting = smoothstep(0.38, 0.76, shape) * bank * 1.7 * squeeze(vUv, scale);

  // Only a thin veil crosses the moon, so its face stays clear. More smoke curls off its edge.
  float whole = 1.0 - uSpread;
  float fromMoon = distance(here, uMoon.xy) / uMoon.z;
  drifting *= 1.0 - 0.8 * (1.0 - smoothstep(0.9, 1.3, fromMoon)) * whole;
  float halo = smoothstep(1.55, 1.0, fromMoon) * smoothstep(0.8, 1.0, fromMoon);
  drifting += halo * smoothstep(0.4, 0.75, shape) * 0.35 * whole;

  // The moon: the same wisps ruffle its edge and mottle its surface.
  vec2 ruffle = (vec2(shape, noise(p * 9.0 - uTime * 0.1)) - 0.5) * mix(0.035, 0.16, uSpread);
  float moon = texture(uPuffs, (here + ruffle) / scale).r;
  float billow = smoothstep(0.3, 0.7, shape);
  moon *= mix(mix(0.55, 1.45, billow), mix(0.1, 2.0, billow), uSpread);

  // Only the wisps thin out near the copy. The moon sits clear of it.
  float wispAlpha = thickest(here) * (1.0 - exp(-drifting));
  float moonAlpha = 0.85 * (1.0 - exp(-moon * 1.1));
  float alpha = 1.0 - (1.0 - wispAlpha) * (1.0 - moonAlpha);
  color = vec4(uSmokeColor * alpha, alpha);
}`;

/** Pass 5: stretches the smoke over the canvas. A touch of grain hides banding. */
export const coverShader = `#version 300 es
precision highp float;

uniform sampler2D uSmoke;

in vec2 vUv;
out vec4 color;
${noise}

void main() {
  color = texture(uSmoke, vUv);
  float alpha = color.a + (hash(gl_FragCoord.xy) - 0.5) / 128.0 * step(0.004, color.a);
  color *= max(alpha, 0.0) / max(color.a, 1e-4);
}`;

/** Pass 6: a light sprinkling of the particles themselves, each a small crisp square. */
export const pointVertexShader = `#version 300 es
precision highp float;

uniform highp sampler2D uParticles;
uniform highp sampler2D uHomes;
uniform float uSpread;
uniform vec2 uResolution;
uniform float uPixelRatio;

flat out float vAlpha;
flat out float vGlint;
${thickest}
${random}

void main() {
  int width = textureSize(uParticles, 0).x;
  ivec2 id = ivec2(gl_VertexID % width, gl_VertexID / width);
  vec4 particle = texelFetch(uParticles, id, 0);
  vec3 look = random(uvec3(id, 19u));
  vec2 p = particle.xy * vec2(uResolution.x / uResolution.y, 1.0);

  vec4 home = texelFetch(uHomes, id, 0);
  bool isMoon = home.w > 0.5;

  // Smoke fades in when new and out when old. The moon follows its texture.
  float life = lifetime(id);
  float presence = smoothstep(0.0, 0.8, particle.z) * smoothstep(life, life - 1.0, particle.z);
  // It's smoke first: few specks while whole, fewer still once it bursts.
  if (isMoon) presence = mix(0.45, 1.0, home.z) * step(look.y, mix(0.6, 0.3, uSpread));

  // As thin as the smoke near copy. Elsewhere, a little lighter than it, so specks still show.
  float limit = isMoon ? 0.95 : thickest(p);
  vGlint = 0.28 * look.x * smoothstep(0.4, 0.9, limit);
  vAlpha = limit * presence * mix(0.4, 1.0, look.x);

  // Line up with the screen's pixels, so every particle has crisp edges.
  float size = max(round(mix(1.0, 2.2, look.z * look.z) * uPixelRatio), 1.0);
  vec2 corner = floor(particle.xy * uResolution);
  gl_Position = vec4((corner + size * 0.5) / uResolution * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = size;
}`;

export const pointFragmentShader = `#version 300 es
precision highp float;

uniform vec3 uSmokeColor;

flat in float vAlpha;
flat in float vGlint;
out vec4 color;

void main() {
  color = vec4(mix(uSmokeColor, vec3(1.0), vGlint) * vAlpha, vAlpha);
}`;
