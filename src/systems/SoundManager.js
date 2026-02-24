export default class SoundManager {
    constructor(scene) {
        this.scene = scene;
        this.audioContext = null;
        this.masterVolume = 0.3;
        this.sounds = {};

        this.init();
    }

    init() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.warn('Web Audio API not supported');
            return;
        }

        // Create oscillator-based sound effects
        this.createSoundEffects();
    }

    createSoundEffects() {
        // Define sound parameters for procedural generation
        this.soundDefs = {
            footstep: { type: 'noise', duration: 0.05, freq: 100, decay: 0.05 },
            jump: { type: 'sine', duration: 0.15, freqStart: 200, freqEnd: 400, decay: 0.1 },
            land: { type: 'noise', duration: 0.1, freq: 80, decay: 0.1 },
            takedown: { type: 'sawtooth', duration: 0.3, freqStart: 150, freqEnd: 50, decay: 0.3 },
            detected: { type: 'square', duration: 0.5, freqStart: 800, freqEnd: 400, decay: 0.4 },
            alert: { type: 'square', duration: 0.2, freqStart: 600, freqEnd: 800, decay: 0.15 },
            laser: { type: 'sine', duration: 0.1, freqStart: 1000, freqEnd: 500, decay: 0.1 },
            checkpoint: { type: 'sine', duration: 0.4, freqStart: 400, freqEnd: 800, decay: 0.3 },
            pickup: { type: 'sine', duration: 0.2, freqStart: 600, freqEnd: 1200, decay: 0.15 },
            dash: { type: 'noise', duration: 0.15, freq: 200, decay: 0.15 },
            wallClimb: { type: 'noise', duration: 0.08, freq: 150, decay: 0.08 },
        };
    }

    play(soundName, volume = 1) {
        if (!this.audioContext) return;

        const def = this.soundDefs[soundName];
        if (!def) return;

        const now = this.audioContext.currentTime;
        const gainNode = this.audioContext.createGain();
        gainNode.connect(this.audioContext.destination);
        gainNode.gain.setValueAtTime(this.masterVolume * volume, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + def.duration);

        if (def.type === 'noise') {
            // White noise
            const bufferSize = this.audioContext.sampleRate * def.duration;
            const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }

            const noise = this.audioContext.createBufferSource();
            noise.buffer = buffer;

            // Low pass filter for noise
            const filter = this.audioContext.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = def.freq || 500;

            noise.connect(filter);
            filter.connect(gainNode);
            noise.start(now);
        } else {
            // Oscillator
            const osc = this.audioContext.createOscillator();
            osc.type = def.type;
            osc.frequency.setValueAtTime(def.freqStart || def.freq, now);
            if (def.freqEnd) {
                osc.frequency.exponentialRampToValueAtTime(def.freqEnd, now + def.duration);
            }
            osc.connect(gainNode);
            osc.start(now);
            osc.stop(now + def.duration);
        }
    }

    playAmbient() {
        if (!this.audioContext) return;

        // Low rumble ambient
        const osc = this.audioContext.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = 40;

        const gain = this.audioContext.createGain();
        gain.gain.value = 0.05;

        osc.connect(gain);
        gain.connect(this.audioContext.destination);
        osc.start();

        this.ambientOsc = osc;
        this.ambientGain = gain;
    }

    stopAmbient() {
        if (this.ambientOsc) {
            this.ambientOsc.stop();
        }
    }

    setMasterVolume(vol) {
        this.masterVolume = Math.max(0, Math.min(1, vol));
    }
}
