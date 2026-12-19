import {
  BufferGeometry, Float32BufferAttribute, IcosahedronGeometry, InstancedBufferAttribute,
  InstancedMesh, Object3D, Points, ShaderMaterial,
} from "three";
import { randomSource, type Tip, wind } from "./fir";
import type { Clock } from "./lights";

// One exposed shoot per horizontal cell. This leaves the lower faces green
// and bounds the cap count independently of the duration of the animation.
export function snowCaps(tips: Tip[], uniforms: Clock) {
  const random = randomSource(171);
  const surface = new Map<string, Tip>();
  for (const tip of tips) {
    const { x, z, y } = tip.point;
    const key = Math.floor(x * 3.3) + "," + Math.floor(z * 3.3);
    if ((surface.get(key)?.point.y ?? -1) < y) surface.set(key, tip);
  }
  const ledges = [...surface.values()].filter(() => random() < .62);
  const geometry = new IcosahedronGeometry(1, 1);
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: wind + `
      attribute float onset;
      varying vec3 tint;
      void main() {
        float amount = smoothstep(onset, onset + 12., seconds);
        vec3 local = position * vec3(.45 + amount * .55, .18 + amount * .82, .55 + amount * .45);
        vec3 root = instanceMatrix[3].xyz;
        vec3 p = sway(root) + mat3(instanceMatrix) * local;
        p.y += (amount - 1.) * .078;
        tint = mix(vec3(.33, .48, .62), vec3(.94, .98, 1.), normal.y * .5 + .5);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `
      varying vec3 tint;
      void main() { gl_FragColor = vec4(tint, 1.); }`,
  });
  const mesh = new InstancedMesh(geometry, material, ledges.length * 3);
  const dummy = new Object3D(), flex: number[] = [], onset: number[] = [];
  for (const [index, tip] of ledges.entries()) {
    const size = .103 + random() * .13;
    const start = random() * 16 - 8;
    const rotation = (random() - .5) * .56;
    for (let i = 0; i < 3; i++) {
      const dx = (i - 1) * size * .69;
      dummy.position.copy(tip.point);
      dummy.position.x += dx;
      dummy.position.y += .098 + dx * rotation + random() * .035;
      dummy.scale.set(size * (.53 + random() * .54), size * (.21 + random() * .21), size * .7);
      dummy.rotation.z = rotation;
      dummy.updateMatrix();
      mesh.setMatrixAt(index * 3 + i, dummy.matrix);
      flex.push(tip.amplitude, tip.phase);
      onset.push(start + random());
    }
  }
  geometry.setAttribute("flex", new InstancedBufferAttribute(new Float32Array(flex), 2));
  geometry.setAttribute("onset", new InstancedBufferAttribute(new Float32Array(onset), 1));
  return mesh;
}

export function snowfall(uniforms: Clock) {
  const random = randomSource(207);
  const geometry = new BufferGeometry();
  const positions: number[] = [];
  for (let i = 0; i < 215; i++) {
    positions.push(random() * 12 - 6, random() * 10.6, random() * 12 - 6);
  }
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  const flakes = new Points(geometry, new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `
      uniform float seconds, pixels;
      varying float strength;
      void main() {
        vec3 p = position;
        float depth = (p.z + 6.) / 12.;
        float phase = p.y * 5. + p.x;
        p.y = mod(p.y - seconds * (.34 + depth * .24 + .08 * sin(phase)), 10.6) - .3;
        p.x += .28 * sin(.63 * seconds + phase) + .16 * sin(seconds * .8 + p.z);
        gl_PointSize = max(1.6, pixels * (.032 + .081 * depth * depth));
        strength = (.37 + .57 * depth) * smoothstep(0., .88, p.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `
      varying float strength;
      void main() {
        float r = length(gl_PointCoord - .5);
        gl_FragColor = vec4(.94, .97, 1., strength * (1. - smoothstep(.12, .49, r)));
      }`,
  }));
  flakes.renderOrder = 3;
  return flakes;
}
