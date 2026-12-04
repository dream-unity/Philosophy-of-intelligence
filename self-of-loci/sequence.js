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
