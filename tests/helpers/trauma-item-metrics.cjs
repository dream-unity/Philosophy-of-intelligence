'use strict';

const assert = require('node:assert/strict');

function measure(parts) {
  const text = parts.map(String).join(' ').replace(/\s+/gu, ' ').trim();
  return [text ? text.split(' ').length : 0, [...text].length];
}

// Read the actual pre-answer HTML produced by the same views used in play.
// Each selected region has its own non-nesting outer tag. Join its visible text
// nodes with single spaces, as the historical budget does. HUD, navigating,
// answering and the post-answer explanations do not form part of the item.
function renderedText(html, tag, className, optional = false) {
  const opening = new RegExp('<' + tag + '\\b[^>]*class="' + className + '(?: [^"]*)?"[^>]*>', 'u');
  const match = opening.exec(html);
  if (!match && optional) return '';
  assert.ok(match, 'Missing assessment region: ' + className);
  const start = match.index + match[0].length;
  const end = html.indexOf('</' + tag + '>', start);
  assert.ok(end >= start, 'Unterminated assessment region: ' + className);
  return html.slice(start, end).replace(/<[^>]+>/gu, ' ')
    .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&amp;', '&')
    .replace(/\s+/gu, ' ').trim();
}

function container() {
  return { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
}

function wardLength(html) {
  return measure([renderedText(html, 'span', 'tm-scenario-text'),
    renderedText(html, 'section', 'tm-order-card'), renderedText(html, 'section', 'tm-chart-grid'),
    renderedText(html, 'aside', 'tm-crosschecks', true)]);
}

function nbackLength(html) {
  return measure([renderedText(html, 'span', 'tm-scenario-text'),
    renderedText(html, 'section', 'tm-nb-briefing')]);
}

const seedFor = (number, draw) => 7357 + 571 * number + 17047 * draw;

module.exports = { measure, renderedText, container, wardLength, nbackLength, seedFor };
