import type { Edit } from "@/types";
import {
  MUSIC_PART_SECONDS,
  MUSIC_TAIL_SECONDS,
  BAR,
  BEAT,
  CHORDS,
  ROOTS,
  SAMPLE_RATE,
} from "@/constants";

const hertz = (note: number) => 440 * 2 ** ((note - 69) / 12);

export async function makeSoundtrack(edit: Edit): Promise<Blob> {
  const { seconds } = edit;
  const starts = Array.from(
    { length: Math.ceil(seconds / MUSIC_PART_SECONDS) },
    (_, i) => i * MUSIC_PART_SECONDS,
  );
  const parts = await Promise.all(starts.map((from) => playPart(edit, from)));

  const audio = new OfflineAudioContext(
    2,
    Math.ceil(seconds * SAMPLE_RATE),
    SAMPLE_RATE,
  );
  const master = audio.createDynamicsCompressor();
  master.threshold.value = -14;
  master.ratio.value = 4;
  master.attack.value = 0.004;
  master.release.value = 0.16;
  master.connect(audio.destination);
  parts.forEach((part, i) => {
    const source = audio.createBufferSource();
    source.buffer = part;
    source.connect(master);
    source.start(starts[i]);
  });
  return wav(await audio.startRendering());
}

async function playPart(
  { cuts, seconds }: Edit,
  origin: number,
): Promise<AudioBuffer> {
  const audio = new OfflineAudioContext(
    2,
    Math.ceil((MUSIC_PART_SECONDS + MUSIC_TAIL_SECONDS) * SAMPLE_RATE),
    SAMPLE_RATE,
  );
  const isHere = (at: number) =>
    at >= origin && at < origin + MUSIC_PART_SECONDS;
  const last = seconds - origin;
  const start = (id: string) => cuts.find((cut) => cut.id === id)?.start;
  const drop = cuts[1].start;
  const end = start("end")!;
  const hush = start("burst");
  const finale = start("badges") ?? start("grid") ?? end;

  const noise = audio.createBuffer(1, SAMPLE_RATE * 2, SAMPLE_RATE);
  let seed = 11;
  noise.getChannelData(0).forEach((_, i, data) => {
    seed = (seed * 16807) % 2147483647;
    data[i] = (seed / 2147483647) * 2 - 1;
  });

  const dry = audio.createGain();
  dry.connect(audio.destination);
  const pumped = audio.createGain();
  pumped.connect(audio.destination);
  const hall = audio.createConvolver();
  hall.buffer = roomEcho(audio, noise);
  const wet = audio.createGain();
  wet.gain.value = 0.55;
  hall.connect(wet).connect(audio.destination);

  const envelope = (
    at: number,
    peak: number,
    attack: number,
    decay: number,
  ) => {
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    return gain;
  };
  const filter = (type: BiquadFilterType, frequency: number, q = 0.7) => {
    const node = audio.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    return node;
  };
  const tone = (
    type: OscillatorType,
    frequency: number,
    at: number,
    until: number,
    detune = 0,
  ) => {
    const node = audio.createOscillator();
    node.type = type;
    node.frequency.value = frequency;
    node.detune.value = detune;
    node.start(at);
    node.stop(until);
    return node;
  };
  const hiss = (at: number, until: number) => {
    const node = audio.createBufferSource();
    node.buffer = noise;
    node.loop = true;
    node.start(at, (at * 0.37) % 1);
    node.stop(until);
    return node;
  };

  const kick = (time: number) => {
    if (!isHere(time)) return;
    const at = time - origin;
    const body = tone("sine", 150, at, at + 0.45);
    body.frequency.setValueAtTime(165, at);
    body.frequency.exponentialRampToValueAtTime(44, at + 0.11);
    body.connect(envelope(at, 0.95, 0.002, 0.36)).connect(dry);
    hiss(at, at + 0.03)
      .connect(filter("highpass", 2500))
      .connect(envelope(at, 0.18, 0.001, 0.02))
      .connect(dry);
    pumped.gain.setValueAtTime(0.28, at);
    pumped.gain.linearRampToValueAtTime(1, at + BEAT * 0.72);
  };
  const clap = (time: number) => {
    if (!isHere(time)) return;
    const at = time - origin;
    for (const late of [0, 0.011, 0.024]) {
      const hit = envelope(
        at + late,
        0.34,
        0.001,
        late === 0.024 ? 0.17 : 0.02,
      );
      hiss(at + late, at + late + 0.22)
        .connect(filter("bandpass", 1750, 0.9))
        .connect(hit);
      hit.connect(dry);
      hit.connect(hall);
    }
  };
  const hat = (time: number, loud: number, ring: number) => {
    if (!isHere(time)) return;
    const at = time - origin;
    hiss(at, at + ring + 0.03)
      .connect(filter("highpass", 8200))
      .connect(envelope(at, loud, 0.001, ring))
      .connect(dry);
  };
  const bass = (time: number, note: number, length: number) => {
    if (!isHere(time)) return;
    const at = time - origin;
    const cut = filter("lowpass", 260, 5);
    cut.frequency.setValueAtTime(900, at);
    cut.frequency.exponentialRampToValueAtTime(190, at + 0.16);
    const level = envelope(at, 0.42, 0.006, length);
    tone("sawtooth", hertz(note + 12), at, at + length + 0.05).connect(cut);
    tone("sine", hertz(note + 12), at, at + length + 0.05).connect(level);
    cut.connect(level).connect(pumped);
  };
  const pad = (
    time: number,
    notes: number[],
    length: number,
    loud: number,
    from: number,
    to: number,
  ) => {
    if (!isHere(time)) return;
    const at = time - origin;
    const cut = filter("lowpass", from, 0.9);
    cut.frequency.setValueAtTime(from, at);
    cut.frequency.exponentialRampToValueAtTime(to, at + length);
    const level = audio.createGain();
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(loud, at + Math.min(0.5, length / 4));
    level.gain.setValueAtTime(loud, at + length - 0.1);
    level.gain.linearRampToValueAtTime(0, Math.min(last, at + length + 0.35));
    for (const note of notes) {
      for (const [detune, side] of [
        [-9, -0.7],
        [0, 0],
        [9, 0.7],
      ]) {
        const pan = audio.createStereoPanner();
        pan.pan.value = side;
        tone(
          "sawtooth",
          hertz(note),
          at,
          Math.min(last, at + length + 0.4),
          detune,
        )
          .connect(pan)
          .connect(cut);
      }
    }
    cut.connect(level);
    level.connect(pumped);
    level.connect(hall);
  };
  const pluck = (time: number, note: number, loud: number, bright: number) => {
    if (!isHere(time)) return;
    const at = time - origin;
    const cut = filter("lowpass", bright, 3);
    cut.frequency.setValueAtTime(bright, at);
    cut.frequency.exponentialRampToValueAtTime(320, at + 0.22);
    const level = envelope(at, loud, 0.003, 0.26);
    const pan = audio.createStereoPanner();
    pan.pan.value = Math.sin(at * 7) * 0.6;
    tone("square", hertz(note), at, at + 0.3)
      .connect(cut)
      .connect(level)
      .connect(pan);
    pan.connect(pumped);
    pan.connect(hall);
  };
  const impact = (time: number, loud: number) => {
    if (!isHere(time)) return;
    const at = time - origin;
    const boom = tone("sine", 95, at, at + 1.9);
    boom.frequency.setValueAtTime(105, at);
    boom.frequency.exponentialRampToValueAtTime(30, at + 0.8);
    boom.connect(envelope(at, loud, 0.003, 1.7)).connect(dry);
    const crash = envelope(at, loud * 0.42, 0.002, 1.5);
    hiss(at, at + 1.6)
      .connect(filter("highpass", 3600))
      .connect(crash);
    crash.connect(dry);
    crash.connect(hall);
  };
  const whoosh = (time: number, loud: number, lead = 0.42) => {
    if (!isHere(Math.max(0, time - lead))) return;
    const cut = time - origin;
    const sweep = filter("bandpass", 400, 1.3);
    const from = Math.max(0, cut - lead);
    sweep.frequency.setValueAtTime(350, from);
    sweep.frequency.exponentialRampToValueAtTime(4200, cut);
    sweep.frequency.exponentialRampToValueAtTime(600, cut + 0.35);
    const level = audio.createGain();
    level.gain.setValueAtTime(0.0001, from);
    level.gain.exponentialRampToValueAtTime(loud, cut);
    level.gain.exponentialRampToValueAtTime(0.0001, cut + 0.38);
    hiss(from, cut + 0.4)
      .connect(sweep)
      .connect(level);
    level.connect(dry);
    level.connect(hall);
  };
  const riser = (begin: number, finish: number) => {
    if (!isHere(begin)) return;
    const from = begin - origin;
    const until = finish - origin;
    const sweep = filter("highpass", 300, 1);
    sweep.frequency.setValueAtTime(300, from);
    sweep.frequency.exponentialRampToValueAtTime(7000, until);
    const level = audio.createGain();
    level.gain.setValueAtTime(0.0001, from);
    level.gain.exponentialRampToValueAtTime(0.2, until - 0.04);
    level.gain.linearRampToValueAtTime(0, until);
    hiss(from, until).connect(sweep).connect(level).connect(dry);
    const climb = tone("sawtooth", hertz(42), from, until);
    climb.frequency.setValueAtTime(hertz(42), from);
    climb.frequency.exponentialRampToValueAtTime(hertz(66), until);
    const quiet = audio.createGain();
    quiet.gain.setValueAtTime(0.0001, from);
    quiet.gain.exponentialRampToValueAtTime(0.05, until - 0.04);
    quiet.gain.linearRampToValueAtTime(0, until);
    climb.connect(filter("lowpass", 1800)).connect(quiet).connect(hall);
  };
  const thump = (time: number) => {
    if (!isHere(time)) return;
    const at = time - origin;
    tone("sine", 52, at, at + 0.5)
      .connect(envelope(at, 0.3, 0.01, 0.4))
      .connect(dry);
  };
  const ticks = (begin: number) => {
    if (!isHere(begin)) return;
    const from = begin - origin;
    for (let i = 0; i < 16; i++) {
      const at = from + 0.9 * (i / 16) ** 1.9;
      tone("sine", 2100 + i * 45, at, at + 0.04)
        .connect(envelope(at, 0.07, 0.001, 0.025))
        .connect(dry);
    }
  };

  const bars = Math.round(end / BAR);
  for (let bar = 0; bar < bars; bar++) {
    const at = bar * BAR;
    const chord = CHORDS[bar % 4];
    const root = ROOTS[bar % 4];
    if (at < drop) {
      pad(at, chord, BAR, 0.075, 420 + bar * 500, 1200 + bar * 1800);
      for (let i = 0; i < 8; i++)
        pluck(
          at + (i * BEAT) / 2,
          chord[(i * 2) % 5] + 12,
          0.085 + bar * 0.035,
          1300 + bar * 1300,
        );
      if (bar === 0) impact(0.02, 0.4);
      continue;
    }
    const hushed = hush !== undefined && at === hush;
    const big = at >= finale;
    pad(
      at,
      chord,
      BAR,
      hushed ? 0.07 : 0.055,
      hushed ? 380 : 1100,
      hushed ? 1300 : big ? 4200 : 2400,
    );
    if (hushed) {
      [0, 3, 6, 10, 13].forEach((step, i) =>
        pluck(at + (step * BEAT) / 4, chord[(i * 2) % 5] + 24, 0.09, 3200),
      );
      for (const on of [2, 3]) thump(at + on * BEAT);
      continue;
    }
    for (let beat = 0; beat < 4; beat++) {
      const on = at + beat * BEAT;
      kick(on);
      if (beat % 2) clap(on);
      hat(on + BEAT / 2, 0.15, 0.13);
      for (const off of [0.25, 0.75]) hat(on + BEAT * off, 0.05, 0.035);
      for (const off of [0.5, 0.75]) bass(on + BEAT * off, root, 0.17);
    }
    bass(at, root, 0.2);
    for (let i = 0; i < 16; i++) {
      if (i % 8 === 5) continue;
      pluck(
        at + (i * BEAT) / 4,
        chord[[0, 2, 4, 1, 3, 2, 4, 3][i % 8]] + 12,
        big ? 0.115 : 0.09,
        2800 + (i % 4) * 500,
      );
    }
    if (big)
      [4, 3, 4, 2].forEach((step, i) =>
        pluck(at + i * BEAT, chord[step] + 24, 0.11, 5200),
      );
  }

  riser(drop - BAR, drop);
  if (finale > drop) riser(finale - BAR, finale);
  for (const { id, start: cut } of cuts.slice(1)) {
    const heavy =
      cut === drop ||
      id === "burst" ||
      id === "badges" ||
      id === "grid" ||
      id === "end";
    whoosh(cut, heavy ? 0.24 : 0.14);
    if (heavy) impact(cut, id === "burst" || cut === drop ? 0.62 : 0.5);
    if (["total", "active", "streak", "burst", "pulls", "badges"].includes(id))
      ticks(cut);
  }
  pad(end, [42, 54, 61, 64, 68, 73, 76], seconds - end - 1, 0.085, 4200, 500);
  [73, 76, 80, 85].forEach((note, i) =>
    pluck(end + (i * BEAT) / 2, note, 0.13, 4600),
  );

  return audio.startRendering();
}

function roomEcho(audio: OfflineAudioContext, noise: AudioBuffer) {
  const length = SAMPLE_RATE * 2.2;
  const echo = audio.createBuffer(2, length, SAMPLE_RATE);
  const source = noise.getChannelData(0);
  for (const side of [0, 1]) {
    const data = echo.getChannelData(side);
    for (let i = 0; i < length; i++)
      data[i] =
        source[(i * (side + 1) + side * 977) % source.length] *
        (1 - i / length) ** 3.2;
  }
  return echo;
}

function wav(buffer: AudioBuffer): Blob {
  const channels = [buffer.getChannelData(0), buffer.getChannelData(1)];
  let energy = 0;
  for (const channel of channels)
    for (const sample of channel) energy += sample * sample;
  const gain = energy
    ? 0.2 / Math.sqrt(energy / (channels.length * buffer.length))
    : 1;
  const frames = buffer.length;
  const fade = SAMPLE_RATE * 0.6;
  const view = new DataView(new ArrayBuffer(44 + frames * 4));
  const text = (at: number, value: string) =>
    [...value].forEach((letter, i) =>
      view.setUint8(at + i, letter.charCodeAt(0)),
    );
  text(0, "RIFF");
  view.setUint32(4, 36 + frames * 4, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, frames * 4, true);
  for (let i = 0; i < frames; i++) {
    const level = 0.92 * Math.min(1, (frames - i) / fade);
    for (const side of [0, 1])
      view.setInt16(
        44 + i * 4 + side * 2,
        Math.tanh(channels[side][i] * gain) * level * 32767,
        true,
      );
  }
  return new Blob([view], { type: "audio/wav" });
}
