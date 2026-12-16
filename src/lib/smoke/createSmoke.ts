import { smokeShader, stirShader, vertexShader } from './shaders';

export type RGB = readonly [number, number, number];

/** `play` animates, `pause` holds the current frame, `still` draws one calm frame. */
export type SmokeMode = 'play' | 'pause' | 'still';

/** Where something sits over the canvas, in CSS pixels from its top left. */
export type Obstacle = { x: number; y: number; width: number; height: number };

export type Smoke = {
  setMode: (mode: SmokeMode) => void;
  /** Push the smoke at a point, in CSS pixels from the canvas's top left. */
  stir: (x: number, y: number) => void;
  /** Place a solid box in the smoke. Call again as it moves, and it pushes smoke aside.
   * Going from `null` to a box sends a burst through the smoke. */
  setObstacle: (obstacle: Obstacle | null) => void;
  dispose: () => void;
};

/** Smoke is soft, so it can render below screen resolution and be scaled up. */
const RENDER_SCALE = 0.5;
const STIR_HEIGHT = 192;
/** Seconds of movement on load. Under 5, so it needs no pause button (WCAG 2.2.2). */
const INTRO_SECONDS = 4.5;
/** Seconds of movement after the last stir: long enough for the smoke to drift back. */
const SETTLE_SECONDS = 6;
const MAX_SPEED = 1.2;
/** How quickly the obstacle's speed follows the page, so wheel steps don't jolt the smoke. */
const OBSTACLE_RESPONSE = 14;
/** The burst is a ring that grows from the middle, in seconds and canvas heights a second. */
const BURST_SECONDS = 0.75;
const BURST_SPEED = 1.5;

type Program = {
  program: WebGLProgram;
  uniform: (name: string) => WebGLUniformLocation | null;
};
type Target = { texture: WebGLTexture; framebuffer: WebGLFramebuffer };

function createProgram(gl: WebGL2RenderingContext, fragmentSource: string): Program {
  const program = gl.createProgram();
  const sources = [
    [gl.VERTEX_SHADER, vertexShader],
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

function createTarget(gl: WebGL2RenderingContext, width: number, height: number): Target {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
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
export function createSmoke(canvas: HTMLCanvasElement, color: RGB): Smoke | null {
  const context = canvas.getContext('webgl2', { antialias: false, powerPreference: 'low-power' });
  if (!context) return null;
  const gl = context;

  let stirProgram: Program;
  let smokeProgram: Program;
  let read: Target | null = null;
  let write: Target | null = null;
  let stirWidth = 1;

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
    stirProgram = createProgram(gl, stirShader);
    smokeProgram = createProgram(gl, smokeShader);
    return true;
  }

  function deleteTargets() {
    for (const target of [read, write]) {
      gl.deleteTexture(target?.texture ?? null);
      gl.deleteFramebuffer(target?.framebuffer ?? null);
    }
    read = write = null;
  }

  /** The obstacle's center and half size, in canvas heights with y pointing up. */
  function getBox() {
    const height = canvas.clientHeight;
    // A still frame can't follow the page, so it ignores the obstacle.
    if (!obstacle || !height || mode === 'still') return null;
    return {
      x: (obstacle.x + obstacle.width / 2) / height,
      y: 1 - (obstacle.y + obstacle.height / 2) / height,
      halfWidth: obstacle.width / 2 / height,
      halfHeight: obstacle.height / 2 / height,
    };
  }

  function setBoxUniform({ uniform }: Program) {
    const box = getBox();
    const values = box ? ([box.x, box.y, box.halfWidth, box.halfHeight] as const) : null;
    gl.uniform4f(uniform('uBox'), ...(values ?? ([0, 0, 0, 0] as const)));
  }

  function setBurstUniform(delta: number) {
    if (burst) burst.age += delta;
    if (burst && burst.age > BURST_SECONDS) burst = null;
    const strength = burst ? 1 - burst.age / BURST_SECONDS : 0;
    const { x, y, age } = burst ?? { x: 0, y: 0, age: 0 };
    gl.uniform4f(stirProgram.uniform('uBurst'), x, y, age * BURST_SPEED, strength);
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
    canvas.width = Math.max(1, Math.round(clientWidth * RENDER_SCALE));
    canvas.height = Math.max(1, Math.round(clientHeight * RENDER_SCALE));

    deleteTargets();
    stirWidth = Math.max(1, Math.round((STIR_HEIGHT * clientWidth) / clientHeight));
    stirWidth = Math.min(stirWidth, 1024);
    read = createTarget(gl, stirWidth, STIR_HEIGHT);
    write = createTarget(gl, stirWidth, STIR_HEIGHT);
    boxFrom = null;
    boxVelocity = { x: 0, y: 0 };
    draw();
  }

  function stepStir(delta: number) {
    if (!read || !write) return;
    let vx = (to.x - from.x) / delta;
    let vy = (to.y - from.y) / delta;
    const limit = Math.min(1, MAX_SPEED / Math.max(Math.hypot(vx, vy), 1e-6));
    vx *= limit;
    vy *= limit;
    measureBoxVelocity(delta);

    gl.useProgram(stirProgram.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, write.framebuffer);
    gl.viewport(0, 0, stirWidth, STIR_HEIGHT);
    gl.bindTexture(gl.TEXTURE_2D, read.texture);
    gl.uniform1f(stirProgram.uniform('uAspect'), canvas.width / canvas.height);
    gl.uniform1f(stirProgram.uniform('uDelta'), delta);
    gl.uniform1f(stirProgram.uniform('uTime'), time);
    gl.uniform2f(stirProgram.uniform('uFrom'), from.x, from.y);
    gl.uniform2f(stirProgram.uniform('uTo'), to.x, to.y);
    gl.uniform2f(stirProgram.uniform('uVelocity'), vx, vy);
    gl.uniform1f(stirProgram.uniform('uAmount'), amount);
    gl.uniform2f(stirProgram.uniform('uBoxVelocity'), boxVelocity.x, boxVelocity.y);
    setBoxUniform(stirProgram);
    setBurstUniform(delta);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    [read, write] = [write, read];
    from = to;
    amount = 0;
  }

  function draw() {
    if (!read || gl.isContextLost()) return;
    gl.useProgram(smokeProgram.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.bindTexture(gl.TEXTURE_2D, read.texture);
    gl.uniform1f(smokeProgram.uniform('uAspect'), canvas.width / canvas.height);
    gl.uniform1f(smokeProgram.uniform('uTime'), time);
    gl.uniform3f(smokeProgram.uniform('uSmokeColor'), ...color);
    setBoxUniform(smokeProgram);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function tick(now: number) {
    const delta = Math.min(Math.max((now - lastFrame) / 1000, 1 / 240), 1 / 30);
    lastFrame = now;
    remaining -= delta;

    // Ease in and out of stillness instead of stopping dead.
    const targetSpeed = Math.min(Math.max(remaining / 2.5, 0), 1);
    speed += (targetSpeed - speed) * (1 - Math.exp(-5 * delta));
    time += delta * speed;

    stepStir(delta);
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
    read = write = null;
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
      // Resizing also puts any pushed smoke back.
      if (mode === 'still') resize();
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
      deleteTargets();
      gl.deleteProgram(stirProgram.program);
      gl.deleteProgram(smokeProgram.program);
    },
  };
}
