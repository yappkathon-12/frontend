import { CanvasTexture, SRGBColorSpace } from "three";
import { randomSource } from "./fir";

// Paint a distant, static winter valley once. An opaque target also lets
// additive lights bloom against the sky at the silhouette of the tree.
export function valley() {
  const random = randomSource(1203);
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 1000;
  const c = canvas.getContext("2d")!;
  const sky = c.createLinearGradient(0, 0, 0, 920);
  sky.addColorStop(0, "#071730");
  sky.addColorStop(.48, "#244770");
  sky.addColorStop(.84, "#8099b8");
  sky.addColorStop(1, "#edf2fc");
  c.fillStyle = sky;
  c.fillRect(0, 0, 1200, 1000);

  function light(x: number, y: number, radius: number, color: string) {
    const g = c.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + "00");
    c.fillStyle = g;
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  light(997, 150, 222, "#7ca1d941");
  for (let i = 0; i < 260; i++) {
    const x = 1200 * random(), y = 640 * random(), r = random() * 2.2;
    c.fillStyle = i % 9 ? "#eff8ff9c" : "#ffecb5";
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    if (r > 2) light(x, y, 11, "#b3cfff5a");
  }
  c.fillStyle = "#fff3cd";
  c.save();
  c.translate(997, 150);
  c.rotate(.85);
  c.beginPath();
  c.arc(0, 0, 49, -.65, Math.PI + .65);
  c.bezierCurveTo(-28, 36, 28, 36, 49 * Math.cos(-.65), 49 * Math.sin(-.65));
  c.fill();
  c.restore();
  light(997, 150, 123, "#ffeab12b");

  function pine(x: number, y: number, h: number, tone: string) {
    c.fillStyle = tone;
    c.beginPath();
    c.moveTo(x, y - h);
    for (const sign of [1, -1]) {
      for (let n = 1; n <= 15; n++) {
        const t = (sign > 0 ? n : 16 - n) / 15;
        const width = sign * h * (.015 + t * (.095 + random() * .11));
        c.lineTo(x + width, y - h * (1 - t));
        c.lineTo(x + width * .46, y - h * (1.04 - t));
      }
    }
    c.fill();
  }
  for (let row = 0; row < 3; row++) {
    const color = ["#435e80", "#304d6c", "#1c354e"][row];
    for (let x = -10; x < 1230; x += 6) {
      const y = 673 + row * 73 + Math.cos(x * .009 + row) * 40;
      c.fillStyle = color;
      c.fillRect(x, y - 16, 7, 960 - y);
      pine(x, y, 42 + random() * (70 + 33 * row), color);
    }
  }
  const ground = c.createLinearGradient(0, 750, 0, 1000);
  ground.addColorStop(0, "#b8cbe1");
  ground.addColorStop(.56, "#e2edf8");
  ground.addColorStop(1, "#98b3d1");
  c.fillStyle = ground;
  c.beginPath();
  c.moveTo(0, 748);
  c.bezierCurveTo(290, 791, 580, 902, 1200, 760);
  c.lineTo(1200, 1000);
  c.lineTo(0, 1000);
  c.fill();
  function lodge(x: number, y: number, scale: number) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.fillStyle = "#2e3444";
    c.fillRect(-62, -56, 123, 56);
    c.fillRect(32, -97, 13, 42);
    c.beginPath();
    c.moveTo(-74, -54);
    c.lineTo(0, -112);
    c.lineTo(74, -54);
    c.fill();
    c.strokeStyle = "#e7f3ff";
    c.lineWidth = 11;
    c.stroke();
    for (const wx of [-36, 0, 36]) {
      light(wx, -29, 48, "#ff97269e");
      c.fillStyle = "#ffe29b";
      c.fillRect(wx - 8, -40, 7, 21);
      c.fillRect(wx + 1, -40, 7, 21);
    }
    light(0, 0, 78, "#ffd4994c");
    c.restore();
  }
  lodge(108, 775, .92);
  lodge(1161, 766, .61);
  lodge(1062, 789, .74);
  pine(13, 805, 221, "#192f47");
  pine(180, 805, 161, "#1e3a50");
  pine(1126, 821, 218, "#203b55");
  c.save();
  c.translate(600, 940);
  c.scale(1, .141);
  light(0, 0, 510, "#223a60d6");
  light(0, 12, 290, "#13233bc2");
  c.restore();
  for (let i = 0; i < 7500; i++) {
    c.fillStyle = i % 2 ? "#edf8ff14" : "#071d3411";
    c.fillRect(random() * 1200, random() * 1000, 2, 2);
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}
