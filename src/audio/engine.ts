import { midiToFreq, type NoteEvent, type TrackDefinition } from './composer';
import type { AmbienceMix, BiomeId } from '../data/biomes';

/**
 * Real-time Web Audio Minecraft-style BGM & Ambience Synthesizer
 * - Warm felt piano (detuned harmonics + soft hammer transient + velocity LPF)
 * - Lush breathing analog pads
 * - Crystalline Minecraft note-block / celesta chimes
 * - Warm sub-bass cello swells
 * - Stereo algorithmic convolution hall reverb + soft tape delay
 * - Procedural Rain, Campfire Crackle, and Night Breeze foley layers
 */
export class BlockRadioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;

  // Ambient foley nodes
  private rainGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private campfireRumbleGain: GainNode | null = null;
  private campfireLevel = 0.35;
  private ambienceTimer: number | null = null;

  // Playback scheduler state
  private track: TrackDefinition | null = null;
  private isPlaying = false;
  private volume = 0.75;
  private muted = false;
  private ambience: AmbienceMix = { rain: 0, campfire: 0.35, wind: 0.22 };

  private schedulerTimer: number | null = null;
  private loopStartTime = 0;
  private currentBeat = 0;
  private lastScheduledBeat = -0.001;
  private loopsCompleted = 0;
  private onTrackEndCallback: (() => void) | null = null;
  private onNoteTriggeredCallback: ((voice: NoteEvent['voice']) => void) | null = null;

  public setCallbacks(opts: {
    onTrackEnd?: () => void;
    onNoteTriggered?: (voice: NoteEvent['voice']) => void;
  }) {
    this.onTrackEndCallback = opts.onTrackEnd ?? null;
    this.onNoteTriggeredCallback = opts.onNoteTriggered ?? null;
  }

  private ensureContext(): AudioContext {
    if (this.ctx) return this.ctx;

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    this.ctx = ctx;

    // Master bus: Compressor -> MasterGain -> Analyser -> Destination
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 3.5;
    compressor.attack.value = 0.01;
    compressor.release.value = 0.25;

    const masterGain = ctx.createGain();
    masterGain.gain.value = this.muted ? 0 : this.volume;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.78;

    const musicGain = ctx.createGain();
    musicGain.gain.value = 0.85;

    // Warm Stereo Algorithmic Hall Reverb (3.2s damped tail — signature C418 spaciousness)
    const reverbNode = ctx.createConvolver();
    reverbNode.buffer = this.createHallImpulseResponse(ctx, 3.2, 2.4);

    const reverbFilter = ctx.createBiquadFilter();
    reverbFilter.type = 'lowpass';
    reverbFilter.frequency.value = 2600;

    const reverbGain = ctx.createGain();
    reverbGain.gain.value = 0.58;

    // Subtle Tape Delay
    const delayNode = ctx.createDelay(1.5);
    delayNode.delayTime.value = 0.42;

    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 1650;

    const delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.24;

    const delayGain = ctx.createGain();
    delayGain.gain.value = 0.18;

    delayNode.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    delayFilter.connect(delayGain);
    delayGain.connect(compressor);

    // Dry & Wet music routing
    musicGain.connect(compressor);
    musicGain.connect(reverbNode);
    musicGain.connect(delayNode);

    reverbNode.connect(reverbFilter);
    reverbFilter.connect(reverbGain);
    reverbGain.connect(compressor);

    compressor.connect(masterGain);
    masterGain.connect(analyser);
    analyser.connect(ctx.destination);

    this.masterGain = masterGain;
    this.musicGain = musicGain;
    this.reverbNode = reverbNode;
    this.reverbGain = reverbGain;
    this.delayNode = delayNode;
    this.delayGain = delayGain;
    this.analyser = analyser;

    this.setupAmbienceLayers(ctx, compressor);

    return ctx;
  }

  private createHallImpulseResponse(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * durationSec);
    const buffer = ctx.createBuffer(2, length, rate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        // Soft pre-delay fade-in over first 25ms, then smooth exponential decay
        const fadeIn = Math.min(1, i / (rate * 0.025));
        const env = fadeIn * Math.pow(1 - t, decay);
        const white = Math.random() * 2 - 1;
        // Gentle one-pole lowpass smoothing for warm wooden hall acoustics
        prev = prev * 0.62 + white * 0.38;
        data[i] = prev * env;
      }
    }
    return buffer;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const out = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  private setupAmbienceLayers(ctx: AudioContext, destination: AudioNode) {
    const noiseBuffer = this.createPinkNoiseBuffer(ctx, 4);

    // 1. Rain Layer (stereo warm filtered pink noise)
    const rainSource = ctx.createBufferSource();
    rainSource.buffer = noiseBuffer;
    rainSource.loop = true;

    const rainHighpass = ctx.createBiquadFilter();
    rainHighpass.type = 'highpass';
    rainHighpass.frequency.value = 340;

    const rainLowpass = ctx.createBiquadFilter();
    rainLowpass.type = 'lowpass';
    rainLowpass.frequency.value = 2600;

    const rainGain = ctx.createGain();
    rainGain.gain.value = this.ambience.rain * 0.32;

    rainSource.connect(rainHighpass);
    rainHighpass.connect(rainLowpass);
    rainLowpass.connect(rainGain);
    rainGain.connect(destination);
    rainSource.start();
    this.rainGain = rainGain;

    // 2. Night Breeze / Cave Wind (LFO-modulated resonant bandpass)
    const windSource = ctx.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 420;
    windFilter.Q.value = 2.8;

    const windLfo = ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.value = 0.11;
    const windLfoDepth = ctx.createGain();
    windLfoDepth.gain.value = 180;
    windLfo.connect(windLfoDepth);
    windLfoDepth.connect(windFilter.frequency);
    windLfo.start();

    const windGain = ctx.createGain();
    windGain.gain.value = this.ambience.wind * 0.26;

    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(destination);
    windSource.start();
    this.windGain = windGain;

    // 3. Campfire Warm Rumble + Stochastic Crackles
    const fireSource = ctx.createBufferSource();
    fireSource.buffer = noiseBuffer;
    fireSource.loop = true;

    const fireFilter = ctx.createBiquadFilter();
    fireFilter.type = 'lowpass';
    fireFilter.frequency.value = 170;

    const fireGain = ctx.createGain();
    fireGain.gain.value = this.ambience.campfire * 0.38;

    fireSource.connect(fireFilter);
    fireFilter.connect(fireGain);
    fireGain.connect(destination);
    fireSource.start();
    this.campfireRumbleGain = fireGain;
    this.campfireLevel = this.ambience.campfire;

    // Schedule delicate random campfire crackle pops
    if (this.ambienceTimer !== null) {
      window.clearInterval(this.ambienceTimer);
    }
    this.ambienceTimer = window.setInterval(() => {
      if (!this.isPlaying || !this.ctx || !this.masterGain || this.campfireLevel < 0.05) return;
      if (Math.random() < this.campfireLevel * 0.45) {
        this.triggerCampfireCrackle(this.ctx, destination, this.campfireLevel);
      }
    }, 180);
  }

  private triggerCampfireCrackle(ctx: AudioContext, destination: AudioNode, level: number) {
    const now = ctx.currentTime + Math.random() * 0.08;
    const dur = 0.012 + Math.random() * 0.025;
    const buf = ctx.createBuffer(1, Math.max(16, Math.floor(ctx.sampleRate * dur)), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 2.2);
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1200 + Math.random() * 2400;
    bp.Q.value = 2.0;

    const g = ctx.createGain();
    g.gain.setValueAtTime(level * (0.08 + Math.random() * 0.14), now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(g);
    g.connect(destination);
    src.start(now);
  }

  public loadTrack(track: TrackDefinition, autoStart = false) {
    this.track = track;
    this.currentBeat = 0;
    this.lastScheduledBeat = -0.001;
    this.loopsCompleted = 0;

    if (this.ctx) {
      this.loopStartTime = this.ctx.currentTime + 0.06;
    }

    if (autoStart) {
      void this.play();
    }
  }

  public async play(): Promise<boolean> {
    if (!this.track) return false;
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }

    const secondsPerBeat = 60 / this.track.bpm;
    this.loopStartTime = ctx.currentTime - this.currentBeat * secondsPerBeat;
    this.lastScheduledBeat = this.currentBeat - 0.001;
    this.isPlaying = true;
    this.applyVolume();
    this.applyAmbience();

    if (this.schedulerTimer === null) {
      this.schedulerTimer = window.setInterval(() => this.schedulerTick(), 45);
    }
    this.schedulerTick();
    return true;
  }

  public pause() {
    if (this.ctx && this.track && this.isPlaying) {
      const secondsPerBeat = 60 / this.track.bpm;
      const totalBeats = this.track.totalBars * this.track.beatsPerBar;
      const elapsedBeats = (this.ctx.currentTime - this.loopStartTime) / secondsPerBeat;
      this.currentBeat = ((elapsedBeats % totalBeats) + totalBeats) % totalBeats;
    }
    this.isPlaying = false;
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    // Gently fade ambience down while paused
    if (this.ctx && this.rainGain && this.windGain && this.campfireRumbleGain) {
      const t = this.ctx.currentTime;
      this.rainGain.gain.setTargetAtTime(0, t, 0.12);
      this.windGain.gain.setTargetAtTime(0, t, 0.12);
      this.campfireRumbleGain.gain.setTargetAtTime(0, t, 0.12);
    }
  }

  public setVolume(volume: number, muted: boolean) {
    this.volume = volume;
    this.muted = muted;
    this.applyVolume();
  }

  private applyVolume() {
    if (!this.ctx || !this.masterGain) return;
    const target = this.muted ? 0 : Math.max(0, Math.min(1, this.volume));
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
  }

  public setAmbience(mix: AmbienceMix) {
    this.ambience = { ...mix };
    this.campfireLevel = mix.campfire;
    this.applyAmbience();
  }

  private applyAmbience() {
    if (!this.ctx || !this.rainGain || !this.windGain || !this.campfireRumbleGain) return;
    const t = this.ctx.currentTime;
    const mult = this.isPlaying ? 1 : 0;
    this.rainGain.gain.setTargetAtTime(this.ambience.rain * 0.34 * mult, t, 0.15);
    this.windGain.gain.setTargetAtTime(this.ambience.wind * 0.28 * mult, t, 0.15);
    this.campfireRumbleGain.gain.setTargetAtTime(this.ambience.campfire * 0.42 * mult, t, 0.15);
  }

  public getProgress(): { elapsedSec: number; durationSec: number; ratio: number } {
    if (!this.track) return { elapsedSec: 0, durationSec: 0, ratio: 0 };
    const totalBeats = this.track.totalBars * this.track.beatsPerBar;
    const secondsPerBeat = 60 / this.track.bpm;
    const durationSec = totalBeats * secondsPerBeat;

    let beat = this.currentBeat;
    if (this.isPlaying && this.ctx) {
      beat = (this.ctx.currentTime - this.loopStartTime) / secondsPerBeat;
      beat = ((beat % totalBeats) + totalBeats) % totalBeats;
    }

    const elapsedSec = beat * secondsPerBeat;
    return {
      elapsedSec,
      durationSec,
      ratio: durationSec > 0 ? Math.min(1, Math.max(0, elapsedSec / durationSec)) : 0,
    };
  }

  public getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser || !this.isPlaying) {
      target.fill(0);
      return false;
    }
    this.analyser.getByteFrequencyData(target);
    return true;
  }

  /** Play a cozy Minecraft Note-Block chime when clicking scene elements */
  public playCompanionChime(biomeId: BiomeId) {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    if (!this.musicGain) return;

    const scales: Record<BiomeId, number[]> = {
      'overworld-night': [72, 76, 79, 84],
      'spruce-rain': [69, 72, 74, 77],
      'cherry-dawn': [76, 80, 83, 88],
      'nether-hearth': [61, 64, 68, 73],
    };
    const notes = scales[biomeId] ?? scales['overworld-night'];
    const base = notes[Math.floor(Math.random() * notes.length)];
    const now = ctx.currentTime + 0.01;
    this.triggerCelestaVoice(ctx, this.musicGain, midiToFreq(base), now, 0.9, 0.36);
    this.triggerCelestaVoice(ctx, this.musicGain, midiToFreq(base + 7), now + 0.12, 1.1, 0.24);
  }

  private schedulerTick() {
    if (!this.isPlaying || !this.ctx || !this.track || !this.musicGain) return;

    const track = this.track;
    const totalBeats = track.totalBars * track.beatsPerBar;
    const secondsPerBeat = 60 / track.bpm;
    const lookaheadSec = 0.20;
    const now = this.ctx.currentTime;
    const windowEndBeat = (now + lookaheadSec - this.loopStartTime) / secondsPerBeat;

    // Handle loop wraparound cleanly
    if (windowEndBeat >= totalBeats) {
      // Schedule remaining events up to totalBeats
      this.scheduleRange(track, this.lastScheduledBeat, totalBeats, secondsPerBeat);
      this.loopStartTime += totalBeats * secondsPerBeat;
      this.lastScheduledBeat = -0.001;
      this.loopsCompleted += 1;

      // After 2 full loops (approx 1.8 - 2.4 mins per track), let radio advance smoothly if callback handles it
      if (this.loopsCompleted >= 2 && this.onTrackEndCallback) {
        this.onTrackEndCallback();
        return;
      }

      const wrappedEnd = (now + lookaheadSec - this.loopStartTime) / secondsPerBeat;
      if (wrappedEnd > 0) {
        this.scheduleRange(track, this.lastScheduledBeat, wrappedEnd, secondsPerBeat);
        this.lastScheduledBeat = wrappedEnd;
      }
      return;
    }

    this.scheduleRange(track, this.lastScheduledBeat, windowEndBeat, secondsPerBeat);
    this.lastScheduledBeat = windowEndBeat;
    this.currentBeat = Math.max(0, (now - this.loopStartTime) / secondsPerBeat);
  }

  private scheduleRange(track: TrackDefinition, fromBeat: number, toBeat: number, secondsPerBeat: number) {
    if (!this.ctx || !this.musicGain) return;

    for (const ev of track.events) {
      if (ev.beat > fromBeat && ev.beat <= toBeat) {
        // Gentle human micro-timing jitter (±10ms) for authentic C418 warmth
        const jitter = (Math.random() - 0.5) * 0.018;
        const startTime = Math.max(this.ctx.currentTime + 0.005, this.loopStartTime + ev.beat * secondsPerBeat + jitter);
        const durSec = Math.max(0.25, ev.duration * secondsPerBeat);
        const freq = midiToFreq(ev.midi);

        if (ev.voice === 'piano') {
          this.triggerPianoVoice(this.ctx, this.musicGain, freq, ev.midi, startTime, durSec, ev.velocity);
        } else if (ev.voice === 'pad') {
          this.triggerPadVoice(this.ctx, this.musicGain, freq, startTime, durSec, ev.velocity);
        } else if (ev.voice === 'celesta') {
          this.triggerCelestaVoice(this.ctx, this.musicGain, freq, startTime, durSec, ev.velocity);
        } else if (ev.voice === 'bass') {
          this.triggerBassVoice(this.ctx, this.musicGain, freq, startTime, durSec, ev.velocity);
        }

        if (this.onNoteTriggeredCallback && (ev.voice === 'piano' || ev.voice === 'celesta')) {
          this.onNoteTriggeredCallback(ev.voice);
        }
      }
    }
  }

  private triggerPianoVoice(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    midi: number,
    startTime: number,
    durSec: number,
    velocity: number
  ) {
    const voiceGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';

    // Warm felt-piano brightness curve
    const peakCutoff = Math.min(3600, 900 + velocity * 2100);
    filter.frequency.setValueAtTime(peakCutoff, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.4), startTime + Math.min(durSec, 1.8));
    filter.Q.value = 0.7;

    // Subtle stereo placement across keyboard register
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.45, Math.min(0.45, (midi - 64) / 36));

    // Osc 1: Warm fundamental triangle
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, startTime);

    // Osc 2: Slight detuned sine for gentle felt warmth
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 1.0014, startTime);

    // Osc 3: Soft 2nd harmonic
    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 2, startTime);
    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.16 * velocity, startTime);
    harmGain.gain.exponentialRampToValueAtTime(0.001, startTime + Math.min(0.9, durSec * 0.5));

    const amp = 0.24 * velocity;
    const totalTail = Math.max(1.4, durSec + 1.2);
    voiceGain.gain.setValueAtTime(0.0001, startTime);
    voiceGain.gain.linearRampToValueAtTime(amp, startTime + 0.014);
    voiceGain.gain.exponentialRampToValueAtTime(amp * 0.34, startTime + Math.min(0.85, durSec * 0.45));
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, startTime + totalTail);

    osc1.connect(filter);
    osc2.connect(filter);
    osc3.connect(harmGain);
    harmGain.connect(filter);

    filter.connect(voiceGain);
    voiceGain.connect(panner);
    panner.connect(dest);

    osc1.start(startTime);
    osc2.start(startTime);
    osc3.start(startTime);
    const stopAt = startTime + totalTail + 0.05;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  }

  private triggerPadVoice(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    startTime: number,
    durSec: number,
    velocity: number
  ) {
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq * 0.997, startTime);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(freq * 1.003, startTime);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.22;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, startTime);
    filter.frequency.linearRampToValueAtTime(880, startTime + durSec * 0.5);
    filter.frequency.linearRampToValueAtTime(360, startTime + durSec + 1.6);

    const env = ctx.createGain();
    const peak = 0.065 * velocity;
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peak, startTime + Math.min(1.6, durSec * 0.35));
    env.gain.setValueAtTime(peak * 0.85, startTime + Math.max(0.2, durSec * 0.72));
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec + 1.8);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(env);
    env.connect(dest);

    osc1.start(startTime);
    osc2.start(startTime);
    const stopAt = startTime + durSec + 1.9;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
  }

  private triggerCelestaVoice(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    startTime: number,
    durSec: number,
    velocity: number
  ) {
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, startTime);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 3, startTime);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.09 * velocity, startTime);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.24);

    const env = ctx.createGain();
    const peak = 0.16 * velocity;
    const tail = Math.max(0.9, durSec + 0.5);
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peak, startTime + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + tail);

    const panner = ctx.createStereoPanner();
    panner.pan.value = (Math.random() - 0.5) * 0.5;

    osc1.connect(env);
    osc2.connect(overtoneGain);
    overtoneGain.connect(env);
    env.connect(panner);
    panner.connect(dest);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + tail + 0.05);
    osc2.stop(startTime + 0.28);
  }

  private triggerBassVoice(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    startTime: number,
    durSec: number,
    velocity: number
  ) {
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, startTime);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq, startTime);
    const triGain = ctx.createGain();
    triGain.gain.value = 0.35;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 280;

    const env = ctx.createGain();
    const peak = 0.22 * velocity;
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peak, startTime + 0.45);
    env.gain.setValueAtTime(peak * 0.78, startTime + durSec * 0.75);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec + 0.9);

    osc1.connect(filter);
    osc2.connect(triGain);
    triGain.connect(filter);
    filter.connect(env);
    env.connect(dest);

    osc1.start(startTime);
    osc2.start(startTime);
    const stopAt = startTime + durSec + 1.0;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
  }

  public dispose() {
    this.pause();
    if (this.ambienceTimer !== null) {
      window.clearInterval(this.ambienceTimer);
      this.ambienceTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
