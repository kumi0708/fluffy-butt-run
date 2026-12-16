import { initial } from "./game";
let wind: AudioBuffer | undefined;
let ac: AudioContext | undefined;
export function unlock() {
  try {
    ac ??= new AudioContext();
    void ac.resume();
  } catch {}
}
export function quiet() {
  void ac?.suspend();
}
export function sound(s: typeof initial, name: string) {
  if (!ac || !s.volume || ac.state !== "running") return;
  const pitch: Record<string, number> = {
    nut: 880,
    step: 156,
    land: 280,
    air: 390,
    boost: 120,
    hit: 170,
    slide: 200,
  };
  if (!pitch[name]) return;
  const t = ac.currentTime,
    g = ac.createGain(),
    o = ac.createOscillator(),
    dur = name === "step" ? 0.048 : name === "boost" ? 0.42 : 0.16;
  if (name === "boost") {
    if (!wind) {
      wind = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
      const samples = wind.getChannelData(0);
      for (let i = 0; i < samples.length; i++)
        samples[i] = Math.random() * 2 - 1;
    }
    const source = ac.createBufferSource(),
      filter = ac.createBiquadFilter();
    source.buffer = wind;
    filter.type = "bandpass";
    filter.frequency.value = 420;
    filter.frequency.exponentialRampToValueAtTime(1450, t + dur);
    g.gain.value = 0;
    g.gain.linearRampToValueAtTime(s.volume * 0.003, t + 0.09);
    g.gain.linearRampToValueAtTime(0, t + dur);
    source.connect(filter).connect(g).connect(ac.destination);
    source.start();
    return;
  }
  o.frequency.value = pitch[name];
  o.frequency.exponentialRampToValueAtTime(
    pitch[name] * (["air", "nut"].includes(name) ? 2 : 0.45),
    t + dur,
  );
  g.gain.value = s.volume * (name === "step" ? 0.00055 : 0.002);
  g.gain.exponentialRampToValueAtTime(0.00001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start();
  o.stop(t + dur);
}
