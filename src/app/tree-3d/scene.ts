import {
  CylinderGeometry, DoubleSide, Mesh, MeshBasicMaterial, OrthographicCamera,
  Scene, ShaderMaterial, WebGLRenderer, Points, Line, InstancedMesh,
  LatheGeometry, Vector2, Float32BufferAttribute, Color,
} from "three";
import { growFir, wind } from "./fir";
import { garland } from "./lights";
import { createSky } from "./sky";
import { snowfall, snowCaps } from "./snow";
import { decorations } from "./ornaments";

// The base fits over the trunk. Its neck comes forward through the last shoots
// to meet the lower notch of the existing, keyboard-accessible SVG star.
function starSocket() {
  const profile = [
    [.082, 8.3], [.15, 8.405], [.15, 8.45], [.11, 8.47],
    [.078, 8.57], [.124, 8.59], [.124, 8.635], [.074, 8.65], [.07, 8.84],
  ];
  const geometry = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 16);
  const points = geometry.getAttribute("position");
  const colors = [];
  for (let i = 0; i < points.count; i++) {
    const y = points.getY(i);
    const forward = Math.min(1, Math.max(0, (y - 8.3) / .14));
    points.setZ(i, points.getZ(i) + forward * .41);
    const nx = geometry.getAttribute("normal").getX(i);
    const highlight = Math.exp(-12 * (nx + .32) ** 2);
    const metal = new Color(y > 8.58 && y < 8.64 ? 0xffdf98 : 0xc39855);
    metal.multiplyScalar(.42 + .89 * highlight);
    colors.push(metal.r, metal.g, metal.b);
  }
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true }));
}

export function createTree(live: string) {
  let host: HTMLElement | null = null;
  let destroyed = false;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const query = new URLSearchParams(location.search);
  const context = query.get("render") === "static" ? null :
    canvas.getContext("webgl2", { antialias: true, alpha: false });
  if (!context) return;
  const renderer = new WebGLRenderer({ canvas, context, antialias: true });
  const scene = new Scene();
  const sky = createSky();
  const fir = growFir();
  const charms = decorations(sky.tree, fir.tips);
  scene.add(sky.mesh, charms.group);
  const camera = new OrthographicCamera(-5.55, 5.55, 10, 0, .1, 50);
  camera.position.z = 16;
  const seconds = { value: 0 };
  const pixels = { value: 40 };
  const uniforms = { seconds, pixels, lamp: sky.lamp };
  const branches = new ShaderMaterial({
    uniforms: { seconds, daylight: sky.tree }, side: DoubleSide,
    vertexShader: wind + `
      attribute vec3 color;
      uniform vec3 daylight;
      varying vec3 tint;
      void main() {
        float edge = smoothstep(.5, 1., abs(position.x) / max(.25, (9.1 - position.y) * .51));
        float moon = clamp(.6 + position.x * .18, 0., 1.);
        tint = (color * (.82 + .35 * moon) + vec3(.06,.11,.15) * edge * moon) * daylight;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(sway(position), 1.);
      }`,
    fragmentShader: `
      varying vec3 tint;
      void main() { gl_FragColor = vec4(tint, 1.); }`,
  });
  const trunk = new Mesh(new CylinderGeometry(.048, .25, 8.2, 14), new MeshBasicMaterial({ color: 0x47342e }));
  trunk.position.y = 4.57;
  scene.add(trunk, starSocket(), new Mesh(fir.geometry, branches));
  scene.add(...garland(fir.tips, uniforms), snowCaps(fir.tips, uniforms), snowfall(uniforms));

  let frame = 0, previous = 0, timer = 0;
  let visible = true;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const still = () => reduced.matches || query.get("motion") === "reduce";
  function render() {
    charms.animate(seconds.value, still());
    renderer.render(scene, camera);
  }
  function resize() {
    if (!host || !host.clientWidth || !host.clientHeight) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    pixels.value = canvas.height / 10;
    // Match the orthographic crown at y=8.98 even when .art extends past the
    // canvas. Leave room for the rays at the peak of the completion animation.
    const art = host.querySelector<HTMLElement>(".art")!;
    host.style.setProperty("--crown-center", (host.clientHeight * .102 - art.offsetTop) + "px");
    host.style.setProperty("--crown-limit", host.clientHeight * .144 + "px");
    charms.resize(host);
    render();
  }
  function tick(now: number) {
    if (now - previous >= 31) {
      const elapsed = (now - previous) / 1000;
      sky.advance(elapsed);
      seconds.value += Math.min(.08, elapsed);
      previous = now;
      render();
    }
    frame = requestAnimationFrame(tick);
  }
  function checkClock() {
    window.clearTimeout(timer);
    if (!host || document.hidden) return;
    const { period, next } = sky.update();
    canvas.dataset.period = period;
    host.toggleAttribute("data-still", still());
    if (still()) {
      sky.advance(Infinity);
      render();
    }
    timer = window.setTimeout(checkClock, next);
  }
  function play() {
    cancelAnimationFrame(frame);
    checkClock();
    if (!host) return;
    previous = performance.now();
    if (still()) {
      seconds.value = 20;
      render();
    } else if (visible && !document.hidden) {
      frame = requestAnimationFrame(tick);
    }
  }
  const size = new ResizeObserver(resize);
  const view = new IntersectionObserver(([entry]) => {
    if (entry.target === host) { visible = entry.isIntersecting; play(); }
  });
  function detach() {
    cancelAnimationFrame(frame);
    window.clearTimeout(timer);
    size.disconnect();
    view.disconnect();
    charms.clear();
    canvas.remove();
    host?.classList.remove(live);
    host?.style.removeProperty("--crown-center");
    host?.style.removeProperty("--crown-limit");
    host?.removeAttribute("data-still");
    host = null;
  }
  function dispose() {
    if (destroyed) return;
    destroyed = true;
    detach();
    document.removeEventListener("visibilitychange", play);
    window.removeEventListener("pageshow", play);
    window.removeEventListener("focus", checkClock);
    reduced.removeEventListener("change", play);
    canvas.removeEventListener("webglcontextlost", dispose);
    scene.traverse((node) => {
      if (node instanceof InstancedMesh) node.dispose();
      if (node instanceof Mesh || node instanceof Points || node instanceof Line) {
        node.geometry.dispose();
        node.material.dispose();
      }
    });
    sky.dispose();
    charms.dispose();
    renderer.dispose();
    if (!context?.isContextLost()) renderer.forceContextLoss();
  }
  function attach(next: HTMLElement) {
    if (destroyed) return;
    host = next;
    charms.attach(next, seconds.value);
    host.prepend(canvas);
    resize();
    host.classList.add(live);
    size.observe(host);
    view.observe(host);
    play();
  }
  document.addEventListener("visibilitychange", play);
  window.addEventListener("pageshow", play);
  window.addEventListener("focus", checkClock);
  reduced.addEventListener("change", play);
  canvas.addEventListener("webglcontextlost", dispose);
  return { attach, detach, dispose };
}
