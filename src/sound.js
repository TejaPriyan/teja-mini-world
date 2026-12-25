export class Soundscape {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.lastStep = 0;
    this.lastBird = 0;
    this.lastTrain = 0;
    this.lastRailClack = 0;
    this.buffers = {};
  }

  start() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.ambient = this.ctx.createGain();
      this.ambient.connect(this.master);
      this.ambient.gain.value = 0;

      const names = [
        'click', 'win', 'step', 'door', 'coin', 'laser', 'explosion',
        'jingle', 'switch', 'engine', 'impact', 'bell', 'metal', 'splash', 'lose', 'chime',
      ];
      for (const name of names) {
        fetch('/new-assets/audio/' + name + '.ogg')
          .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
          .then((b) => this.ctx.decodeAudioData(b))
          .then((b) => {
            this.buffers[name] = b;
            if (name === 'engine') {
              this.engine = this.ctx.createBufferSource();
              this.engine.buffer = b;
              this.engine.loop = true;
              this.engine.connect(this.ambient);
              this.engine.start();
            }
          })
          .catch(() => {});
      }
    }
    this.ctx.resume().catch(() => {});
    this.apply();
  }

  apply() {
    if (this.master) {
      this.master.gain.setTargetAtTime(this.settings.muted ? 0 : this.settings.master, this.ctx.currentTime, 0.04);
    }
  }

  play(name, volume = 1) {
    if (!this.ctx || this.settings.muted) return;
    const b = this.buffers[name];
    if (b) {
      const s = this.ctx.createBufferSource();
      const g = this.ctx.createGain();
      s.buffer = b;
      g.gain.value = this.settings.effects * volume * 0.55;
      s.connect(g);
      g.connect(this.master);
      s.start();
      s.onended = () => {
        s.disconnect();
        g.disconnect();
      };
    }
  }

  tone(freq, duration = 0.12, volume = 0.08) {
    this.play(freq < 250 ? 'explosion' : freq > 600 ? 'coin' : 'switch', volume * 3);
  }

  tick(dt, { moving, driving, ridingTrain = false, trainDist = 9999, active = true }) {
    if (!this.ctx) return;
    const engineTarget = active && driving && !ridingTrain ? this.settings.ambience * 0.07 : 0;
    this.ambient.gain.setTargetAtTime(engineTarget, this.ctx.currentTime, 0.15);
    if (this.engine) {
      this.engine.playbackRate.setTargetAtTime(moving ? 1.3 : 0.7, this.ctx.currentTime, 0.2);
    }

    this.lastStep += dt;
    this.lastBird += dt;
    this.lastTrain += dt;
    this.lastRailClack += dt;

    if (active && moving && !driving && !ridingTrain && this.lastStep > 0.32) {
      this.play('step', 0.22);
      this.lastStep = 0;
    }

    if (active && ridingTrain && this.lastRailClack > 0.55) {
      this.play('metal', 0.1 * this.settings.ambience);
      this.lastRailClack = 0;
    }

    if (active && trainDist < 720 && this.lastTrain > 5.5) {
      const proximity = Math.max(0.1, 1 - trainDist / 720);
      this.play('bell', proximity * 0.22 * this.settings.ambience);
      this.lastTrain = 0;
    }

    if (active && !driving && !ridingTrain && this.lastBird > 12) {
      this.play('chime', 0.08 * this.settings.ambience);
      this.lastBird = 0;
    }
  }
}
