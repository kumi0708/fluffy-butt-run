import { snacks, type Snack } from "./snacks";
function make(name: Snack) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const c = canvas.getContext("2d")!;
  c.translate(64, 64);
  c.lineJoin = c.lineCap = "round";
  const ink = "#542a24",
    gold = "#ffb12b",
    white = "#fff5ca",
    leaf = "#75ce43",
    green = "#226534",
    red = "#f44835";
  function paint(color: string, outline = ink, w = 5) {
    c.fillStyle = color;
    c.fill();
    if (w) {
      c.lineWidth = w;
      c.strokeStyle = outline;
      c.stroke();
    }
  }
  function oval(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    line = 0,
    angle = 0,
  ) {
    c.beginPath();
    c.ellipse(x, y, w, h, angle, 0, Math.PI * 2);
    paint(color, ink, line);
  }
  function shape(path: string, color: string, outline = ink, width = 5) {
    const p = new Path2D(path);
    c.fillStyle = color;
    c.fill(p);
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = outline;
      c.stroke(p);
    }
  }
  function line(path: string, color: string, w: number) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke(new Path2D(path));
  }
  switch (name) {
    case "ひまわりの種":
      c.rotate(0.37);
      shape("M0 -51 Q54 5 24 38 Q0 60 -24 38 Q-54 5 0 -51", "#514451");
      shape(
        "M-2 -43 Q-28 -2 -12 42 L-3 45 Q-13 6 -2 -43 M3 -42 Q26 2 12 42 L21 35 Q32 7 3 -42",
        white,
        ink,
        0,
      );
      oval(-25, 10, 3, 9, "#b3aabe");
      break;
    case "にんじん":
      c.rotate(0.56);
      shape(
        "M-9 -15 Q-45 -55 -14 -41 Q-5 -70 8 -42 Q45 -58 10 -15",
        leaf,
        green,
      );
      shape(
        "M-24 -15 Q-26 -34 0 -32 Q27 -34 24 -14 Q15 39 2 53 Q-13 49 -24 -15",
        "#ff781d",
      );
      line("M-20 -9 L-6 -9 M18 3 L6 3 M-11 23 L-3 23", "#bd4218", 5);
      line("M-12 -21 L-7 -23", white, 6);
      break;
    case "さかな":
      c.rotate(-0.28);
      shape(
        "M-20 0 Q-60 -44 -50 -12 L-46 0 L-50 16 Q-59 45 -20 0 M-14 -16 L-9 -40 L18 -19",
        "#2181c2",
      );
      oval(9, 0, 40, 27, "#52cceb", 5);
      shape("M-22 10 Q14 36 42 8 Q12 16 -22 10", white, ink, 0);
      oval(30, -5, 5, 6, ink);
      oval(31, -7, 2, 2, "white");
      line("M-6 -12 L-2 1 M6 -15 L10 -5", "#1683af", 5);
      break;
    case "柿":
      oval(0, 5, 45, 37, "#fb6e1d", 5);
      oval(-7, 7, 29, 30, gold);
      shape(
        "M0 -31 Q-47 -51 -31 -23 L-9 -23 Q0 2 9 -23 Q56 -24 26 -37 L5 -33 L6 -47 L-4 -48Z",
        leaf,
        green,
      );
      oval(-24, 0, 6, 10, white, 0, 0.45);
      break;
    case "パプリカ":
      line("M0 -19 Q-1 -42 12 -46", green, 16);
      line("M0 -19 Q-1 -42 12 -46", leaf, 7);
      shape(
        "M0 -24 Q-55 -46 -38 13 Q-33 51 -12 39 Q0 51 12 39 Q36 50 38 6 Q50 -46 0 -24",
        red,
      );
      oval(0, 8, 16, 31, "#ff7760");
      line("M-23 -12 L-25 -4", white, 7);
      break;
    case "牧草":
      c.rotate(0.34);
      shape(
        "M-18 43 L-46 -36 L-17 -18 L-16 -49 L2 -25 L16 -53 L18 -14 L44 -35 L18 43Z",
        leaf,
        green,
      );
      line("M-23 -16 L-9 29 M10 -24 L3 32 M28 -12 L12 36", green, 4);
      shape("M-28 0 H26 L23 17 H-25Z", gold);
      oval(-1, 7, 7, 8, white, 3);
      break;
    case "どんぐり":
      c.rotate(0.37);
      oval(0, 8, 32, 37, "#dd7928", 6);
      oval(-6, 10, 22, 27, gold);
      oval(-17, 8, 5, 10, white);
      line("M0 -23 Q0 -42 11 -45", ink, 10);
      oval(0, -18, 39, 18, "#914425", 6);
      oval(-10, -24, 17, 5, "#da8750");
      break;
    case "骨クッキー":
      c.rotate(-0.58);
      shape(
        "M-29 -12 C-42 -50 -74 -11 -48 0 C-74 11 -42 50 -29 12 H29 C42 50 74 11 48 0 C74 -11 42 -50 29 -12Z",
        "#ffda8a",
      );
      for (const x of [-15, 0, 15]) oval(x, 0, 3, 3, "#ae5b28");
      break;
    case "笹":
      line("M-36 46 L24 -40", green, 9);
      shape("M-12 13 Q-55 -3 -39 -48 Q-9 -36 -12 13", leaf, green);
      shape("M3 -8 Q-6 -51 43 -53 Q35 -21 3 -8", leaf, green);
      shape("M-18 22 Q16 -13 53 12 Q25 42 -18 22", leaf, green);
      line("M-5 19 L26 13 M-18 -2 L-30 -28", white, 4);
      break;
    case "いなりずし":
      c.rotate(-0.3);
      shape(
        "M-49 18 L-41 -23 Q-34 -40 27 -33 Q49 -31 49 14 Q47 39 -32 33Z",
        "#d57727",
      );
      oval(0, -4, 41, 25, gold, 4);
      oval(0, -4, 34, 18, white);
      for (const x of [-18, 0, 18]) oval(x, -6, 3, 6, ink, 0, 0.55);
      line("M-13 9 L-2 5 M10 -13 L19 -17", green, 5);
      break;
    case "りんご":
      line("M0 -18 Q-2 -37 8 -49", ink, 8);
      oval(20, -37, 18, 9, leaf, 4, -0.45);
      shape("M0 -23 C-66 -49 -47 55 0 41 C47 55 66 -49 0 -23", red);
      oval(-22, -4, 6, 11, white, 0, 0.33);
      break;
    case "クローバー":
      line("M0 0 Q5 33 29 50", green, 8);
      for (let i = 0; i < 4; i++) {
        shape("M0 0 C-58 -11 -38 -61 0 -38 C38 -61 58 -11 0 0", leaf, green);
        line("M0 0 L0 -22", white, 4);
        c.rotate(Math.PI / 2);
      }
      oval(0, 0, 7, 7, gold, 3);
      break;
    case "ぶどう":
      oval(17, -35, 22, 11, leaf, 5, -0.5);
      line("M-3 -16 Q0 -40 -17 -47", ink, 7);
      for (const [x, y] of [
        [0, 35],
        [-13, 11],
        [13, 11],
        [-27, -13],
        [27, -13],
        [0, -17],
      ]) {
        oval(x, y, 17, 17, "#9953d5", 5);
        oval(x - 5, y - 6, 5, 4, white);
      }
      break;
    case "もみじ":
      line("M0 20 L-7 49", ink, 7);
      shape(
        "M0 22 L-36 33 L-26 14 L-54 -4 L-28 -3 L-38 -38 L-11 -17 L0 -55 L12 -17 L40 -38 L28 -3 L54 -4 L28 14 L37 33Z",
        red,
      );
      line("M0 -24 L0 21 M-22 -10 L0 15 L22 -10", gold, 5);
      break;
    case "カニ":
      for (const s of [-1, 1]) {
        c.save();
        c.scale(s, 1);
        line("M15 10 L42 -10 M23 14 L43 20 M17 23 L34 34", ink, 10);
        line("M15 10 L42 -10 M23 14 L43 20 M17 23 L34 34", red, 5);
        shape("M34 -3 Q10 -17 31 -40 L38 -24 L49 -39 Q64 -12 34 -3", red);
        c.restore();
      }
      oval(0, 10, 32, 23, red, 5);
      for (const x of [-12, 12]) {
        oval(x, -9, 9, 11, white, 4);
        oval(x, -9, 4, 5, ink);
      }
      line("M-6 11 Q0 17 6 11", ink, 4);
      break;
  }
  return canvas;
}
const cache = new Map(Object.values(snacks).map((name) => [name, make(name)]));
export function icon(name: Snack) {
  return cache.get(name)!;
}
