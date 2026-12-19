import {
  BufferGeometry, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute,
  Group, LatheGeometry, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, Shape, SphereGeometry, TorusGeometry,
  Vector2, Vector3,
} from "three";
import type { Tip } from "./fir";
import { displayOrnament, PAINT, toServerOrnament } from "@/features/tree/ornaments";

// Display-only IDs. Never write the sample snowflake into a member's assignment.
type Design = number | "snow";

function designFor(button: HTMLElement): Design | null {
  const icon = button.querySelector<HTMLElement>(".orn");
  if (!icon) return null;
  if (icon.dataset.ornamentId !== undefined) return displayOrnament(Number(icon.dataset.ornamentId));
  // Only the old, standalone storyboard uses a 2 x 2 sprite.
  const art = icon.style;
  const [x, y] = art.getPropertyValue("--pos").trim().split(/\s+/).map(parseFloat);
  const hue = parseFloat(art.getPropertyValue("--h"));
  if (![0, 100].includes(x) || ![0, 100].includes(y) || ![0, 150].includes(hue)) return null;
  const id = x / 100 + y / 50 + (hue ? 4 : 0);
  if (id === 3 && button.dataset.act === "detail:a21") return "snow";
  return id;
}

const ivory = 0xfff4d3;
const gold = 0xf4b449;

// Bake each solid and its trim into a single geometry shared by like ornaments.
function model(design: Design) {
  const vertices: number[] = [], normals: number[] = [], paints: number[] = [];
  function add(part: BufferGeometry, paint: number, metallic = 0) {
    const p = part.getAttribute("position"), n = part.getAttribute("normal");
    const index = part.index;
    for (let i = 0; i < (index?.count ?? p.count); i++) {
      const j = index ? index.getX(i) : i;
      vertices.push(p.getX(j), p.getY(j), p.getZ(j));
      normals.push(n.getX(j), n.getY(j), n.getZ(j));
      paints.push((paint >> 16) / 255, ((paint >> 8) & 255) / 255, (paint & 255) / 255, metallic);
    }
    part.dispose();
  }
  function oval(x: number, y: number, z: number, w: number, h: number, depth: number,
                paint: number, rotate = 0, metal = 0) {
    add(new SphereGeometry(1, 20, 14).scale(w, h, depth).rotateZ(rotate).translate(x, y, z), paint, metal);
  }
  function ring(y: number, radius: number, thickness: number, paint: number) {
    add(new TorusGeometry(radius, thickness, 6, 36).rotateX(Math.PI / 2).translate(0, y, 0), paint, .9);
  }
  function crystal(scale: number, centerY: number, z: number) {
    for (let arm = 0; arm < 6; arm++) {
      const a = arm * Math.PI / 3;
      function stroke(x: number, y: number, length: number, angle: number, width: number) {
        const bar = new CylinderGeometry(width, width, length, 7)
          .rotateZ(angle).translate(x, y, 0).rotateZ(a).scale(scale, scale, scale);
        add(bar.translate(0, centerY, z), ivory, .13);
      }
      stroke(0, .19, .39, 0, .035);
      for (const side of [-1, 1]) stroke(.069 * side, .274, .20, -.8 * side, .025);
      oval(-Math.sin(a) * .39 * scale, centerY + Math.cos(a) * .39 * scale, z,
        .04 * scale, .04 * scale, .04 * scale, ivory);
    }
  }
  add(new CylinderGeometry(.014, .017, .092, 6).translate(0, .315, 0), gold, .7);
  add(new TorusGeometry(.065, .014, 6, 16).translate(0, .403, 0), gold, .8);
  const dto = design === "snow" ? null : toServerOrnament(design);
  const body = dto ? parseInt(PAINT[dto.color].hex.slice(1), 16) : 0;
  const metal = dto?.color === "silver" || dto?.color === "gold" ? .75 : .12;
  if (dto?.shape === "ball") {
    oval(0, -.066, 0, .356, .356, .356, body, 0, metal);
    add(new CylinderGeometry(.09, .106, .095, 15).translate(0, .304, 0), gold, 1);
    ring(.268, .106, .015, 0xffdd87);
    ring(.348, .09, .012, 0xf7cf72);
  } else if (dto?.shape === "bell") {
    const profile = [[.001,-.21],[.30,-.30],[.393,-.276],[.38,-.237],
      [.32,-.18],[.27,-.04],[.244,.12],[.22,.19],[.148,.265],[.001,.303]];
    add(new LatheGeometry(profile.map(([x,y]) => new Vector2(x, y)), 40), body, Math.max(.45, metal));
    ring(-.255, .38, .024, 0xffda76);
    ring(-.19, .334, .012, 0xffe7ab);
    oval(0, -.306, 0, .084, .09, .084, 0xf7b244, 0, .85);
    for (const side of [-1, 1]) oval(.11 * side, .301, .12, .14, .062, .06, 0xab2f2b, .37 * side);
    oval(0, .294, .16, .063, .061, .051, 0xe44b36);
  } else if (dto?.shape === "heart" || dto?.shape === "star") {
    // Record charms have a suspension loop and use the member paint even
    // when the separate room-completion star is unlit.
    const shape = new Shape();
    if (dto.shape === "heart") {
      shape.moveTo(0, -.4);
      shape.bezierCurveTo(-.124,-.302,-.389,-.095,-.389,.117);
      shape.bezierCurveTo(-.389,.323,-.129,.389,0,.189);
      shape.bezierCurveTo(.129,.389,.389,.323,.389,.117);
      shape.bezierCurveTo(.389,-.095,.124,-.302,0,-.4);
      add(new CylinderGeometry(.016,.018,.151,8).translate(0,.259,0), gold, .8);
    } else {
      for (let i = 0; i < 10; i++) {
        const angle = i * Math.PI / 5;
        const radius = i % 2 === 0 ? .406 : .206;
        const x = Math.sin(angle) * radius;
        const y = Math.cos(angle) * radius - .06;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
    }
    shape.closePath();
    const gem = new ExtrudeGeometry(shape, { depth: .1, bevelThickness: .055, bevelSize: .026,
      bevelSegments: 4, curveSegments: 10 }).translate(0, 0, -.05);
    // Slightly convex front so the key light glides over the lacquer.
    const p = gem.getAttribute("position"), normal = gem.getAttribute("normal");
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      const bulge = Math.max(0, .21 - x*x - y*y) * .46;
      p.setZ(i, p.getZ(i) + bulge);
      const z = normal.getZ(i);
      const n = new Vector3(normal.getX(i) + .92*x*z, normal.getY(i) + .92*y*z, z).normalize();
      normal.setXYZ(i, n.x, n.y, n.z);
    }
    add(gem, body, metal);
  } else if (design === "snow") {
    crystal(.95, -.035, 0);
    oval(0, -.035, .026, .12, .12, .046, 0x87c6e0, 0, .34);
    oval(0, -.035, .067, .056, .056, .029, ivory);
  } else if (design === 3 || design === 7) {
    const wool = design === 3 ? 0x69b8de : 0xe4889e;
    oval(.022, -.085, 0, .255, .336, .128, wool, .1);
    oval(-.216, -.013, -.008, .112, .18, .092, wool, .57);
    oval(0, .24, .01, .27, .106, .139, ivory);
    crystal(.365, -.108, .134);
  } else {
    const dough = design === 2 ? 0xc47732 : 0x66c4a6;
    const shape = new Shape();
    shape.moveTo(-.11, .092);
    shape.bezierCurveTo(-.5,.16, -.49,-.12, -.19,-.095);
    shape.lineTo(-.267, -.285);
    shape.bezierCurveTo(-.286,-.45, -.09,-.454, 0,-.211);
    shape.bezierCurveTo(.09,-.454, .286,-.45, .267,-.285);
    shape.lineTo(.19, -.095);
    shape.bezierCurveTo(.49,-.12, .5,.16, .11,.092);
    shape.closePath();
    add(new ExtrudeGeometry(shape, { depth:.072, bevelThickness:.027, bevelSize:.028,
      bevelSegments:3, curveSegments:9 }).translate(0, 0, -.036), dough);
    oval(0,.208,0,.186,.179,.083,dough);
    for (const sign of [-1,1]) {
      oval(sign*.068,.231,.082,.021,.024,.013,0x402010);
      oval(sign*.30,.003,.065,.018,.093,.01,ivory,-sign*.13);
      oval(sign*.181,-.272,.065,.094,.019,.01,ivory,sign*.43);
    }
    add(new TorusGeometry(.072,.012,5,14,Math.PI*.8).rotateZ(Math.PI*1.1).translate(0,.205,.083),ivory);
    for (const y of [.016,-.094]) oval(0,y,.069,.036,.036,.02,ivory);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("paint", new Float32BufferAttribute(paints, 4));
  return geometry;
}

function finish(daylight: { value: Vector3 }) {
  return new ShaderMaterial({
    uniforms: { daylight },
    vertexShader: `
      attribute vec4 paint;
      varying vec4 coat;
      varying vec3 surface, local;
      void main() {
        coat = paint;
        surface = normalize(normalMatrix * normal);
        local = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform vec3 daylight;
      varying vec4 coat;
      varying vec3 surface, local;
      void main() {
        vec3 n = normalize(surface);
        float key = max(0., dot(n, normalize(vec3(-.55,.68,.62))));
        float glint = max(0., dot(n, normalize(vec3(-.35,.37,1.))));
        float rim = pow(1.-abs(n.z), 3.);
        float brushed = .05 * sin(local.y * 148.) + .44 * pow(glint, 13.);
        float sheen = mix(.135 * pow(glint, 5.), brushed, coat.a);
        vec3 light = vec3(.62,.61,.6) + key * vec3(.6,.57,.51);
        light += (daylight - 1.) * .09;
        vec3 lacquer = coat.rgb * light + vec3(1.,.88,.65) * sheen;
        float backlight = smoothstep(.25, .8, n.x);
        gl_FragColor = vec4(lacquer * (1. - .39 * rim) + vec3(.17,.18,.2) * rim * backlight, 1.);
      }`,
  });
}

// The old illustration's outer slots are outside the projection of the 3D fir.
// Choose a real shoot at the front, then clear the needles below the hook.
function findSupport(tips: Tip[], x: number, y: number, size: number) {
  const limit = Math.max(.28, (8.84 - y) * .425);
  const target = Math.max(-limit, Math.min(limit, x * .82));
  let best = tips[0], score = Infinity;
  for (const tip of tips) {
    const p = tip.point;
    if (p.z < .04) continue;
    const d = (p.x - target) ** 2 + (p.y - y) ** 2 - .081 * p.z;
    if (d < score) { best = tip; score = d; }
  }
  let depth = best.point.z;
  for (const { point: p } of tips) {
    if (Math.abs(p.x - best.point.x) > .35 * size ||
        p.y > best.point.y || p.y < best.point.y - size) continue;
    depth = Math.max(depth, p.z);
  }
  return { tip: best, depth: depth + .12 };
}

export function decorations(daylight: { value: Vector3 }, tips: Tip[]) {
  const group = new Group();
  const material = finish(daylight);
  const shadowPlane = new PlaneGeometry(1.1, 1.08);
  const shadowPaint = new ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 point;
      void main() {
        point = uv - .5;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 point;
      void main() {
        gl_FragColor = vec4(.01,.05,.07,.62 * (1. - smoothstep(.11,.49,length(point))));
      }`,
  });
  const cache = new Map<Design, BufferGeometry>();
  const cord = new CylinderGeometry(.014, .014, 1, 6);
  const brass = new MeshBasicMaterial({ color: 0xe7bd69 });
  const up = new Vector3(0, 1, 0);
  const charms: {
    element: HTMLElement; pivot: Group; hinge: Group; thread: Mesh;
    tilt: number; fresh: boolean; tip: Tip; diameter: number;
  }[] = [];
  let px = 1, py = 1;
  let start = 0;

  function clear() {
    for (const { element } of charms) {
      delete element.dataset.charm;
      element.style.removeProperty("left");
      element.style.removeProperty("top");
      element.style.removeProperty("translate");
      if (element.dataset.act === "detail:a21") element.removeAttribute("aria-description");
    }
    charms.length = 0;
    group.clear();
  }

  function attach(host: HTMLElement, seconds: number) {
    clear();
    start = seconds;
    for (const element of host.querySelectorAll<HTMLElement>(".hang")) {
      const design = designFor(element);
      if (design === null) continue;
      if (!cache.has(design)) cache.set(design, model(design));
      const charm = new Mesh(cache.get(design), material);
      const pivot = new Group();
      const hinge = new Group();
      const thread = new Mesh(cord, brass);
      charm.position.y = -.403;
      const shadow = new Mesh(shadowPlane, shadowPaint);
      shadow.position.set(.035, -.56, -.44);
      shadow.renderOrder = 2;
      hinge.add(charm, shadow);
      pivot.add(hinge);
      group.add(pivot, thread);
      element.dataset.charm = String(design);
      if (design === "snow") element.setAttribute("aria-description", "아이보리 눈송이 · 시안용 장식");
      const tilt = -parseFloat(element.style.getPropertyValue("--tilt")) * Math.PI / 180;
      charms.push({ element, pivot, hinge, thread, tilt, tip: tips[0], diameter: 0,
        fresh: element.classList.contains("fresh") });
    }
  }

  // Project the new anchor into the original accessible button on every resize.
  function resize(host: HTMLElement) {
    const width = host.clientWidth, height = host.clientHeight;
    const art = host.querySelector<HTMLElement>(".art")!;
    px = width / 11.1;
    py = height / 10;
    for (const charm of charms) {
      const { element, pivot, thread } = charm;
      const x = parseFloat(element.style.getPropertyValue("--x")) / 100;
      const y = parseFloat(element.style.getPropertyValue("--y")) / 100;
      const size = element.offsetWidth * .91;
      const hookY = 10 - (art.offsetTop + y * art.offsetHeight - size * .65) / py;
      const { tip, depth } = findSupport(tips, (x - .5) * 11.1, hookY, size / py);
      charm.tip = tip;
      charm.diameter = size;
      const start = tip.point.clone().add(new Vector3(0, .025, -.082));
      pivot.position.set(tip.point.x, tip.point.y - size * .235 / py, depth);
      pivot.scale.set(size / px, size / py, size / py);
      const delta = pivot.position.clone().sub(start);
      thread.scale.y = delta.length();
      thread.quaternion.setFromUnitVectors(up, delta.normalize());
      thread.position.lerpVectors(start, pivot.position, .5);
      element.style.left = (width / 2 + pivot.position.x * px) + "px";
      element.style.top = (height - pivot.position.y * py + size * .45 - art.offsetTop) + "px";
    }
  }

  function animate(seconds: number, still: boolean) {
    const t = still ? 1 : Math.min(1, (seconds - start) / 1.08);
    for (const { pivot, hinge, thread, tip, diameter, tilt, fresh, element } of charms) {
      // Match fir.ts sway at the branch tip. The whole cord shares that offset.
      const { point, amplitude, phase } = tip;
      const dx = amplitude * (Math.sin(seconds * 1.02 + point.y * .24) * .64
        + Math.sin(seconds * 1.56 + phase) * .31 + Math.sin(seconds * 2.45 + phase * 2) * .12);
      const dy = amplitude * .36 * Math.sin(seconds * 1.25 + phase + (point.x + dx) * .4);
      pivot.position.x = point.x + dx;
      pivot.position.y = point.y + dy - diameter * .235 / py;
      thread.position.x = pivot.position.x;
      thread.position.y = (point.y + dy + .025 + pivot.position.y) / 2;
      const swing = fresh && t < 1 ? Math.cos(t * 12) * (1 - t) ** 3 : 0;
      hinge.rotation.z = .56 * tilt + .48 * swing + .14 * dx;
      const factor = fresh && t < 1 ? 1 - .72 * (1 - t) ** 10 : 1;
      hinge.scale.setScalar(factor);
      const offset = dx * px + diameter * .45 * Math.sin(hinge.rotation.z);
      element.style.translate = `calc(-50% + ${offset.toFixed(1)}px) calc(-50% - ${(dy * py).toFixed(1)}px)`;
      thread.visible = pivot.visible = !element.classList.contains("removing");
    }
  }
  function dispose() {
    clear();
    cache.forEach((geometry) => geometry.dispose());
    material.dispose();
    shadowPlane.dispose();
    shadowPaint.dispose();
    cord.dispose();
    brass.dispose();
  }
  return { group, attach, resize, animate, clear, dispose };
}
