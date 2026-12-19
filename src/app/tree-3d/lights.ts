import {
  AdditiveBlending, BufferGeometry, Float32BufferAttribute, Line, Points,
  ShaderMaterial, Vector3,
} from "three";
import { randomSource, type Tip, wind } from "./fir";

export type Clock = { seconds: { value: number }; pixels: { value: number }; lamp: { value: Vector3 } };

// Lay the cord over the outer shoots, carrying the bending parameters of
// each support into the wire and each individual lamp.
export function garland(tips: Tip[], uniforms: Clock) {
  const random = randomSource(6021);
  const positions: number[] = [], flex: number[] = [], seeds: number[] = [];
  const turns = 5.15;
  for (let t = 0; t < 1;) {
    const angle = t * turns * Math.PI * 2 - .53;
    const radius = 3.52 * Math.pow(1 - .9 * t, .88);
    const y = 2.12 + t * 5.84 - .4 * Math.sin(angle) + Math.sin(angle * 2.3) * .095;
    const target = new Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    let nearest = tips[0], distance = Infinity;
    for (const tip of tips) {
      const d = target.distanceToSquared(tip.point);
      if (d < distance) { nearest = tip; distance = d; }
    }
    const socket = target.lerp(nearest.point, .24);
    socket.z *= 1.17;
    positions.push(socket.x, socket.y, socket.z);
    flex.push(nearest.amplitude, nearest.phase);
    seeds.push(random() * 6.28, random());
    t += .37 / (turns * 2 * Math.PI * radius);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("flex", new Float32BufferAttribute(flex, 2));
  geometry.setAttribute("spark", new Float32BufferAttribute(seeds, 2));
  const wire = new Line(geometry, new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: wind + `
      void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(sway(position), 1.); }`,
    fragmentShader: "void main() { gl_FragColor = vec4(.86, .61, .23, .62); }",
  }));
  const lamps = new Points(geometry, new ShaderMaterial({
    uniforms, transparent: true, blending: AdditiveBlending, depthWrite: false,
    vertexShader: wind + `
      attribute vec2 spark;
      uniform float pixels;
      varying float brightness, warmth;
      void main() {
        brightness = .88 + .12 * sin(spark.x + seconds * (1.13 + spark.y))
                         + .055 * cos(spark.x * 3.2 + seconds * 1.9);
        warmth = spark.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(sway(position), 1.);
        gl_PointSize = max(17., pixels * (.63 + .22 * brightness));
      }`,
    fragmentShader: `
      uniform vec3 lamp;
      varying float brightness, warmth;
      void main() {
        float d = length(gl_PointCoord * 2. - 1.);
        if (d > 1.) discard;
        vec3 amber = mix(vec3(1.,.39,.055), vec3(1.,.79,.38), warmth);
        float core = 1. - smoothstep(.047, .138, d);
        float haze = 1.15 * exp(-6.2 * d) + .17 * exp(-3.5 * d);
        vec3 col = amber * haze + vec3(1.,.91,.66) * core;
        gl_FragColor = vec4(col * brightness * lamp, 1. - smoothstep(.56, 1., d));
      }`,
  }));
  wire.renderOrder = 1;
  lamps.renderOrder = 2;
  return [wire, lamps];
}
