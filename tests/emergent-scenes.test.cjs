'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const vm = require('node:vm');
const { generate } = require('../emergent-mathematics/content.js');
const K = require('../emergent-mathematics/content-kit.js');

function renderer(width, height) {
  const drawn = { arcs: [], rectangles: [], strokes: [], text: [] };
  const state = { lineWidth: 1, globalAlpha: 1, strokeStyle: '', dash: [] };
  const stack = [];
  let path = [];
  let commands = [];
  const methods = {
    clearRect() { for (const items of Object.values(drawn)) items.length = 0; },
    save() { stack.push({ ...state, dash: state.dash.slice() }); },
    restore() { Object.assign(state, stack.pop()); },
    beginPath() { path = []; commands = []; },
    moveTo(x, y) { path.push([x, y]); commands.push({ op:'move', x, y }); },
    lineTo(x, y) { path.push([x, y]); commands.push({ op:'line', x, y }); },
    stroke() { drawn.strokes.push({ ...state, points: path.map(point => point.slice()), commands:commands.slice() }); },
    arc(x, y, radius) { drawn.arcs.push({ x, y, radius }); },
    rect(x, y, w, h) { drawn.rectangles.push({ x, y, w, h }); },
    setLineDash(dash) { state.dash = dash.slice(); },
    fillText(value, x, y) { drawn.text.push({ value, x, y }); },
    measureText(value) { return { width: String(value).length * 7 }; }
  };
  const ctx = new Proxy(state, {
    get(target, key) { return methods[key] || (key in target ? target[key] : () => {}); },
    set(target, key, value) { target[key] = value; return true; }
  });
  const canvas = { getContext: () => ctx, getBoundingClientRect: () => ({ width, height }) };
  let lastFrame;
  const context = vm.createContext({
    module: { exports: {} },
    performance: { now: () => 0 },
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    addEventListener() {},
    removeEventListener() {},
    document: { addEventListener() {}, removeEventListener() {} }
  });
  vm.runInContext(readFileSync(resolve(__dirname, '../emergent-mathematics/scenes.js'), 'utf8'), context);
  const scene = context.module.exports.create(canvas, frame => { lastFrame = frame; });
  return { scene, drawn, frame: () => lastFrame };
}

function close(actual, expected, message) {
  assert.ok(Math.abs(actual - expected) < 1e-8, `${message}: ${actual} != ${expected}`);
}

function chartCoordinates(drawn, model, pixel) {
  // Recover the actual plot area from the renderer's clipping rectangle,
  // avoiding assumptions about the responsive panel widths or positions.
  const clip = drawn.rectangles.at(-1);
  assert.ok(clip, 'The mathematical chart has a clipping area.');
  const box = { x: clip.x + 2, y: clip.y + 2, w: clip.w - 4, h: clip.h - 4 };
  return [
    model.xMin + (pixel[0] - box.x) / box.w * (model.xMax - model.xMin),
    model.yMax - (pixel[1] - box.y) / box.h * (model.yMax - model.yMin)
  ];
}

test('survey plot markers and travelled segments represent the actual independent path positions', () => {
  for (const dimensions of [[800, 500], [420, 500]]) {
    const view = renderer(...dimensions);
    for (const [level, seed] of [[1, 3], [2, 1], [3, 12]]) {
      const problem = generate('vectors', level, seed);
      const model = problem.scene, p = model.params;
      view.scene.setProblem(problem);
      for (const progress of [0, .25, .5, .75, 1]) {
        view.scene.seek(progress);
        const parameter = model.tMin + (model.tMax - model.tMin) * progress;
        const expected = [p.origin, p.secondOrigin].map((origin, index) => {
          const direction = index ? p.secondDirection : p.direction;
          return origin.map((value, axis) => value + direction[axis] * parameter);
        });
        const clip = view.drawn.rectangles.at(-1);
        const markers = view.drawn.arcs.filter(arc => arc.radius === 4.5 && arc.x >= clip.x && arc.x <= clip.x + clip.w && arc.y >= clip.y && arc.y <= clip.y + clip.h);
        assert.equal(markers.length, 2, 'Both actual survey positions remain visible in the chart.');
        markers.forEach((marker, index) => {
          const observed = chartCoordinates(view.drawn, model, [marker.x, marker.y]);
          observed.forEach((value, axis) => close(value, expected[index][axis], `Path ${index}, axis ${axis}, replay ${progress}`));
        });
        const traces = view.drawn.strokes.filter(stroke => stroke.lineWidth === 2.4 && stroke.globalAlpha === .95);
        assert.equal(traces.length, 2);
        traces.forEach((trace, index) => {
          const start = chartCoordinates(view.drawn, model, trace.points[0]);
          const end = chartCoordinates(view.drawn, model, trace.points.at(-1));
          const origin = index ? p.secondOrigin : p.origin;
          start.forEach((value, axis) => close(value, origin[axis], 'Travelled trace starts at that path origin'));
          end.forEach((value, axis) => close(value, expected[index][axis], 'Travelled trace ends at the displayed position'));
        });
        assert.equal(view.drawn.strokes.filter(stroke => stroke.dash.join(',') === '3,5' && stroke.strokeStyle === '#9cdec375').length, 0,
          'Independent paths must not share a misleading x-coordinate cursor.');
      }
    }
    view.scene.destroy();
  }
});

test('survey frame readouts identify a parameter scan and both actual coordinate pairs', () => {
  const view = renderer(800, 500);
  view.scene.setProblem(generate('vectors', 2, 1));
  view.scene.seek(.5);
  const frame = view.frame();
  assert.equal(frame.parameterLabel, 'Path scan');
  assert.equal(frame.parameterValue, 3.5);
  assert.deepEqual(JSON.parse(JSON.stringify(frame.readouts)), [
    { label: 'Path A (x, y)', value: '(7, 6.5)', unit: '' },
    { label: 'Path B (x, y)', value: '(11.5, 10)', unit: '' }
  ]);
  assert.ok(view.drawn.text.some(item => item.value === 'INDEPENDENT PATH SCANS'));
  view.scene.destroy();
});

test('switching from survey paths to complex multiplication restores the transformation-fraction display', () => {
  const view = renderer(800, 500);
  view.scene.setProblem(generate('vectors', 2, 1));
  const problem = generate('complex', 2, 1);
  view.scene.setProblem(problem);
  view.scene.seek(.5);
  const frame = view.frame();
  assert.equal('parameterLabel' in frame, false);
  assert.equal('parameterValue' in frame, false);
  close(frame.graphX, .5, 'Complex transformation fraction');
  const expected = problem.scene.params.position(.5);
  frame.readouts.forEach((readout, index) => close(readout.value, expected[index], 'Complex component readout'));
  assert.ok(view.drawn.text.some(item => item.value === 'THE MOVING SYSTEM'));
  view.scene.destroy();
});

test('a declared discontinuity is not joined by a fictitious line segment', () => {
  for(const dimensions of [[800,500],[320,420]]){
    const view=renderer(...dimensions);
    const model=K.graph(x=>x<.37?-1:1,0,1,{breaks:[.37],yMin:-2,yMax:2});
    view.scene.setProblem({scene:model});view.scene.seek(1);
    const trace=view.drawn.strokes.find(stroke=>stroke.lineWidth===2.4&&stroke.globalAlpha===.95);
    assert.ok(trace);
    let previous=null,parts=0;
    for(const command of trace.commands){
      const point=chartCoordinates(view.drawn,model,[command.x,command.y]);
      if(command.op==='move')parts++;
      else if(previous)assert.ok(!(previous[0]<.37&&point[0]>=.37),'No interpolated segment may bridge the jump.');
      previous=point;
    }
    assert.equal(parts,2);
    const clip=view.drawn.rectangles.at(-1);
    assert.ok(clip.h>dimensions[1]*.7,'A full mathematical graph uses the available canvas height.');
    view.scene.destroy();
  }
});

test('restricted-domain readouts stay concealed before review and undefined outside the domain',()=>{
  const view=renderer(800,500);
  const model=K.graph([K.curve('Inverse',x=>x>=1?Math.sqrt(x-1):NaN)],0,4);
  view.scene.setProblem({scene:model});view.scene.seek(0);
  assert.equal(view.frame().readouts.length,0);
  view.scene.setReveal(true);view.scene.seek(0);
  assert.ok(Number.isNaN(view.frame().readouts[0].value),'An undefined inverse is never silently replaced by zero.');
  view.scene.seek(.5);
  assert.equal(view.frame().readouts[0].value,1);
  view.scene.destroy();
});

test('discrete plot bounds include probability peaks missed by a continuous sampling grid',()=>{
  const model=K.distribution(x=>x===7?1:0,0,12);
  assert.ok(model.yMax>=1);
  assert.equal(model.params.probability(7),1);
});
