import { build } from "./stack";
import { active, setActive, animals } from "./animals";
import { config } from "./motion";
export let model = build();
export function choose(index: number) {
  if (!animals[index] || active === animals[index]) return;
  setActive(index);
  Object.assign(config, active.gait);
  model = build(active);
}
const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in float part;
layout(location=2) in vec3 pivot;
layout(location=3) in vec3 color;
uniform float a[16];
uniform vec3 angle,weight;
uniform bool markers, flexibleTail;
out vec3 rgb;
mat2 rot(float deg){float t=radians(deg);return mat2(cos(t),sin(t),-sin(t),cos(t));}
void main(){
 vec3 p=position;
 float side=sign(pivot.x);
 float foot=step(3.5,part);
 if(part>3.5){
 float f=a[0]+(part>5.5?3.14159:0.);
 float lift=max(0.,side*sin(f))*a[1];
 p.yz=pivot.yz+rot(-lift*45.-a[12]*34.)*(p.yz-pivot.yz);
 p.z-=side*cos(f)*5.*a[14]*a[1]+4.*a[12]+lift*4.;
 // Bottom voxel centre is y=1. Pin its lower face to y=0 on stance.
 p.y+=lift*5.-.5-a[12]*3.+a[15]*3.;
 p.y+=smoothstep(1.,9.,position.y)*a[10];
 }else if(part>1.5){
 p.xy=pivot.xy+rot(-side*(10.+5.*a[11]))*(p.xy-pivot.xy);
 p.y+=a[11];p.z+=a[11];
 }else if(part>.5 && flexibleTail){
 // Anchor the root; delay the wave progressively towards the tip.
 float t=smoothstep(1.,20.,length(p-pivot));
 p.y+=t*(a[9]+sin(a[0]-2.4*t)*a[1]*2.);
 p.x+=t*(a[8]-a[2]);
 p.z+=t*(a[8]*.65+1.);
 }else if(part>.5){p.xy=pivot.xy+rot(a[8]*6.)*(p.xy-pivot.xy);p.x+=a[8];p.y+=a[9];p.z-=.8;}
 float w=(1.-foot)*(1.-smoothstep(weight.x,weight.y,p.z))*(1.-smoothstep(weight.z,34.,p.y));
 float j=mix(a[6],a[7],smoothstep(-9.,9.,p.x));
 p.x+=w*(a[2]+j*p.x*.065);
 p.y+=w*j*.65;
 p.z-=w*j*.48;
 p.xz=rot(a[3]*(.4+.6*w)*(1.-foot))*p.xz;
 p.y-=18.;
 p.yz=rot(a[13]*(1.-foot)) *p.yz;
 p.xy=rot(a[4]*(1.-foot))*p.xy;
 p.y+=18.+a[10]*(1.-foot);
 p.y*=1.-a[5];p.x*=1.+a[5]*.48;
 if(flexibleTail && part==1.)p.y=max(p.y,1.5);
 p.y-=18.;
 p.xz=rot(angle.x)*p.xz;p.yz=rot(angle.y)*p.yz;p.xy=rot(angle.z)*p.xy;
 // Ease the long tail into the sprite margin in three-quarter views.
 if(flexibleTail && part==1. && abs(p.x)>27.)p.x=sign(p.x)*(27.+8.*(1.-exp(-(abs(p.x)-27.)/8.)));
 // Compress only the tips of long ears as they approach the sprite edge.
 if(part>1.5 && part<3.5 && p.y>30.)p.y=30.+5.5*(1.-exp(-(p.y-30.)/5.5));
 gl_Position=vec4(p.xy/36.,p.z/48.,1.);gl_PointSize=6.;
 rgb=markers?vec3(0.,.8,.65):color;
}`;
export function renderer(canvas: HTMLCanvasElement) {
  const g = canvas.getContext("webgl2", { antialias: false });
  if (!g) {
    document.body.innerText = "WebGL2 対応のブラウザで開いてください。";
    throw Error("WebGL2");
  }
  const pr = g.createProgram()!;
  for (const [kind, src] of [
    [g.VERTEX_SHADER, vertex],
    [
      g.FRAGMENT_SHADER,
      `#version 300 es
 precision mediump float;in vec3 rgb;out vec4 frag;void main(){frag=vec4(rgb,1.);}`,
    ],
  ] as const) {
    const sh = g.createShader(kind)!;
    g.shaderSource(sh, src);
    g.compileShader(sh);
    if (!g.getShaderParameter(sh, g.COMPILE_STATUS))
      throw Error(g.getShaderInfoLog(sh)!);
    g.attachShader(pr, sh);
  }
  g.linkProgram(pr);
  g.useProgram(pr);
  function bind(data: Float32Array) {
    const buffer = g!.createBuffer();
    g!.bindBuffer(34962, buffer);
    g!.bufferData(34962, data, 35044);
    [3, 1, 3, 3].forEach((n, i) => {
      g!.enableVertexAttribArray(i);
      g!.vertexAttribPointer(i, n, 5126, false, 40, [0, 12, 16, 28][i]);
    });
    return buffer;
  }
  let uploaded = model;
  const body = bind(model.vertices);
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ELEMENT_ARRAY_BUFFER, model.indices, g.STATIC_DRAW);
  const vao = g.createVertexArray();
  g.bindVertexArray(vao);
  const markers = () =>
    new Float32Array(active.pivots.flatMap((p, i) => [...p, i, ...p, 1, 1, 1]));
  const points = bind(markers());
  g.bindVertexArray(null);
  const u = (s: string) => g.getUniformLocation(pr, s);
  const pose = u("a"),
    angle = u("angle"),
    marker = u("markers");
  const setShape = () => {
    g.uniform3fv(u("weight"), active.weight);
    g.uniform1i(u("flexibleTail"), Number(!!active.flexibleTail));
  };
  setShape();
  return (a: Float32Array, yaw = 0, pitch = 10, roll = 0, mode = "") => {
    if (uploaded !== model) {
      g.bindBuffer(g.ARRAY_BUFFER, body);
      g.bufferData(g.ARRAY_BUFFER, model.vertices, g.STATIC_DRAW);
      g.bufferData(g.ELEMENT_ARRAY_BUFFER, model.indices, g.STATIC_DRAW);
      g.bindBuffer(g.ARRAY_BUFFER, points);
      g.bufferData(g.ARRAY_BUFFER, markers(), g.STATIC_DRAW);
      setShape();
      uploaded = model;
    }
    g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    g.enable(g.DEPTH_TEST);
    g.uniform1fv(pose, a);
    g.uniform3f(angle, yaw, pitch, roll);
    g.uniform1i(marker, 0);
    g.drawElements(
      mode === "面" ? g.LINES : g.TRIANGLES,
      model.indices.length,
      g.UNSIGNED_INT,
      0,
    );
    if (mode === "軸") {
      g.bindVertexArray(vao);
      g.disable(g.DEPTH_TEST);
      g.uniform1i(marker, 1);
      g.drawArrays(g.POINTS, 0, 8);
      g.bindVertexArray(null);
    }
  };
}
export function sprite() {
  const c = document.createElement("canvas");
  c.width = c.height = 192;
  let draw = renderer(c);
  c.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    window.dispatchEvent(new Event("blur"));
  });
  c.addEventListener("webglcontextrestored", () => (draw = renderer(c)));
  return { c, draw: (...args: Parameters<typeof draw>) => draw(...args) };
}
