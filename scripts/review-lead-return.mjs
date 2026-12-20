// Run against the isolated synthetic demo using scripts/local-browser.mjs.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { close, delay, js, nav, screenshot, send, viewport, wait } from './local-browser.mjs';

const output = 'test-results/lead-return';
await mkdir(output, { recursive: true });
const table = 'document.querySelector(".leads-table .table-viewport")';
const rows = table + '.querySelectorAll("tbody tr")';
const back = 'document.querySelector(\'[aria-label="Back to leads"]\')';

async function review(width, browserBack) {
  await viewport(width, width < 600 ? 844 : 900);
  await delay(350);
  await js(table + '.scrollTop = ' + table + '.scrollHeight');
  await wait(rows + '.length >= 60');
  await js(table + '.querySelector("th[data-field=name] button").click()');
  await delay(200);
  await js(`(() => {
    const area = ${table};
    const row = ${rows}[42];
    area.scrollTop = row.offsetTop - Math.floor(area.clientHeight / 2);
    area.scrollLeft = ${browserBack ? 190 : 0};
    window.scrollTo(0, ${browserBack ? 80 : 0});
  })()`);
  await delay(250);
  const geometry = `(() => {
    const area = ${table}, row = ${rows}[42];
    return {
      name: row.querySelector('.worksheet-name-button').textContent,
      y: row.getBoundingClientRect().top, left: area.scrollLeft, top: area.scrollTop,
      number: row.cells[0].textContent, sort: area.querySelector('th[data-field=name]').ariaSort
    };
  })()`;
  const before = await js(geometry);
  assert.equal(before.number, '43');
  assert.ok(before.top > 0);
  if (width < 600) {
    const point = await js(`(() => {
      const rect = ${rows}[42].querySelector('.worksheet-name-button').getBoundingClientRect();
      return {x: rect.left + rect.width / 2, y: rect.top + rect.height / 2};
    })()`);
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else {
    await js(rows + '[42].querySelector(".worksheet-name-button").focus({preventScroll:true})');
    for (const type of ['keyDown','keyUp'])
      await send('Input.dispatchKeyEvent', {type, key:'Enter', code:'Enter', windowsVirtualKeyCode:13, text: type === "keyDown" ? "\r" : ""});
  }
  await wait('!!' + back);
  await delay(200);
  await js(browserBack ? 'history.back()' : back + '.click()');
  await wait('location.pathname === "/leads" && !!document.querySelector(".leads-grid .returned-lead")');
  await delay(450);
  const after = await js(geometry);
  assert.deepEqual(after, before);
  assert.equal(await js('document.activeElement.closest(".returned-lead") === ' + rows + '[42]'), true);
  assert.equal(await js('document.querySelectorAll(".returned-lead").length'), 1);
  assert.equal(await js('document.documentElement.scrollWidth <= innerWidth + 1'), true);
  await screenshot(output + '/' + width + (browserBack ? '-browser' : '-toolbar') + '.jpg');
  console.log(width, browserBack ? 'browser' : 'toolbar', 'restored row 43, sort, scroll and focus');
}

try {
  await viewport(1440, 900);
  await nav('/');
  await js('document.querySelector(".demo-button").click()');
  await wait('!!document.querySelector(".dashboard-kpis")');
  await js('document.querySelector(".sidebar [aria-label=Leads]").click()');
  await wait('!!' + table);
  for (const width of [1440, 390, 320, 1280]) {
    await review(width, false);
    await review(width, true);
  }
  await js('document.querySelector(".lead-query input").focus()');
  for (const label of ['Sales stage', 'Equals', 'Working']) {
    const option = `document.querySelector('[role=option][aria-label="${label}"]')`;
    await wait('!!' + option);
    await js(option + '.click()');
    await delay(150);
  }
  await js('document.querySelector(".lead-query input").focus()');
  for (const type of ['keyDown', 'keyUp'])
    await send('Input.dispatchKeyEvent', {type, key:'Enter', code:'Enter', windowsVirtualKeyCode:13, text: type === "keyDown" ? "\r" : ""});
  await wait(rows + '.length === 24');
  assert.equal(await js('!!document.querySelector(".returned-lead")'), false);
  await js(rows + '[18].querySelector(".worksheet-name-button").click()');
  await wait('!!' + back);
  await js(back + '.click()');
  await wait('!!document.querySelector(".returned-lead")');
  assert.equal(await js('document.activeElement.closest(".returned-lead") === ' + rows + '[18]'), true);
  assert.equal(await js('document.querySelector(".returned-lead .row-number").textContent'), '19');
  assert.equal(await js(`!!document.querySelector('[aria-label="Remove Sales stage = Working"]')`), true);
  console.log('Working filter preserved, number and focus restored for filtered row 19');
} finally {
  await close();
}
