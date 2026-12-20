/** Use the isolated local Chromium profile from local-browser.mjs, with demo records only. */
import assert from 'node:assert/strict';
import { close, delay, js, nav, send, viewport, wait } from './local-browser.mjs';

async function preference(value) {
  await send('Emulation.setEmulatedMedia', {
    features: [{name: 'prefers-reduced-motion', value}],
  });
  await wait('matchMedia("(prefers-reduced-motion: '+value+')").matches');
  await js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
}
const press = async selector => {
  await wait('!!document.querySelector('+JSON.stringify(selector)+')');
  await js('document.querySelector('+JSON.stringify(selector)+').click()');
  await delay(330);
};
async function checkStageMenu(selector) {
  await js('document.querySelector('+JSON.stringify(selector)+').focus()');
  for (const type of ['keyDown','keyUp']) await send('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
  await wait('!!document.querySelector(".lead-stage-options [role=option]")');
  await delay(200);
  assert.ok(await js(`(() => {
    const menu = document.querySelector('.lead-stage-options');
    const bounds = menu.getBoundingClientRect();
    const rows = [...menu.querySelectorAll('[role=option]')];
    const starts = rows.map(row => {
      const label = document.createRange();
      label.selectNodeContents(row.firstElementChild);
      return label.getBoundingClientRect().left;
    });
    return rows.length > 1 && rows.some(row => row.dataset.state === 'checked')
      && Math.max(...starts) - Math.min(...starts) < 1
      && rows.every(row => row.scrollWidth <= row.clientWidth + 1)
      && bounds.left >= 0 && bounds.right <= innerWidth;
  })()`), 'Keep stage labels aligned with the selected row and the menu on screen');
}
async function postDemoComment(reduced) {
  assert.ok(await js('!!document.querySelector(".demo-banner")'));
  await wait('!!document.querySelector("#lead-inline-comment")');
  const result = await js(`(async () => {
    const field=document.querySelector('#lead-inline-comment');
    const before=field.offsetHeight;
    const note=${JSON.stringify(reduced ? 'Demo follow-up agreed' : 'Demo quotation approved')};
    field.focus();
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(field,note);
    field.dispatchEvent(new Event('input',{bubbles:true}));
    await new Promise(requestAnimationFrame);
    const action=field.form.querySelector('button[type=submit]');
    const width=action.offsetWidth;
    action.click();
    for(let frame=0;frame<120;frame++){
      await new Promise(requestAnimationFrame);
      const rows=[...document.querySelectorAll('.timeline-item')].filter(item=>item.textContent.includes(note));
      if(rows.length && action.getAttribute('aria-busy') !== 'true') {
        return { count:rows.length, stable:before===field.offsetHeight && action.offsetWidth===width,
          animated:rows[0].getAnimations().length>0, cleared:field.value==='' };
      }
    }
    return null;
  })()`);
  assert.deepEqual(result, {count:1, stable:true, animated:!reduced, cleared:true});
}

async function select(selector, keyboard, reduced = false) {
  const result = await js(`(async () => {
    const target=document.querySelector(${JSON.stringify(selector)});
    const strip=target.parentElement;
    const before=strip.offsetHeight;
    if (${keyboard}) {
      const active=strip.querySelector('[aria-selected=true]');
      active.focus();
      active.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));
    } else target.click();
    await new Promise(requestAnimationFrame);
    const marker=target.querySelector('.selection-ink');
    return {
      visible:getComputedStyle(marker).visibility==='visible' && marker.offsetWidth>0,
      active:strip.getAnimations({subtree:true}).filter(a=>a.effect.target===marker).length,
      stable:strip.offsetHeight===before, focused:document.activeElement===target,
    };
  })()`);
  assert.ok(result.visible && result.stable && (!keyboard || result.focused), JSON.stringify(result));
  assert.equal(result.active, reduced ? 0 : 1, selector);
}
try {
  await viewport(1440,900);
  await preference('no-preference');
  await nav('/');
  await press('.demo-button');
  await wait('!!document.querySelector(".funnel-bar")');
  await delay(320);
  assert.ok(await js(`[...document.querySelectorAll('.funnel-bar')].every(bar=>{
    const track=bar.parentElement.getBoundingClientRect(), fill=bar.getBoundingClientRect();
    const fraction=Number(bar.style.getPropertyValue('--stage-share'));
    return Math.abs(track.left-fill.left)<1 && Math.abs(track.width*fraction-fill.width)<1;
  })`));
  await press('.sidebar [aria-label="Tasks"]');
  await select('.task-state-tabs button:nth-child(2)', false);
  await select('.task-state-tabs button:nth-child(3)', false);
  await delay(300);
  await preference('reduce');
  await select('.task-state-tabs button:first-child', false, true);
  await press('.sidebar [aria-label="Leads"]');
  await checkStageMenu('.workspace-table .lead-stage-trigger');
  for (const type of ['keyDown','keyUp']) await send('Input.dispatchKeyEvent',{type,key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await wait('!document.querySelector(".lead-stage-options")');
  await press('.worksheet-name-button');
  await wait('!!document.querySelector(".lead-work-tabs [aria-selected=true]")');
  await postDemoComment(true);
  await preference('no-preference');
  await postDemoComment(false);
  await preference('reduce');
  await select('.lead-work-tabs [aria-selected=true] + button', true, true);
  await preference('no-preference');
  await select('.lead-work-tabs [aria-selected=true] + button', true);
  await delay(240);
  // Change only a guest record and observe the real stage picker and refreshed lead.
  assert.ok(await js('!!document.querySelector(".demo-banner")'));
  await checkStageMenu('.full-lead-page .lead-stage-trigger');
  const updated = await js(`(async () => {
    const current = document.querySelector('.current-stage').textContent;
    const choice = [...document.querySelectorAll('.lead-stage-options [role=option]')]
      .find(el => el.textContent !== current);
    const label = choice.textContent;
    choice.click();
    for (let frame=0; frame<90; frame++) {
      await new Promise(requestAnimationFrame);
      const marker=document.querySelector('.lead-stage-path [aria-current=step] span');
      if (marker?.parentElement.textContent===label) return marker.getAnimations().length===1;
    }
    return false;
  })()`);
  assert.ok(updated,'The confirmed stage should receive a single pulse');
  await delay(300);
  for (const width of [1920,1280,1024,900,899,768,600,599,390,320]) {
    await viewport(width, width===320 ? 540 : 844);
    await delay(180);
    await select('.lead-work-tabs button:first-child', false);
    await select('.lead-work-tabs button:nth-child(2)', true);
    await delay(240);
    assert.ok(await js(`(() => {
      const tab=document.querySelector('.lead-work-tabs [aria-selected=true]');
      const ink=tab.querySelector('.selection-ink');
      const r=ink.getBoundingClientRect(), button=tab.getBoundingClientRect();
      return r.left>=button.left && r.right<=button.right && r.width>0 &&
        document.documentElement.scrollWidth<=innerWidth+1;
    })()`), 'Final selected marker at '+width);
  }
  console.log('Passed comment feedback, pipeline alignment, tab changes, interruptions, focus and reduced motion.');
} finally {
  await preference('no-preference');
  await close();
}
