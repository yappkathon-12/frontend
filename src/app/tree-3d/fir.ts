import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";

export function randomSource(seed: number) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
}

export const wind = `
  uniform float seconds;
  attribute vec2 flex;
  vec3 sway(vec3 p) {
    float breeze = sin(seconds * 1.02 + p.y * .24) * .64
                 + sin(seconds * 1.56 + flex.y) * .31
                 + sin(seconds * 2.45 + flex.y * 2.) * .12;
    p.x += flex.x * breeze;
    p.y += flex.x * .36 * sin(seconds * 1.25 + flex.y + p.x * .4);
    return p;
  }
`;

export type Tip = { point: Vector3; amplitude: number; phase: number };

export function growFir() {
  const random = randomSource(1225);
  const positions: number[] = [], colors: number[] = [], flex: number[] = [];
  const tips: Tip[] = [];
  let amplitude = 0, phase = 0;

  function put(p: Vector3, shade: number) {
    positions.push(p.x, p.y, p.z);
    colors.push(.015 + shade * .105, .072 + shade * .36, .078 + shade * .248);
    flex.push(amplitude, phase);
  }

  function shoot(root: Vector3, end: Vector3, size: number, shade: number) {
    const axis = end.clone().sub(root);
    const side = new Vector3(-axis.z, .12 * axis.length(), axis.x).normalize();
    const mid = root.clone().lerp(end, .38);
    // A folded core under the needles gives the sprig volume from any azimuth.
    for (const sign of [-1, 1]) {
      put(root, shade * .27);
      put(mid.clone().addScaledVector(side, sign * size * .72), shade * .62);
      put(end, shade);
    }
    for (let j = 0; j < 14; j++) {
      const t = j / 16;
      const p = root.clone().lerp(end, t);
      const extent = size * (1 - t * .61) * (.65 + random() * .6);
      const tip = p.clone().addScaledVector(axis, .18 + random() * .12)
        .addScaledVector(side, (j % 2 ? 1 : -1) * extent);
      tip.y += extent * (random() * 1.5 - .33);
      put(p, shade * .4);
      put(p.clone().addScaledVector(axis, .115), shade * .69);
      put(tip, shade * (1.04 + random() * .55));
    }
  }

  for (let tier = 0; tier < 15; tier++) {
    const level = tier / 14;
    const count = 17 - Math.round(level * 10);
    const base = 2.19 + level * 6.24;
    const spread = 3.82 * Math.pow(1 - level * .92, .85);
    for (let k = 0; k < count; k++) {
      const angle = k * 2 * Math.PI / count + tier * 2.4 + random() * .15;
      const radius = spread * (.85 + random() * .21);
      const tilt = (.32 + .8 * (1 - level)) * (.8 + random() * .3);
      const height = base + (random() - .5) * .22;
      const forward = new Vector3(Math.cos(angle), 0, Math.sin(angle));
      const cross = new Vector3(-forward.z, 0, forward.x);
      const along = (t: number) => new Vector3(
        radius * t * forward.x, height - tilt * (1.54 * t - .54 * t * t),
        radius * t * forward.z
      );
      phase = tier * .79 + k * 1.26;
      const strength = (.047 + .13 * level) * (.75 + random() * .35);
      const rings = Math.round(5 + radius * 2.7);
      for (let j = 0; j < rings; j++) {
        const t = .08 + j / rings * .93;
        const origin = along(t);
        amplitude = strength * t;
        for (const sign of [-1, 1]) {
          const length = (.23 + .56 * (1 - level)) * (1 - .62 * t);
          const end = along(t + .12).addScaledVector(cross, sign * length * (.6 + random() * .5));
          end.y += .03 + .25 * random() - length * .24;
          const shade = (.31 + t * .57) * (.62 + random() * .52) * (1 - forward.x * .15);
          shoot(origin, end, length * .41 + .048, shade);
          for (let f = 0; f < 3; f++) {
            const start = origin.clone().lerp(end, .2 + f * .22);
            const twig = start.clone().lerp(end, .5).addScaledVector(forward, .075 + .16 * random());
            twig.y += .06 + random() * .24;
            shoot(start, twig, .077 + length * .12, shade * (.74 + random() * .39));
          }
          if (t > .45) tips.push({ point: end, amplitude, phase });
        }
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setAttribute("flex", new Float32BufferAttribute(flex, 2));
  return { geometry, tips };
}
