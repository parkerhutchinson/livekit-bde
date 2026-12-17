import {
  coverShader,
  homeShader,
  particleShader,
  pointFragmentShader,
  pointVertexShader,
  puffFragmentShader,
  puffVertexShader,
  smokeShader,
  velocityShader,
  vertexShader,
} from './shaders';

export type RGB = readonly [number, number, number];

/** `play` animates, `pause` holds the current frame, `still` draws one calm frame. */
export type SmokeMode = 'play' | 'pause' | 'still';

export type SmokeLook = {
  color: RGB;
  /** Most opaque the smoke may be behind copy, from 0 to 1. */
  behindCopy: number;
  /** Draw the moon's shadows instead of its light, for dark smoke on a light page. */
  isInk: boolean;
};

/** Where something sits over the canvas, in CSS pixels from its top left. */
export type Obstacle = { x: number; y: number; width: number; height: number };

export type Smoke = {
  setMode: (mode: SmokeMode) => void;
  setLook: (look: SmokeLook) => void;
  /** Shape the particles into a moon. `texture` is a square black and white image of it,
   * with black sky. `null` gives plain smoke.
   * Nothing is drawn until this is called. */
  setMoon: (texture: TexImageSource | null) => void;
  /** Where the copy is. The smoke stays thin on that side, and the moon keeps clear of it. */
  setCopyAreas: (areas: Obstacle[]) => void;
  /** Push the smoke at a point, in CSS pixels from the canvas's top left. */
  stir: (x: number, y: number) => void;
  /** Place a solid box in the smoke. Call again as it moves, and it pushes smoke aside.
   * Going from `null` to a box sends out a burst that blows the moon apart. Going back to
   * `null` lets it gather again. */
  setObstacle: (obstacle: Obstacle | null) => void;
  dispose: () => void;
};

/** Smoke is soft, so it can render below screen resolution and be scaled up. */
const SMOKE_SCALE = 0.5;
/** The moon's smoke is softer still. */
const PUFF_SCALE = 0.25;
/** One simulated particle for this many square CSS pixels. Lower is smoother moon smoke. */
const AREA_PER_PARTICLE = 7;
/** How many particles also show as specks on the smoke, from 0 to 1. */
const SPECK_SHARE = 0.12;
/** How many of the particles form the moon, from 0 to 1. The rest are loose dust. */
const MOON_SHARE = 0.85;
/** Seconds the moon takes to regain its full pull after being blown apart. */
const GATHER_SECONDS = 1.6;
/** Once blown apart, the moon's smoke fades to this much of its strength. */
const DISPERSED_STRENGTH = 0.2;
/** Particles live in a square texture this wide, which caps how many there can be. */
const PARTICLE_TEXTURE_SIZE = 512;
const MAX_PIXEL_RATIO = 2;
const VELOCITY_HEIGHT = 192;
/** Seconds of movement on load. Under 5, so it needs no pause button (WCAG 2.2.2). */
const INTRO_SECONDS = 4.5;
/** Seconds of movement after the last stir: long enough for new particles to fill the gaps. */
const SETTLE_SECONDS = 6;
const MAX_SPEED = 1.2;
/** How quickly the obstacle's speed follows the page, so wheel steps don't jolt the smoke. */
const OBSTACLE_RESPONSE = 14;
/** The burst is a ring that grows from the middle, in seconds and canvas heights a second. */
const BURST_SECONDS = 1;
const BURST_SPEED = 1.5;

type Program = {
  program: WebGLProgram;
  uniform: (name: string) => WebGLUniformLocation | null;
};
type Target = { texture: WebGLTexture; framebuffer: WebGLFramebuffer };

function createProgram(
  gl: WebGL2RenderingContext,
  vertexSource: string,
  fragmentSource: string,
): Program {
  const program = gl.createProgram();
  const sources = [
    [gl.VERTEX_SHADER, vertexSource],
    [gl.FRAGMENT_SHADER, fragmentSource],
  ] as const;

  for (const [type, source] of sources) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('Could not create shader');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader failed to compile');
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }

  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    throw new Error(gl.getProgramInfoLog(program) ?? 'Program failed to link');
  }

  const locations = new Map<string, WebGLUniformLocation | null>();
  return {
    program,
    uniform(name) {
      if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
      return locations.get(name) ?? null;
    },
  };
}

/** What a texture holds. All blend between pixels, except `particles`, which are exact. */
type TargetKind = 'air' | 'particles' | 'puffs' | 'smoke';

function createTarget(
  gl: WebGL2RenderingContext,
  kind: TargetKind,
  width: number,
  height: number,
): Target {
  const formats = { air: gl.RGBA16F, particles: gl.RGBA32F, puffs: gl.R16F, smoke: gl.RGBA8 };
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, formats[kind], width, height);
  const filter = kind === 'particles' ? gl.NEAREST : gl.LINEAR;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const framebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  return { texture, framebuffer };
}

/** Starts the smoke on a canvas. Returns `null` when the browser can't run it. */
export function createSmoke(canvas: HTMLCanvasElement, initialLook: SmokeLook): Smoke | null {
  const context = canvas.getContext('webgl2', { antialias: false, powerPreference: 'low-power' });
  if (!context) return null;
  const gl = context;

  let homeProgram: Program;
  let velocityProgram: Program;
  let particleProgram: Program;
  let pointProgram: Program;
  let puffProgram: Program;
  let smokeProgram: Program;
  let coverProgram: Program;
  // Each pass reads the first of a pair, writes the second, then swaps them.
  let air: [Target, Target] | null = null;
  let particles: [Target, Target] | null = null;
  let homes: Target | null = null;
  let puffs: Target | null = null;
  let smoke: Target | null = null;
  let smokeWidth = 1;
  let smokeHeight = 1;
  let puffWidth = 1;
  let puffHeight = 1;
  // `undefined` until the caller has said what to show.
  let moonTexture: TexImageSource | null | undefined;
  let hold = 1;
  let spread = 0;
  let strength = 1;
  let airWidth = 1;
  let particleCount = 0;
  let step = 0;

  let look = initialLook;
  let copyAreas: Obstacle[] = [];
  let mode: SmokeMode = 'pause';
  let frame = 0;
  let lastFrame = 0;
  let remaining = INTRO_SECONDS;
  let speed = 0;
  let time = 8;

  // The pointer's path since the last frame, in canvas heights with y pointing up.
  let from = { x: 0, y: 0 };
  let to = { x: 0, y: 0 };
  let lastStir = -Infinity;
  let amount = 0;

  // `boxFrom` is where the obstacle was last frame, in canvas heights with y pointing up.
  let obstacle: Obstacle | null = null;
  let boxFrom: { x: number; y: number } | null = null;
  let boxVelocity = { x: 0, y: 0 };

  // Where the burst started, and for how long it has been growing.
  let burst: { x: number; y: number; age: number } | null = null;

  function setup() {
    if (!gl.getExtension('EXT_color_buffer_float')) return false;
    homeProgram = createProgram(gl, vertexShader, homeShader);
    velocityProgram = createProgram(gl, vertexShader, velocityShader);
    particleProgram = createProgram(gl, vertexShader, particleShader);
    pointProgram = createProgram(gl, pointVertexShader, pointFragmentShader);
    puffProgram = createProgram(gl, puffVertexShader, puffFragmentShader);
    smokeProgram = createProgram(gl, vertexShader, smokeShader);
    coverProgram = createProgram(gl, vertexShader, coverShader);
    gl.blendFunc(gl.ONE, gl.ONE);
    return true;
  }

  function createPair(kind: TargetKind, width: number, height: number): [Target, Target] {
    return [createTarget(gl, kind, width, height), createTarget(gl, kind, width, height)];
  }

  function deleteTargets(targets: Target[] | null) {
    for (const { texture, framebuffer } of targets ?? []) {
      gl.deleteTexture(texture);
      gl.deleteFramebuffer(framebuffer);
    }
  }

  function bindTexture({ uniform }: Program, name: string, unit: number, { texture }: Target) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(uniform(name), unit);
  }

  function getAspect() {
    return canvas.width / canvas.height;
  }

  /** An area's center and half size, in canvas heights with y pointing up. */
  function toBox(area: Obstacle | null) {
    const height = canvas.clientHeight;
    if (!area || !height) return null;
    return {
      x: (area.x + area.width / 2) / height,
      y: 1 - (area.y + area.height / 2) / height,
      halfWidth: area.width / 2 / height,
      halfHeight: area.height / 2 / height,
    };
  }

  function getBox() {
    // A still frame can't follow the page, so it ignores the obstacle.
    return mode === 'still' ? null : toBox(obstacle);
  }

  function setBoxUniform({ uniform }: Program, name: string, box: ReturnType<typeof toBox>) {
    const { x, y, halfWidth, halfHeight } = box ?? { x: 0, y: 0, halfWidth: 0, halfHeight: 0 };
    gl.uniform4f(uniform(name), x, y, halfWidth, halfHeight);
  }

  function setBurstUniform({ uniform }: Program) {
    const strength = burst ? 1 - burst.age / BURST_SECONDS : 0;
    const { x, y, age } = burst ?? { x: 0, y: 0, age: 0 };
    gl.uniform4f(uniform('uBurst'), x, y, age * BURST_SPEED, strength);
  }

  function measureBoxVelocity(delta: number) {
    const box = getBox();
    const vx = box && boxFrom ? (box.x - boxFrom.x) / delta : 0;
    const vy = box && boxFrom ? (box.y - boxFrom.y) / delta : 0;
    const limit = Math.min(1, MAX_SPEED / Math.max(Math.hypot(vx, vy), 1e-6));
    const follow = 1 - Math.exp(-OBSTACLE_RESPONSE * delta);
    boxVelocity.x += (vx * limit - boxVelocity.x) * follow;
    boxVelocity.y += (vy * limit - boxVelocity.y) * follow;
    boxFrom = box;
  }

  function resize() {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight || gl.isContextLost()) return;
    const pixelRatio = getPixelRatio();
    canvas.width = Math.max(1, Math.round(clientWidth * pixelRatio));
    canvas.height = Math.max(1, Math.round(clientHeight * pixelRatio));

    deleteTargets(air);
    airWidth = Math.max(1, Math.round((VELOCITY_HEIGHT * clientWidth) / clientHeight));
    airWidth = Math.min(airWidth, 1024);
    air = createPair('air', airWidth, VELOCITY_HEIGHT);
    boxFrom = null;
    boxVelocity = { x: 0, y: 0 };

    deleteTargets(puffs && [puffs]);
    deleteTargets(smoke && [smoke]);
    smokeWidth = Math.max(1, Math.round(clientWidth * SMOKE_SCALE));
    smokeHeight = Math.max(1, Math.round(clientHeight * SMOKE_SCALE));
    puffWidth = Math.max(1, Math.round(clientWidth * PUFF_SCALE));
    puffHeight = Math.max(1, Math.round(clientHeight * PUFF_SCALE));
    puffs = createTarget(gl, 'puffs', puffWidth, puffHeight);
    smoke = createTarget(gl, 'smoke', smokeWidth, smokeHeight);

    particleCount = Math.min(
      Math.round((clientWidth * clientHeight) / AREA_PER_PARTICLE),
      PARTICLE_TEXTURE_SIZE ** 2,
    );
    if (!particles && moonTexture !== undefined) createParticles(moonTexture);
    else placeParticles();
    draw();
  }

  function createParticles(texture: TexImageSource | null) {
    deleteTargets(particles);
    particles = createPair('particles', PARTICLE_TEXTURE_SIZE, PARTICLE_TEXTURE_SIZE);
    assignHomes(texture);
    // The first time you see it, the moon gathers out of scattered smoke.
    hold = mode === 'still' ? 1 : 0;
    spread = 1 - hold;
    moveParticles(0, mode === 'still' ? 'in place' : 'scattered');
  }

  /** Gives every particle its spot on the moon, or makes it smoke. */
  function assignHomes(texture: TexImageSource | null) {
    deleteTargets(homes && [homes]);
    homes = createTarget(gl, 'particles', PARTICLE_TEXTURE_SIZE, PARTICLE_TEXTURE_SIZE);

    const image = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, image);
    if (texture) {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    gl.useProgram(homeProgram.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, homes.framebuffer);
    gl.viewport(0, 0, PARTICLE_TEXTURE_SIZE, PARTICLE_TEXTURE_SIZE);
    gl.uniform1i(homeProgram.uniform('uMoonTexture'), 0);
    gl.uniform1f(homeProgram.uniform('uMoonShare'), texture ? MOON_SHARE : 0);
    gl.uniform1i(homeProgram.uniform('uIsInk'), look.isInk ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.deleteTexture(image);
  }

  /** Puts the particles where they rest, unless they are blown apart or still gathering. */
  function placeParticles() {
    if (!getBox() && !frame) moveParticles(0, 'in place');
  }

  /** The edges around all of the copy, in CSS pixels. */
  function getCopyBounds() {
    if (!copyAreas.length) return null;
    return {
      top: Math.min(...copyAreas.map((area) => area.y)),
      right: Math.max(...copyAreas.map((area) => area.x + area.width)),
      bottom: Math.max(...copyAreas.map((area) => area.y + area.height)),
    };
  }

  /**
   * Where the moon sits, in canvas heights with y pointing up. It never covers the copy: it
   * goes beside it when there is room, running off the edge if it must, or else above it.
   */
  function getMoon() {
    const { clientWidth: width, clientHeight: height } = canvas;
    const place = (x: number, y: number, radius: number) => ({
      x: x / height,
      y: 1 - y / height,
      radius: radius / height,
    });
    const copy = getCopyBounds();
    if (!copy) return place(width / 2, height / 2, Math.min(height, width) * 0.4);

    const gap = 24;
    const roomBeside = width - copy.right;
    if (roomBeside > 240) {
      const radius = Math.min(height * 0.35, roomBeside * 0.72);
      return place(copy.right + gap + radius, height * 0.48, radius);
    }
    const radius = Math.min(height * 0.35, width * 0.42);
    return place(width - radius * 0.9, copy.top - gap - radius, radius);
  }

  function getPixelRatio() {
    return Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
  }

  function moveAir(delta: number) {
    if (!air) return;
    let vx = (to.x - from.x) / delta;
    let vy = (to.y - from.y) / delta;
    const limit = Math.min(1, MAX_SPEED / Math.max(Math.hypot(vx, vy), 1e-6));
    vx *= limit;
    vy *= limit;
    measureBoxVelocity(delta);

    const { program, uniform } = velocityProgram;
    gl.useProgram(program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, air[1].framebuffer);
    gl.viewport(0, 0, airWidth, VELOCITY_HEIGHT);
    bindTexture(velocityProgram, 'uVelocity', 0, air[0]);
    gl.uniform1f(uniform('uAspect'), getAspect());
    gl.uniform1f(uniform('uDelta'), delta);
    gl.uniform1f(uniform('uTime'), time);
    gl.uniform2f(uniform('uFrom'), from.x, from.y);
    gl.uniform2f(uniform('uTo'), to.x, to.y);
    gl.uniform2f(uniform('uPush'), vx, vy);
    gl.uniform1f(uniform('uAmount'), amount);
    gl.uniform2f(uniform('uBoxVelocity'), boxVelocity.x, boxVelocity.y);
    setBoxUniform(velocityProgram, 'uBox', getBox());
    setBurstUniform(velocityProgram);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    air.reverse();
    from = to;
    amount = 0;
  }

  function moveParticles(delta: number, seed?: 'in place' | 'scattered') {
    if (!air || !particles || !homes) return;
    const { program, uniform } = particleProgram;
    gl.useProgram(program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, particles[1].framebuffer);
    gl.viewport(0, 0, PARTICLE_TEXTURE_SIZE, PARTICLE_TEXTURE_SIZE);
    bindTexture(particleProgram, 'uParticles', 0, particles[0]);
    bindTexture(particleProgram, 'uVelocity', 1, air[0]);
    bindTexture(particleProgram, 'uHomes', 2, homes);
    gl.uniform1f(uniform('uAspect'), getAspect());
    gl.uniform1f(uniform('uDelta'), delta);
    gl.uniform1f(uniform('uDrift'), delta * speed);
    gl.uniform1f(uniform('uTime'), time);
    gl.uniform1ui(uniform('uFrame'), step++);
    gl.uniform1i(uniform('uSeed'), seed ? 1 : 0);
    gl.uniform1i(uniform('uScatter'), seed === 'scattered' ? 1 : 0);
    const moon = getMoon();
    gl.uniform3f(uniform('uMoon'), moon.x, moon.y, moon.radius);
    gl.uniform1f(uniform('uHold'), hold);
    setBurstUniform(particleProgram);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    particles.reverse();
  }

  /** Turns the moon's particles into smoke. */
  function drawPuffs() {
    if (!particles || !homes || !puffs) return;
    const { program, uniform } = puffProgram;
    const moonRadius = getMoon().radius * puffHeight;
    const moonPixels = Math.PI * moonRadius ** 2;
    gl.useProgram(program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, puffs.framebuffer);
    gl.viewport(0, 0, puffWidth, puffHeight);
    gl.clear(gl.COLOR_BUFFER_BIT);
    bindTexture(puffProgram, 'uParticles', 0, particles[0]);
    bindTexture(puffProgram, 'uHomes', 1, homes);
    gl.uniform1f(uniform('uSpread'), spread);
    gl.uniform1f(uniform('uStrength'), strength);
    gl.uniform1f(uniform('uSize'), 10 * PUFF_SCALE + moonRadius * 0.04);
    gl.uniform1f(uniform('uMass'), moonPixels / (particleCount * MOON_SHARE));
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.drawArrays(gl.POINTS, 0, particleCount);
    gl.disable(gl.BLEND);
  }

  function drawSmoke() {
    if (!air || !puffs || !smoke) return;
    const { program, uniform } = smokeProgram;
    const moon = getMoon();
    gl.useProgram(program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, smoke.framebuffer);
    gl.viewport(0, 0, smokeWidth, smokeHeight);
    bindTexture(smokeProgram, 'uVelocity', 0, air[0]);
    bindTexture(smokeProgram, 'uPuffs', 1, puffs);
    gl.uniform1f(uniform('uAspect'), getAspect());
    gl.uniform1f(uniform('uTime'), time);
    gl.uniform3f(uniform('uMoon'), moon.x, moon.y, moon.radius);
    gl.uniform1f(uniform('uSpread'), moonTexture ? spread : 1);
    setLookUniforms(smokeProgram);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.useProgram(coverProgram.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    bindTexture(coverProgram, 'uSmoke', 0, smoke);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function setLookUniforms(program: Program) {
    gl.uniform3f(program.uniform('uSmokeColor'), ...look.color);
    gl.uniform1f(program.uniform('uBehindCopy'), look.behindCopy);
    const height = canvas.clientHeight || 1;
    const { right, bottom } = getCopyBounds() ?? { right: -height, bottom: 0 };
    gl.uniform2f(program.uniform('uCopyEnd'), right / height, 1 - bottom / height);
  }

  function draw() {
    if (!particles || !homes || gl.isContextLost()) return;
    drawPuffs();
    drawSmoke();

    const { program, uniform } = pointProgram;
    gl.useProgram(program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    bindTexture(pointProgram, 'uParticles', 0, particles[0]);
    bindTexture(pointProgram, 'uHomes', 1, homes);
    gl.uniform2f(uniform('uResolution'), canvas.width, canvas.height);
    gl.uniform1f(uniform('uPixelRatio'), getPixelRatio());
    gl.uniform1f(uniform('uSpread'), spread);
    setLookUniforms(pointProgram);
    gl.enable(gl.BLEND);
    // Where specks and smoke overlap, show the stronger. Adding them up could hide the copy.
    gl.blendEquation(gl.MAX);
    gl.drawArrays(gl.POINTS, 0, Math.round(particleCount * SPECK_SHARE));
    gl.disable(gl.BLEND);
  }

  function tick(now: number) {
    const delta = Math.min(Math.max((now - lastFrame) / 1000, 1 / 240), 1 / 30);
    lastFrame = now;
    remaining -= delta;

    // Ease in and out of stillness instead of stopping dead.
    const targetSpeed = Math.min(Math.max(remaining / 2.5, 0), 1);
    speed += (targetSpeed - speed) * (1 - Math.exp(-5 * delta));
    time += delta * speed;

    if (burst) burst.age += delta;
    if (burst && burst.age > BURST_SECONDS) burst = null;
    // The moon lets go at once, and pulls itself back together slowly.
    const isApart = getBox() !== null;
    hold = isApart ? 0 : Math.min(hold + delta / GATHER_SECONDS, 1);
    spread += ((isApart ? 1 : 0) - spread) * (1 - Math.exp(-(isApart ? 5 : 2.2) * delta));

    strength += ((isApart ? DISPERSED_STRENGTH : 1) - strength) * (1 - Math.exp(-1.2 * delta));

    moveAir(delta);
    moveParticles(delta);
    draw();
    frame = remaining > 0 ? requestAnimationFrame(tick) : 0;
  }

  function start() {
    if (frame || mode !== 'play' || remaining <= 0 || gl.isContextLost()) return;
    lastFrame = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function onContextLost(event: Event) {
    event.preventDefault();
    stop();
    air = particles = null;
    homes = puffs = smoke = null;
  }

  function onContextRestored() {
    if (!setup()) return;
    resize();
    start();
  }

  if (!setup()) return null;
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);

  return {
    setMode(next) {
      mode = next;
      if (mode === 'play') {
        start();
        return;
      }
      stop();
      if (mode !== 'still') return;
      // Put any pushed smoke back.
      hold = 1;
      spread = 0;
      strength = 1;
      moveParticles(0, 'in place');
      draw();
    },
    setLook(next) {
      const needsNewHomes = next.isInk !== look.isInk;
      look = next;
      if (needsNewHomes && moonTexture && particles && !gl.isContextLost()) {
        assignHomes(moonTexture);
        if (mode === 'play') {
          // Particles fly to their new spots.
          remaining = SETTLE_SECONDS;
          start();
        } else {
          placeParticles();
        }
      }
      draw();
    },
    setMoon(texture) {
      moonTexture = texture;
      if (!air || gl.isContextLost()) return;
      createParticles(texture);
      draw();
      start();
    },
    setCopyAreas(next) {
      copyAreas = next;
      placeParticles();
      draw();
    },
    stir(x, y) {
      if (mode !== 'play') return;
      const now = performance.now();
      const height = canvas.clientHeight || 1;
      const point = { x: x / height, y: 1 - y / height };

      // After a gap, start a new stroke instead of drawing a line across the canvas.
      if (now - lastStir > 120) from = point;
      lastStir = now;
      to = point;

      const distance = Math.hypot(to.x - from.x, to.y - from.y);
      amount = Math.max(amount, Math.min(distance * 30, 1));
      remaining = SETTLE_SECONDS;
      start();
    },
    setObstacle(next) {
      const { clientWidth, clientHeight } = canvas;
      const touches = (box: Obstacle | null) =>
        box !== null &&
        box.x < clientWidth &&
        box.y < clientHeight &&
        box.x + box.width > 0 &&
        box.y + box.height > 0;
      const hasMoved =
        next?.x !== obstacle?.x ||
        next?.y !== obstacle?.y ||
        next?.width !== obstacle?.width ||
        next?.height !== obstacle?.height;
      // Off screen it can't disturb anything, so don't keep the smoke awake for it.
      const hasAppeared = next !== null && obstacle === null;
      const isDisturbed = hasMoved && (hasAppeared || touches(next) || touches(obstacle));

      // After a rest, measure speed from where it was resting, not from an older frame.
      if (!frame) boxFrom = null;
      obstacle = next;
      if (mode !== 'play' || !isDisturbed) return;
      if (hasAppeared) {
        burst = { x: (next.x + next.width / 2) / (clientHeight || 1), y: 0.5, age: 0 };
      }
      remaining = SETTLE_SECONDS;
      start();
    },
    dispose() {
      stop();
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      deleteTargets(air);
      deleteTargets(particles);
      for (const target of [homes, puffs, smoke]) deleteTargets(target && [target]);
      for (const { program } of [
        homeProgram,
        velocityProgram,
        particleProgram,
        puffProgram,
        smokeProgram,
        coverProgram,
        pointProgram,
      ]) {
        gl.deleteProgram(program);
      }
    },
  };
}
