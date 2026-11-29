'use strict';

const assert = require('node:assert/strict');

async function checkClinicalExamples(examples) {
  const { clinicalForm } = await import('../../trauma-medicine/clinical-forms.js');
  for (const [number, formIndex, readings, expected] of examples) {
    const c = clinicalForm(number, formIndex);
    const id = '#' + number + '/' + formIndex + ' ' + c.title + ' [' + readings.join(', ') + ']';
    assert.equal(readings.length, c.fields.length, id);
    assert.ok(!c.valid || c.valid(...readings), id + ' contains impossible clinical findings');
    const result = Number(c.score(...readings));
    assert.ok(Math.abs(result - Number(expected)) < 1e-9, id + ': expected ' + expected + ', got ' + result);
  }
}

module.exports = { checkClinicalExamples };
