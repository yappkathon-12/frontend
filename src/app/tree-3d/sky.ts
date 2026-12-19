import { Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from "three";
import { localClock, type Period } from "./daylight";
import { valley } from "./winter";

const mood = {
  // RGB gains in the same display-space palette as the needles and lamps.
  morning: { tree: [1.44, 1.39, 1.41], lamp: [.73, .8, .91] },
  day:     { tree: [1.75, 1.53, 1.32], lamp: [.64, .72, .74] },
  sunset:  { tree: [2.05, 1.21, .85], lamp: [1.12, .88, .61] },
  night:   { tree: [1, 1, 1], lamp: [1, 1, 1] },
};

export function createSky() {
  const clock = localClock();
  let period: Period = clock().period;
  const first = valley(period);
  const from = { value: first };
  const to = { value: first };
  const blend = { value: 1 };
  const tree = { value: new Vector3().fromArray(mood[period].tree) };
  const lamp = { value: new Vector3().fromArray(mood[period].lamp) };
  const oldTree = tree.value.clone(), oldLamp = lamp.value.clone();
  const newTree = tree.value.clone(), newLamp = lamp.value.clone();
  const mesh = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms: { beforeMap: from, afterMap: to, blend },
    depthWrite: false, depthTest: false,
    vertexShader: `
      varying vec2 coord;
      void main() {
        coord = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
    fragmentShader: `
      uniform sampler2D beforeMap, afterMap;
      uniform float blend;
      varying vec2 coord;
      void main() {
        gl_FragColor = mix(texture2D(beforeMap, coord), texture2D(afterMap, coord), blend);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = -1;
  mesh.frustumCulled = false;

  function update() {
    const current = clock();
    if (current.period !== period) {
      period = current.period;
      if (from.value !== to.value) from.value.dispose();
      from.value = to.value;
      to.value = valley(period);
      oldTree.copy(tree.value);
      oldLamp.copy(lamp.value);
      newTree.fromArray(mood[period].tree);
      newLamp.fromArray(mood[period].lamp);
      blend.value = 0;
    }
    return current;
  }

  function advance(dt: number) {
    if (blend.value === 1) return;
    blend.value = Math.min(1, blend.value + dt / 2.2);
    tree.value.lerpVectors(oldTree, newTree, blend.value);
    lamp.value.lerpVectors(oldLamp, newLamp, blend.value);
    if (blend.value === 1) {
      from.value.dispose();
      from.value = to.value;
    }
  }
  function dispose() {
    if (from.value !== to.value) from.value.dispose();
    to.value.dispose();
  }
  return { mesh, update, advance, dispose, tree, lamp };
}
