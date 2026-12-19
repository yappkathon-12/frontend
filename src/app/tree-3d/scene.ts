import {
  CylinderGeometry, DoubleSide, Mesh, MeshBasicMaterial, OrthographicCamera,
  Scene, ShaderMaterial, WebGLRenderer, Points, Line, InstancedMesh,
} from "three";
import { growFir, wind } from "./fir";
import { garland } from "./lights";
import { valley } from "./winter";
import { snowfall, snowCaps } from "./snow";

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
  const background = valley();
  scene.background = background;
  const camera = new OrthographicCamera(-5.55, 5.55, 10, 0, .1, 50);
  camera.position.z = 16;
  const seconds = { value: 0 };
  const pixels = { value: 40 };
  const uniforms = { seconds, pixels };
  const fir = growFir();
  const branches = new ShaderMaterial({
    uniforms: { seconds }, side: DoubleSide,
    vertexShader: wind + `
      attribute vec3 color;
      varying vec3 tint;
      void main() {
        float edge = smoothstep(.5, 1., abs(position.x) / max(.25, (9.1 - position.y) * .51));
        float moon = clamp(.6 + position.x * .18, 0., 1.);
        tint = color * (.82 + .35 * moon) + vec3(.06,.11,.15) * edge * moon;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(sway(position), 1.);
      }`,
    fragmentShader: `
      varying vec3 tint;
      void main() { gl_FragColor = vec4(tint, 1.); }`,
  });
  const trunk = new Mesh(new CylinderGeometry(.048, .25, 8.2, 14), new MeshBasicMaterial({ color: 0x47342e }));
  trunk.position.y = 4.57;
  scene.add(trunk, new Mesh(fir.geometry, branches));
  scene.add(...garland(fir.tips, uniforms), snowCaps(fir.tips, uniforms), snowfall(uniforms));

  let frame = 0, previous = 0;
  let visible = true;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const render = () => renderer.render(scene, camera);
  function resize() {
    if (!host || !host.clientWidth || !host.clientHeight) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    pixels.value = canvas.height / 10;
    render();
  }
  function tick(now: number) {
    if (now - previous >= 31) {
      seconds.value += Math.min(.08, (now - previous) / 1000);
      previous = now;
      render();
    }
    frame = requestAnimationFrame(tick);
  }
  function play() {
    cancelAnimationFrame(frame);
    if (!host) return;
    previous = performance.now();
    if (reduced.matches || query.get("motion") === "reduce") {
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
    size.disconnect();
    view.disconnect();
    canvas.remove();
    host?.classList.remove(live);
    host = null;
  }
  function dispose() {
    if (destroyed) return;
    destroyed = true;
    detach();
    document.removeEventListener("visibilitychange", play);
    reduced.removeEventListener("change", play);
    canvas.removeEventListener("webglcontextlost", dispose);
    scene.traverse((node) => {
      if (node instanceof InstancedMesh) node.dispose();
      if (node instanceof Mesh || node instanceof Points || node instanceof Line) {
        node.geometry.dispose();
        node.material.dispose();
      }
    });
    background.dispose();
    renderer.dispose();
    if (!context?.isContextLost()) renderer.forceContextLoss();
  }
  function attach(next: HTMLElement) {
    if (destroyed) return;
    host = next;
    host.prepend(canvas);
    resize();
    host.classList.add(live);
    size.observe(host);
    view.observe(host);
    play();
  }
  document.addEventListener("visibilitychange", play);
  reduced.addEventListener("change", play);
  canvas.addEventListener("webglcontextlost", dispose);
  return { attach, detach, dispose };
}
