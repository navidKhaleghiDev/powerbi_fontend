import { getFlowPasses } from './shaders';

export interface FlowStatus {
  state: 'loading' | 'ready' | 'fallback';
  paused: boolean;
}

export interface FlowController {
  setDark(dark: boolean): void;
  setPaused(paused: boolean): void;
  destroy(): void;
}

interface DrawPass {
  program: WebGLProgram;
  shaders: WebGLShader[];
  mode: number;
  count: number;
  instances: number;
  solid: boolean;
  uniforms: Record<string, WebGLUniformLocation | null>;
}

export function mountFlow(
  canvas: HTMLCanvasElement,
  dark: boolean,
  report: (status: FlowStatus) => void,
): FlowController | null {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    powerPreference: 'low-power',
  });
  return gl ? startRenderer(gl, canvas, dark, report) : null;
}

function startRenderer(
  gl: WebGL2RenderingContext,
  inputCanvas: HTMLCanvasElement,
  initialDark: boolean,
  report: (status: FlowStatus) => void,
): FlowController {
  const canvas = inputCanvas;
  let dark = initialDark;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController();
  const { signal } = events;
  const passes: DrawPass[] = [];
  let compileStatus: number | undefined;
  let state: FlowStatus['state'] = 'loading';
  let paused = reduced.matches;
  let lost = false;
  let visible = true;
  let dirty = true;
  let resize = true;
  let frame = 0;
  let last = 0;
  let time = 3.8;
  let interval = 1000 / (window.matchMedia('(pointer: coarse)').matches ? 24 : 30);
  let quality = 1;
  let slowFrames = 0;
  let bounds: DOMRect | undefined;
  let resizeObserver: ResizeObserver | undefined;
  let intersectionObserver: IntersectionObserver | undefined;
  const pointer = { x: 0, y: 0, dx: 0, dy: 0, targetX: 0, targetY: 0 };

  function notify(next: FlowStatus['state']) {
    state = next;
    report({ state, paused });
  }

  function stop() {
    window.cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  }

  function destroy() {
    stop();
    events.abort();
    resizeObserver?.disconnect();
    intersectionObserver?.disconnect();
    if (!gl.isContextLost()) {
      gl.useProgram(null);
      for (const { program, shaders } of passes) {
        gl.deleteProgram(program);
        for (const shader of shaders) gl.deleteShader(shader);
      }
    }
    passes.length = 0;
  }

  function fail() {
    destroy();
    notify('fallback');
  }

  function request() {
    if (!frame && !signal.aborted && !lost && visible && !document.hidden && (dirty || !paused)) {
      frame = window.requestAnimationFrame(update);
    }
  }

  function invalidate() {
    dirty = true;
    request();
  }

  function resizeCanvas() {
    resize = true;
    invalidate();
  }

  function visibilityChanged() {
    if (!visible || document.hidden) stop();
    else resizeCanvas();
  }

  function setPaused(next: boolean) {
    if (paused === next) return;
    paused = next;
    stop();
    notify(state);
    invalidate();
  }

  function initialise() {
    notify('loading');
    compileStatus = gl.getExtension('KHR_parallel_shader_compile')?.COMPLETION_STATUS_KHR;
    for (const [vertex, fragment, mode, count, instances, solid] of getFlowPasses()) {
      const program = gl.createProgram();
      if (!program) return fail();
      const shaders: WebGLShader[] = [];
      passes.push({ program, shaders, mode: gl[mode], count, instances, solid, uniforms: {} });
      for (const [kind, source] of [
        [gl.VERTEX_SHADER, vertex],
        [gl.FRAGMENT_SHADER, fragment],
      ] as const) {
        const shader = gl.createShader(kind);
        if (!shader) return fail();
        shaders.push(shader);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    resizeCanvas();
  }

  function linkReady() {
    // Poll parallel compilation first so the login form stays responsive while the GPU works.
    const status = compileStatus;
    if (status !== undefined && passes.some((p) => !gl.getProgramParameter(p.program, status)))
      return false;
    for (const { program, uniforms, shaders } of passes) {
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        fail();
        return false;
      }
      for (const key of ['pixelSize', 'cssSize', 'gaze', 'angle', 'night']) {
        uniforms[key] = gl.getUniformLocation(program, key);
      }
      for (const shader of shaders) {
        gl.detachShader(program, shader);
        gl.deleteShader(shader);
      }
      shaders.length = 0;
    }
    return true;
  }

  function draw(width: number, height: number) {
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    for (const pass of passes) {
      const u = pass.uniforms;
      gl.depthMask(pass.solid);
      gl.useProgram(pass.program);
      gl.uniform2f(u.pixelSize, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.uniform2f(u.cssSize, width, height);
      gl.uniform2f(u.gaze, pointer.x, pointer.y);
      gl.uniform1f(u.angle, (time * Math.PI) / 12);
      gl.uniform1f(u.night, dark ? 1 : 0);
      gl.drawArraysInstanced(pass.mode, 0, pass.count, pass.instances);
    }
  }

  function advance(elapsed: number) {
    const dt = Math.min(0.09, elapsed / 1000);
    // A critically damped spring smooths pointer changes across different frame rates.
    const k = 6.6;
    const decay = Math.exp(-k * dt);
    const p = pointer;
    const vx = (p.x - p.targetX) * k + p.dx;
    const vy = (p.y - p.targetY) * k + p.dy;
    p.x = p.targetX + (p.x - p.targetX + vx * dt) * decay;
    p.y = p.targetY + (p.y - p.targetY + vy * dt) * decay;
    p.dx = (p.dx - k * vx * dt) * decay;
    p.dy = (p.dy - k * vy * dt) * decay;
    time = (time + dt * 0.8) % 24;

    slowFrames = elapsed > interval * 1.76 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames >= 16) {
      slowFrames = 0;
      if (quality > 0.74) {
        quality *= 0.84;
        resize = true;
      } else {
        interval = 1000 / 18;
      }
    }
  }

  function update(now: number) {
    frame = 0;
    if (signal.aborted || gl.isContextLost()) return;
    if (state === 'loading' && !linkReady()) {
      request();
      return;
    }
    const elapsed = last ? now - last : 0;
    if (!dirty && elapsed < interval - 0.8) {
      request();
      return;
    }
    if (resize || !bounds) {
      bounds = canvas.getBoundingClientRect();
      const { width, height } = bounds;
      if (width < 1 || height < 1) return;
      const scale =
        Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(1_750_000 / (width * height))) *
        quality;
      const w = Math.max(1, Math.round(width * scale));
      const h = Math.max(1, Math.round(height * scale));
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      resize = false;
    }
    if (!paused) advance(elapsed);
    last = now;
    dirty = false;
    draw(bounds.width, bounds.height);
    if (state !== 'ready') notify('ready');
    request();
  }

  function resetPointer() {
    pointer.targetX = pointer.targetY = 0;
  }

  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault();
      lost = true;
      stop();
      passes.length = 0;
      notify('fallback');
    },
    { signal },
  );
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      lost = false;
      initialise();
    },
    { signal },
  );
  document.addEventListener('visibilitychange', visibilityChanged, { signal });
  window.addEventListener('pageshow', visibilityChanged, { signal });
  window.addEventListener('pagehide', stop, { signal });
  window.addEventListener('resize', resizeCanvas, { signal });
  reduced.addEventListener('change', (ev) => setPaused(ev.matches), { signal });
  window.addEventListener(
    'pointermove',
    (ev) => {
      if (ev.pointerType !== 'mouse' || !visible || !bounds?.width || !bounds.height || paused)
        return;
      pointer.targetX = Math.max(
        -1,
        Math.min(1, (2 * (ev.clientX - bounds.left)) / bounds.width - 1),
      );
      pointer.targetY = Math.max(
        -1,
        Math.min(1, (2 * (ev.clientY - bounds.top)) / bounds.height - 1),
      );
    },
    { passive: true, signal },
  );
  window.addEventListener('blur', resetPointer, { signal });
  document.documentElement.addEventListener('pointerleave', resetPointer, { signal });
  if (window.ResizeObserver) {
    resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(canvas);
  }
  if (window.IntersectionObserver) {
    intersectionObserver = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      visibilityChanged();
    });
    intersectionObserver.observe(canvas);
  }
  initialise();
  return {
    setDark(next) {
      dark = next;
      invalidate();
    },
    setPaused,
    destroy,
  };
}
