'use strict';
// Exercise the popup controller from the browser script with a minimal DOM.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('public/js/student.js', 'utf8');
const controller = source.slice(source.indexOf('    const popupRegion ='), source.indexOf('    let screenSharing ='));
assert(controller.includes('function showPopup'));
class Element {
  constructor() { this.children = []; this.dataset = {}; this.events = {}; }
  setAttribute() {}
  addEventListener(name, fn) { this.events[name] = fn; }
  appendChild(child) { child.remove(); this.children.push(child); child.parent = this; return child; }
  append(...children) { children.forEach(child => this.appendChild(child)); }
  remove() { if (this.parent) { this.parent.children.splice(this.parent.children.indexOf(this), 1); this.parent = null; } }
  get firstElementChild() { return this.children[0]; }
}
function browser(storage = new Map()) {
  const controls = { chatPopups: new Element(), handPopups: new Element() };
  const document = { body: new Element(), createElement: () => new Element(), events: {}, addEventListener(name, fn) { this.events[name] = fn; } };
  const timers = new Set();
  const context = vm.createContext({ document, $: id => controls[id], localStorage: {
    getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value),
  }, setTimeout: fn => { timers.add(fn); return fn; }, clearTimeout: fn => timers.delete(fn) });
  vm.runInContext(controller + '\nthis.show = showPopup; this.clear = clearPopups; this.region = popupRegion;', context);
  return { context, controls, document, timers };
}
const saved = new Map();
const a = browser(saved);
const b = browser();
a.context.show('chat', '<img src=x onerror=alert(1)>');
assert.equal(a.context.region.children[0].children[1].textContent, '<img src=x onerror=alert(1)>');
a.context.show('hand', 'Student raised hand', 'student');
a.controls.chatPopups.checked = false;
a.controls.chatPopups.events.change();
assert.equal(a.context.region.children.length, 1, 'disabling chat preserves hand bubbles');
a.context.show('chat', 'hidden');
assert.equal(a.context.region.children.length, 1);
assert.equal(b.controls.chatPopups.checked, true, 'preferences do not affect another browser');
assert.equal(browser(saved).controls.chatPopups.checked, false, 'preference survives reload');
for (let i = 0; i < 6; i++) a.context.show('hand', 'hand ' + i);
assert.equal(a.context.region.children.length, 3, 'queue is bounded');
assert.equal(a.timers.size, 3, 'removed bubbles release timers');
a.context.region.children[0].children[0].events.click();
assert.equal(a.context.region.children.length, 2, 'dismiss button works');
a.document.fullscreenElement = new Element();
a.document.events.fullscreenchange();
assert.equal(a.context.region.parent, a.document.fullscreenElement);
a.document.fullscreenElement = null;
a.document.events.fullscreenchange();
assert.equal(a.context.region.parent, a.document.body);
for (const timer of Array.from(a.timers)) timer();
assert.equal(a.context.region.children.length, 0, 'bubbles expire');
const unavailable = { get() { throw Error('blocked'); }, set() { throw Error('blocked'); } };
const privateBrowser = browser(unavailable);
privateBrowser.controls.chatPopups.checked = false;
assert.doesNotThrow(() => privateBrowser.controls.chatPopups.events.change());
console.log('Popup controller tests passed (preferences, isolation, escaping, dismissal, limits, timers, fullscreen, blocked storage).');
