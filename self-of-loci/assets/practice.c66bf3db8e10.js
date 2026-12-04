/* Source: src/exercises.js */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory(root);
  else root.FormExercises = factory(root);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  // Adapted from Project Meaning, index.html, commit
  // fb0553e87b840775438fa3107490b0085b067192:
  // https://github.com/o0oooooOooooo0o/Project-Meaning
  // Preserve its exercise order, cadence, durations and recognizable bowl/pad
  // audio. Sensations and feelings are observations, not physiological measures.
  const HEART_DURATIONS = Object.freeze([15, 30, 60, 120, 180]);
  const BODY_DURATIONS = Object.freeze([15, 30, 60]);
  const STREAM_DURATIONS = Object.freeze([15, 30, 60]);
  const FREQUENCIES = Object.freeze([0, 1, 2, 3, 8, 10, 12]);
  const BREATH_SECONDS = 5;
  const BODY_STEP_SECONDS = 30;

  function validBreathTiming(inhaleSeconds, exhaleSeconds) {
    return [inhaleSeconds, exhaleSeconds].every(value => Number.isFinite(value) && value >= 0.1) &&
      (inhaleSeconds * 1000 + exhaleSeconds * 1000) <= Number.MAX_SAFE_INTEGER;
  }

  const HEART_PRACTICE = Object.freeze({
    label: 'Heart activation',
    instruction: 'Rest your attention in the centre of your heart. Soften your chest and let a sincere feeling of love come forward as a felt experience. Breathe gently in and out through the heart, sustaining the feeling and gradually deepening it without forcing it.'
  });

  const BODY_STEPS = Object.freeze([
  {
    "id": "awareness",
    "label": "Awareness",
    "prompt": "Sit for a moment. What can you feel in your body? You can notice it before you know its name.",
    "pairing": "One line goes all the way around the circle. Let it remind you to notice your whole body before you pick one spot.",
    "example": "I can feel my feet inside my shoes and my back against the chair.",
    "questions": [
      "Does my awareness feel expanded or contracted?",
      "Is my awareness high, low or somewhere in between?",
      "What sensations are present across my body as a whole?",
      "What changes in my awareness when I notice several sensations together?"
    ]
  },
  {
    "id": "attention",
    "label": "Attention",
    "prompt": "Pick one feeling to notice for a moment. Then see what else you can feel.",
    "pairing": "Imagine folding a paper circle in half. You can look at just one half. You can pay attention to one part of your body in the same way.",
    "example": "I can feel both shoes. This time I notice just where my left sock touches my big toe.",
    "questions": [
      "Where is my attention resting right now?",
      "Is my focus narrow or broad?",
      "Can I shift attention to another sensation and return?",
      "What changes when I attend to one sensation rather than the whole body?"
    ]
  },
  {
    "id": "location",
    "label": "Location and boundary",
    "prompt": "Where do you feel it? Can you tell where that feeling ends?",
    "pairing": "Run your eyes around the three sides of the triangle. They show where its inside ends. See if you can find the edge of a feeling, too.",
    "example": "A soft rug tickles the bottoms of my feet. I can feel the tickle under my toes. By my ankles it fades away.",
    "questions": [
      "Where in my body do I notice the sensation?",
      "Is it close to the surface or deeper inside?",
      "Does it have a clear boundary or fade gradually?",
      "Is it in one place or present across several areas?"
    ]
  },
  {
    "id": "quality",
    "label": "Quality",
    "prompt": "What does it feel like? You might pick a word like warm, itchy, soft or prickly.",
    "pairing": "Think of the square as a little picture frame. Pick one feeling to put in it and describe how it feels.",
    "example": "My woolly sleeve feels soft on my arm, but its label feels scratchy on my neck.",
    "questions": [
      "What words best describe this sensation?",
      "Is it warm or cool, smooth or rough, steady or tingling?",
      "Does its texture change as I stay with it?",
      "Are there different qualities within the same area?"
    ]
  },
  {
    "id": "intensity",
    "label": "Intensity",
    "prompt": "How strong is the feeling? Does it feel tiny, big or somewhere in between?",
    "pairing": "The pentagon has five corners. Imagine them as five steps, from a very small feeling to a very strong one. Which step would you choose?",
    "example": "A feather brushes my hand. I know just where it touched, but the tickle is tiny. I'd pick the first step.",
    "questions": [
      "How strong or subtle is the sensation?",
      "Is it the same intensity throughout the area?",
      "Does it grow, lessen or remain steady?",
      "How does its intensity compare with another sensation?"
    ]
  },
  {
    "id": "rhythm",
    "label": "Time and rhythm",
    "prompt": "Stay with one feeling for a little while. Does it keep going, stop, or come back?",
    "pairing": "Follow the six sides of the hexagon with your eyes. Each time you go around, you come back to the start. Some feelings come back like that too.",
    "example": "When I drum on the table, my fingertips feel tap, tap, tap. When I rest my hand there, I feel the table the whole time.",
    "questions": [
      "Is the sensation continuous or intermittent?",
      "Does it pulse or repeat in a pattern?",
      "How quickly or slowly does it change?",
      "Does its rhythm relate to my breathing or another sensation?"
    ]
  },
  {
    "id": "movement",
    "label": "Movement",
    "prompt": "Does the feeling stay in one spot, move to a new spot, or spread out?",
    "pairing": "Let your eyes move from one corner of the heptagon to the next. Now see whether a feeling moves across your skin or stays put.",
    "example": "A drop of water rolls down my arm. I feel the cool spot travel from my elbow toward my hand.",
    "questions": [
      "Does the sensation stay still, move or spread?",
      "Does it move as one whole or in separate parts?",
      "Is its movement smooth, sudden or wave-like?",
      "What happens to nearby sensations as it moves?"
    ]
  },
  {
    "id": "direction",
    "label": "Direction",
    "prompt": "If the feeling moves, which way does it go? If it stays in one spot, you can say “still.”",
    "pairing": "Imagine an arrow from the middle of the octagon to any one of its eight corners. Which way would an arrow point for your feeling?",
    "example": "The cool drop on my arm moves toward my thumb. That's the way I'd point my arrow.",
    "questions": [
      "If the sensation moves, which way does it travel?",
      "Does it move toward or away from the centre of my body?",
      "Does its direction stay the same or change?",
      "If it feels still, is there an impulse or tendency toward movement?"
    ]
  },
  {
    "id": "tone",
    "label": "Felt tone",
    "prompt": "Do you like the feeling, dislike it, feel a bit of both, or have no strong feeling about it?",
    "pairing": "The prism joins two triangles together. They can remind you that two feelings can go together, too.",
    "example": "My scarf feels cosy, but one bit tickles my chin. I like the warmth and wish the tickle would stop.",
    "questions": [
      "Does the sensation feel pleasant, unpleasant, neutral or mixed?",
      "Does its felt tone change as I attend to it?",
      "Do different parts of it have different tones?",
      "How does its tone relate to my overall state?"
    ]
  },
  {
    "id": "impulse",
    "label": "Impulse",
    "prompt": "What do you feel like doing next? You can notice the wish before you choose what to do.",
    "pairing": "At a corner of the cube, you can follow more than one edge. Think of each way out as a different thing you could do.",
    "example": "My nose tickles and I want to rub it. I can feel that wish even while my hands are still.",
    "questions": [
      "Does this sensation bring an urge to act or move?",
      "Where do I notice that urge in my body?",
      "Does the urge grow, fade or change if I observe it?",
      "What choices are available before I respond?"
    ]
  },
  {
    "id": "coherence",
    "label": "Coherence",
    "prompt": "Notice a body feeling, a thought and something you want to do. Do they seem to fit together?",
    "pairing": "The flat sides of a dodecahedron fit together to make one shape. Look for things in your own experience that fit together, too.",
    "example": "I see my friend, feel a grin spread across my face and want to wave. All three fit together for me.",
    "questions": [
      "Do my sensations, thoughts and impulses seem to fit together?",
      "Which parts of my experience support one another?",
      "Is anything pulling in a different direction?",
      "What changes in the whole when I attend to one part?"
    ]
  },
  {
    "id": "meaning",
    "label": "Meaning",
    "prompt": "Say what you feel in your body. Then ask, “What might this feeling mean?” You can have more than one guess.",
    "pairing": "You can turn an icosahedron to look at a different triangle. Try looking at the same body feeling in a different way.",
    "example": "My tummy flutters before the school play. Maybe I'm excited to go on stage. Maybe I'm worried I'll forget my line.",
    "questions": [
      "What meaning am I giving this sensation?",
      "What else might the same sensation mean?",
      "How does the situation shape my interpretation?",
      "Does a different interpretation change how I experience it?"
    ]
  },
  {
    "id": "confidence",
    "label": "Confidence and uncertainty",
    "prompt": "What can you tell for sure about a feeling? Which part are you still guessing about?",
    "pairing": "The geodesic sphere has lots of little triangles. Imagine looking closely at just one. Pick one small thing you know, then one thing you're still wondering about.",
    "example": "I'm sure my cheeks feel warm. Maybe it's the sunshine. Maybe it's from running. I don't know yet.",
    "questions": [
      "What can I directly notice about the sensation?",
      "What am I interpreting or guessing?",
      "How certain am I about that interpretation?",
      "What else could I notice before deciding what it means?"
    ]
  },
  {
    "id": "responsiveness",
    "label": "Responsiveness",
    "prompt": "Think about how you feel now. Shift a little if you'd like. What feels different? What feels the same?",
    "pairing": "Picture turning a ball in your hands. You can see a new side and still hold the whole ball. Check in with your whole body again after you move.",
    "example": "My backpack strap pressed on one shoulder. After I took it off, I could still feel the spot for a little while. Then the feeling faded.",
    "questions": [
      "How does the sensation respond when my attention shifts?",
      "What changes if I gently adjust my posture or breathing?",
      "What stays the same after that change?",
      "Does the response appear immediately or gradually?"
    ]
  }
].map(step => Object.freeze(step)));

  class ExerciseClock {
    constructor(options) {
      const settings = options || {};
      if (!['stream', 'frequency', 'heart', 'body', 'unitive', 'open'].includes(settings.exercise)) throw new TypeError('Choose a practice.');
      if (!Number.isFinite(settings.duration) || settings.duration <= 0) throw new TypeError('Duration must be positive seconds.');
      this.exercise = settings.exercise;
      this.duration = settings.duration;
      this.inhaleSeconds = settings.inhaleSeconds === undefined ? BREATH_SECONDS : settings.inhaleSeconds;
      this.exhaleSeconds = settings.exhaleSeconds === undefined ? BREATH_SECONDS : settings.exhaleSeconds;
      if (!validBreathTiming(this.inhaleSeconds, this.exhaleSeconds)) throw new TypeError('Inhale and exhale must each be at least 0.1 seconds.');
      this._breathAnchorMilliseconds = 0;
      this._breathIndexBase = 0;
      this._now = typeof settings.now === 'function' ? settings.now : function () {
        return root.performance && typeof root.performance.now === 'function' ? root.performance.now() : Date.now();
      };
      this._onTick = typeof settings.onTick === 'function' ? settings.onTick : function () {};
      this._onComplete = typeof settings.onComplete === 'function' ? settings.onComplete : function () {};
      this._elapsedMilliseconds = 0;
      this._lastNow = 0;
      this._status = 'idle';
    }

    _update() {
      if (this._status !== 'running') return false;
      const time = this._now();
      if (Number.isFinite(time)) {
        // Ignore backwards readings without counting the same interval twice.
        this._elapsedMilliseconds = Math.min(this.duration * 1000, this._elapsedMilliseconds + Math.max(0, time - this._lastNow));
        this._lastNow = Math.max(this._lastNow, time);
      }
      if (this._elapsedMilliseconds >= this.duration * 1000) {
        this._elapsedMilliseconds = this.duration * 1000;
        this._status = 'completed';
        return true;
      }
      return false;
    }

    _breathData() {
      // Derive every phase from active elapsed time, not from UI tick counts.
      // Milliseconds preserve common decimal durations at their boundaries.
      const elapsed = Math.max(0, this._elapsedMilliseconds - this._breathAnchorMilliseconds);
      const inhale = this.inhaleSeconds * 1000;
      const exhale = this.exhaleSeconds * 1000;
      const cycle = inhale + exhale;
      let cycleIndex = Math.floor(elapsed / cycle);
      let position = elapsed - cycleIndex * cycle;
      // Snap only floating-point noise at exact boundaries; a late UI tick still
      // advances directly to the current phase, never replaying missed phases.
      const tolerance = Math.max(1, this._elapsedMilliseconds) * Number.EPSILON * 8;
      if (cycle - position <= tolerance) { cycleIndex++; position = 0; }
      else if (position <= tolerance) position = 0;
      else if (Math.abs(position - inhale) <= tolerance) position = inhale;
      const inhaling = position < inhale;
      const phaseElapsed = inhaling ? position : position - inhale;
      const phaseDuration = inhaling ? inhale : exhale;
      return {
        breathPhase: inhaling ? 'inhale' : 'exhale',
        breathCycleIndex: cycleIndex,
        breathPhaseIndex: this._breathIndexBase + cycleIndex * 2 + (inhaling ? 0 : 1),
        breathDuration: phaseDuration / 1000,
        breathProgress: Math.min(1, Math.max(0, phaseElapsed / phaseDuration)),
        breathRemaining: this._status === 'completed' ? 0 : (phaseDuration - phaseElapsed) / 1000
      };
    }

    _restartBreath() {
      this._breathIndexBase = this._breathData().breathPhaseIndex + 1;
      this._breathAnchorMilliseconds = this._elapsedMilliseconds;
    }

    setBreathTiming(inhaleSeconds, exhaleSeconds) {
      if (!validBreathTiming(inhaleSeconds, exhaleSeconds)) throw new TypeError('Inhale and exhale must each be at least 0.1 seconds.');
      const completed = this._update();
      if (inhaleSeconds !== this.inhaleSeconds || exhaleSeconds !== this.exhaleSeconds) {
        this._restartBreath();
        this.inhaleSeconds = inhaleSeconds;
        this.exhaleSeconds = exhaleSeconds;
      }
      return this._emit(completed);
    }

    restartBreath() {
      const completed = this._update();
      this._restartBreath();
      return this._emit(completed);
    }

    _data() {
      const elapsed = this._elapsedMilliseconds / 1000;
      const progress = elapsed / this.duration;
      const finished = this._status === 'completed';
      return {
        exercise: this.exercise,
        status: this._status,
        duration: this.duration,
        elapsedSeconds: elapsed,
        remainingSeconds: Math.max(0, this.duration - elapsed),
        progress: progress,
        // Match the source's 0.33 / 0.66 transitions, rather than rounded minutes.
        heartPhaseIndex: progress < 0.33 ? 0 : (progress < 0.66 ? 1 : 2),
        ...this._breathData(),
        bodyStepIndex: Math.floor(elapsed / BODY_STEP_SECONDS) % BODY_STEPS.length,
        stepRemaining: finished ? 0 : BODY_STEP_SECONDS - (elapsed % BODY_STEP_SECONDS)
      };
    }

    _emit(completed) {
      const state = this._data();
      this._onTick(state);
      if (completed) this._onComplete(state);
      return state;
    }

    start() {
      if (this._status === 'running' || this._status === 'paused') return this.snapshot();
      this._elapsedMilliseconds = 0;
      this._breathAnchorMilliseconds = 0;
      this._breathIndexBase = 0;
      this._lastNow = this._now();
      this._status = 'running';
      return this._emit(false);
    }

    tick() { return this._emit(this._update()); }

    snapshot() {
      const completed = this._update();
      const state = this._data();
      if (completed) this._onComplete(state);
      return state;
    }

    pause() {
      const completed = this._update();
      if (this._status === 'running') this._status = 'paused';
      return this._emit(completed);
    }

    resume() {
      if (this._status === 'paused') {
        this._lastNow = this._now();
        this._status = 'running';
      }
      return this._emit(false);
    }

    end() {
      const completed = this._update();
      if (this._status !== 'completed') this._status = 'ended';
      return this._emit(completed);
    }
  }

  class ExerciseAudio {
    constructor(options) {
      const settings = options || {};
      this._factory = settings.audioContextFactory || function () {
        const AudioContext = root.AudioContext || root.webkitAudioContext;
        return AudioContext ? new AudioContext() : null;
      };
      this._setTimeout = settings.setTimeout || root.setTimeout.bind(root);
      this._clearTimeout = settings.clearTimeout || root.clearTimeout.bind(root);
      this._context = null;
      this._verb = null;
      this._verbNodes = [];
      this._strikes = new Set();
      this._pads = new Set();
      this._timers = new Set();
      this._enabled = false;
      this._ready = false;
      this._pendingResume = false;
      this._pendingSound = null;
      this._generation = 0;
      this._onError = typeof settings.onError === 'function' ? settings.onError : function () {};
      this.frequency = 0;
      this.bellVolume = 1;
      this.ambientVolume = Number.isFinite(Number(settings.ambientVolume))
        ? Math.max(0, Math.min(1.5, Number(settings.ambientVolume)))
        : 1;
    }

    _schedule(callback, delay) {
      const id = this._setTimeout(() => { this._timers.delete(id); callback(); }, delay);
      this._timers.add(id);
      return id;
    }

    _dispose(group) {
      group.osc.forEach(function (osc) { try { osc.stop(); } catch (_) {} });
      group.nodes.forEach(function (node) { try { node.disconnect(); } catch (_) {} });
    }

    _reverb() {
      if (this._verb) return this._verb;
      const ac = this._context;
      const length = Math.floor(ac.sampleRate * 4.5);
      const buffer = ac.createBuffer(2, length, ac.sampleRate);
      for (let channel = 0; channel < 2; channel++) {
        const data = buffer.getChannelData(channel);
        let last = 0;
        for (let i = 0; i < length; i++) {
          last += 0.10 * ((Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.5) - last);
          data[i] = last;
        }
      }
      const convolver = ac.createConvolver(); convolver.buffer = buffer;
      const lowpass = ac.createBiquadFilter(); lowpass.type = 'lowpass'; lowpass.frequency.value = 1800; lowpass.Q.value = 0.2;
      const wet = ac.createGain(); wet.gain.value = 0.55;
      const dry = ac.createGain(); dry.gain.value = 0.90;
      const send = ac.createGain(); send.gain.value = 1;
      send.connect(dry); send.connect(convolver); convolver.connect(lowpass); lowpass.connect(wet);
      dry.connect(ac.destination); wet.connect(ac.destination);
      this._verbNodes = [send, convolver, lowpass, wet, dry];
      this._verb = send;
      return send;
    }

    _bowl(fundamental, peak, decay) {
      if (!this._enabled || !this._ready || !this._context || this._context.state !== 'running' || this.bellVolume <= 0) return false;
      const ac = this._context;
      const time = ac.currentTime;
      const volume = this.bellVolume <= 1 ? this.bellVolume : 1 + (this.bellVolume - 1) * 3;
      const filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.Q.value = 0.3;
      filter.frequency.setValueAtTime(2600, time);
      filter.frequency.exponentialRampToValueAtTime(1100, time + decay * 0.5);
      filter.connect(this._reverb());
      const group = { osc: [], nodes: [filter] };
      [[1, 1, 1, -0.3], [1.003, 0.70, 1, 0.3], [2, 0.26, 0.78, 0], [2.76, 0.07, 0.45, 0.18]].forEach(function (partial) {
        const duration = decay * partial[2];
        const osc = ac.createOscillator(); osc.type = 'sine'; osc.frequency.value = fundamental * partial[0];
        const gain = ac.createGain();
        gain.gain.setValueAtTime(0.0001, time);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * volume * partial[1]), time + 0.045);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
        osc.connect(gain);
        let tail = gain;
        if (partial[3] && ac.createStereoPanner) {
          const pan = ac.createStereoPanner(); pan.pan.value = partial[3]; gain.connect(pan); tail = pan; group.nodes.push(pan);
        }
        tail.connect(filter);
        osc.start(time); osc.stop(time + duration + 0.1);
        group.osc.push(osc); group.nodes.push(osc, gain);
      });
      this._strikes.add(group);
      this._schedule(() => { this._dispose(group); this._strikes.delete(group); }, (decay + 0.4) * 1000);
      return true;
    }

    _startPad() {
      if (!this.frequency) return;
      const ac = this._context;
      const time = ac.currentTime;
      const target = this.frequency;
      const delta = target < 5;
      const initial = Math.min(delta ? 4 : 12, target + 2);
      const mix = ac.createGain(); mix.gain.value = 1;
      const tremolo = ac.createGain(); tremolo.gain.value = 0.5;
      const highpass = ac.createBiquadFilter(); highpass.type = 'highpass'; highpass.frequency.value = delta ? 45 : 110; highpass.Q.value = 0.5;
      const lowpass = ac.createBiquadFilter(); lowpass.type = 'lowpass'; lowpass.frequency.value = delta ? 480 : 1000; lowpass.Q.value = 0.4;
      const envelope = ac.createGain(); envelope.gain.setValueAtTime(0.0001, time);
      envelope.gain.exponentialRampToValueAtTime(1.8, time + (delta ? 13 : 4.5));
      const outputGain = ac.createGain();
      outputGain.gain.value = Math.max(0, Math.min(1.5, this.ambientVolume));
      mix.connect(tremolo); tremolo.connect(highpass); highpass.connect(lowpass); lowpass.connect(envelope); envelope.connect(outputGain); outputGain.connect(ac.destination);
      const group = { osc: [], nodes: [mix, tremolo, highpass, lowpass, envelope, outputGain], envelope: envelope, outputGain: outputGain };
      const voice = function (frequency, volume, position) {
        const osc = ac.createOscillator(); osc.type = 'sine'; osc.frequency.value = frequency;
        const gain = ac.createGain(); gain.gain.value = volume;
        osc.connect(gain);
        if (position && ac.createStereoPanner) {
          const pan = ac.createStereoPanner(); pan.pan.value = position; gain.connect(pan); pan.connect(mix); group.nodes.push(pan);
        } else gain.connect(mix);
        osc.start(time); group.osc.push(osc); group.nodes.push(osc, gain);
        return osc;
      };
      const center = delta ? 110 : 220;
      let left; let right;
      if (delta) {
        voice(73.42, 0.052, -0.25); voice(110, 0.070, 0.25);
        left = voice(center - initial / 2, 0.084, -1); right = voice(center + initial / 2, 0.084, 1);
        voice(146.83, 0.054, 0); voice(220, 0.030, -0.20);
        const length = Math.floor(ac.sampleRate * 4);
        const noise = ac.createBuffer(1, length, ac.sampleRate);
        const data = noise.getChannelData(0); let last = 0;
        for (let i = 0; i < length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; data[i] = last * 2; }
        const source = ac.createBufferSource(); source.buffer = noise; source.loop = true;
        const filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 210; filter.Q.value = 0.3;
        const gain = ac.createGain(); gain.gain.value = 0.07;
        source.connect(filter); filter.connect(gain); gain.connect(mix); source.start(time);
        group.osc.push(source); group.nodes.push(source, filter, gain);
      } else {
        voice(146.83, 0.080, -0.4); voice(293.66, 0.042, 0.4);
        left = voice(center - initial / 2, 0.058, -1); right = voice(center + initial / 2, 0.058, 1);
        voice(440, 0.050, -0.25); voice(587.33, 0.034, 0.25);
      }
      left.frequency.setValueAtTime(center - initial / 2, time);
      left.frequency.linearRampToValueAtTime(center - target / 2, time + 60);
      right.frequency.setValueAtTime(center + initial / 2, time);
      right.frequency.linearRampToValueAtTime(center + target / 2, time + 60);
      const pulse = ac.createOscillator(); pulse.type = 'sine';
      pulse.frequency.setValueAtTime(initial, time); pulse.frequency.linearRampToValueAtTime(target, time + 60);
      const pulseGain = ac.createGain(); pulseGain.gain.value = delta ? 0.22 : 0.26;
      pulse.connect(pulseGain); pulseGain.connect(tremolo.gain); pulse.start(time);
      const drift = ac.createOscillator(); drift.type = 'sine'; drift.frequency.value = delta ? 0.045 : 0.07;
      const driftGain = ac.createGain(); driftGain.gain.value = delta ? 0.18 : 0.03;
      drift.connect(driftGain); driftGain.connect(envelope.gain); drift.start(time);
      group.osc.push(pulse, drift); group.nodes.push(pulse, pulseGain, drift, driftGain);
      this._pads.add(group);
    }

    _stopPads(fade) {
      this._pads.forEach(group => {
        if (!fade || !this._context) { this._dispose(group); this._pads.delete(group); return; }
        const time = this._context.currentTime;
        try {
          group.envelope.gain.cancelScheduledValues(time);
          group.envelope.gain.setValueAtTime(Math.max(group.envelope.gain.value, 0.0001), time);
          group.envelope.gain.exponentialRampToValueAtTime(0.0001, time + fade);
        } catch (_) {}
        this._schedule(() => { this._dispose(group); this._pads.delete(group); }, (fade + 0.3) * 1000);
      });
    }

    _stop(fade) {
      this._enabled = false;
      this._ready = false;
      this._pendingResume = false;
      this._pendingSound = null;
      this._generation++;
      this._timers.forEach(id => this._clearTimeout(id)); this._timers.clear();
      this._strikes.forEach(group => this._dispose(group)); this._strikes.clear();
      this._stopPads(fade);
      // Disconnect the reverb as well, so no residual bell continues after stop.
      this._verbNodes.forEach(function (node) { try { node.disconnect(); } catch (_) {} });
      this._verbNodes = []; this._verb = null;
    }

    _fail(error) {
      this._stop(0);
      try { this._onError(error); } catch (_) {}
      return false;
    }

    _activate() {
      this._pendingResume = false;
      this._ready = true;
      if (!this._pads.size) this._startPad();
      const sound = this._pendingSound;
      this._pendingSound = null;
      if (sound) sound();
    }

    _resumeAudio() {
      if (this._pendingResume) return true;
      const context = this._context, generation = this._generation;
      try {
        if (context.state === 'running') { this._activate(); return true; }
        // Resume inside the click handler, but build the sound only after the
        // context runs. Wall-clock cleanup must not expire a suspended bell.
        this._ready = false;
        this._pendingResume = true;
        const pending = context.resume();
        Promise.resolve(pending).then(() => {
          if (!this._enabled || generation !== this._generation || context !== this._context) return;
          if (context.state !== 'running') throw new Error('Audio is still suspended.');
          this._activate();
        }).catch(error => {
          if (this._enabled && generation === this._generation && context === this._context) this._fail(error);
        });
        return true;
      } catch (error) { return this._fail(error); }
    }

    _whenReady(sound) {
      if (!this._enabled || !this._context) return false;
      if (this._ready && this._context.state === 'running') {
        try { return sound(); } catch (error) { return this._fail(error); }
      }
      // Keep only the latest cue: resuming must never play a backlog of bells.
      this._pendingSound = sound;
      return this._resumeAudio();
    }

    start(options) {
      const settings = options || {};
      this._stop(0);
      this.frequency = FREQUENCIES.includes(Number(settings.frequency)) ? Number(settings.frequency) : 0;
      this.bellVolume = Number.isFinite(Number(settings.bellVolume)) ? Math.max(0, Math.min(1.5, Number(settings.bellVolume))) : 1;
      this.ambientVolume = Number.isFinite(Number(settings.ambientVolume)) ? Math.max(0, Math.min(1.5, Number(settings.ambientVolume))) : 1;
      try {
        if (!this._context || this._context.state === 'closed') this._context = this._factory();
        if (!this._context) return false;
        this._enabled = true;
        return this._resumeAudio();
      } catch (error) { return this._fail(error); }
    }

    setAmbientVolume(value) {
      const level = Number.isFinite(Number(value)) ? Math.max(0, Math.min(1.5, Number(value))) : 1;
      this.ambientVolume = level;
      if (!this._context) return;
      const time = this._context.currentTime;
      this._pads.forEach(group => {
        if (!group.outputGain) return;
        try {
          group.outputGain.gain.cancelScheduledValues(time);
          group.outputGain.gain.setValueAtTime(Math.max(0.0001, group.outputGain.gain.value || 0.0001), time);
          group.outputGain.gain.linearRampToValueAtTime(level, time + 0.12);
        } catch (_) {
          group.outputGain.gain.value = level;
        }
      });
    }

    cue(inhale, breathingCue = true) {
      if (this.bellVolume <= 0) return false;
      // The lower-pitched exhale needs extra gain to be clearly audible on small speakers.
      const peak = !inhale && breathingCue ? 0.16 : 0.08;
      return this._whenReady(() => this._bowl(inhale ? 392 : 293.66, peak, 3.3));
    }

    transition() {
      if (this.bellVolume <= 0) return false;
      return this._whenReady(() => {
        if (!this._bowl(392, 0.075, 3.6)) return false;
        this._schedule(() => this._bowl(587.33, 0.065, 4.2), 220);
        return true;
      });
    }

    preview() {
      if (this.bellVolume <= 0) return false;
      return this._whenReady(() => {
        // Match Project Meaning's test: inhale, then exhale 650 ms later.
        if (!this._bowl(392, 0.08, 3.3)) return false;
        this._schedule(() => this.cue(false), 650);
        return true;
      });
    }

    complete() {
      return this._whenReady(() => {
        this._stopPads(3);
        this._bowl(392, 0.13, 8.5);
        this._schedule(() => this._bowl(293.66, 0.11, 9.5), 3000);
        return true;
      });
    }

    stop() { this._stop(3); }

    destroy() {
      this._stop(0);
      const context = this._context; this._context = null;
      if (context && typeof context.close === 'function') {
        try { const pending = context.close(); if (pending && pending.catch) pending.catch(function () {}); } catch (_) {}
      }
    }
  }

  return Object.freeze({ HEART_DURATIONS, BODY_DURATIONS, STREAM_DURATIONS, FREQUENCIES, BREATH_SECONDS, BODY_STEP_SECONDS, HEART_PRACTICE, BODY_STEPS, validBreathTiming, ExerciseClock, ExerciseAudio });
});
;

/* Source: self-of-loci/core.js */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SelfLociCore = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STORAGE_KEY = 'self-of-loci-v1';
  const SHAPE_IDS = Object.freeze(['circle', 'half-circle', 'triangle', 'square', 'pentagon', 'hexagon', 'heptagon', 'octagon', 'prism', 'cube', 'dodecahedron', 'icosahedron', 'geodesic', 'sphere']);
  const KINDS = Object.freeze(['familiar', 'extend', 'imagined']);
  const MODES = Object.freeze(['build', 'recall', 'observe', 'reflect']);
  const FREQUENCIES = Object.freeze([0, 1, 2, 3, 8, 10, 12]);
  const LIMITS = Object.freeze({ palaces: 30, stops: 12, name: 120, note: 4000, storedCharacters: 8000000 });
  const MAX_BREATH_SECONDS = Number.MAX_SAFE_INTEGER / 2000;
  const DEFAULT_SETTINGS = Object.freeze({
    shape: 'square', mode: 'build', minutes: 15, rhythm: 'paced',
    inhale: 5, exhale: 5, bell: true, ambient: true,
    frequency: 10, volume: 1, cycleFocus: true
  });
  let serial = 0;
  const seed = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);

  function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  // Only own data properties are accepted: imported keys cannot supply a
  // prototype, and getters are never invoked while normalizing a model.
  function own(value, key) {
    if (!isRecord(value)) return undefined;
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    return descriptor && Object.prototype.hasOwnProperty.call(descriptor, 'value') ? descriptor.value : undefined;
  }

  function text(value, limit, fallback) {
    if (typeof value !== 'string') return fallback === undefined ? '' : fallback;
    // Plain text, not HTML. Callers render through textContent or input.value;
    // preserving literal <, > and & avoids corrupting the user's writing.
    return value.slice(0, limit).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '');
  }

  function label(value, fallback) {
    return text(value, LIMITS.name).trim() || fallback;
  }

  function number(value, fallback, minimum, maximum, integer) {
    const candidate = typeof value === 'number' ? value :
      typeof value === 'string' && value.trim() ? Number(value) : NaN;
    if (!Number.isFinite(candidate)) return fallback;
    const bounded = Math.min(maximum, Math.max(minimum, candidate));
    return integer ? Math.floor(bounded) : bounded;
  }

  function choice(value, options, fallback) {
    return options.includes(value) ? value : fallback;
  }

  function id(prefix) {
    serial += 1;
    return prefix + '-' + seed + '-' + serial.toString(36);
  }

  function uniqueId(value, prefix, used) {
    let candidate = typeof value === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(value) ? value : id(prefix);
    while (used.has(candidate)) candidate = id(prefix);
    used.add(candidate);
    return candidate;
  }

  function createStop(name) {
    return { id: id('stop'), name: label(name, 'New stop'), cue: '', event: '', meaning: '', action: '' };
  }

  function createPalace(kind, name) {
    return {
      id: id('palace'),
      name: label(name, 'My first place'),
      kind: choice(kind, KINDS, 'familiar'),
      stops: ['Entrance', 'Table', 'Window'].map(createStop)
    };
  }

  function createState() {
    const palace = createPalace();
    return {
      version: 2, palaces: [palace], activePalaceId: palace.id,
      settings: { ...DEFAULT_SETTINGS }, sessions: 0, lastPractised: null
    };
  }

  function normalizeSettings(input, legacy) {
    const boolean = key => typeof own(input, key) === 'boolean' ? own(input, key) : DEFAULT_SETTINGS[key];
    return {
      shape: choice(own(input, 'shape'), SHAPE_IDS, DEFAULT_SETTINGS.shape),
      mode: choice(own(input, 'mode'), MODES, DEFAULT_SETTINGS.mode),
      minutes: legacy ? 15 : number(own(input, 'minutes'), 15, 1, 180, true),
      rhythm: choice(own(input, 'rhythm'), ['paced', 'natural'], DEFAULT_SETTINGS.rhythm),
      inhale: number(own(input, 'inhale'), 5, 0.1, MAX_BREATH_SECONDS),
      exhale: number(own(input, 'exhale'), 5, 0.1, MAX_BREATH_SECONDS),
      bell: legacy ? true : boolean('bell'),
      ambient: legacy ? true : boolean('ambient'),
      frequency: legacy ? 10 : choice(number(own(input, 'frequency'), 10, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER), FREQUENCIES, 10),
      volume: legacy ? 1 : number(own(input, 'volume'), 1, 0, 1.5),
      cycleFocus: legacy ? true : boolean('cycleFocus')
    };
  }

  function normalizeStop(input, used, index) {
    return {
      id: uniqueId(own(input, 'id'), 'stop', used),
      name: label(own(input, 'name'), 'Stop ' + (index + 1)),
      cue: text(own(input, 'cue'), LIMITS.note),
      event: text(own(input, 'event'), LIMITS.note),
      meaning: text(own(input, 'meaning'), LIMITS.note),
      action: text(own(input, 'action'), LIMITS.note)
    };
  }

  function normalizePalace(input, used) {
    const palaceId = uniqueId(own(input, 'id'), 'palace', used);
    const entries = own(input, 'stops');
    const validStops = Array.isArray(entries) ? entries.filter(isRecord).slice(0, LIMITS.stops) : [];
    const stops = (validStops.length ? validStops : ['Entrance', 'Table', 'Window'].map(name => ({ name })))
      .map((stop, index) => normalizeStop(stop, used, index));
    return {
      id: palaceId,
      name: label(own(input, 'name'), 'My first place'),
      kind: choice(own(input, 'kind'), KINDS, 'familiar'),
      stops
    };
  }

  function normalizeState(input) {
    const entries = own(input, 'palaces');
    const validPalaces = Array.isArray(entries) ? entries.filter(isRecord).slice(0, LIMITS.palaces) : [];
    const used = new Set();
    const palaces = (validPalaces.length ? validPalaces : [{}]).map(palace => normalizePalace(palace, used));
    const requestedActive = own(input, 'activePalaceId');
    const savedDate = own(input, 'lastPractised');
    const timestamp = typeof savedDate === 'string' && savedDate.length <= 64 ? Date.parse(savedDate) : NaN;
    return {
      version: 2,
      palaces,
      activePalaceId: palaces.some(palace => palace.id === requestedActive) ? requestedActive : palaces[0].id,
      settings: normalizeSettings(own(input, 'settings'), own(input, 'version') === 1),
      sessions: number(own(input, 'sessions'), 0, 0, Number.MAX_SAFE_INTEGER, true),
      lastPractised: Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null
    };
  }

  // Restoring a backup replaces user work, so validate the entire saved
  // content before normalization. Recovery defaults suitable for localStorage
  // must never turn a malformed imported stop into an apparently valid blank.
  // The size limit applies to decoded JS characters, as it does when saving;
  // UTF-8 file bytes may legitimately exceed that number for Unicode notes.
  function parseBackup(source) {
    if (typeof source !== 'string') throw new Error('Choose a JSON backup file.');
    if (source.length > LIMITS.storedCharacters) throw new Error('This backup exceeds the supported text size.');
    let input;
    try { input = JSON.parse(source); }
    catch (error) { throw new Error('This file is not valid JSON.'); }
    if (!isRecord(input) || ![1, 2].includes(own(input, 'version'))) throw new Error('This backup has an unsupported or missing version.');
    const palaces = own(input, 'palaces');
    if (!Array.isArray(palaces) || palaces.length < 1 || palaces.length > LIMITS.palaces) {
      throw new Error('A backup must contain between 1 and ' + LIMITS.palaces + ' palaces.');
    }
    function checkText(value, limit, field, isName) {
      if (typeof value !== 'string') throw new Error(field + ' must be text.');
      if (value.length > limit) throw new Error(field + ' exceeds ' + limit + ' characters.');
      if (isName && !text(value, limit).trim()) throw new Error(field + ' must not be blank.');
    }
    palaces.forEach((palace, palaceIndex) => {
      const where = 'Palace ' + (palaceIndex + 1);
      if (!isRecord(palace)) throw new Error(where + ' is not a valid palace.');
      checkText(own(palace, 'name'), LIMITS.name, where + ' name', true);
      const stops = own(palace, 'stops');
      if (!Array.isArray(stops) || stops.length < 1 || stops.length > LIMITS.stops) {
        throw new Error(where + ' must contain between 1 and ' + LIMITS.stops + ' stops.');
      }
      stops.forEach((stop, stopIndex) => {
        const stopWhere = where + ', stop ' + (stopIndex + 1);
        if (!isRecord(stop)) throw new Error(stopWhere + ' is not a valid stop.');
        checkText(own(stop, 'name'), LIMITS.name, stopWhere + ' name', true);
        ['cue', 'event', 'meaning', 'action'].forEach(field => {
          checkText(own(stop, field), LIMITS.note, stopWhere + ' ' + field, false);
        });
      });
    });
    return normalizeState(input);
  }

  // Reads never write or erase storage. A blocked/malformed store gives the UI
  // a usable session plus an error, so it can show the actual persistence state.
  function readState(storage) {
    try {
      if (!storage || typeof storage.getItem !== 'function') throw new Error('Storage is unavailable.');
      const raw = storage.getItem(STORAGE_KEY);
      if (raw === null || raw === undefined) {
        const state = createState();
        // Use the original metronome's rhythm for a first visit only. An older
        // or newer Self of Loci save always retains its own custom timing.
        try {
          const original = JSON.parse(storage.getItem('form-breath-timing-v1') || 'null');
          const inhale = own(original, 'inhaleSeconds'), exhale = own(original, 'exhaleSeconds');
          if ([inhale, exhale].every(value => Number.isFinite(value) && value >= 0.1 && value <= MAX_BREATH_SECONDS)) {
            state.settings.inhale = inhale;
            state.settings.exhale = exhale;
          }
        } catch (_) { /* A missing or invalid original preference is optional. */ }
        return { state };
      }
      if (typeof raw !== 'string' || raw.length > LIMITS.storedCharacters) throw new Error('Saved data is invalid.');
      const parsed = JSON.parse(raw);
      if (!isRecord(parsed)) throw new Error('Saved data is invalid.');
      const result = { state: normalizeState(parsed) };
      if (own(parsed, 'version') === 1) result.migrated = true;
      return result;
    } catch (error) {
      return { state: createState(), error: 'Saved palaces could not be read on this device.' };
    }
  }

  // Returns {ok:true} or {ok:false,error:string}; never mutates the supplied
  // state and never throws for unavailable or full browser storage.
  function writeState(storage, state) {
    try {
      if (!storage || typeof storage.setItem !== 'function') throw new Error('Storage is unavailable.');
      const serialized = JSON.stringify(normalizeState(state));
      if (serialized.length > LIMITS.storedCharacters) throw new Error('Saved data is too large.');
      storage.setItem(STORAGE_KEY, serialized);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: 'Your changes could not be saved on this device. Keep this page open or export a copy.' };
    }
  }

  // The nth form includes dimensions 0..n. This selects attention only: no
  // timer or focus change creates notes, changes a palace stop, or saves data.
  function focusIndex(shapeIndex, base, cycleIndex) {
    const count = number(shapeIndex, 0, 0, SHAPE_IDS.length - 1, true) + 1;
    const start = number(base, 0, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, true);
    const cycle = number(cycleIndex, 0, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, true);
    return (((start % count) + (cycle % count)) % count + count) % count;
  }

  function formatTime(seconds) {
    const total = number(seconds, 0, 0, Number.MAX_SAFE_INTEGER, true);
    return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
  }

  return Object.freeze({
    STORAGE_KEY, SHAPE_IDS, KINDS, MODES, FREQUENCIES, LIMITS, MAX_BREATH_SECONDS, DEFAULT_SETTINGS,
    createState, createPalace, createStop, normalizeState, parseBackup,
    readState, writeState, focusIndex, formatTime
  });
});
;

/* Source: self-of-loci/learning.js */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SelfLociLearning = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STORAGE_KEY = 'self-of-loci-learning-v1';
  const PRESENTATIONS = Object.freeze(['studio', 'focused', 'minimal']);
  const FOCUS_MODES = Object.freeze(['paired', 'cycle', 'manual']);
  const CUE_PACES = Object.freeze([1, 2, 3]);
  const VOICE_MODES = Object.freeze(['off', 'stages', 'all']);
  const ENTRY_KINDS = Object.freeze(['event', 'procedure', 'rehearsal']);
  const CERTAINTIES = Object.freeze(['', 'clear', 'partial', 'uncertain']);
  const ACTION_STATUSES = Object.freeze(['planned', 'helped', 'adjusted', 'skipped']);
  const REVIEW_OUTCOMES = Object.freeze(['', 'recalled', 'partial', 'revealed']);

  // Gentle spacing schedule in days. Framed as a starting structure for
  // autobiographical recall rather than a rigid clinical prescription.
  const INTERVAL_STEPS = Object.freeze([1, 3, 7, 14, 30, 60]);
  const MS_PER_DAY = 86400000;

  const MASTERY_STAGES = Object.freeze(['A', 'B', 'C', 'D', 'E']);
  const IDENTITY_AREAS = Object.freeze(['', 'agency', 'connection', 'self-respect', 'repair', 'curiosity', 'enjoyment', 'cbt', 'drill']);
  const STAGE_TAGS = Object.freeze(['', 'A', 'B', 'C', 'D', 'E', 'cbt']);

  const LIMITS = Object.freeze({
    purpose: 240,
    doorSymbol: 40,
    dateLabel: 80,
    feelingThen: 400,
    uncertainty: 600,
    history: 40,
    actionLog: 40,
    outcomeNote: 1000,
    storedCharacters: 4000000
  });

  const DEFAULT_PREFERENCES = Object.freeze({
    presentation: 'studio',
    focusMode: 'paired',
    masteryStage: 'A',
    cuePace: 1,
    ambientVolume: 0.75,
    stageChime: true,
    voice: 'off',
    voiceRate: 0.9
  });

  // Authored correspondence between each course stage and the Signal quality
  // (0..13) that best supports its mental task. Each entry lists an ordered
  // preference chain so simpler shapes (e.g. Circle or Square) gracefully
  // receive the closest available cumulative dimension.
  const STAGE_FOCUS_MAP = Object.freeze({
    // Build and encode: arrive, place, route, moment, encode, recall, carry
    arrive: Object.freeze({
      targets: Object.freeze([0]),
      note: 'Paired with Awareness: orient to the present before imagining a place.'
    }),
    place: Object.freeze({
      targets: Object.freeze([1, 0]),
      note: 'Paired with Attention: settle on one clear entrance and recognisable feature.'
    }),
    route: Object.freeze({
      targets: Object.freeze([2, 1, 0]),
      note: 'Paired with Location and boundary: give each stop a distinct place in order.'
    }),
    moment: Object.freeze({
      targets: Object.freeze([8, 4, 3, 0]),
      note: 'Paired with Felt tone / Quality: allow whatever feeling accompanies the event.'
    }),
    encode: Object.freeze({
      targets: Object.freeze([11, 10, 3, 2, 0]),
      note: 'Paired with Meaning / Quality: connect the symbol, event and present meaning.'
    }),
    recall: Object.freeze({
      targets: Object.freeze([12, 1, 0]),
      note: 'Paired with Confidence and uncertainty: test what returns before checking notes.'
    }),
    carry: Object.freeze({
      targets: Object.freeze([13, 9, 7, 3, 0]),
      note: 'Paired with Responsiveness: choose one realistic step to try outside this session.'
    }),

    // Recall and use: arrive, tour, context, use
    tour: Object.freeze({
      targets: Object.freeze([2, 1, 0]),
      note: 'Paired with Location and boundary: walk each stop in order before revealing notes.'
    }),
    context: Object.freeze({
      targets: Object.freeze([11, 12, 3, 0]),
      note: 'Paired with Meaning: notice how the memory fits alongside what is happening now.'
    }),
    use: Object.freeze({
      targets: Object.freeze([13, 9, 3, 0]),
      note: 'Paired with Responsiveness: select a practical next response and observe its result.'
    }),

    // Observe and allow: arrive, notice, allow, respond
    notice: Object.freeze({
      targets: Object.freeze([4, 3, 1, 0]),
      note: 'Paired with Intensity / Quality: notice sensations and feelings directly as they are.'
    }),
    allow: Object.freeze({
      targets: Object.freeze([6, 5, 3, 0]),
      note: 'Paired with Movement / Time: watch experience shift without forcing or clinging.'
    }),
    respond: Object.freeze({
      targets: Object.freeze([13, 9, 7, 0]),
      note: 'Paired with Responsiveness: choose a measured response without self-criticism.'
    }),

    // Examine a thought: situation, feelings, thought, support, limits, balanced, action
    situation: Object.freeze({
      targets: Object.freeze([2, 1, 0]),
      note: 'Paired with Location and boundary: separate observable facts from interpretation.'
    }),
    feelings: Object.freeze({
      targets: Object.freeze([8, 4, 3, 0]),
      note: 'Paired with Felt tone: name the emotion and where it appears in the body.'
    }),
    thought: Object.freeze({
      targets: Object.freeze([11, 3, 1, 0]),
      note: 'Paired with Meaning: state the conclusion your mind drew in plain words.'
    }),
    support: Object.freeze({
      targets: Object.freeze([12, 10, 1, 0]),
      note: 'Paired with Confidence and uncertainty: examine what evidence supports the thought.'
    }),
    limits: Object.freeze({
      targets: Object.freeze([12, 7, 1, 0]),
      note: 'Paired with Confidence and uncertainty: check what contradicts it or remains unknown.'
    }),
    balanced: Object.freeze({
      targets: Object.freeze([10, 11, 3, 0]),
      note: 'Paired with Coherence: form a proportionate interpretation that fits the evidence.'
    }),
    action: Object.freeze({
      targets: Object.freeze([13, 9, 7, 0]),
      note: 'Paired with Responsiveness: decide on one small test or realistic step forward.'
    })
  });

  function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function own(value, key) {
    if (!isRecord(value)) return undefined;
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    return descriptor && Object.prototype.hasOwnProperty.call(descriptor, 'value') ? descriptor.value : undefined;
  }

  function cleanText(value, limit) {
    if (typeof value !== 'string') return '';
    return value.slice(0, limit).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '');
  }

  function validIso(value) {
    if (typeof value !== 'string' || value.length > 64) return null;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
  }

  function boundedNumber(value, fallback, min, max, integer) {
    const candidate = typeof value === 'number' ? value :
      typeof value === 'string' && value.trim() ? Number(value) : NaN;
    if (!Number.isFinite(candidate)) return fallback;
    const clamped = Math.min(max, Math.max(min, candidate));
    return integer ? Math.floor(clamped) : clamped;
  }

  function choice(value, list, fallback) {
    return list.includes(value) ? value : fallback;
  }

  function createStopMeta() {
    return {
      kind: 'event',
      identityArea: '',
      feelingThen: '',
      eventDate: '',
      certainty: '',
      uncertaintyNote: '',
      meaningHistory: [],
      actionLog: [],
      review: {
        attempts: 0,
        recalled: 0,
        partial: 0,
        revealed: 0,
        streak: 0,
        intervalDays: 0,
        lastOutcome: '',
        lastReviewedAt: null,
        nextDueAt: null
      }
    };
  }

  function createPalaceMeta() {
    return {
      purpose: '',
      doorSymbol: '',
      stageTag: '',
      routeChecks: 0,
      lastRouteCheckAt: null
    };
  }

  function normalizeReview(input) {
    if (!isRecord(input)) return createStopMeta().review;
    return {
      attempts: boundedNumber(own(input, 'attempts'), 0, 0, 100000, true),
      recalled: boundedNumber(own(input, 'recalled'), 0, 0, 100000, true),
      partial: boundedNumber(own(input, 'partial'), 0, 0, 100000, true),
      revealed: boundedNumber(own(input, 'revealed'), 0, 0, 100000, true),
      streak: boundedNumber(own(input, 'streak'), 0, 0, 1000, true),
      intervalDays: boundedNumber(own(input, 'intervalDays'), 0, 0, 365, true),
      lastOutcome: choice(own(input, 'lastOutcome'), REVIEW_OUTCOMES, ''),
      lastReviewedAt: validIso(own(input, 'lastReviewedAt')),
      nextDueAt: validIso(own(input, 'nextDueAt'))
    };
  }

  function normalizeMeaningHistory(input) {
    if (!Array.isArray(input)) return [];
    const list = [];
    for (const item of input) {
      if (list.length >= LIMITS.history) break;
      if (!isRecord(item)) continue;
      const text = cleanText(own(item, 'text'), 4000).trim();
      if (!text) continue;
      list.push({
        text,
        recordedAt: validIso(own(item, 'recordedAt')) || new Date(0).toISOString()
      });
    }
    return list;
  }

  function normalizeActionLog(input) {
    if (!Array.isArray(input)) return [];
    const list = [];
    for (const item of input) {
      if (list.length >= LIMITS.actionLog) break;
      if (!isRecord(item)) continue;
      const action = cleanText(own(item, 'action'), 4000).trim();
      const outcome = cleanText(own(item, 'outcome'), LIMITS.outcomeNote).trim();
      if (!action && !outcome) continue;
      list.push({
        action,
        outcome,
        status: choice(own(item, 'status'), ACTION_STATUSES, 'planned'),
        triedAt: validIso(own(item, 'triedAt')) || new Date(0).toISOString()
      });
    }
    return list;
  }

  function normalizeStopMeta(input) {
    if (!isRecord(input)) return createStopMeta();
    return {
      kind: choice(own(input, 'kind'), ENTRY_KINDS, 'event'),
      identityArea: choice(own(input, 'identityArea'), IDENTITY_AREAS, ''),
      feelingThen: cleanText(own(input, 'feelingThen'), LIMITS.feelingThen).trim(),
      eventDate: cleanText(own(input, 'eventDate'), LIMITS.dateLabel).trim(),
      certainty: choice(own(input, 'certainty'), CERTAINTIES, ''),
      uncertaintyNote: cleanText(own(input, 'uncertaintyNote'), LIMITS.uncertainty).trim(),
      meaningHistory: normalizeMeaningHistory(own(input, 'meaningHistory')),
      actionLog: normalizeActionLog(own(input, 'actionLog')),
      review: normalizeReview(own(input, 'review'))
    };
  }

  function normalizePalaceMeta(input) {
    if (!isRecord(input)) return createPalaceMeta();
    return {
      purpose: cleanText(own(input, 'purpose'), LIMITS.purpose).trim(),
      doorSymbol: cleanText(own(input, 'doorSymbol'), LIMITS.doorSymbol).trim(),
      stageTag: choice(own(input, 'stageTag'), STAGE_TAGS, ''),
      routeChecks: boundedNumber(own(input, 'routeChecks'), 0, 0, 10000, true),
      lastRouteCheckAt: validIso(own(input, 'lastRouteCheckAt'))
    };
  }

  function normalizePreferences(input) {
    const raw = isRecord(input) ? input : {};
    const voiceVal = own(raw, 'voice');
    const paceVal = boundedNumber(own(raw, 'cuePace'), DEFAULT_PREFERENCES.cuePace, 1, 3, true);
    return {
      presentation: choice(own(raw, 'presentation'), PRESENTATIONS, DEFAULT_PREFERENCES.presentation),
      focusMode: choice(own(raw, 'focusMode'), FOCUS_MODES, DEFAULT_PREFERENCES.focusMode),
      masteryStage: choice(own(raw, 'masteryStage'), MASTERY_STAGES, DEFAULT_PREFERENCES.masteryStage),
      cuePace: choice(paceVal, CUE_PACES, DEFAULT_PREFERENCES.cuePace),
      ambientVolume: boundedNumber(own(raw, 'ambientVolume'), DEFAULT_PREFERENCES.ambientVolume, 0, 1.5, false),
      stageChime: typeof own(raw, 'stageChime') === 'boolean' ? own(raw, 'stageChime') : DEFAULT_PREFERENCES.stageChime,
      voice: choice(voiceVal, VOICE_MODES, DEFAULT_PREFERENCES.voice),
      voiceRate: boundedNumber(own(raw, 'voiceRate'), DEFAULT_PREFERENCES.voiceRate, 0.75, 1.15, false)
    };
  }

  function createPracticeState() {
    return {
      version: 1,
      preferences: { ...DEFAULT_PREFERENCES },
      palaces: {},
      stops: {}
    };
  }

  function normalizePracticeState(input, coreState) {
    const base = createPracticeState();
    if (!isRecord(input)) return base;
    base.preferences = normalizePreferences(own(input, 'preferences'));
    const validPalaceIds = coreState && Array.isArray(coreState.palaces)
      ? new Set(coreState.palaces.map(p => p && p.id).filter(Boolean))
      : null;
    const validStopIds = coreState && Array.isArray(coreState.palaces)
      ? new Set(coreState.palaces.flatMap(p => (p && Array.isArray(p.stops) ? p.stops.map(s => s && s.id) : [])).filter(Boolean))
      : null;

    const rawPalaces = own(input, 'palaces');
    if (isRecord(rawPalaces)) {
      for (const key of Object.keys(rawPalaces)) {
        if (validPalaceIds && !validPalaceIds.has(key)) continue;
        if (!/^[A-Za-z0-9_-]{1,80}$/.test(key)) continue;
        base.palaces[key] = normalizePalaceMeta(own(rawPalaces, key));
      }
    }
    const rawStops = own(input, 'stops');
    if (isRecord(rawStops)) {
      for (const key of Object.keys(rawStops)) {
        if (validStopIds && !validStopIds.has(key)) continue;
        if (!/^[A-Za-z0-9_-]{1,80}$/.test(key)) continue;
        base.stops[key] = normalizeStopMeta(own(rawStops, key));
      }
    }
    return base;
  }

  function readPractice(storage, coreState) {
    try {
      if (!storage || typeof storage.getItem !== 'function') return createPracticeState();
      const raw = storage.getItem(STORAGE_KEY);
      if (typeof raw !== 'string' || !raw || raw.length > LIMITS.storedCharacters) return createPracticeState();
      const parsed = JSON.parse(raw);
      return normalizePracticeState(parsed, coreState);
    } catch (_) {
      return createPracticeState();
    }
  }

  function writePractice(storage, practice, coreState) {
    try {
      if (!storage || typeof storage.setItem !== 'function') return { ok: false };
      const normalized = normalizePracticeState(practice, coreState);
      const serialized = JSON.stringify(normalized);
      if (serialized.length > LIMITS.storedCharacters) return { ok: false };
      storage.setItem(STORAGE_KEY, serialized);
      return { ok: true };
    } catch (_) {
      return { ok: false };
    }
  }

  function ensureStopMeta(practice, stopId) {
    if (!practice.stops[stopId]) practice.stops[stopId] = createStopMeta();
    return practice.stops[stopId];
  }

  function ensurePalaceMeta(practice, palaceId) {
    if (!practice.palaces[palaceId]) practice.palaces[palaceId] = createPalaceMeta();
    return practice.palaces[palaceId];
  }

  function hasStopContent(stop) {
    if (!stop) return false;
    return ['cue', 'event', 'meaning', 'action'].some(k => typeof stop[k] === 'string' && stop[k].trim().length > 0);
  }

  // Record a delayed-recall self-assessment and compute the next gentle spacing interval.
  function recordRecallOutcome(meta, outcome, nowInput) {
    const validOutcome = choice(outcome, ['recalled', 'partial', 'revealed'], 'revealed');
    const nowMs = nowInput ? Date.parse(nowInput) : Date.now();
    const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
    const nowIso = new Date(safeNow).toISOString();
    const current = normalizeReview(meta && meta.review);

    const next = {
      ...current,
      attempts: current.attempts + 1,
      lastOutcome: validOutcome,
      lastReviewedAt: nowIso
    };

    if (validOutcome === 'recalled') {
      next.recalled += 1;
      next.streak += 1;
      const stepIndex = Math.min(INTERVAL_STEPS.length - 1, Math.max(0, next.streak - 1));
      next.intervalDays = INTERVAL_STEPS[stepIndex];
    } else if (validOutcome === 'partial') {
      next.partial += 1;
      next.streak = Math.max(0, next.streak - 1);
      next.intervalDays = current.intervalDays >= 3 ? 2 : 1;
    } else {
      next.revealed += 1;
      next.streak = 0;
      next.intervalDays = 1;
    }

    next.nextDueAt = new Date(safeNow + next.intervalDays * MS_PER_DAY).toISOString();
    return {
      ...normalizeStopMeta(meta),
      review: next
    };
  }

  function describeDueState(review, nowInput) {
    const r = normalizeReview(review);
    const nowMs = nowInput ? Date.parse(nowInput) : Date.now();
    const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();

    if (!r.attempts || !r.nextDueAt) {
      return { isDue: true, daysDelta: 0, label: 'Ready for first recall', urgency: 1 };
    }
    const dueMs = Date.parse(r.nextDueAt);
    const diffDays = Math.floor((dueMs - safeNow) / MS_PER_DAY);
    if (dueMs <= safeNow) {
      const overdue = Math.max(0, Math.floor((safeNow - dueMs) / MS_PER_DAY));
      return {
        isDue: true,
        daysDelta: -overdue,
        label: overdue === 0 ? 'Due today' : 'Due (' + overdue + (overdue === 1 ? ' day' : ' days') + ' ago)',
        urgency: 2 + overdue
      };
    }
    const daysUntil = Math.max(1, Math.ceil((dueMs - safeNow) / MS_PER_DAY));
    return {
      isDue: false,
      daysDelta: daysUntil,
      label: 'Next recall in ' + daysUntil + (daysUntil === 1 ? ' day' : ' days'),
      urgency: -daysUntil
    };
  }

  function getDueStops(palaces, practice, nowInput) {
    if (!Array.isArray(palaces)) return [];
    const stopsMap = (practice && practice.stops) || {};
    const items = [];
    palaces.forEach((palace, palaceIndex) => {
      if (!palace || !Array.isArray(palace.stops)) return;
      palace.stops.forEach((stop, stopIndex) => {
        if (!hasStopContent(stop)) return;
        const meta = normalizeStopMeta(stopsMap[stop.id]);
        const due = describeDueState(meta.review, nowInput);
        if (due.isDue) {
          items.push({
            palaceId: palace.id,
            palaceName: palace.name,
            palaceIndex,
            stopId: stop.id,
            stopName: stop.name,
            stopIndex,
            due,
            review: meta.review
          });
        }
      });
    });
    return items.sort((a, b) => b.due.urgency - a.due.urgency || a.palaceIndex - b.palaceIndex || a.stopIndex - b.stopIndex);
  }

  function getPalaceStats(palace, practice, nowInput) {
    const stops = (palace && Array.isArray(palace.stops)) ? palace.stops : [];
    const stopsMap = (practice && practice.stops) || {};
    const pMeta = normalizePalaceMeta(practice && practice.palaces && palace ? practice.palaces[palace.id] : null);
    let encoded = 0;
    let dueCount = 0;
    let recalledCount = 0;
    let actionCount = 0;
    let outcomesLogged = 0;
    for (const stop of stops) {
      if (!hasStopContent(stop)) continue;
      encoded += 1;
      const meta = normalizeStopMeta(stopsMap[stop.id]);
      if (describeDueState(meta.review, nowInput).isDue) dueCount += 1;
      if (meta.review.recalled > 0) recalledCount += 1;
      if (typeof stop.action === 'string' && stop.action.trim()) actionCount += 1;
      outcomesLogged += meta.actionLog.length;
    }
    return {
      totalStops: stops.length,
      encoded,
      dueCount,
      recalledCount,
      actionCount,
      outcomesLogged,
      routeChecks: pMeta.routeChecks,
      purpose: pMeta.purpose,
      readyToExtend: pMeta.routeChecks >= 1 && encoded >= 1
    };
  }

  // Append a dated meaning revision without overwriting or erasing the event.
  function addMeaningRevision(meta, text, nowInput) {
    const cleaned = cleanText(text, 4000).trim();
    const base = normalizeStopMeta(meta);
    if (!cleaned) return base;
    if (base.meaningHistory.length && base.meaningHistory[0].text === cleaned) return base;
    const nowIso = validIso(nowInput) || new Date().toISOString();
    return {
      ...base,
      meaningHistory: [{ text: cleaned, recordedAt: nowIso }, ...base.meaningHistory].slice(0, LIMITS.history)
    };
  }

  // Record what happened when the user tried (or adjusted) their planned action.
  function addActionOutcome(meta, entry, nowInput) {
    const base = normalizeStopMeta(meta);
    if (!isRecord(entry)) return base;
    const action = cleanText(own(entry, 'action'), 4000).trim();
    const outcome = cleanText(own(entry, 'outcome'), LIMITS.outcomeNote).trim();
    const status = choice(own(entry, 'status'), ACTION_STATUSES, 'helped');
    if (!action && !outcome) return base;
    const triedAt = validIso(nowInput) || new Date().toISOString();
    return {
      ...base,
      actionLog: [{ action, outcome, status, triedAt }, ...base.actionLog].slice(0, LIMITS.actionLog)
    };
  }

  // Resolve the semantically paired quality index for a stage within the
  // cumulative dimensions (0..shapeIndex) of the selected shape.
  function resolvePairedFocus(stepId, shapeIndex) {
    const maxIndex = boundedNumber(shapeIndex, 0, 0, 13, true);
    const entry = STAGE_FOCUS_MAP[stepId];
    if (!entry) return { index: 0, note: '' };
    const matched = entry.targets.find(idx => idx <= maxIndex);
    return {
      index: matched !== undefined ? matched : 0,
      note: entry.note
    };
  }

  // Convert raw breath cycle index into effective guide cycle index according
  // to prompt pacing (1, 2, or 3 breaths per prompt).
  function pacedCycleIndex(breathCycleIndex, cuePace) {
    const cycle = boundedNumber(breathCycleIndex, 0, 0, Number.MAX_SAFE_INTEGER, true);
    const pace = choice(boundedNumber(cuePace, 1, 1, 3, true), CUE_PACES, 1);
    return Math.floor(cycle / pace);
  }

  // Pure unaided route check helper: tracks concealed landmark verification in order.
  function createRouteCheck(stops) {
    const items = Array.isArray(stops) ? stops : [];
    return {
      total: items.length,
      revealed: items.map(() => false),
      checked: items.map(() => null), // null | 'recalled' | 'peeked'
      completed: false
    };
  }

  function revealRouteStop(check, index) {
    if (!check || !Array.isArray(check.revealed) || index < 0 || index >= check.total) return check;
    const revealed = check.revealed.slice();
    revealed[index] = true;
    return { ...check, revealed };
  }

  function markRouteStop(check, index, result) {
    if (!check || !Array.isArray(check.checked) || index < 0 || index >= check.total) return check;
    const revealed = check.revealed.slice();
    const checked = check.checked.slice();
    revealed[index] = true;
    checked[index] = result === 'recalled' ? 'recalled' : 'peeked';
    const allChecked = checked.length > 0 && checked.every(v => v !== null);
    return { ...check, revealed, checked, completed: allChecked };
  }

  function routeCheckPassed(check) {
    return Boolean(check && check.completed && check.checked.length > 0 && check.checked.every(v => v === 'recalled'));
  }

  // Extract practice data from an imported backup JSON string (if present).
  function parsePracticeBackup(source, coreState) {
    try {
      const parsed = typeof source === 'string' ? JSON.parse(source) : source;
      if (!isRecord(parsed)) return createPracticeState();
      const section = own(parsed, 'practice');
      return section ? normalizePracticeState(section, coreState) : createPracticeState();
    } catch (_) {
      return createPracticeState();
    }
  }

  return Object.freeze({
    STORAGE_KEY, PRESENTATIONS, FOCUS_MODES, MASTERY_STAGES, IDENTITY_AREAS, STAGE_TAGS,
    CUE_PACES, VOICE_MODES, ENTRY_KINDS, CERTAINTIES, ACTION_STATUSES, REVIEW_OUTCOMES,
    INTERVAL_STEPS, LIMITS, DEFAULT_PREFERENCES, STAGE_FOCUS_MAP,
    createStopMeta, createPalaceMeta, createPracticeState,
    normalizeStopMeta, normalizePalaceMeta, normalizePreferences, normalizePracticeState,
    readPractice, writePractice, ensureStopMeta, ensurePalaceMeta,
    hasStopContent, recordRecallOutcome, describeDueState, getDueStops, getPalaceStats,
    addMeaningRevision, addActionOutcome, resolvePairedFocus, pacedCycleIndex,
    createRouteCheck, revealRouteStop, markRouteStop, routeCheckPassed,
    parsePracticeBackup
  });
});
;

/* Source: self-of-loci/curriculum.js */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SelfLociCurriculum = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STAGES = Object.freeze([
    {
      id: 'A',
      code: 'Stage A',
      shortLabel: 'A · Known Place + Objects',
      title: 'Known Place + Interacting Objects',
      summary: 'Walk 5 spots you already know, place 5 vivid objects on them, then test your memory from the spots alone.',
      routeKind: 'familiar',
      recommendedMinutes: 3
    },
    {
      id: 'B',
      code: 'Stage B',
      shortLabel: 'B · 8-Breath Memory',
      title: 'Save 1 Emotional Memory (8 Breaths)',
      summary: 'Walk to one spot and encode one real memory in 8 breaths: locate, feel then and now, bind a symbol and meaning, then test recall.',
      routeKind: 'familiar',
      recommendedMinutes: 3
    },
    {
      id: 'C',
      code: 'Stage C',
      shortLabel: 'C · Extend a Place',
      title: 'Extend a Known Place into an Annex',
      summary: 'Start in a familiar room, push open a window or door into an imagined garden, and place a memory there.',
      routeKind: 'extend',
      recommendedMinutes: 3
    },
    {
      id: 'D',
      code: 'Stage D',
      shortLabel: 'D · Imaginary Palace',
      title: 'Build a New Imaginary Palace',
      summary: 'Invent a brand-new place with 5 clear landmarks, walk it forward and backward, then save one real memory inside.',
      routeKind: 'imagined',
      recommendedMinutes: 3
    },
    {
      id: 'E',
      code: 'Stage E',
      shortLabel: 'E · Entrance Hall + New Palace',
      title: 'Entrance Hall + Fresh Palace Each Time',
      summary: 'Start in your permanent Entrance Hall, peek into one older door, then open a brand-new door for today’s imaginary palace.',
      routeKind: 'imagined',
      recommendedMinutes: 3
    }
  ]);

  const MODES = Object.freeze([
    {
      id: 'build',
      number: '01',
      label: 'Learn & Build (A–E)',
      description: 'Learn Method of Loci step by step from a known room to fresh imaginary palaces with emotional memories.'
    },
    {
      id: 'recall',
      number: '02',
      label: 'Recall & Identity',
      description: 'Walk your palace from memory to bring wider context to this moment without denying what you feel now.'
    },
    {
      id: 'reflect',
      number: '03',
      label: 'CBT 8-Stop Palace',
      description: 'Walk 8 spatial stops (Entrance to Exit) to separate facts, feelings, automatic thoughts, evidence, and next action.'
    },
    {
      id: 'observe',
      number: '04',
      label: 'Vipassana Interval',
      description: 'Drop all imagined rooms to feel your real breath and body right now so reality can update your palace.'
    }
  ]);

  const IDENTITY_AREAS = Object.freeze([
    { id: 'agency', label: 'Agency', hint: 'A moment you followed through or solved something.' },
    { id: 'connection', label: 'Connection', hint: 'A moment you felt understood or cared for someone.' },
    { id: 'self-respect', label: 'Self-respect', hint: 'A moment you kept a boundary or acted by your values.' },
    { id: 'repair', label: 'Repair', hint: 'A moment you owned a mistake and recovered.' },
    { id: 'curiosity', label: 'Curiosity', hint: 'A moment you stayed open and learned.' },
    { id: 'enjoyment', label: 'Enjoyment & care', hint: 'A simple moment of calm, joy, or care.' },
    { id: 'cbt', label: 'CBT thought-record', hint: 'A spatial step from the 8-stop CBT palace.' },
    { id: 'drill', label: 'Stage A object drill', hint: 'A vivid interacting object from Stage A.' }
  ]);

  const STAGE_A_DRILL_OBJECTS = Object.freeze([
    { object: 'Yellow lemon', shortAction: 'Wedge a yellow lemon under it.', recallAsk: 'What fruit wedges this spot?', action: 'A bright yellow lemon wedging the front door open' },
    { object: 'Wooden boat', shortAction: 'Rock a small boat on it.', recallAsk: 'What is rocking on this spot?', action: 'A small wooden boat rocking across the shoe rack' },
    { object: 'Brass bell', shortAction: 'Hang a ringing bell over it.', recallAsk: 'What is hanging over this spot?', action: 'A heavy brass bell hanging and chiming above the armchair' },
    { object: 'White feather', shortAction: 'Sweep a white feather across it.', recallAsk: 'What is sweeping across this spot?', action: 'A large white feather sweeping cleanly across the table' },
    { object: 'Lit candle', shortAction: 'Light a warm candle on it.', recallAsk: 'What is glowing on this spot?', action: 'A warm lit candle standing on the windowsill' }
  ]);

  const PALACE_PRESETS = Object.freeze([
    {
      id: 'familiar-5',
      label: 'Familiar Room (Stage A · 5 stops)',
      name: 'My Familiar Route',
      kind: 'familiar',
      stageTag: 'A',
      doorSymbol: 'Key',
      purpose: '5 familiar stops for mastering Method of Loci on the breath.',
      stops: [
        { name: 'Front door', cue: 'A bright yellow lemon wedging the front door open', event: 'Stage A object 1: Yellow lemon', meaning: 'Vivid physical contact makes recall effortless.', action: 'Walk stops 1 to 5 mentally once later today.' },
        { name: 'Shoe rack', cue: 'A small wooden boat rocking across the shoe rack', event: 'Stage A object 2: Small wooden boat', meaning: 'Motion makes an image stick fast.', action: '' },
        { name: 'Armchair', cue: 'A heavy brass bell hanging and chiming above the armchair', event: 'Stage A object 3: Brass bell', meaning: 'Sound and weight strengthen the memory hook.', action: '' },
        { name: 'Table', cue: 'A large white feather sweeping cleanly across the table', event: 'Stage A object 4: White feather', meaning: 'Clear texture makes a landmark vivid.', action: '' },
        { name: 'Window', cue: 'A warm lit candle standing on the windowsill', event: 'Stage A object 5: Lit candle', meaning: 'Light and warmth anchor the final stop.', action: '' }
      ]
    },
    {
      id: 'extended-garden',
      label: 'Extended Place · Room + Garden (Stage C)',
      name: 'Room & Imaginary Garden',
      kind: 'extend',
      stageTag: 'C',
      doorSymbol: 'Arch',
      purpose: 'Push through a familiar window into an invented garden annex.',
      stops: [
        { name: 'Front door' },
        { name: 'Table' },
        { name: 'Window' },
        { name: 'Garden gate' },
        { name: 'Stone bench' },
        { name: 'Stone fountain' }
      ]
    },
    {
      id: 'coastal-observatory',
      label: 'Imaginary · Coastal Observatory (Stage D/E)',
      name: 'Coastal Observatory',
      kind: 'imagined',
      stageTag: 'D',
      doorSymbol: 'Compass',
      purpose: 'Wholly imaginary cliffside palace with 5 clear vertical stops.',
      stops: [
        { name: 'Iron cliff gate' },
        { name: 'Spiral stairs' },
        { name: 'Round map table' },
        { name: 'Telescope dome' },
        { name: 'Sea balcony' }
      ]
    },
    {
      id: 'woodland-house',
      label: 'Imaginary · Woodland House (Stage D/E)',
      name: 'Woodland House',
      kind: 'imagined',
      stageTag: 'D',
      doorSymbol: 'Leaf',
      purpose: 'Quiet timber house in tall pines for emotional memories.',
      stops: [
        { name: 'Cedar porch' },
        { name: 'Stone fireplace' },
        { name: 'Oak workbench' },
        { name: 'Loft skylight' },
        { name: 'Stream bridge' }
      ]
    },
    {
      id: 'underground-library',
      label: 'Imaginary · Underground Library (Stage D/E)',
      name: 'Underground Library',
      kind: 'imagined',
      stageTag: 'D',
      doorSymbol: 'Lamp',
      purpose: 'Quiet stone archive below ground for agency and repair memories.',
      stops: [
        { name: 'Stone doorway' },
        { name: 'Lantern desk' },
        { name: 'Oak alcove' },
        { name: 'Quiet fountain' },
        { name: 'Daylight stairs' }
      ]
    },
    {
      id: 'cbt-palace',
      label: '8-Stop CBT Thought-Record Palace',
      name: 'CBT Thought-Record Palace',
      kind: 'familiar',
      stageTag: 'cbt',
      doorSymbol: 'Scale',
      purpose: 'Walk 8 spatial stops to check facts, feelings, thoughts, evidence, and next action.',
      stops: [
        { name: '1. Entrance', cue: 'A plain slate board bolted beside the entrance', event: 'What happened? State only observable facts.', meaning: 'Facts calm the mind before stories take over.', action: 'Pause at the Entrance and name one plain fact first.' },
        { name: '2. Bench', cue: 'A heavy wool blanket resting on the bench', event: 'What feelings arose in my body?', meaning: 'Feelings are honest signals, not mistakes.', action: '' },
        { name: '3. Mirror', cue: 'One chalk sentence written across the mirror', event: 'What automatic thought did I conclude?', meaning: 'A thought on glass can be tested instead of obeyed.', action: '' },
        { name: '4. First shelf', cue: 'Solid wooden blocks stacked on the first shelf', event: 'What real evidence supports that thought?', meaning: 'Facing real concerns keeps thinking honest.', action: '' },
        { name: '5. Second shelf', cue: 'A bright lantern lighting books on the second shelf', event: 'What real evidence limits or challenges it?', meaning: 'One event never defines my whole self.', action: '' },
        { name: '6. Window', cue: 'Wide shutters thrown open to the whole sky', event: 'What fair, balanced view fits all facts?', meaning: 'A wider view holds both honesty and self-respect.', action: '' },
        { name: '7. Clock', cue: 'A slow brass clock ticking steadily on the wall', event: 'How do I feel right now?', meaning: 'I do not have to force instant relief to act well.', action: '' },
        { name: '8. Exit', cue: 'Walking boots lined up neatly by the exit door', event: 'What small useful action comes next?', meaning: 'Small real actions build genuine self-trust.', action: 'When harsh self-talk hits, walk Entrance → Mirror → Window → Exit.' }
      ]
    }
  ]);

  const EIGHT_BREATH_PHASES = Object.freeze([
    { id: 'locate', breaths: 'Breaths 1–2', label: 'Locate spot & event' },
    { id: 'feel', breaths: 'Breaths 3–4', label: 'Feel then & now' },
    { id: 'bind', breaths: 'Breaths 5–6', label: 'Bind symbol & meaning' },
    { id: 'retrieve', breaths: 'Breaths 7–8', label: 'Look away & test' }
  ]);

  const CBT_LOCATIONS = Object.freeze([
    {
      landmark: 'Entrance',
      question: 'What happened?',
      symbol: 'A plain slate board by the door',
      inhale: 'Stand at the Entrance slate.',
      exhale: 'Name only what actually happened.',
      own: 'At the Entrance: state only the plain facts.'
    },
    {
      landmark: 'Bench',
      question: 'What feelings arose?',
      symbol: 'A warm blanket on the bench',
      inhale: 'Sit down on the Bench.',
      exhale: 'Name the feeling in your body.',
      own: 'At the Bench: name the real feeling present.'
    },
    {
      landmark: 'Mirror',
      question: 'What did I conclude?',
      symbol: 'A chalk sentence on the mirror',
      inhale: 'Look at the Mirror glass.',
      exhale: 'See your thought as a guess.',
      own: 'At the Mirror: inspect the automatic conclusion.'
    },
    {
      landmark: 'First shelf',
      question: 'What supports that thought?',
      symbol: 'Wooden blocks on the first shelf',
      inhale: 'Look at the First shelf.',
      exhale: 'What real facts support it?',
      own: 'At the First shelf: list real supporting facts.'
    },
    {
      landmark: 'Second shelf',
      question: 'What limits that thought?',
      symbol: 'A lantern on the second shelf',
      inhale: 'Light the Second shelf.',
      exhale: 'What facts challenge or limit it?',
      own: 'At the Second shelf: recall facts that limit the claim.'
    },
    {
      landmark: 'Window',
      question: 'What balanced view fits?',
      symbol: 'Wide open window shutters',
      inhale: 'Throw the Window wide open.',
      exhale: 'See the fair, balanced picture.',
      own: 'At the Window: form one balanced interpretation.'
    },
    {
      landmark: 'Clock',
      question: 'How do I feel now?',
      symbol: 'A steady brass wall clock',
      inhale: 'Look at the slow Clock.',
      exhale: 'Notice how you feel right now.',
      own: 'At the Clock: check your feeling honestly, without forcing.'
    },
    {
      landmark: 'Exit',
      question: 'What useful step follows?',
      symbol: 'Walking boots by the exit',
      inhale: 'Step to the Exit boots.',
      exhale: 'Pick one small useful action.',
      own: 'At the Exit: choose one concrete next step.'
    }
  ]);

  function shortName(name, fallback) {
    const raw = (name || fallback || 'this spot').trim();
    return raw.replace(/^\d+\.\s*/, '').replace(/\s*\(.*?\)\s*/g, '').trim() || fallback || 'this spot';
  }

  function stopList(stops) {
    const cleaned = Array.isArray(stops)
      ? stops.map(s => (typeof s === 'string' ? s : s && s.name ? s.name : '')).map(s => s.trim()).filter(Boolean)
      : [];
    return cleaned.length >= 2 ? cleaned : ['Front door', 'Shoe rack', 'Armchair', 'Table', 'Window'];
  }

  function cue(title, inhale, exhale, own, extra) {
    return Object.assign({
      title,
      prompt: inhale,
      inhale,
      exhale,
      own: own || `${inhale} ${exhale}`
    }, extra || {});
  }

  // ---- Stage A: Known Place + Interacting Objects (15 breaths for 5 stops) ----
  function buildStageA(names) {
    const route = names.slice(0, 5);
    return [
      {
        id: 'empty-walk',
        title: 'Walk the empty route',
        prompt: 'Picture each familiar spot in order.',
        detail: 'Walk the same path at eye level so the order becomes automatic.',
        example: 'Front door → Shoe rack → Armchair → Table → Window.',
        cues: route.map((n, i) => {
          const s = shortName(n, `Stop ${i + 1}`);
          return cue(`Spot ${i + 1} · ${s}`, `Stand at ${s}.`, `See ${s} clearly.`, `See ${s} clearly as Spot ${i + 1}.`, { stop: i, phase: 'route' });
        })
      },
      {
        id: 'bind-objects',
        title: 'Place 5 vivid objects',
        prompt: 'Make each object physically touch its spot.',
        detail: 'Big, moving, touching images stick effortlessly without repeating words.',
        example: 'Lemon wedging the door, boat rocking on the shoe rack, bell over the chair.',
        cues: route.map((n, i) => {
          const s = shortName(n, `Stop ${i + 1}`);
          const drill = STAGE_A_DRILL_OBJECTS[i];
          const out = drill ? drill.shortAction : `Place a bright object on ${s}.`;
          return cue(`Place object ${i + 1}`, `Step to ${s}.`, out, `At ${s}: ${out}`, { stop: i, phase: 'bind' });
        })
      },
      {
        id: 'test-objects',
        title: 'Recall from the spots alone',
        prompt: 'Visit each spot and let the object pop back up.',
        detail: 'Testing retrieval right away locks the Method of Loci mechanic in.',
        example: 'See the front door — notice the yellow lemon wedged beneath it.',
        cues: route.map((n, i) => {
          const s = shortName(n, `Stop ${i + 1}`);
          const drill = STAGE_A_DRILL_OBJECTS[i];
          const ask = drill ? drill.recallAsk : 'What object did you put here?';
          return cue(`Test spot ${i + 1}`, `Return to ${s}.`, ask, `At ${s}: ${ask}`, { stop: i, phase: 'retrieve', concealStops: true });
        })
      }
    ];
  }

  // ---- Stage B: 8-Breath Emotional Memory Protocol (3 + 8 + 2 = 13 breaths) ----
  function buildStageB(names, targetStopName) {
    const t = shortName(targetStopName || names[0], 'your spot');
    const warmupStops = names.slice(0, Math.min(3, names.length));
    return [
      {
        id: 'route-warmup',
        title: 'Arrive in your place',
        prompt: 'Take a few calm breaths to step inside your palace.',
        detail: 'Arrive cleanly before encoding your emotional memory.',
        example: 'Walk your first spots calmly at one breath each.',
        cues: warmupStops.map((n, i) => {
          const s = shortName(n, `Stop ${i + 1}`);
          return cue(`Arrive · ${s}`, `Step to ${s}.`, `See it clearly.`, `Arrive cleanly at ${s}.`, { stop: i, phase: 'route' });
        })
      },
      {
        id: 'encode-8-breaths',
        title: `8-Breath memory at ${t}`,
        prompt: 'Save one real emotional memory across 8 steady breaths.',
        detail: '1–2 Locate · 3–4 Feel then & now · 5–6 Bind symbol & meaning · 7–8 Look away & test.',
        example: 'Choose a real moment of Agency, Connection, Self-respect, Repair, Curiosity, or Care.',
        cues: [
          cue('Breath 1 · Locate spot', `Stand at ${t}.`, 'See its exact shape.', `Stand clearly at ${t}.`, { stop: 'target', phase: 'locate', breathOf8: 1 }),
          cue('Breath 2 · Pick memory', 'Recall one real moment.', 'See where you were.', 'Bring one specific real memory to mind.', { stop: 'target', phase: 'locate', breathOf8: 2 }),
          cue('Breath 3 · Feel then', 'What did you feel then?', 'Remember that feeling plainly.', 'Recall what you felt back then.', { stop: 'target', phase: 'feel', breathOf8: 3 }),
          cue('Breath 4 · Feel now', 'What do you feel now?', 'Let it be here honestly.', 'Notice what arises right now without forcing.', { stop: 'target', phase: 'feel', breathOf8: 4 }),
          cue('Breath 5 · Bind symbol', 'Pick one vivid object.', `Make it touch ${t}.`, `Place a vivid symbol touching ${t}.`, { stop: 'target', phase: 'bind', breathOf8: 5 }),
          cue('Breath 6 · Name meaning', 'What does this show?', 'Say one honest truth.', 'Link one grounded, revisable meaning.', { stop: 'target', phase: 'bind', breathOf8: 6 }),
          cue('Breath 7 · Look away', 'Look at your real room.', 'Clear the picture completely.', 'Break the image and feel the real room.', { stop: 'target', phase: 'retrieve', breathOf8: 7 }),
          cue('Breath 8 · Test recall', `Return to ${t}.`, 'See the symbol return.', `Return to ${t} and retrieve unaided.`, { stop: 'target', phase: 'retrieve', breathOf8: 8 })
        ]
      },
      {
        id: 'carry-action',
        title: 'Carry it into today',
        prompt: 'Link this memory to one small real-world action.',
        detail: 'Memories shape identity most when linked to real choices.',
        example: 'When I feel rushed, I will pause for one breath.',
        cues: [
          cue('Next action', 'Picture one moment today.', 'Choose one helpful response.', 'Link this memory to a real moment today.', { stop: 'target', phase: 'action' }),
          cue('Close gently', 'Let the image soften.', 'Keep this steadiness.', 'Return gently to the room.', { stop: 'target', phase: 'action' })
        ]
      }
    ];
  }

  // ---- Stage C: Extend a Known Place (12 breaths) ----
  function buildStageC(names, targetStopName) {
    const s1 = shortName(names[0], 'Front door');
    const boundary = shortName(names[Math.min(2, names.length - 1)], 'Window');
    const newStop = shortName(targetStopName || names[names.length - 1], 'Stone bench');
    return [
      {
        id: 'known-to-boundary',
        title: 'Walk to the boundary',
        prompt: 'Start in your familiar room and push open a door or window.',
        detail: 'Adding an imagined annex onto a real room trains spatial invention safely.',
        example: 'Walk Front door → Window, then step out into an invented garden.',
        cues: [
          cue('Known start', `Stand at ${s1}.`, 'Feel how easy it is.', `Start at ${s1}.`, { stop: 0, phase: 'route' }),
          cue('Reach boundary', `Walk to ${boundary}.`, 'Push it wide open.', `Open ${boundary} into new space.`, { stop: Math.min(2, names.length - 1), phase: 'route' }),
          cue('New landmark 1', 'Step through a garden gate.', 'See its color and size.', 'Invent a clear garden gate.', { phase: 'route' }),
          cue('New landmark 2', 'Walk to a stone bench.', 'Notice its cool texture.', 'Place a stone bench ahead.', { phase: 'route' }),
          cue('New landmark 3', 'Stop at a stone fountain.', 'Hear water splashing.', 'Place a fountain at the end.', { phase: 'route' })
        ]
      },
      {
        id: 'verify-extension',
        title: 'Walk old + new in order',
        prompt: 'Test the combined route forward and backward.',
        detail: 'If it feels clear both ways, it is ready to hold a memory.',
        example: 'Front door → Window → Gate → Bench → Fountain, then backward.',
        cues: [
          cue('Forward walk', `Jump back to ${s1}.`, 'Walk straight into the garden.', 'Walk from known room into invented annex.', { phase: 'retrieve', concealStops: true }),
          cue('Backward walk', 'Start at the fountain.', `Walk back to ${s1}.`, 'Walk the whole route backward.', { phase: 'retrieve', concealStops: true })
        ]
      },
      {
        id: 'encode-in-annex',
        title: `Save a memory at ${newStop}`,
        prompt: 'Place one real emotional memory in your new imagined stop.',
        detail: 'Use the same calm breath rhythm to bind symbol and meaning.',
        example: 'Place a bright compass on the stone bench for a moment of clear direction.',
        cues: [
          cue('Locate & recall', `Stand at ${newStop}.`, 'Bring one real memory here.', `Recall a real memory at ${newStop}.`, { stop: 'target', phase: 'locate', breathOf8: 1 }),
          cue('Feel honestly', 'Notice what you felt then.', 'Welcome what is here now.', 'Feel honestly without forcing.', { stop: 'target', phase: 'feel', breathOf8: 3 }),
          cue('Bind symbol', 'Place a touching symbol.', 'Name one honest meaning.', 'Bind a vivid object and grounded meaning.', { stop: 'target', phase: 'bind', breathOf8: 5 }),
          cue('Break image', 'Look at your real room.', 'Clear the picture.', 'Break imagery briefly.', { stop: 'target', phase: 'retrieve', breathOf8: 7 }),
          cue('Test recall', `Return to ${newStop}.`, 'See the memory pop back.', `Retrieve your memory at ${newStop}.`, { stop: 'target', phase: 'retrieve', breathOf8: 8 })
        ]
      }
    ];
  }

  // ---- Stage D: Wholly Imaginary Palace (14 breaths) ----
  function buildStageD(names, targetStopName) {
    const route = names.slice(0, 5);
    const t = shortName(targetStopName || route[0], 'Landmark 1');
    return [
      {
        id: 'sculpt-palace',
        title: 'Build 5 imaginary landmarks',
        prompt: 'Invent a bold entrance and 5 clear landmarks in fixed order.',
        detail: 'Use high contrast: gates, stairs, tables, domes, balconies, or fountains.',
        example: 'Coastal Observatory: Iron gate → Spiral stairs → Map table → Dome → Sea balcony.',
        cues: [
          cue('Setting & light', 'Picture a brand-new place.', 'Set its light and weather.', 'Choose your imaginary palace setting.', { phase: 'route' }),
          ...route.map((n, i) => {
            const s = shortName(n, `Landmark ${i + 1}`);
            return cue(`Build stop ${i + 1}`, `Step to ${s}.`, 'Make it big and clear.', `Sculpt ${s} as Stop ${i + 1}.`, { stop: i, phase: 'route' });
          })
        ]
      },
      {
        id: 'lock-imaginary',
        title: 'Walk forward & backward',
        prompt: 'Test your brand-new route empty before putting anything in it.',
        detail: 'Walking forward and backward cements an imaginary palace fast.',
        example: '1 → 2 → 3 → 4 → 5, then 5 → 4 → 3 → 2 → 1.',
        cues: [
          cue('Walk forward', 'Start at Stop 1.', 'Walk 1 to 5 cleanly.', 'Walk your new palace forward.', { phase: 'retrieve', concealStops: true }),
          cue('Walk backward', 'Start at Stop 5.', 'Walk 5 back to 1.', 'Walk your new palace backward.', { phase: 'retrieve', concealStops: true })
        ]
      },
      {
        id: 'encode-imaginary',
        title: `Encode a memory at ${t}`,
        prompt: 'Save one real memory inside your new imaginary palace.',
        detail: 'Locate, feel honestly, bind symbol & meaning, step away, and retrieve.',
        example: 'Place a glowing lantern on the map table for a moment of clarity.',
        cues: [
          cue('Locate & recall', `Stand at ${t}.`, 'Bring one real moment here.', `Recall one real memory at ${t}.`, { stop: 'target', phase: 'locate', breathOf8: 1 }),
          cue('Feel then', 'What did you feel then?', 'Remember it clearly.', 'Recall what you felt then.', { stop: 'target', phase: 'feel', breathOf8: 3 }),
          cue('Feel now', 'What do you feel now?', 'Let it stay as-is.', 'Welcome what is present now.', { stop: 'target', phase: 'feel', breathOf8: 4 }),
          cue('Bind symbol', 'Place a moving symbol.', `Let it touch ${t}.`, `Bind a touching symbol at ${t}.`, { stop: 'target', phase: 'bind', breathOf8: 5 }),
          cue('Look away', 'Feel your real room.', 'Drop the picture.', 'Clear the picture completely.', { stop: 'target', phase: 'retrieve', breathOf8: 7 }),
          cue('Test recall', `Return to ${t}.`, 'See the memory return.', `Test unaided recall at ${t}.`, { stop: 'target', phase: 'retrieve', breathOf8: 8 })
        ]
      }
    ];
  }

  // ---- Stage E: Persistent Entrance Hall + Fresh Palace Each Session (12 breaths) ----
  function buildStageE(names, targetStopName) {
    const t = shortName(targetStopName || names[0], 'Landmark 1');
    return [
      {
        id: 'entrance-hall',
        title: 'Enter your permanent Hall',
        prompt: 'Start in one familiar Entrance Hall lined with doors to all your palaces.',
        detail: 'Revisit one older door first so past memories never get lost.',
        example: 'See doors marked Key, Compass, Leaf, and Scale along the hall.',
        cues: [
          cue('Enter the Hall', 'Step into your Entrance Hall.', 'See doors along the walls.', 'Arrive in your permanent Entrance Hall.', { phase: 'route' }),
          cue('Revisit old door', 'Touch one older palace door.', 'Recall one memory inside.', 'Revisit an earlier palace briefly.', { phase: 'retrieve' }),
          cue('Find fresh door', 'Turn to a brand-new door.', 'Carve today’s symbol on it.', 'Mark a fresh door for today.', { phase: 'route' })
        ]
      },
      {
        id: 'build-fresh-palace',
        title: 'Build today’s new palace',
        prompt: 'Push the new door open and place 5 clear landmarks inside.',
        detail: 'Build one landmark per breath without rushing.',
        example: 'Open the door into a sunlit courtyard, stone arch, bridge, tower, and garden.',
        cues: [
          cue('Open new door', 'Push the fresh door open.', 'See a brand-new world.', 'Step into today’s new setting.', { phase: 'route' }),
          cue('Place stops 1–2', 'Place Landmark 1 clearly.', 'Step onward to Landmark 2.', 'Build stops 1 and 2.', { stop: 0, phase: 'route' }),
          cue('Place stops 3–4', 'Shape Landmark 3 clearly.', 'Move on to Landmark 4.', 'Build stops 3 and 4.', { stop: Math.min(2, names.length - 1), phase: 'route' }),
          cue('Place stop 5', 'Finish at Landmark 5.', 'Walk 1 to 5 once.', 'Complete and check all 5 stops.', { stop: Math.min(4, names.length - 1), phase: 'route' })
        ]
      },
      {
        id: 'encode-and-close',
        title: 'Encode & close the door',
        prompt: 'Save today’s memory inside, then step back into the Entrance Hall.',
        detail: 'Closing the door with its emblem keeps your new palace easy to find next week.',
        example: 'See the carved symbol on the closed door before finishing.',
        cues: [
          cue('Recall moment', `Stand at ${t}.`, 'Bring today’s real memory.', `Hold today’s memory at ${t}.`, { stop: 'target', phase: 'locate', breathOf8: 1 }),
          cue('Feel honestly', 'Notice what is felt now.', 'Welcome it without forcing.', 'Meet your feeling honestly.', { stop: 'target', phase: 'feel', breathOf8: 4 }),
          cue('Bind symbol', 'Place a vivid symbol.', 'Name one grounded meaning.', 'Bind symbol and revisable meaning.', { stop: 'target', phase: 'bind', breathOf8: 6 }),
          cue('Test recall', 'Look away, then look back.', 'See the symbol return.', 'Verify recall unaided.', { stop: 'target', phase: 'retrieve', breathOf8: 8 }),
          cue('Close Hall door', 'Step back to the Hall.', 'Close today’s door gently.', 'Leave the door marked in your Entrance Hall.', { phase: 'action' })
        ]
      }
    ];
  }

  // ---- Mode 2: Recall & Identity Loop (10 breaths) ----
  function recallCourse(names) {
    const route = names.slice(0, 5);
    return [
      {
        id: 'walk-recall',
        title: 'Recall from each spot',
        prompt: 'Visit each landmark and let the stored memory appear unaided.',
        detail: 'Try to remember before ever looking at your written card.',
        example: 'Stand at each spot on the inhale; watch the symbol appear on the exhale.',
        cues: route.map((n, i) => {
          const s = shortName(n, `Stop ${i + 1}`);
          return cue(`Recall · ${s}`, `Stand at ${s}.`, 'Let the symbol appear.', `Recall your memory at ${s}.`, { stop: i, phase: 'retrieve' });
        })
      },
      {
        id: 'identity-loop',
        title: 'Context without denial',
        prompt: 'Welcome what you feel right now while letting your palace widen perspective.',
        detail: 'Your palace adds context to consciousness—it never denies novel feelings.',
        example: 'I feel tense right now, AND I have handled hard moments before.',
        cues: [
          cue('Welcome now', 'What do you feel now?', 'Let it be here honestly.', 'Acknowledge your present emotion first.', { phase: 'feel' }),
          cue('Widen context', 'Recall one steady memory.', 'This moment is not everything.', 'Let past evidence widen your view.', { phase: 'bind' }),
          cue('Update meaning', 'Is an old meaning still true?', 'Update it if you grew.', 'Keep your identity grounded and revisable.', { phase: 'bind' }),
          cue('Choose action', 'Pick one small real step.', 'When this comes up, I will…', 'Choose one concrete next action.', { phase: 'action' }),
          cue('Ground now', 'Feel your feet on the floor.', 'Carry this clarity forward.', 'Return steadily to the room.', { phase: 'action' })
        ]
      }
    ];
  }

  // ---- Mode 3: 8-Stop CBT Thought-Record Palace (10 breaths) ----
  function cbtPalaceCourse(names) {
    return [
      {
        id: 'cbt-facts-feelings',
        title: 'Entrance → Mirror (Facts & Thought)',
        prompt: 'Separate observable facts, real feelings, and the automatic thought.',
        detail: 'Walking these 3 spots slows reactive spirals down immediately.',
        example: 'Entrance slate → Bench blanket → Mirror chalk sentence.',
        cues: CBT_LOCATIONS.slice(0, 3).map((loc, i) =>
          cue(`${i + 1}. ${loc.landmark}`, loc.inhale, loc.exhale, loc.own, { stop: i < names.length ? i : undefined, phase: 'bind' })
        )
      },
      {
        id: 'cbt-evidence-window',
        title: 'Shelves → Window (Test & Balance)',
        prompt: 'Weigh supporting and limiting evidence honestly, then open the wide view.',
        detail: 'Real counter-evidence beats fake positivity every time.',
        example: 'First shelf blocks → Second shelf lantern → Open Window.',
        cues: CBT_LOCATIONS.slice(3, 6).map((loc, idx) => {
          const i = idx + 3;
          return cue(`${i + 1}. ${loc.landmark}`, loc.inhale, loc.exhale, loc.own, { stop: i < names.length ? i : undefined, phase: 'bind' });
        })
      },
      {
        id: 'cbt-clock-exit',
        title: 'Clock → Exit (Check & Act)',
        prompt: 'Check how you feel now, choose one useful step, and practice repair.',
        detail: 'Even if a feeling lingers, clarity lets you choose a good next step.',
        example: 'Clock check → Exit walking boots → Repair cue.',
        cues: [
          ...CBT_LOCATIONS.slice(6, 8).map((loc, idx) => {
            const i = idx + 6;
            return cue(`${i + 1}. ${loc.landmark}`, loc.inhale, loc.exhale, loc.own, { stop: i < names.length ? i : undefined, phase: 'action' });
          }),
          cue('Repair cue', 'What needs acknowledging now?', 'What is kind and useful?', 'Practice honest self-compassion and repair.', { phase: 'action' }),
          cue('Lock CBT route', 'Glance back down all 8 stops.', 'Walk this route anytime.', 'Lock the 8-stop CBT palace in memory.', { phase: 'retrieve' })
        ]
      }
    ];
  }

  // ---- Mode 4: Vipassana Observation Interval (8 breaths) ----
  function vipassanaCourse() {
    return [
      {
        id: 'release-imagery',
        title: 'Drop all imagined rooms',
        prompt: 'Let the memory palace fade completely so you can feel raw reality.',
        detail: 'Building a palace and observing raw present sensation are two distinct skills.',
        example: 'Let every picture dissolve; feel only breath and body.',
        cues: [
          cue('Release imagery', 'Let the palace fade out.', 'Stop picturing anything.', 'Release all imagined scenes completely.', { phase: 'observe' }),
          cue('Natural breath', 'Feel air enter your nose.', 'Feel the breath leave easily.', 'Follow your real breath as it is.', { phase: 'observe' })
        ]
      },
      {
        id: 'direct-sensation',
        title: 'Feel raw bodily sensation',
        prompt: 'Notice warmth, tightness, pressure, or stillness without trying to fix it.',
        detail: 'Honest observation welcomes novel emotions without denying them.',
        example: 'Notice your jaw, chest, and stomach exactly as they feel right now.',
        cues: [
          cue('Scan head & shoulders', 'Feel your jaw and shoulders.', 'Notice warmth or tightness.', 'Observe physical sensation directly.', { phase: 'observe' }),
          cue('Feel chest & belly', 'Feel your chest and belly.', 'No need to change anything.', 'Let sensation be here as-is.', { phase: 'observe' }),
          cue('Welcome emotion', 'Notice any feeling here now.', 'Welcome it, even if new.', 'Allow novel emotions honestly.', { phase: 'observe' }),
          cue('Watch change', 'Watch whether it shifts.', 'Or stays the same.', 'Observe impermanence calmly.', { phase: 'observe' })
        ]
      },
      {
        id: 'integrate-reality',
        title: 'Let reality update your palace',
        prompt: 'Ask what is actually present right now, and let truth guide your next step.',
        detail: 'Your palace serves real life—never the other way around.',
        example: 'Notice anything unexpected and carry honest awareness back to the room.',
        cues: [
          cue('Honest check', 'What is actually present now?', 'Listen to your real body.', 'Check what is truly here right now.', { phase: 'observe' }),
          cue('Return gently', 'Let reality update your map.', 'Return gently to the room.', 'Close with grounded awareness.', { phase: 'observe' })
        ]
      }
    ];
  }

  function getCourse(options) {
    const cfg = options || {};
    const modeId = MODES.some(m => m.id === cfg.mode) ? cfg.mode : 'build';
    const stageId = STAGES.some(s => s.id === cfg.stage) ? cfg.stage : 'A';
    const names = stopList(cfg.stops);
    const targetStopName = typeof cfg.targetStopName === 'string' && cfg.targetStopName.trim()
      ? cfg.targetStopName.trim()
      : names[0];

    if (modeId === 'recall') return recallCourse(names);
    if (modeId === 'reflect') return cbtPalaceCourse(names);
    if (modeId === 'observe') return vipassanaCourse();
    if (stageId === 'B') return buildStageB(names, targetStopName);
    if (stageId === 'C') return buildStageC(names, targetStopName);
    if (stageId === 'D') return buildStageD(names, targetStopName);
    if (stageId === 'E') return buildStageE(names, targetStopName);
    return buildStageA(names);
  }

  // Flatten a course into exact 1-breath-per-cue timeline slots
  function flattenCourse(course) {
    const list = [];
    const steps = Array.isArray(course) ? course : [];
    steps.forEach((step, stepIndex) => {
      const cues = Array.isArray(step.cues) && step.cues.length ? step.cues : [{ title: step.title, prompt: step.prompt, inhale: step.prompt, exhale: step.prompt, own: step.prompt }];
      cues.forEach((c, cueIndex) => {
        list.push({
          globalIndex: list.length,
          stepIndex,
          totalSteps: steps.length,
          cueIndex,
          stepCueCount: cues.length,
          step,
          cue: c
        });
      });
    });
    return list;
  }

  // Exact breath-cycle resolver: 1 cue per `cuePace` complete breaths.
  // Never stretches or stalls a stage across artificial extra breaths.
  function resolveBreathFrame(course, breathCycleIndex, cuePace) {
    const slots = flattenCourse(course);
    if (!slots.length) return null;
    const pace = Math.max(1, Math.min(3, Math.floor(Number(cuePace) || 1)));
    const totalBreaths = slots.length * pace;
    const rawBreath = Math.max(0, Math.floor(Number(breathCycleIndex) || 0));
    const slotIndex = Math.min(slots.length - 1, Math.floor(rawBreath / pace));
    const slot = slots[slotIndex];
    const done = rawBreath >= totalBreaths;
    return {
      slotIndex,
      totalSlots: slots.length,
      breathNumber: Math.min(totalBreaths, rawBreath + 1),
      totalBreaths,
      stepIndex: slot.stepIndex,
      totalSteps: slot.totalSteps,
      cueIndex: slot.cueIndex,
      stepCueCount: slot.stepCueCount,
      step: slot.step,
      cue: slot.cue,
      done
    };
  }

  // Natural next stage progression for seamless auto-advance
  function nextStageInPath(mode, stage) {
    if (mode === 'build') {
      const order = ['A', 'B', 'C', 'D', 'E'];
      const idx = order.indexOf(stage);
      if (idx >= 0 && idx < order.length - 1) {
        return { mode: 'build', stage: order[idx + 1] };
      }
      return { mode: 'recall', stage: 'E' };
    }
    if (mode === 'recall') return { mode: 'reflect', stage: stage || 'E' };
    if (mode === 'reflect') return { mode: 'observe', stage: stage || 'E' };
    return null;
  }

  return Object.freeze({
    STAGES,
    MODES,
    IDENTITY_AREAS,
    STAGE_A_DRILL_OBJECTS,
    PALACE_PRESETS,
    EIGHT_BREATH_PHASES,
    CBT_LOCATIONS,
    getCourse,
    flattenCourse,
    resolveBreathFrame,
    nextStageInPath
  });
});
;

/* Source: self-of-loci/voice.js */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SelfLociVoice = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  class VoiceGuide {
    constructor(options) {
      const cfg = options || {};
      this._synth = cfg.speechSynthesis !== undefined
        ? cfg.speechSynthesis
        : (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null);
      this._Utterance = cfg.SpeechSynthesisUtterance !== undefined
        ? cfg.SpeechSynthesisUtterance
        : (typeof window !== 'undefined' && typeof window.SpeechSynthesisUtterance === 'function' ? window.SpeechSynthesisUtterance : null);
      this.mode = 'off'; // 'off' | 'stages' | 'all'
      this.rate = 0.9;
      this._lastSpoken = '';
    }

    isSupported() {
      return Boolean(this._synth && this._Utterance);
    }

    configure(options) {
      const cfg = options || {};
      if (cfg.mode === 'off' || cfg.mode === 'stages' || cfg.mode === 'all') this.mode = cfg.mode;
      if (Number.isFinite(Number(cfg.rate))) this.rate = Math.max(0.75, Math.min(1.15, Number(cfg.rate)));
      if (this.mode === 'off') this.stop();
    }

    speak(text, options) {
      const opts = options || {};
      if (!this.isSupported()) return false;
      const clean = typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '';
      if (!clean) return false;
      if (!opts.force && this.mode === 'off') return false;
      try {
        this._synth.cancel();
        const utterance = new this._Utterance(clean);
        utterance.rate = this.rate;
        utterance.pitch = 0.98;
        utterance.volume = 0.92;
        this._lastSpoken = clean;
        this._synth.speak(utterance);
        return true;
      } catch (_) {
        return false;
      }
    }

    announceStage(stepTitle, promptText) {
      if (this.mode === 'off') return false;
      const parts = [stepTitle, promptText].filter(Boolean);
      return this.speak(parts.join('. '));
    }

    announceCue(promptText) {
      if (this.mode !== 'all') return false;
      return this.speak(promptText);
    }

    test() {
      return this.speak('Stage transition. Notice where you are now, and let your breathing stay comfortable.', { force: true });
    }

    stop() {
      this._lastSpoken = '';
      if (!this._synth) return;
      try { this._synth.cancel(); } catch (_) {}
    }
  }

  return Object.freeze({ VoiceGuide });
});
;

/* Source: self-of-loci/crypto.js */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SelfLociCrypto = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const FORMAT = 'self-of-loci-encrypted-v1';
  const ITERATIONS = 150000;

  function subtleApi() {
    const c = typeof globalThis !== 'undefined' ? globalThis.crypto : null;
    return c && c.subtle ? c : null;
  }

  function isSupported() {
    return Boolean(subtleApi());
  }

  function toBase64(bytes) {
    let binary = '';
    const arr = new Uint8Array(bytes);
    for (let i = 0; i < arr.length; i++) binary += String.fromCharCode(arr[i]);
    if (typeof btoa === 'function') return btoa(binary);
    return Buffer.from(arr).toString('base64');
  }

  function fromBase64(text) {
    if (typeof atob === 'function') {
      const binary = atob(text);
      const out = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
      return out;
    }
    return new Uint8Array(Buffer.from(text, 'base64'));
  }

  async function deriveKey(cryptoObj, passphrase, salt, usages) {
    const encoder = new TextEncoder();
    const baseKey = await cryptoObj.subtle.importKey(
      'raw',
      encoder.encode(passphrase),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );
    return cryptoObj.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      usages
    );
  }

  function isEncryptedEnvelope(source) {
    try {
      const parsed = typeof source === 'string' ? JSON.parse(source) : source;
      return Boolean(parsed && typeof parsed === 'object' && parsed.format === FORMAT && typeof parsed.ciphertext === 'string');
    } catch (_) {
      return false;
    }
  }

  async function encryptBackup(plaintext, passphrase) {
    const cryptoObj = subtleApi();
    if (!cryptoObj) throw new Error('Encryption is not supported in this browser.');
    if (typeof passphrase !== 'string' || passphrase.length < 6) {
      throw new Error('Choose a passphrase of at least 6 characters.');
    }
    const salt = cryptoObj.getRandomValues(new Uint8Array(16));
    const iv = cryptoObj.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(cryptoObj, passphrase, salt, ['encrypt']);
    const data = new TextEncoder().encode(typeof plaintext === 'string' ? plaintext : JSON.stringify(plaintext));
    const cipherBuffer = await cryptoObj.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
    return JSON.stringify({
      format: FORMAT,
      kdf: 'PBKDF2-SHA256',
      iterations: ITERATIONS,
      cipher: 'AES-256-GCM',
      salt: toBase64(salt),
      iv: toBase64(iv),
      ciphertext: toBase64(new Uint8Array(cipherBuffer))
    }, null, 2);
  }

  async function decryptBackup(envelopeSource, passphrase) {
    const cryptoObj = subtleApi();
    if (!cryptoObj) throw new Error('Decryption is not supported in this browser.');
    if (typeof passphrase !== 'string' || !passphrase.length) {
      throw new Error('Enter your passphrase to unlock this backup.');
    }
    let parsed;
    try {
      parsed = typeof envelopeSource === 'string' ? JSON.parse(envelopeSource) : envelopeSource;
    } catch (_) {
      throw new Error('This file is not valid JSON.');
    }
    if (!parsed || parsed.format !== FORMAT || !parsed.salt || !parsed.iv || !parsed.ciphertext) {
      throw new Error('This file is not a valid encrypted Self of Loci backup.');
    }
    const salt = fromBase64(parsed.salt);
    const iv = fromBase64(parsed.iv);
    const ciphertext = fromBase64(parsed.ciphertext);
    const key = await deriveKey(cryptoObj, passphrase, salt, ['decrypt']);
    try {
      const plainBuffer = await cryptoObj.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
      return new TextDecoder().decode(plainBuffer);
    } catch (_) {
      throw new Error('Could not decrypt this backup. Check your passphrase and try again.');
    }
  }

  return Object.freeze({ FORMAT, isSupported, isEncryptedEnvelope, encryptBackup, decryptBackup });
});
;

/* Source: self-of-loci/sequence.js */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SelfLociSequence = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function integer(value, fallback, minimum, maximum) {
    return Number.isFinite(value) ? Math.min(maximum, Math.max(minimum, Math.floor(value))) : fallback;
  }

  function courseSteps(course) {
    const steps = Array.isArray(course) ? course : course && course.steps;
    if (!Array.isArray(steps) || !steps.length || steps.some(step => !step || typeof step !== 'object' || Array.isArray(step))) {
      throw new TypeError('A guided course needs at least one valid step.');
    }
    return steps;
  }

  function cuesFor(step) {
    return Array.isArray(step.cues) && step.cues.length ? step.cues : [step];
  }

  function weightFor(step) {
    return Number.isFinite(step.breaths) && step.breaths > 0 ? step.breaths : 1;
  }

  // Reserve one complete cycle for every stage. Allocate the remaining cycles
  // by weight using largest remainders; equal remainders keep course order.
  function allocate(segments, totalCycles) {
    const total = integer(totalCycles, segments.length, segments.length, Number.MAX_SAFE_INTEGER);
    const maximum = Math.max(...segments.map(segment => segment.weight));
    const weights = segments.map(segment => segment.weight / maximum);
    const sum = weights.reduce((value, weight) => value + weight, 0);
    const available = total - segments.length;
    const shares = weights.map(weight => available * (weight / sum));
    const counts = shares.map(share => 1 + Math.floor(share));
    let remaining = total - counts.reduce((value, count) => value + count, 0);
    const order = shares.map((share, index) => ({ index, fraction: share - Math.floor(share) }))
      .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
    // Ordinary course sizes leave fewer than one spare cycle per stage. The
    // reverse correction also protects exact totals at very large numbers.
    for (let index = 0; remaining > 0; index++, remaining--) counts[order[index % order.length].index]++;
    for (let index = order.length - 1; remaining < 0; index--) {
      const target = order[(index % order.length + order.length) % order.length].index;
      if (counts[target] > 1) { counts[target]--; remaining++; }
    }
    return segments.map((segment, index) => ({ ...segment, cycles: counts[index] }));
  }

  function layout(segments) {
    let end = 0;
    const steps = segments.map(segment => {
      const start = end;
      end += segment.cycles;
      return { ...segment, start, end };
    });
    return { steps, totalCycles: end };
  }

  function createPlan(course, totalCycles) {
    const segments = courseSteps(course).map((step, stepIndex) => ({
      stepIndex, step, firstCue: 0, weight: weightFor(step)
    }));
    return layout(allocate(segments, totalCycles));
  }

  class Sequence {
    constructor(course, totalCycles) {
      this._course = courseSteps(course).slice();
      this._plan = createPlan(this._course, totalCycles);
      this._position = 0;
      this._lastCycle = 0;
      this._held = false;
    }

    frame() {
      const totalCycles = this._plan.totalCycles;
      const done = this._position >= totalCycles;
      const entry = this._plan.steps.find(step => this._position < step.end) || this._plan.steps[this._plan.steps.length - 1];
      const stepCycle = Math.min(entry.cycles, Math.max(0, this._position - entry.start));
      const cues = cuesFor(entry.step);
      const availableCues = cues.length - entry.firstCue;
      const activeCycle = Math.min(stepCycle, entry.cycles - 1);
      const relativeCue = entry.cycles >= availableCues
        ? activeCycle % availableCues
        : Math.floor(activeCycle * availableCues / entry.cycles);
      const cueIndex = Math.min(cues.length - 1, entry.firstCue + relativeCue);
      return {
        stepIndex: entry.stepIndex,
        stepCycle,
        stepCycles: entry.cycles,
        cueIndex,
        cue: cues[cueIndex],
        step: entry.step,
        position: this._position,
        totalCycles,
        done,
        held: this._held
      };
    }

    update(cycleIndex) {
      const next = integer(cycleIndex, this._lastCycle, 0, Number.MAX_SAFE_INTEGER);
      const delta = Math.max(0, next - this._lastCycle);
      // A restarted breathing clock establishes a new anchor. It never rewinds
      // the course, and held cycles are observed without accumulating a backlog.
      this._lastCycle = next;
      if (!this._held) this._position = Math.min(this._plan.totalCycles, this._position + delta);
      return this.frame();
    }

    hold(value) {
      this._held = value === true;
      return this.frame();
    }

    jump(stepIndex) {
      const index = integer(stepIndex, 0, 0, this._course.length - 1);
      // A manual jump starts at that stage's first prompt, including after a
      // previous retiming had shortened the remaining cue sequence.
      this._plan = layout(this._plan.steps.map(entry => ({
        ...entry, firstCue: entry.stepIndex >= index ? 0 : entry.firstCue
      })));
      this._position = this._plan.steps[index].start;
      return this.frame();
    }

    rebase(cycleIndex = 0) {
      this._lastCycle = integer(cycleIndex, 0, 0, Number.MAX_SAFE_INTEGER);
      return this.frame();
    }

    retime(remainingCycles) {
      const current = this.frame();
      const prefix = this._plan.steps.slice(0, current.stepIndex);
      const prefixCycles = prefix.reduce((sum, entry) => sum + entry.cycles, 0);
      const remaining = this._course.slice(current.stepIndex).map((step, relativeIndex) => {
        const firstCue = relativeIndex === 0 ? current.cueIndex : 0;
        const cueCount = cuesFor(step).length;
        return {
          stepIndex: current.stepIndex + relativeIndex,
          step,
          firstCue,
          weight: weightFor(step) * (cueCount - firstCue) / cueCount
        };
      });
      const budget = integer(remainingCycles, remaining.length, remaining.length, Number.MAX_SAFE_INTEGER - prefixCycles);
      this._plan = layout(prefix.concat(allocate(remaining, budget)));
      this._position = prefixCycles;
      // Keep _lastCycle: a caller can change the budget independently of the
      // clock. When the clock is restarted, explicitly call rebase(0).
      return this.frame();
    }
  }

  return Object.freeze({ createPlan, Sequence });
});
;

/* Source: self-of-loci/self-of-loci.js */
(function () {
  'use strict';

  const C = window.SelfLociCore;
  const L = window.SelfLociLearning;
  const CUR = window.SelfLociCurriculum;
  const EX = window.FormExercises;
  const VOICE = window.SelfLociVoice;
  const CRYPTO = window.SelfLociCrypto;

  if (!C || !L || !CUR || !EX) return;

  const $ = id => document.getElementById(id);

  let hadStoredCore = false;
  try {
    hadStoredCore = Boolean(window.localStorage && window.localStorage.getItem(C.STORAGE_KEY));
  } catch (_) {
    hadStoredCore = false;
  }

  const readResult = C.readState(window.localStorage);
  let state = readResult && readResult.state ? readResult.state : C.createState();
  let practice = L.readPractice(window.localStorage, state);

  function buildPalaceFromPreset(preset) {
    const palace = C.createPalace(preset.kind, preset.name);
    palace.stops = preset.stops.map((s, idx) => {
      const stop = C.createStop(s.name || `Stop ${idx + 1}`);
      stop.cue = s.cue || '';
      stop.event = s.event || '';
      stop.meaning = s.meaning || '';
      stop.action = s.action || '';
      return stop;
    });
    return palace;
  }

  function applyPresetMeta(palace, preset) {
    const pMeta = L.ensurePalaceMeta(practice, palace.id);
    pMeta.purpose = preset.purpose || '';
    pMeta.doorSymbol = preset.doorSymbol || '';
    pMeta.stageTag = preset.stageTag || '';
    const areaDefault = preset.stageTag === 'cbt' ? 'cbt' : preset.stageTag === 'A' ? 'drill' : '';
    if (areaDefault) {
      palace.stops.forEach(stop => {
        if (L.hasStopContent(stop)) {
          const sMeta = L.ensureStopMeta(practice, stop.id);
          sMeta.identityArea = areaDefault;
          if (preset.stageTag === 'cbt') sMeta.kind = 'procedure';
        }
      });
    }
  }

  // First-time visitor: seed Stage A 5-stop Familiar Route + 5s/5s standard breath metronome
  if (!hadStoredCore) {
    const starter = CUR.PALACE_PRESETS.find(p => p.id === 'familiar-5') || CUR.PALACE_PRESETS[0];
    if (starter) {
      const palace = buildPalaceFromPreset(starter);
      state.palaces = [palace];
      state.activePalaceId = palace.id;
      state.settings.minutes = 10;
      state.settings.rhythm = 'paced';
      state.settings.inhale = 5;
      state.settings.exhale = 5;
      state.settings.mode = 'build';
      state.settings.ambient = false;
      state.settings.frequency = 10;
      state.settings.volume = 0.85;
      practice = L.createPracticeState();
      practice.preferences.masteryStage = 'A';
      applyPresetMeta(palace, starter);
      C.writeState(window.localStorage, state);
      L.writePractice(window.localStorage, practice);
    }
  }

  const audio = new EX.ExerciseAudio({
    frequency: state.settings.frequency || 10,
    bellVolume: state.settings.volume ?? 0.85,
    ambientVolume: practice.preferences.ambientVolume
  });
  const voice = VOICE ? new VOICE.VoiceGuide({
    mode: practice.preferences.voice,
    rate: practice.preferences.voiceRate
  }) : null;

  // Session runtime state (1-to-1 exact breath progression)
  let clock = null;
  let rafId = 0;
  let course = [];
  let breathOffset = 0;
  let held = false;
  let exactStageMode = true; // default: timer matches exact breath count of active stage
  let autoContinueStages = true;
  let selectedStopId = '';
  let revealed = false;
  let routeCheck = null;
  let lastBreathPhaseIndex = -1;
  let lastBreathCycleIndex = -1;
  let lastStepIndex = -1;
  let bellTimer = 0;

  function activePalace() {
    let found = state.palaces.find(p => p.id === state.activePalaceId);
    if (!found) {
      found = state.palaces[0];
      if (!found) {
        found = C.createPalace('familiar', 'My Familiar Route');
        state.palaces.push(found);
      }
      state.activePalaceId = found.id;
    }
    return found;
  }

  function activeStop() {
    const palace = activePalace();
    let stop = palace.stops.find(s => s.id === selectedStopId);
    if (!stop) {
      stop = palace.stops[0];
      if (!stop) {
        stop = C.createStop('Front door');
        palace.stops.push(stop);
      }
      selectedStopId = stop.id;
    }
    return stop;
  }

  function saveAll() {
    const r1 = C.writeState(window.localStorage, state);
    const r2 = L.writePractice(window.localStorage, practice);
    const status = $('storage-status');
    if (status) {
      if (!r1.ok) status.textContent = r1.error;
      else if (!r2.ok) status.textContent = r2.error;
      else status.textContent = 'Saved privately in this browser’s local storage only.';
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatShortDate(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return '';
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (_) {
      return '';
    }
  }

  function isOwnPace() {
    return state.settings.rhythm === 'own';
  }

  function currentStageLabel() {
    if (state.settings.mode === 'build') {
      const s = CUR.STAGES.find(item => item.id === practice.preferences.masteryStage) || CUR.STAGES[0];
      return s.code;
    }
    const m = CUR.MODES.find(item => item.id === state.settings.mode) || CUR.MODES[0];
    return m.label;
  }

  function rebuildCourse(resetBreath) {
    const palace = activePalace();
    const stop = activeStop();
    course = CUR.getCourse({
      mode: state.settings.mode,
      stage: practice.preferences.masteryStage,
      stops: palace.stops,
      targetStopName: stop.name
    });
    if (resetBreath) {
      breathOffset = 0;
      lastStepIndex = -1;
    }
  }

  function currentFrame() {
    if (!course.length) rebuildCourse(true);
    return CUR.resolveBreathFrame(course, breathOffset, practice.preferences.cuePace || 1);
  }

  function sessionDurationSeconds() {
    const frame = currentFrame();
    const inh = isOwnPace() ? 5 : (state.settings.inhale || 5);
    const exh = isOwnPace() ? 5 : (state.settings.exhale || 5);
    const cycleSec = inh + exh;
    if (exactStageMode && frame) {
      return Math.max(cycleSec, frame.totalBreaths * cycleSec);
    }
    return Math.max(60, (state.settings.minutes || 10) * 60);
  }

  // ---- Native Dialog Helpers ----

  function confirmDialog(title, message, okLabel) {
    return new Promise(resolve => {
      const dialog = $('confirm-dialog');
      if (!dialog || typeof dialog.showModal !== 'function') {
        resolve(true);
        return;
      }
      $('confirm-dialog-title').textContent = title;
      $('confirm-dialog-message').textContent = message;
      $('confirm-dialog-ok').textContent = okLabel || 'Confirm';

      const cleanup = result => {
        $('confirm-dialog-ok').removeEventListener('click', onOk);
        $('confirm-dialog-cancel').removeEventListener('click', onCancel);
        dialog.removeEventListener('cancel', onCancel);
        if (dialog.open) dialog.close();
        resolve(result);
      };
      const onOk = () => cleanup(true);
      const onCancel = e => {
        if (e && e.preventDefault) e.preventDefault();
        cleanup(false);
      };
      $('confirm-dialog-ok').addEventListener('click', onOk);
      $('confirm-dialog-cancel').addEventListener('click', onCancel);
      dialog.addEventListener('cancel', onCancel);
      dialog.showModal();
    });
  }

  function passphraseDialog(title, message, requireConfirm) {
    return new Promise(resolve => {
      const dialog = $('crypto-dialog');
      if (!dialog || typeof dialog.showModal !== 'function') {
        resolve(null);
        return;
      }
      const passInput = $('crypto-passphrase');
      const confirmWrap = $('crypto-confirm-wrap');
      const confirmInput = $('crypto-passphrase-confirm');
      const errEl = $('crypto-dialog-error');
      $('crypto-dialog-title').textContent = title;
      $('crypto-dialog-message').textContent = message;
      passInput.value = '';
      confirmInput.value = '';
      errEl.textContent = '';
      confirmWrap.hidden = !requireConfirm;

      const cleanup = result => {
        $('crypto-dialog-ok').removeEventListener('click', onOk);
        $('crypto-dialog-cancel').removeEventListener('click', onCancel);
        dialog.removeEventListener('cancel', onCancel);
        if (dialog.open) dialog.close();
        resolve(result);
      };
      const onOk = () => {
        const pass = passInput.value;
        if (!pass || pass.length < 4) {
          errEl.textContent = 'Enter a passphrase of at least 4 characters.';
          passInput.focus();
          return;
        }
        if (requireConfirm && pass !== confirmInput.value) {
          errEl.textContent = 'Passphrases do not match.';
          confirmInput.focus();
          return;
        }
        cleanup(pass);
      };
      const onCancel = e => {
        if (e && e.preventDefault) e.preventDefault();
        cleanup(null);
      };
      $('crypto-dialog-ok').addEventListener('click', onOk);
      $('crypto-dialog-cancel').addEventListener('click', onCancel);
      dialog.addEventListener('cancel', onCancel);
      dialog.showModal();
      passInput.focus();
    });
  }

  // ---- Primary Metronome + Large Single Cue Above Circle ----

  function resolveCueStopIndex(frame) {
    const palace = activePalace();
    const cue = frame && frame.cue;
    if (!cue) return -1;
    if (cue.stop === 'target') {
      const idx = palace.stops.findIndex(s => s.id === activeStop().id);
      return idx >= 0 ? idx : 0;
    }
    if (typeof cue.stop === 'number' && cue.stop >= 0 && cue.stop < palace.stops.length) {
      return cue.stop;
    }
    return -1;
  }

  function isPalaceCbt(palace) {
    const pMeta = L.ensurePalaceMeta(practice, palace.id);
    return pMeta.stageTag === 'cbt' || /cbt/i.test(palace.name);
  }

  function renderPrimaryCue(snap) {
    const frame = currentFrame();
    if (!frame) return;
    const cue = frame.cue;
    const step = frame.step;
    const running = snap && snap.status === 'running';
    const paused = snap && snap.status === 'paused';
    const phase = snap && snap.breathPhase;

    // Tiny quiet meta line above the big instruction
    const stageTag = currentStageLabel();
    if (running || paused) {
      $('live-stage-meta').textContent = `${stageTag} · ${step.title} · Breath ${frame.breathNumber} of ${frame.totalBreaths}`;
    } else {
      $('live-stage-meta').textContent = `${stageTag} · ${frame.totalBreaths} breaths · Press Start`;
    }

    // ONE crystal-clear, 7-year-old-simple instruction right above the circle
    let headline = cue.inhale;
    if (running && !isOwnPace()) {
      headline = phase === 'exhale' ? cue.exhale : cue.inhale;
    } else if (paused && !isOwnPace()) {
      headline = phase === 'exhale' ? cue.exhale : cue.inhale;
    } else if (isOwnPace()) {
      headline = cue.own || cue.inhale;
    }
    $('live-cue-headline').textContent = headline;
  }

  function updateOrbVisual(snap) {
    const orb = $('breath-orb');
    const label = $('orb-label');
    const detail = $('orb-detail');
    const status = $('session-status');
    const timeEl = $('session-time');
    const progress = $('session-progress');
    const toggleBtn = $('timer-toggle');

    const totalSec = sessionDurationSeconds();
    const inh = state.settings.inhale || 5;
    const exh = state.settings.exhale || 5;

    if (!snap || snap.status === 'idle') {
      orb.dataset.phase = 'idle';
      orb.style.setProperty('--breath-scale', '0.78');
      orb.style.setProperty('--breath-duration', '0.45s');
      label.textContent = 'Begin';
      detail.textContent = isOwnPace() ? 'Natural breath' : `${inh}s in · ${exh}s out`;
      status.textContent = isOwnPace() ? 'Ready · Own pace' : `Ready · ${inh}s / ${exh}s`;
      timeEl.textContent = C.formatTime(totalSec);
      progress.value = 0;
      toggleBtn.textContent = 'Start';
      return;
    }

    const remaining = Math.ceil(snap.remainingSeconds ?? totalSec);
    timeEl.textContent = C.formatTime(remaining);
    progress.value = Math.round((snap.progress || 0) * 100);

    if (snap.status === 'paused') {
      orb.dataset.phase = 'paused';
      orb.style.setProperty('--breath-duration', '0.35s');
      label.textContent = 'Paused';
      detail.textContent = C.formatTime(remaining) + ' left';
      status.textContent = 'Paused';
      toggleBtn.textContent = 'Resume';
      return;
    }

    if (snap.status === 'completed') {
      orb.dataset.phase = 'completed';
      orb.style.setProperty('--breath-scale', '0.82');
      orb.style.setProperty('--breath-duration', '0.6s');
      label.textContent = 'Done';
      detail.textContent = '0:00';
      status.textContent = 'Complete';
      toggleBtn.textContent = 'Start';
      return;
    }

    toggleBtn.textContent = 'Pause';
    if (isOwnPace()) {
      orb.dataset.phase = 'own';
      orb.style.setProperty('--breath-scale', '0.88');
      orb.style.setProperty('--breath-duration', '1.2s');
      label.textContent = 'Breathe';
      detail.textContent = 'Tap Next when ready';
      status.textContent = 'Natural pace';
      return;
    }

    const inhaling = snap.breathPhase === 'inhale';
    const secLeft = Math.max(1, Math.ceil(snap.breathRemaining || 0));
    orb.dataset.phase = inhaling ? 'inhale' : 'exhale';
    orb.style.setProperty('--breath-scale', inhaling ? '1' : '0.68');
    orb.style.setProperty('--breath-duration', `${inhaling ? inh : exh}s`);
    label.textContent = inhaling ? 'Inhale' : 'Exhale';
    detail.textContent = `${secLeft}s`;
    status.textContent = `${inhaling ? 'Inhale' : 'Exhale'} · ${inh}s / ${exh}s`;
  }

  // ---- Drawer: Mode Bar, Stage Bar, Detailed Guide, Live Route ----

  function renderModeAndStageBar() {
    const modeId = state.settings.mode;
    const modeDef = CUR.MODES.find(m => m.id === modeId) || CUR.MODES[0];

    document.querySelectorAll('#practice-modes button[data-mode]').forEach(btn => {
      btn.setAttribute('aria-selected', btn.dataset.mode === modeId ? 'true' : 'false');
    });

    const stageWrap = $('stage-bar-wrap');
    const modeDesc = $('mode-description');
    if (modeId === 'build') {
      if (stageWrap) stageWrap.hidden = false;
      if (modeDesc) modeDesc.hidden = true;
      const stageId = practice.preferences.masteryStage || 'A';
      const stageDef = CUR.STAGES.find(s => s.id === stageId) || CUR.STAGES[0];
      document.querySelectorAll('#stage-bar button[data-stage]').forEach(btn => {
        btn.setAttribute('aria-selected', btn.dataset.stage === stageId ? 'true' : 'false');
      });
      if ($('stage-summary')) {
        $('stage-summary').textContent = `${stageDef.code} — ${stageDef.summary}`;
      }
    } else {
      if (stageWrap) stageWrap.hidden = true;
      if (modeDesc) {
        modeDesc.hidden = false;
        modeDesc.textContent = modeDef.description;
      }
    }
  }

  function renderDrawerGuide(snap) {
    const frame = currentFrame();
    if (!frame) return;
    const step = frame.step;
    const cue = frame.cue;
    const palace = activePalace();
    const modeId = state.settings.mode;
    const stopIdx = resolveCueStopIndex(frame);
    const concealed = Boolean(cue && cue.concealStops);

    // Location banner inside drawer
    const banner = $('active-location-banner');
    const kicker = $('location-banner-kicker');
    const bannerName = $('location-banner-name');
    const openCbtBtn = $('open-cbt-palace');

    if (banner) {
      banner.dataset.mode = modeId;
      banner.dataset.concealed = concealed ? 'true' : 'false';
    }
    if (openCbtBtn) {
      openCbtBtn.hidden = !(modeId === 'reflect' && !isPalaceCbt(palace));
    }

    if (modeId === 'observe') {
      kicker.textContent = 'Vipassana interval';
      bannerName.textContent = 'Imagery released · Direct bodily awareness';
    } else if (concealed) {
      kicker.textContent = 'Recall from memory';
      bannerName.textContent = stopIdx >= 0
        ? `Stop ${stopIdx + 1} of ${palace.stops.length} · Name hidden`
        : 'All stop labels hidden · Recall unaided';
    } else if (stopIdx >= 0 && palace.stops[stopIdx]) {
      kicker.textContent = `Active stop ${stopIdx + 1} of ${palace.stops.length}`;
      bannerName.textContent = palace.stops[stopIdx].name;
    } else {
      kicker.textContent = `Active palace · ${palace.stops.length} stops`;
      bannerName.textContent = palace.name;
    }

    // 8-Breath tracker inside drawer
    const eightBar = $('eight-breath-bar');
    const hasEightBreath = Boolean(cue && cue.breathOf8);
    if (eightBar) {
      eightBar.hidden = !hasEightBreath;
      if (hasEightBreath) {
        $('breath-of-eight-badge').textContent = `Breath ${cue.breathOf8} of 8`;
        const order = ['locate', 'feel', 'bind', 'retrieve'];
        const activePos = order.indexOf(cue.phase);
        eightBar.querySelectorAll('li[data-phase]').forEach(li => {
          const pIdx = order.indexOf(li.dataset.phase);
          if (pIdx === activePos) li.dataset.state = 'active';
          else if (pIdx < activePos) li.dataset.state = 'done';
          else li.dataset.state = 'pending';
        });
      }
    }

    $('step-number').textContent = `Part ${frame.stepIndex + 1} of ${frame.totalSteps}`;
    $('guide-progress').textContent = `Breath ${frame.breathNumber} of ${frame.totalBreaths}`;
    $('step-title').textContent = step.title;
    $('step-prompt').textContent = step.prompt;
    $('step-detail').textContent = step.detail || '';

    const running = snap && snap.status === 'running';
    const phase = snap && snap.breathPhase;
    if (running && !isOwnPace() && phase === 'inhale') {
      $('cue-label').textContent = 'Inhale';
      $('step-cue').textContent = cue.inhale;
    } else if (running && !isOwnPace() && phase === 'exhale') {
      $('cue-label').textContent = 'Exhale';
      $('step-cue').textContent = cue.exhale;
    } else {
      $('cue-label').textContent = 'Inhale → Exhale';
      $('step-cue').textContent = `In: ${cue.inhale}  Out: ${cue.exhale}`;
    }

    const exBox = $('step-example-box');
    const exText = $('step-example');
    if (step.example) {
      exBox.hidden = false;
      exText.textContent = step.example;
    } else {
      exBox.hidden = true;
    }

    // Part jump dots
    const dots = $('step-dots');
    if (dots.childElementCount !== frame.totalSteps) {
      dots.innerHTML = '';
      for (let i = 0; i < frame.totalSteps; i++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', `Jump to part ${i + 1}: ${course[i].title}`);
        b.addEventListener('click', () => {
          const slots = CUR.flattenCourse(course);
          const first = slots.find(s => s.stepIndex === i);
          if (first) {
            breathOffset = first.globalIndex * (practice.preferences.cuePace || 1);
            renderAllGuide(clock ? clock.snapshot() : null);
          }
        });
        dots.appendChild(b);
      }
    }
    Array.from(dots.children).forEach((b, i) => {
      b.setAttribute('aria-current', i === frame.stepIndex ? 'step' : 'false');
    });

    const holdBtn = $('guide-hold');
    holdBtn.setAttribute('aria-pressed', held ? 'true' : 'false');
    holdBtn.textContent = held ? 'Resume auto-advance' : 'Hold this breath';

    $('step-prev').disabled = breathOffset <= 0;
    $('step-next').disabled = frame.breathNumber >= frame.totalBreaths;
    $('guide-status').textContent = held
      ? 'Paused on this instruction. Click Resume auto-advance when ready.'
      : `Automatically advances every ${practice.preferences.cuePace || 1} breath${(practice.preferences.cuePace || 1) > 1 ? 's' : ''}.`;

    renderLiveRouteStrip(stopIdx, concealed);
  }

  function renderAllGuide(snap) {
    renderPrimaryCue(snap);
    renderDrawerGuide(snap);
  }

  function renderLiveRouteStrip(activeIdx, concealed) {
    const palace = activePalace();
    const targetStop = activeStop();
    const kindLabel = palace.kind === 'extend' ? 'Extended annex' : palace.kind === 'imagined' ? 'Imaginary palace' : 'Familiar place';
    $('live-route-title').textContent = `${palace.name} · ${kindLabel} (${palace.stops.length} stops)`;

    const strip = $('live-route-strip');
    strip.innerHTML = '';
    palace.stops.forEach((stop, i) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'live-route-stop';
      btn.dataset.active = i === activeIdx ? 'true' : 'false';
      btn.dataset.target = stop.id === targetStop.id ? 'true' : 'false';
      const label = concealed ? `Stop ${i + 1} (hidden)` : stop.name;
      const dot = L.hasStopContent(stop) ? '<span class="stop-dot" title="Encoded"></span>' : '';
      btn.innerHTML = `<span class="stop-idx">${i + 1}</span><span>${escapeHtml(label)}</span>${dot}`;
      btn.addEventListener('click', () => {
        selectedStopId = stop.id;
        revealed = false;
        rebuildCourse(false);
        renderAllGuide(clock ? clock.snapshot() : null);
        renderPalace();
      });
      li.appendChild(btn);
      strip.appendChild(li);
    });
  }

  // ---- Automatic Exact Breath-Synced Clock Loop ----

  function pulseBellIcon() {
    const btn = $('quick-bell');
    if (!btn) return;
    btn.classList.remove('is-ringing');
    void btn.offsetWidth;
    btn.classList.add('is-ringing');
    clearTimeout(bellTimer);
    bellTimer = setTimeout(() => btn.classList.remove('is-ringing'), 650);
  }

  function advanceToNextStageAutomatically() {
    const next = CUR.nextStageInPath(state.settings.mode, practice.preferences.masteryStage);
    if (!next) return false;
    state.settings.mode = next.mode;
    practice.preferences.masteryStage = next.stage;
    saveAll();
    renderModeAndStageBar();
    rebuildCourse(true);
    if (practice.preferences.stageChime && state.settings.bell) {
      audio.transition();
    }
    if (voice && practice.preferences.voice !== 'off') {
      const f = currentFrame();
      voice.announceStage(currentStageLabel(), f ? f.cue.inhale : '');
    }
    return true;
  }

  function onClockTick(snap) {
    if (!snap) return;

    if (snap.status === 'running' && !isOwnPace()) {
      const phaseChanged = snap.breathPhaseIndex !== lastBreathPhaseIndex;
      const cycleAdvanced = lastBreathCycleIndex !== -1 && snap.breathCycleIndex > lastBreathCycleIndex;

      if (cycleAdvanced && !held) {
        breathOffset += (snap.breathCycleIndex - lastBreathCycleIndex);
        const frame = currentFrame();
        if (frame && frame.done) {
          if (autoContinueStages && !exactStageMode) {
            if (!advanceToNextStageAutomatically()) {
              breathOffset = 0; // loop gently if full path finished with time left
            }
          }
        }
      }

      if (phaseChanged) {
        lastBreathPhaseIndex = snap.breathPhaseIndex;
        lastBreathCycleIndex = snap.breathCycleIndex;

        if (state.settings.bell) {
          audio.cue(snap.breathPhase === 'inhale', true);
          pulseBellIcon();
        }

        const frame = currentFrame();
        if (frame) {
          if (lastStepIndex !== -1 && frame.stepIndex !== lastStepIndex) {
            if (practice.preferences.stageChime && state.settings.bell) {
              audio.transition();
            }
            if (voice && practice.preferences.voice !== 'off') {
              voice.announceStage(frame.step.title, frame.cue.inhale);
            }
          } else if (voice && practice.preferences.voice === 'all') {
            const spoken = snap.breathPhase === 'exhale' ? frame.cue.exhale : frame.cue.inhale;
            voice.announceCue(spoken);
          }
          lastStepIndex = frame.stepIndex;
        }

        renderAllGuide(snap);
      }
    }

    updateOrbVisual(snap);
  }

  function onSessionComplete() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    audio.complete();
    audio.stop();
    if (voice) voice.stop();
    updateOrbVisual(clock ? clock.snapshot() : null);

    const next = CUR.nextStageInPath(state.settings.mode, practice.preferences.masteryStage);
    const comp = $('session-completion');
    if (comp) {
      comp.hidden = false;
      const stageLabel = currentStageLabel();
      $('completion-heading').textContent = `${stageLabel} complete.`;
      $('live-stage-meta').textContent = `${stageLabel} · Complete`;
      $('live-cue-headline').textContent = next ? 'Well done. Ready for the next stage.' : 'Well done. Return gently to the room.';

      const nextBtn = $('completion-next-stage');
      if (next) {
        nextBtn.hidden = false;
        const nextName = next.mode === 'build'
          ? (CUR.STAGES.find(s => s.id === next.stage)?.shortLabel || `Stage ${next.stage}`)
          : (CUR.MODES.find(m => m.id === next.mode)?.label || 'Next stage');
        nextBtn.textContent = `Start ${nextName}`;
        $('completion-copy').textContent = `Next up: ${nextName}. Press Start when ready, or open your palaces to save a note.`;
      } else {
        nextBtn.hidden = true;
        $('completion-copy').textContent = 'You completed the full cycle. Open your palaces to note any memories or insights.';
      }
    }
  }

  function tickLoop() {
    if (!clock) return;
    const snap = clock.snapshot();
    if (snap.status === 'running') {
      clock.tick();
      rafId = requestAnimationFrame(tickLoop);
    }
  }

  function startSession() {
    $('session-completion').hidden = true;
    rebuildCourse(true);
    held = false;
    lastBreathPhaseIndex = -1;
    lastBreathCycleIndex = 0;
    lastStepIndex = 0;

    const duration = sessionDurationSeconds();
    const inh = isOwnPace() ? 5 : (state.settings.inhale || 5);
    const exh = isOwnPace() ? 5 : (state.settings.exhale || 5);

    clock = new EX.ExerciseClock({
      exercise: 'stream',
      duration,
      inhaleSeconds: inh,
      exhaleSeconds: exh,
      onTick: onClockTick,
      onComplete: onSessionComplete
    });

    audio.start({
      frequency: state.settings.ambient ? (state.settings.frequency || 10) : 0,
      bellVolume: state.settings.bell ? (state.settings.volume ?? 0.85) : 0,
      ambientVolume: state.settings.ambient ? practice.preferences.ambientVolume : 0
    });

    clock.start();
    const snap = clock.snapshot();
    onClockTick(snap);
    if (voice && practice.preferences.voice !== 'off') {
      const f = currentFrame();
      if (f) voice.announceStage(f.step.title, f.cue.inhale);
    }
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(tickLoop);
  }

  function toggleSession() {
    if (!clock) {
      startSession();
      return;
    }
    const snap = clock.snapshot();
    if (snap.status === 'running') {
      clock.pause();
      cancelAnimationFrame(rafId);
      rafId = 0;
      audio.stop();
      if (voice) voice.stop();
      updateOrbVisual(clock.snapshot());
      renderAllGuide(clock.snapshot());
    } else if (snap.status === 'paused') {
      audio.start({
        frequency: state.settings.ambient ? (state.settings.frequency || 10) : 0,
        bellVolume: state.settings.bell ? (state.settings.volume ?? 0.85) : 0,
        ambientVolume: state.settings.ambient ? practice.preferences.ambientVolume : 0
      });
      clock.resume();
      updateOrbVisual(clock.snapshot());
      renderAllGuide(clock.snapshot());
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(tickLoop);
    } else {
      startSession();
    }
  }

  function endSession() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    if (clock) {
      clock.end();
      clock = null;
    }
    audio.stop();
    if (voice) voice.stop();
    held = false;
    lastBreathPhaseIndex = -1;
    lastBreathCycleIndex = -1;
    $('session-completion').hidden = true;
    rebuildCourse(true);
    updateOrbVisual(null);
    renderAllGuide(null);
  }

  // ---- Rhythm & Audio Controls Sync ----

  function currentRhythmPreset() {
    if (state.settings.rhythm === 'own') return 'own';
    const key = `${state.settings.inhale || 5}-${state.settings.exhale || 5}`;
    return ['4-4', '4-6', '5-5', '6-6'].includes(key) ? key : 'custom';
  }

  function syncSettingsUI() {
    $('session-length').value = exactStageMode ? '0' : String(state.settings.minutes || 10);
    const preset = currentRhythmPreset();
    $('breathing-rhythm').value = preset;
    $('inhale-seconds').value = String(state.settings.inhale || 5);
    $('exhale-seconds').value = String(state.settings.exhale || 5);
    const own = state.settings.rhythm === 'own';
    $('inhale-seconds').disabled = own;
    $('exhale-seconds').disabled = own;
    $('cue-pace').value = String(practice.preferences.cuePace || 1);
    $('auto-advance-stages').checked = autoContinueStages;

    $('bell-enabled').checked = Boolean(state.settings.bell);
    $('stage-chime-enabled').checked = Boolean(practice.preferences.stageChime);
    $('ambient-enabled').checked = Boolean(state.settings.ambient);
    $('ambient-frequency').value = String(state.settings.frequency || 10);
    $('bell-volume').value = String(Math.round((state.settings.volume ?? 0.85) * 100));
    $('ambient-volume').value = String(Math.round((practice.preferences.ambientVolume ?? 0.75) * 100));
    $('voice-mode').value = practice.preferences.voice || 'off';
    $('voice-rate').value = String(Math.round((practice.preferences.voiceRate ?? 0.9) * 100));

    $('quick-bell').setAttribute('aria-pressed', state.settings.bell ? 'true' : 'false');
    $('quick-bell-label').textContent = state.settings.bell ? 'Bell on' : 'Bell off';

    const inh = state.settings.inhale || 5;
    const exh = state.settings.exhale || 5;
    const pace = practice.preferences.cuePace || 1;
    $('rhythm-note').textContent = own
      ? 'Natural breath · advance instructions manually in the panel below'
      : `${inh}s in · ${exh}s out · ${pace} breath${pace > 1 ? 's' : ''} per instruction`;
  }

  function applyRhythmSettings() {
    const lengthChoice = Number($('session-length').value);
    if (lengthChoice === 0) {
      exactStageMode = true;
    } else {
      exactStageMode = false;
      state.settings.minutes = Math.max(1, Math.min(60, lengthChoice || 10));
    }

    const choice = $('breathing-rhythm').value;
    let inh = Math.max(2, Math.min(12, Math.round(Number($('inhale-seconds').value) || 5)));
    let exh = Math.max(2, Math.min(12, Math.round(Number($('exhale-seconds').value) || 5)));

    if (choice === '4-4') { inh = 4; exh = 4; }
    else if (choice === '4-6') { inh = 4; exh = 6; }
    else if (choice === '5-5') { inh = 5; exh = 5; }
    else if (choice === '6-6') { inh = 6; exh = 6; }

    state.settings.rhythm = choice === 'own' ? 'own' : 'paced';
    state.settings.inhale = inh;
    state.settings.exhale = exh;
    practice.preferences.cuePace = Math.max(1, Math.min(3, Number($('cue-pace').value) || 1));

    saveAll();
    syncSettingsUI();

    if (clock && clock.snapshot().status === 'running') {
      if (!isOwnPace()) clock.setBreathTiming(inh, exh);
      $('timer-message').textContent = 'Rhythm updated smoothly.';
    } else {
      updateOrbVisual(clock ? clock.snapshot() : null);
      $('timer-message').textContent = 'Rhythm saved.';
    }
    renderAllGuide(clock ? clock.snapshot() : null);
  }

  // ---- Palace, Spatial SVG Map, Route Check, 5-Element Card, Entrance Hall ----

  function renderPresetOptions() {
    const sel = $('preset-select');
    if (!sel || sel.options.length > 0) return;
    CUR.PALACE_PRESETS.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.label;
      sel.appendChild(opt);
    });
  }

  function renderDueBanner() {
    const due = L.getDueStops(state, practice, Date.now());
    const banner = $('due-banner');
    if (!due.length) {
      banner.hidden = true;
      return;
    }
    banner.hidden = false;
    $('due-banner-text').textContent = due.length === 1
      ? `1 memory stop is due for delayed recall: “${due[0].stop.name}” in ${due[0].palace.name}.`
      : `${due.length} memory stops are due for delayed recall across your palaces.`;
  }

  function renderSpatialMap(palace) {
    const container = $('palace-map');
    const stops = palace.stops;
    const concealed = Boolean(routeCheck);
    const spacing = 148;
    const padX = 76;
    const width = Math.max(460, padX * 2 + Math.max(0, stops.length - 1) * spacing);
    const height = 116;
    const y = 48;

    const edges = [];
    for (let i = 0; i < stops.length - 1; i++) {
      const x1 = padX + i * spacing;
      const x2 = padX + (i + 1) * spacing;
      const isInventedEdge = palace.kind === 'extend' && i >= Math.floor(stops.length / 2) - 1;
      edges.push(`<line class="route-edge${isInventedEdge ? ' route-edge-invented' : ''}" x1="${x1 + 20}" y1="${y}" x2="${x2 - 20}" y2="${y}" />`);
    }

    const nodes = stops.map((stop, i) => {
      const cx = padX + i * spacing;
      const sMeta = L.ensureStopMeta(practice, stop.id);
      const filled = L.hasStopContent(stop);
      const dueState = filled ? L.describeDueState(sMeta.review, Date.now()) : { status: 'empty', label: '' };
      const selected = stop.id === activeStop().id;
      const showLabel = !concealed || (routeCheck && routeCheck.revealed[i]);
      const shortName = showLabel
        ? (stop.name.length > 18 ? stop.name.slice(0, 17) + '…' : stop.name)
        : `Stop ${i + 1} (?)`;
      const statusText = !showLabel ? 'hidden'
        : dueState.status === 'due' ? 'due now'
          : filled ? (sMeta.identityArea || 'encoded')
            : 'empty';

      return `
        <g class="route-node" data-stop-id="${escapeHtml(stop.id)}" data-selected="${selected}" data-filled="${filled}" data-due="${dueState.status === 'due'}" tabindex="0" role="button" aria-label="Stop ${i + 1}: ${escapeHtml(showLabel ? stop.name : 'hidden')}">
          <circle class="route-node-ring" cx="${cx}" cy="${y}" r="22"></circle>
          <circle class="route-node-circle" cx="${cx}" cy="${y}" r="17"></circle>
          <text class="route-node-num" x="${cx}" y="${y}">${i + 1}</text>
          <text class="route-node-label" x="${cx}" y="${y + 34}">${escapeHtml(shortName)}</text>
          <text class="route-node-status" x="${cx}" y="${y + 50}">${escapeHtml(statusText)}</text>
        </g>`;
    });

    container.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Ordered spatial route for ${escapeHtml(palace.name)}">${edges.join('')}${nodes.join('')}</svg>`;

    container.querySelectorAll('.route-node').forEach(node => {
      const select = () => {
        selectedStopId = node.dataset.stopId;
        revealed = false;
        rebuildCourse(false);
        renderAllGuide(clock ? clock.snapshot() : null);
        renderPalace();
      };
      node.addEventListener('click', select);
      node.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          select();
        }
      });
    });
  }

  function renderRouteCheck(palace) {
    const panel = $('route-check-panel');
    const toggleBtn = $('toggle-route-check');
    if (!routeCheck) {
      panel.hidden = true;
      toggleBtn.setAttribute('aria-pressed', 'false');
      toggleBtn.textContent = 'Test route from memory';
      return;
    }

    panel.hidden = false;
    toggleBtn.setAttribute('aria-pressed', 'true');
    toggleBtn.textContent = 'Exit route test';

    const list = $('route-check-list');
    list.innerHTML = '';
    palace.stops.forEach((stop, i) => {
      const li = document.createElement('li');
      const isRevealed = routeCheck.revealed[i];
      const mark = routeCheck.checked[i];

      const label = document.createElement('span');
      label.className = 'route-check-item-label';
      label.textContent = isRevealed
        ? `${i + 1}. ${stop.name}${mark ? (mark === 'recalled' ? ' ✓' : ' (peeked)') : ''}`
        : `${i + 1}. [Recall this spot first]`;

      const actions = document.createElement('div');
      actions.className = 'route-check-item-actions';

      if (!isRevealed) {
        const revBtn = document.createElement('button');
        revBtn.type = 'button';
        revBtn.className = 'button button-compact';
        revBtn.textContent = 'Reveal';
        revBtn.addEventListener('click', () => {
          routeCheck = L.revealRouteStop(routeCheck, i);
          renderPalace();
        });
        actions.appendChild(revBtn);
      } else {
        const okBtn = document.createElement('button');
        okBtn.type = 'button';
        okBtn.className = 'button button-compact' + (mark === 'recalled' ? ' primary' : '');
        okBtn.textContent = 'Recalled';
        okBtn.addEventListener('click', () => {
          routeCheck = L.markRouteStop(routeCheck, i, 'recalled');
          renderPalace();
        });
        const peekBtn = document.createElement('button');
        peekBtn.type = 'button';
        peekBtn.className = 'button button-compact';
        peekBtn.textContent = 'Peeked';
        peekBtn.addEventListener('click', () => {
          routeCheck = L.markRouteStop(routeCheck, i, 'peeked');
          renderPalace();
        });
        actions.appendChild(okBtn);
        actions.appendChild(peekBtn);
      }

      li.appendChild(label);
      li.appendChild(actions);
      list.appendChild(li);
    });

    $('route-check-complete').disabled = !routeCheck.completed;
    $('route-check-status').textContent = routeCheck.completed
      ? (L.routeCheckPassed(routeCheck)
        ? 'All stops recalled cleanly in order! Mark verified to log this check.'
        : 'Route walk finished. Walk any peeked stops once more on the breath.')
      : 'Picture each stop in order before revealing it, then mark Recalled or Peeked.';
  }

  function renderStopCards(palace) {
    const wrap = $('palace-stops');
    wrap.innerHTML = '';
    const concealed = Boolean(routeCheck);
    palace.stops.forEach((stop, i) => {
      const sMeta = L.ensureStopMeta(practice, stop.id);
      const filled = L.hasStopContent(stop);
      const due = filled ? L.describeDueState(sMeta.review, Date.now()) : null;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'palace-stop';
      btn.setAttribute('aria-pressed', stop.id === activeStop().id ? 'true' : 'false');
      const nameText = concealed && !routeCheck.revealed[i] ? `Stop ${i + 1} (hidden)` : stop.name;
      const cuePreview = concealed ? 'Route check active'
        : stop.cue ? (stop.cue.length > 48 ? stop.cue.slice(0, 47) + '…' : stop.cue)
          : (filled ? 'Memory encoded' : 'Empty stop');
      const statusBadge = due && due.status === 'due' ? ' · Due' : sMeta.identityArea ? ` · ${sMeta.identityArea}` : '';

      btn.innerHTML = `
        <span class="stop-index">Stop ${i + 1}${escapeHtml(statusBadge)}</span>
        <strong class="stop-name">${escapeHtml(nameText)}</strong>
        <span class="stop-preview">${escapeHtml(cuePreview)}</span>`;
      btn.addEventListener('click', () => {
        selectedStopId = stop.id;
        revealed = false;
        rebuildCourse(false);
        renderAllGuide(clock ? clock.snapshot() : null);
        renderPalace();
      });
      wrap.appendChild(btn);
    });
  }

  function renderSelectedStopDetails(palace, stop) {
    const idx = palace.stops.findIndex(s => s.id === stop.id);
    const sMeta = L.ensureStopMeta(practice, stop.id);
    const filled = L.hasStopContent(stop);
    const due = filled ? L.describeDueState(sMeta.review, Date.now()) : null;

    $('current-stop-label').textContent = `Stop ${idx + 1} · ${stop.name}`;
    $('stop-review-badge').textContent = due
      ? `${due.label}${sMeta.review.attempts ? ` · ${sMeta.review.attempts} recall checks` : ''}`
      : 'No memory encoded at this stop yet.';

    const revBtn = $('reveal-reminder');
    revBtn.setAttribute('aria-expanded', revealed ? 'true' : 'false');
    revBtn.textContent = revealed ? 'Hide stored memory' : 'Reveal stored memory';
    revBtn.disabled = !filled;

    const revealBox = $('memory-reveal');
    const assessBox = $('recall-assess');
    if (revealed && filled) {
      revealBox.hidden = false;
      const rows = [];
      if (sMeta.identityArea) rows.push(['Identity area', sMeta.identityArea]);
      if (stop.cue) rows.push(['Mnemonic symbol', stop.cue]);
      if (stop.event) rows.push(['Real event', stop.event]);
      if (sMeta.feelingThen) rows.push(['Feeling then', sMeta.feelingThen]);
      if (stop.meaning) rows.push(['Grounded meaning', stop.meaning]);
      if (stop.action) rows.push(['Next action', stop.action]);
      if (sMeta.uncertaintyNote) rows.push(['Uncertain / open', sMeta.uncertaintyNote]);
      revealBox.innerHTML = `<dl>${rows.map(([k, v]) => `<dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd>`).join('')}</dl>`;

      assessBox.hidden = false;
      const dueStops = L.getDueStops(state, practice, Date.now()).filter(d => d.stop.id !== stop.id);
      $('next-due-stop').hidden = dueStops.length === 0;
    } else {
      revealBox.hidden = true;
      assessBox.hidden = true;
    }

    $('note-area').value = sMeta.identityArea || '';
    $('note-date').value = sMeta.eventDate || '';
    $('note-certainty').value = sMeta.certainty || '';
    $('note-cue').value = stop.cue || '';
    $('note-event').value = stop.event || '';
    $('note-feeling-then').value = sMeta.feelingThen || '';
    $('note-meaning').value = stop.meaning || '';
    $('note-action').value = stop.action || '';
    $('note-uncertainty').value = sMeta.uncertaintyNote || '';

    $('meaning-history-count').textContent = String(sMeta.meaningHistory.length);
    const mhList = $('meaning-history-list');
    mhList.innerHTML = sMeta.meaningHistory.length
      ? sMeta.meaningHistory.slice().reverse().map(item =>
        `<li><time>${escapeHtml(formatShortDate(item.recordedAt) || 'Earlier')}</time>${escapeHtml(item.text)}</li>`
      ).join('')
      : '<li class="micro">No archived meanings yet.</li>';

    const alList = $('action-log-list');
    alList.innerHTML = sMeta.actionLog.length
      ? sMeta.actionLog.slice().reverse().map(item =>
        `<li><span class="history-meta">${escapeHtml(item.status.toUpperCase())} · ${escapeHtml(formatShortDate(item.triedAt))}</span>${escapeHtml(item.outcome || item.action)}</li>`
      ).join('')
      : '<li class="micro">No real-world outcomes logged yet.</li>';
  }

  function renderRouteEditor(palace) {
    const pMeta = L.ensurePalaceMeta(practice, palace.id);
    $('palace-name').value = palace.name;
    $('palace-door-symbol').value = pMeta.doorSymbol || '';
    $('palace-purpose').value = pMeta.purpose || '';

    const list = $('stop-editors');
    list.innerHTML = '';
    palace.stops.forEach((stop, i) => {
      const row = document.createElement('div');
      row.className = 'stop-editor';

      const input = document.createElement('input');
      input.type = 'text';
      input.value = stop.name;
      input.setAttribute('aria-label', `Stop ${i + 1} name`);
      input.addEventListener('input', () => {
        stop.name = input.value.trim() || `Stop ${i + 1}`;
        saveAll();
        rebuildCourse(false);
        renderAllGuide(clock ? clock.snapshot() : null);
        renderSpatialMap(palace);
        renderStopCards(palace);
        $('current-stop-label').textContent = `Stop ${palace.stops.findIndex(s => s.id === activeStop().id) + 1} · ${activeStop().name}`;
      });

      const actions = document.createElement('div');
      actions.className = 'stop-editor-actions';

      const up = document.createElement('button');
      up.type = 'button';
      up.className = 'text-button';
      up.textContent = 'Up';
      up.disabled = i === 0;
      up.addEventListener('click', () => {
        const tmp = palace.stops[i - 1];
        palace.stops[i - 1] = stop;
        palace.stops[i] = tmp;
        saveAll();
        rebuildCourse(false);
        renderAllGuide(clock ? clock.snapshot() : null);
        renderPalace();
      });

      const down = document.createElement('button');
      down.type = 'button';
      down.className = 'text-button';
      down.textContent = 'Down';
      down.disabled = i === palace.stops.length - 1;
      down.addEventListener('click', () => {
        const tmp = palace.stops[i + 1];
        palace.stops[i + 1] = stop;
        palace.stops[i] = tmp;
        saveAll();
        rebuildCourse(false);
        renderAllGuide(clock ? clock.snapshot() : null);
        renderPalace();
      });

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'text-button';
      remove.textContent = 'Remove';
      remove.disabled = palace.stops.length <= 2;
      remove.addEventListener('click', () => {
        palace.stops.splice(i, 1);
        delete practice.stops[stop.id];
        if (selectedStopId === stop.id) selectedStopId = palace.stops[0].id;
        saveAll();
        rebuildCourse(false);
        renderAllGuide(clock ? clock.snapshot() : null);
        renderPalace();
      });

      actions.append(up, down, remove);
      row.append(input, actions);
      list.appendChild(row);
    });

    $('delete-palace').disabled = state.palaces.length <= 1;
  }

  function renderEntranceHall() {
    $('palace-count').textContent = String(state.palaces.length);
    const container = $('palace-index-list');
    container.innerHTML = '';
    const now = Date.now();

    state.palaces.forEach(p => {
      const pMeta = L.ensurePalaceMeta(practice, p.id);
      const stats = L.getPalaceStats(p, practice, now);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'palace-index-row';
      btn.dataset.active = p.id === state.activePalaceId ? 'true' : 'false';

      const emblem = pMeta.doorSymbol ? `Door · ${pMeta.doorSymbol}` : (pMeta.stageTag ? `Stage ${pMeta.stageTag.toUpperCase()}` : p.kind);
      const kindText = p.kind === 'extend' ? 'Extended annex' : p.kind === 'imagined' ? 'Imaginary palace' : 'Familiar place';

      btn.innerHTML = `
        <div class="palace-door-top">
          <span class="palace-door-name">${escapeHtml(p.name)}</span>
          <span class="palace-door-emblem">${escapeHtml(emblem)}</span>
        </div>
        <span class="palace-door-purpose">${escapeHtml(pMeta.purpose || kindText)}</span>
        <span class="palace-door-stats">${stats.encoded}/${stats.totalStops} encoded · ${stats.dueCount} due · ${stats.routeChecks} route checks</span>`;

      btn.addEventListener('click', () => {
        state.activePalaceId = p.id;
        selectedStopId = p.stops[0] ? p.stops[0].id : '';
        revealed = false;
        routeCheck = null;
        saveAll();
        rebuildCourse(true);
        updateOrbVisual(clock ? clock.snapshot() : null);
        renderAllGuide(clock ? clock.snapshot() : null);
        renderPalace();
      });
      container.appendChild(btn);
    });
  }

  function renderPalace() {
    const palace = activePalace();
    const stop = activeStop();
    const pMeta = L.ensurePalaceMeta(practice, palace.id);
    const stats = L.getPalaceStats(palace, practice, Date.now());

    renderPresetOptions();
    renderDueBanner();

    const sel = $('palace-select');
    sel.innerHTML = '';
    state.palaces.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      sel.appendChild(opt);
    });
    sel.value = palace.id;
    $('place-kind').value = palace.kind;

    const kindDesc = palace.kind === 'familiar'
      ? 'Familiar place — minimal effort so attention stays on vivid images and memories.'
      : palace.kind === 'extend'
        ? 'Extended annex — starts in a familiar room and opens into invented stops.'
        : 'Wholly imaginary palace — anchored by its named door in your Entrance Hall.';
    $('route-description').textContent = pMeta.purpose ? `${pMeta.purpose} (${kindDesc})` : kindDesc;
    $('palace-stats-line').textContent = `${stats.encoded} of ${stats.totalStops} stops encoded · ${stats.dueCount} due for delayed recall · ${stats.routeChecks} route checks passed${pMeta.doorSymbol ? ` · Entrance Hall door: ${pMeta.doorSymbol}` : ''}`;

    renderSpatialMap(palace);
    renderRouteCheck(palace);
    renderStopCards(palace);
    renderSelectedStopDetails(palace, stop);
    renderRouteEditor(palace);
    renderEntranceHall();
  }

  // ---- Reveal Extra Panel Button ----

  function setDrawerOpen(open, scrollIntoView) {
    const drawer = $('extra-studio-drawer');
    const btn = $('toggle-extra-panel');
    if (!drawer || !btn) return;
    drawer.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.textContent = open
      ? 'Hide instructions, stages & palaces'
      : 'Show instructions, stages & palaces';
    if (open && scrollIntoView) {
      drawer.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  $('toggle-extra-panel').addEventListener('click', () => {
    const isOpen = !$('extra-studio-drawer').hidden;
    setDrawerOpen(!isOpen, !isOpen);
  });

  // ---- Event Wiring ----

  $('auto-advance-stages').addEventListener('change', () => {
    autoContinueStages = $('auto-advance-stages').checked;
  });

  document.querySelectorAll('#practice-modes button[data-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.settings.mode = btn.dataset.mode;
      saveAll();
      renderModeAndStageBar();
      rebuildCourse(true);
      updateOrbVisual(clock ? clock.snapshot() : null);
      renderAllGuide(clock ? clock.snapshot() : null);
    });
  });

  document.querySelectorAll('#stage-bar button[data-stage]').forEach(btn => {
    btn.addEventListener('click', () => {
      practice.preferences.masteryStage = btn.dataset.stage;
      saveAll();
      renderModeAndStageBar();
      rebuildCourse(true);
      updateOrbVisual(clock ? clock.snapshot() : null);
      renderAllGuide(clock ? clock.snapshot() : null);
    });
  });

  $('open-cbt-palace').addEventListener('click', () => {
    let existing = state.palaces.find(p => isPalaceCbt(p));
    if (!existing) {
      const preset = CUR.PALACE_PRESETS.find(p => p.id === 'cbt-palace');
      if (preset) {
        existing = buildPalaceFromPreset(preset);
        state.palaces.push(existing);
        applyPresetMeta(existing, preset);
      }
    }
    if (existing) {
      state.activePalaceId = existing.id;
      selectedStopId = existing.stops[0].id;
      revealed = false;
      routeCheck = null;
      saveAll();
      rebuildCourse(true);
      updateOrbVisual(clock ? clock.snapshot() : null);
      renderAllGuide(clock ? clock.snapshot() : null);
      renderPalace();
    }
  });

  // Manual breath step override inside drawer
  $('step-prev').addEventListener('click', () => {
    const pace = practice.preferences.cuePace || 1;
    breathOffset = Math.max(0, breathOffset - pace);
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  $('step-next').addEventListener('click', () => {
    const frame = currentFrame();
    const pace = practice.preferences.cuePace || 1;
    if (frame && breathOffset + pace < frame.totalBreaths) {
      breathOffset += pace;
    }
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  $('guide-hold').addEventListener('click', () => {
    held = !held;
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  // Metronome & Completion controls
  $('breath-orb').addEventListener('click', toggleSession);
  $('timer-toggle').addEventListener('click', toggleSession);
  $('timer-end').addEventListener('click', endSession);
  $('completion-restart').addEventListener('click', startSession);

  $('completion-next-stage').addEventListener('click', () => {
    if (advanceToNextStageAutomatically()) {
      startSession();
    }
  });

  $('completion-notes').addEventListener('click', () => {
    setDrawerOpen(true, false);
    const palaceSec = $('palace');
    if (palaceSec) palaceSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('quick-bell').addEventListener('click', () => {
    state.settings.bell = !state.settings.bell;
    $('bell-enabled').checked = state.settings.bell;
    audio.bellVolume = state.settings.bell ? (state.settings.volume ?? 0.85) : 0;
    saveAll();
    syncSettingsUI();
    if (state.settings.bell) {
      audio.preview();
      pulseBellIcon();
    }
  });

  $('breathing-rhythm').addEventListener('change', () => {
    const val = $('breathing-rhythm').value;
    if (val === '4-4') { $('inhale-seconds').value = '4'; $('exhale-seconds').value = '4'; }
    else if (val === '4-6') { $('inhale-seconds').value = '4'; $('exhale-seconds').value = '6'; }
    else if (val === '5-5') { $('inhale-seconds').value = '5'; $('exhale-seconds').value = '5'; }
    else if (val === '6-6') { $('inhale-seconds').value = '6'; $('exhale-seconds').value = '6'; }
    const own = val === 'own';
    $('inhale-seconds').disabled = own;
    $('exhale-seconds').disabled = own;
  });

  $('apply-rhythm').addEventListener('click', applyRhythmSettings);

  // Audio & voice controls
  $('bell-enabled').addEventListener('change', () => {
    state.settings.bell = $('bell-enabled').checked;
    audio.bellVolume = state.settings.bell ? (state.settings.volume ?? 0.85) : 0;
    saveAll();
    syncSettingsUI();
  });

  $('stage-chime-enabled').addEventListener('change', () => {
    practice.preferences.stageChime = $('stage-chime-enabled').checked;
    saveAll();
  });

  $('ambient-enabled').addEventListener('change', () => {
    state.settings.ambient = $('ambient-enabled').checked;
    saveAll();
    if (clock && clock.snapshot().status === 'running') {
      audio.start({
        frequency: state.settings.ambient ? (state.settings.frequency || 10) : 0,
        bellVolume: state.settings.bell ? (state.settings.volume ?? 0.85) : 0,
        ambientVolume: state.settings.ambient ? practice.preferences.ambientVolume : 0
      });
    }
  });

  $('ambient-frequency').addEventListener('change', () => {
    state.settings.frequency = Number($('ambient-frequency').value) || 10;
    saveAll();
    if (clock && clock.snapshot().status === 'running' && state.settings.ambient) {
      audio.start({
        frequency: state.settings.frequency,
        bellVolume: state.settings.bell ? (state.settings.volume ?? 0.85) : 0,
        ambientVolume: practice.preferences.ambientVolume
      });
    }
  });

  $('bell-volume').addEventListener('input', () => {
    state.settings.volume = (Number($('bell-volume').value) || 0) / 100;
    audio.bellVolume = state.settings.bell ? state.settings.volume : 0;
    saveAll();
  });

  $('ambient-volume').addEventListener('input', () => {
    const val = (Number($('ambient-volume').value) || 0) / 100;
    practice.preferences.ambientVolume = val;
    audio.setAmbientVolume(val);
    saveAll();
  });

  $('voice-mode').addEventListener('change', () => {
    practice.preferences.voice = $('voice-mode').value;
    if (voice) voice.configure({ mode: practice.preferences.voice, rate: practice.preferences.voiceRate });
    saveAll();
  });

  $('voice-rate').addEventListener('input', () => {
    practice.preferences.voiceRate = (Number($('voice-rate').value) || 90) / 100;
    if (voice) voice.configure({ mode: practice.preferences.voice, rate: practice.preferences.voiceRate });
    saveAll();
  });

  $('test-bell').addEventListener('click', () => {
    audio.bellVolume = state.settings.volume ?? 0.85;
    audio.preview();
    pulseBellIcon();
  });

  $('test-chime').addEventListener('click', () => {
    audio.bellVolume = state.settings.volume ?? 0.85;
    audio.transition();
  });

  $('test-voice').addEventListener('click', () => {
    if (voice) {
      voice.configure({ mode: 'all', rate: practice.preferences.voiceRate });
      voice.test();
      voice.configure({ mode: practice.preferences.voice, rate: practice.preferences.voiceRate });
    }
  });

  // Palace controls & templates
  $('palace-select').addEventListener('change', () => {
    state.activePalaceId = $('palace-select').value;
    selectedStopId = activePalace().stops[0].id;
    revealed = false;
    routeCheck = null;
    saveAll();
    rebuildCourse(true);
    updateOrbVisual(clock ? clock.snapshot() : null);
    renderAllGuide(clock ? clock.snapshot() : null);
    renderPalace();
  });

  $('place-kind').addEventListener('change', () => {
    activePalace().kind = $('place-kind').value;
    saveAll();
    renderPalace();
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  $('create-from-preset').addEventListener('click', () => {
    const presetId = $('preset-select').value;
    const preset = CUR.PALACE_PRESETS.find(p => p.id === presetId);
    if (!preset) return;
    const palace = buildPalaceFromPreset(preset);
    state.palaces.push(palace);
    state.activePalaceId = palace.id;
    selectedStopId = palace.stops[0].id;
    revealed = false;
    routeCheck = null;
    applyPresetMeta(palace, preset);

    if (preset.stageTag === 'cbt') {
      state.settings.mode = 'reflect';
    } else if (['A', 'B', 'C', 'D', 'E'].includes(preset.stageTag)) {
      state.settings.mode = 'build';
      practice.preferences.masteryStage = preset.stageTag;
    }

    saveAll();
    renderModeAndStageBar();
    rebuildCourse(true);
    updateOrbVisual(clock ? clock.snapshot() : null);
    renderAllGuide(clock ? clock.snapshot() : null);
    renderPalace();
  });

  $('new-palace').addEventListener('click', () => {
    const num = state.palaces.length + 1;
    const palace = C.createPalace('imagined', `Imaginary Palace ${num}`);
    palace.stops = [
      C.createStop('Entrance'),
      C.createStop('Landmark 2'),
      C.createStop('Landmark 3'),
      C.createStop('Landmark 4'),
      C.createStop('Landmark 5')
    ];
    state.palaces.push(palace);
    state.activePalaceId = palace.id;
    selectedStopId = palace.stops[0].id;
    revealed = false;
    routeCheck = null;
    const pMeta = L.ensurePalaceMeta(practice, palace.id);
    pMeta.stageTag = 'E';
    pMeta.doorSymbol = `Door ${num}`;
    pMeta.purpose = 'Fresh imaginary palace anchored in the Entrance Hall.';
    saveAll();
    rebuildCourse(true);
    updateOrbVisual(clock ? clock.snapshot() : null);
    renderAllGuide(clock ? clock.snapshot() : null);
    renderPalace();
  });

  $('start-due-review').addEventListener('click', () => {
    const due = L.getDueStops(state, practice, Date.now());
    if (!due.length) return;
    state.activePalaceId = due[0].palace.id;
    selectedStopId = due[0].stop.id;
    revealed = false;
    state.settings.mode = 'recall';
    saveAll();
    renderModeAndStageBar();
    rebuildCourse(true);
    updateOrbVisual(clock ? clock.snapshot() : null);
    renderAllGuide(clock ? clock.snapshot() : null);
    renderPalace();
  });

  $('toggle-route-check').addEventListener('click', () => {
    routeCheck = routeCheck ? null : L.createRouteCheck(activePalace());
    renderPalace();
  });

  $('route-check-complete').addEventListener('click', () => {
    if (!routeCheck || !routeCheck.completed) return;
    const palace = activePalace();
    const pMeta = L.ensurePalaceMeta(practice, palace.id);
    if (L.routeCheckPassed(routeCheck)) {
      pMeta.routeChecks += 1;
      pMeta.lastRouteCheckAt = new Date().toISOString();
    }
    routeCheck = null;
    saveAll();
    renderPalace();
  });

  $('reveal-reminder').addEventListener('click', () => {
    revealed = !revealed;
    renderPalace();
  });

  document.querySelectorAll('#recall-assess button[data-outcome]').forEach(btn => {
    btn.addEventListener('click', () => {
      const stop = activeStop();
      const sMeta = L.ensureStopMeta(practice, stop.id);
      sMeta.review = L.recordRecallOutcome(sMeta.review, btn.dataset.outcome, Date.now());
      saveAll();
      const desc = L.describeDueState(sMeta.review, Date.now());
      $('recall-assess-status').textContent = `Logged “${btn.textContent}”. ${desc.label}.`;
      renderPalace();
    });
  });

  $('next-due-stop').addEventListener('click', () => {
    const stop = activeStop();
    const due = L.getDueStops(state, practice, Date.now()).filter(d => d.stop.id !== stop.id);
    if (!due.length) return;
    state.activePalaceId = due[0].palace.id;
    selectedStopId = due[0].stop.id;
    revealed = false;
    saveAll();
    rebuildCourse(true);
    renderAllGuide(clock ? clock.snapshot() : null);
    renderPalace();
  });

  // 5-Element Emotional Memory Card listeners
  function bindStopField(id, setter) {
    const el = $(id);
    if (!el) return;
    const eventName = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(eventName, () => {
      setter(activeStop(), L.ensureStopMeta(practice, activeStop().id), el.value);
      saveAll();
      renderSpatialMap(activePalace());
      renderStopCards(activePalace());
      renderLiveRouteStrip(resolveCueStopIndex(currentFrame()), Boolean(currentFrame()?.cue?.concealStops));
      renderEntranceHall();
      renderDueBanner();
    });
  }

  bindStopField('note-area', (_, meta, val) => { meta.identityArea = val; });
  bindStopField('note-date', (_, meta, val) => { meta.eventDate = val; });
  bindStopField('note-certainty', (_, meta, val) => { meta.certainty = val; });
  bindStopField('note-cue', (stop, _, val) => { stop.cue = val; });
  bindStopField('note-event', (stop, _, val) => { stop.event = val; });
  bindStopField('note-feeling-then', (_, meta, val) => { meta.feelingThen = val; });
  bindStopField('note-meaning', (stop, _, val) => { stop.meaning = val; });
  bindStopField('note-action', (stop, _, val) => { stop.action = val; });
  bindStopField('note-uncertainty', (_, meta, val) => { meta.uncertaintyNote = val; });

  $('save-meaning-revision').addEventListener('click', () => {
    const stop = activeStop();
    const text = (stop.meaning || '').trim();
    if (!text) return;
    const sMeta = L.ensureStopMeta(practice, stop.id);
    L.addMeaningRevision(sMeta, text, Date.now());
    saveAll();
    renderSelectedStopDetails(activePalace(), stop);
  });

  $('log-action-outcome').addEventListener('click', () => {
    const stop = activeStop();
    const noteEl = $('action-outcome-note');
    const statusEl = $('action-outcome-status');
    const outcome = noteEl.value.trim();
    if (!outcome) return;
    const sMeta = L.ensureStopMeta(practice, stop.id);
    L.addActionOutcome(sMeta, {
      action: stop.action || '',
      outcome,
      status: statusEl.value
    }, Date.now());
    noteEl.value = '';
    saveAll();
    renderSelectedStopDetails(activePalace(), stop);
  });

  $('clear-reminder').addEventListener('click', async () => {
    const stop = activeStop();
    const ok = await confirmDialog('Clear this stop’s card?', `This removes the symbol, event, feeling, meaning, and action saved at “${stop.name}”.`, 'Clear stop');
    if (!ok) return;
    stop.cue = '';
    stop.event = '';
    stop.meaning = '';
    stop.action = '';
    practice.stops[stop.id] = L.createStopMeta();
    revealed = false;
    saveAll();
    renderPalace();
  });

  $('palace-name').addEventListener('input', () => {
    activePalace().name = $('palace-name').value.trim() || 'Untitled Palace';
    saveAll();
    renderPalace();
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  $('palace-door-symbol').addEventListener('input', () => {
    L.ensurePalaceMeta(practice, activePalace().id).doorSymbol = $('palace-door-symbol').value.trim();
    saveAll();
    renderEntranceHall();
  });

  $('palace-purpose').addEventListener('input', () => {
    L.ensurePalaceMeta(practice, activePalace().id).purpose = $('palace-purpose').value.trim();
    saveAll();
    renderEntranceHall();
  });

  $('add-stop').addEventListener('click', () => {
    const palace = activePalace();
    const stop = C.createStop(`Stop ${palace.stops.length + 1}`);
    palace.stops.push(stop);
    selectedStopId = stop.id;
    saveAll();
    rebuildCourse(false);
    updateOrbVisual(clock ? clock.snapshot() : null);
    renderAllGuide(clock ? clock.snapshot() : null);
    renderPalace();
  });

  $('delete-palace').addEventListener('click', async () => {
    if (state.palaces.length <= 1) return;
    const palace = activePalace();
    const ok = await confirmDialog('Delete this palace?', `Remove “${palace.name}” and all of its saved stops from this device?`, 'Delete palace');
    if (!ok) return;
    palace.stops.forEach(s => { delete practice.stops[s.id]; });
    delete practice.palaces[palace.id];
    state.palaces = state.palaces.filter(p => p.id !== palace.id);
    state.activePalaceId = state.palaces[0].id;
    selectedStopId = state.palaces[0].stops[0].id;
    revealed = false;
    routeCheck = null;
    saveAll();
    rebuildCourse(true);
    updateOrbVisual(clock ? clock.snapshot() : null);
    renderAllGuide(clock ? clock.snapshot() : null);
    renderPalace();
  });

  // Plain & Encrypted Backups
  function downloadJson(filename, text) {
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function buildBackupPayload() {
    return JSON.stringify({
      version: 2,
      exportedAt: new Date().toISOString(),
      palaces: state.palaces,
      activePalaceId: state.activePalaceId,
      settings: state.settings,
      practice
    }, null, 2);
  }

  $('export-palaces').addEventListener('click', () => {
    downloadJson(`self-of-loci-backup-${new Date().toISOString().slice(0, 10)}.json`, buildBackupPayload());
    $('backup-status').textContent = 'Downloaded unencrypted JSON backup.';
  });

  $('export-encrypted').addEventListener('click', async () => {
    if (!CRYPTO || !CRYPTO.isSupported()) {
      $('backup-status').textContent = 'Web Crypto encryption is unavailable in this browser context.';
      return;
    }
    const pass = await passphraseDialog('Create encrypted backup', 'Choose a passphrase to encrypt your memory palaces locally (PBKDF2-SHA256 + AES-256-GCM).', true);
    if (!pass) return;
    try {
      const envelope = await CRYPTO.encryptBackup(buildBackupPayload(), pass);
      downloadJson(`self-of-loci-encrypted-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(envelope, null, 2));
      $('backup-status').textContent = 'Downloaded AES-256-GCM encrypted backup.';
    } catch (_) {
      $('backup-status').textContent = 'Could not encrypt backup.';
    }
  });

  $('import-palaces').addEventListener('click', () => {
    $('import-palaces-input').value = '';
    $('import-palaces-input').click();
  });

  $('import-palaces-input').addEventListener('change', async () => {
    const file = $('import-palaces-input').files && $('import-palaces-input').files[0];
    if (!file) return;
    try {
      let text = await file.text();
      let parsed = null;
      try { parsed = JSON.parse(text); } catch (_) { parsed = null; }
      if (CRYPTO && parsed && CRYPTO.isEncryptedEnvelope(parsed)) {
        const pass = await passphraseDialog('Decrypt backup', 'Enter the passphrase used when this encrypted backup was created.', false);
        if (!pass) return;
        text = await CRYPTO.decryptBackup(parsed, pass);
      }
      const nextCore = C.parseBackup(text);
      if (!nextCore) {
        $('backup-status').textContent = 'That file is not a valid Self of Loci backup.';
        return;
      }
      state = nextCore;
      practice = L.parsePracticeBackup(text, state);
      selectedStopId = activePalace().stops[0].id;
      revealed = false;
      routeCheck = null;
      saveAll();
      syncSettingsUI();
      renderModeAndStageBar();
      rebuildCourse(true);
      updateOrbVisual(null);
      renderAllGuide(null);
      renderPalace();
      $('backup-status').textContent = `Restored ${state.palaces.length} palace${state.palaces.length === 1 ? '' : 's'} from backup.`;
    } catch (_) {
      $('backup-status').textContent = 'Could not decrypt or parse that backup file. Check the passphrase and try again.';
    }
  });

  // Initial mount: serene metronome-only view with drawer collapsed
  setDrawerOpen(false, false);
  syncSettingsUI();
  renderModeAndStageBar();
  rebuildCourse(true);
  updateOrbVisual(null);
  renderAllGuide(null);
  renderPalace();
})();
;
