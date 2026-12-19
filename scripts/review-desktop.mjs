/** Run with the isolated Chromium and synthetic demo described in local-browser.mjs. */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { close, delay, js, nav, screenshot, send, viewport, wait } from './local-browser.mjs';

const output = 'test-results/desktop/';
await mkdir(output, { recursive: true });
const capture = async name => {
  await js('window.scrollTo(0,0)');
  await delay(260);
  assert.ok(await js('document.documentElement.scrollWidth <= innerWidth + 1'), name + ' overflows the window');
  await screenshot(output + name + '.jpg');
};
const click = async (selector, label = '') => {
  const query = '[...document.querySelectorAll(' + JSON.stringify(selector) +
    ')].find(e=>e.getClientRects().length && e.textContent.includes(' + JSON.stringify(label) + '))';
  await wait('!!' + query);
  await js(query + '.click()');
  await delay(350);
};
const page = name => click('.sidebar .nav-item', name);
const escape = async () => {
  for (const type of ['keyDown','keyUp']) await send('Input.dispatchKeyEvent',{type,key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await delay(320);
  assert.equal(await js('!!document.querySelector(".dialog")'), false);
};
async function checkRail(collapsed) {
  await delay(350);
  const state = await js(`(() => {
    const toggle = document.querySelector('.desktop-rail-toggle');
    const sidebar = document.querySelector('.sidebar');
    const items = [...sidebar.querySelectorAll('.nav-item')];
    const brand = sidebar.querySelector('.brand').getBoundingClientRect();
    const mark = sidebar.querySelector('.brand-drone').getBoundingClientRect();
    const icon = items[0].querySelector('svg').getBoundingClientRect();
    const labels = [...sidebar.querySelectorAll('.nav-item > span, .sidebar-tools span, .quick-search span')];
    return {
      toggle: toggle.offsetWidth > 0,
      expanded: toggle.ariaExpanded,
      named: items.length > 0 && items.every(item => item.ariaLabel && item.title === item.ariaLabel),
      icons: items.every(item => item.querySelector('svg').getBoundingClientRect().width > 0),
      labels: labels.filter(e => e.offsetWidth).length,
      markFits: mark.width > 0 && mark.left >= brand.left && mark.right <= brand.right,
      markOffset: (mark.left + mark.right - icon.left - icon.right) / 2,
      width: sidebar.offsetWidth
    };
  })()`);
  assert.ok(state.toggle && state.named && state.icons, JSON.stringify(state));
  assert.equal(state.expanded, String(!collapsed));
  assert.equal(state.labels === 0, collapsed);
  assert.ok(state.markFits, 'Logo must fit inside the brand wrapper');
  if (collapsed) {
    assert.equal(state.width, 64);
    assert.ok(Math.abs(state.markOffset) < 1, 'Logo must align with the navigation icons');
  }
}
async function grid(name) {
  await wait('!!document.querySelector(".workspace-table tbody tr")');
  for (const width of [1280, 1680, 1440]) {
    await viewport(width, width === 1280 ? 800 : 900);
    await delay(360);
    const info = await js(`(()=>{
      const el=document.querySelector('.table-viewport');
      const rows=Array.from(el.querySelectorAll('tbody tr'));
      const header=Array.from(el.querySelectorAll('th'),cell=>cell.getBoundingClientRect().left);
      const bottom=Math.min(innerHeight,el.getBoundingClientRect().bottom);
      const top=el.querySelector('thead').getBoundingClientRect().bottom;
      const visible=rows.filter(row=>{
        const bounds=row.getBoundingClientRect();
        return bounds.top>=top-1 && bounds.bottom<=bottom+1;
      });
      return {overflow:el.scrollWidth-el.clientWidth, complete:visible.length,
        uniform:rows.every(row=>row.offsetHeight===37),
        pageOverflow:document.documentElement.scrollHeight-innerHeight,
        aligned:rows.every(row=>Array.from(row.children).every((cell,i)=>Math.abs(header[i]-cell.getBoundingClientRect().left)<1))};
    })()`);
    console.log(name, width, info);
    assert.ok(info.overflow <= 1 && info.aligned && info.uniform, name+' at '+width);
    if (name==='Leads' || name==='Companies') {
      assert.ok(info.pageOverflow<=1, name+' has a second scrollbar at '+width);
      // Local builds lack the environment notice. Exercise both its normal and wrapped sizes.
      const fitsBanner = await js(`(() => {
        const shell = document.querySelector('.app-shell');
        if (document.querySelector('.environment-banner')) return true;
        const notice = document.createElement('aside');
        notice.className = 'environment-banner';
        shell.before(notice);
        try {
          return [30, 52].every(height => {
            notice.style.height = height + 'px';
            const table = document.querySelector('.table-viewport').getBoundingClientRect();
            return document.documentElement.scrollHeight <= innerHeight + 1 &&
              table.bottom <= innerHeight + 1 && table.height > 300 &&
              Math.abs(shell.getBoundingClientRect().top - height) <= 1;
          });
        } finally { notice.remove(); }
      })()`);
      assert.ok(fitsBanner, name+' overflows below the environment notice at '+width);
      assert.ok(info.complete>=(width===1280 ? 14 : 17), name+' hides full rows at '+width);
    }
    if(width===1280) await capture('laptop'+name);
  }
  await capture(name);
}
try {
  await viewport(1440,900);
  await nav('/');
  await js("localStorage.removeItem('salesdrone.sidebarCollapsed');localStorage.setItem('salesdrone.guestDisplayScale','100');localStorage.setItem('salesdrone.guestBookMode','false');localStorage.setItem('salesdrone.theme','light')");
  await nav('/');
  await capture('login');
  const signInContrast = await js(`(() => {
    const style = getComputedStyle(document.querySelector('.google-button'));
    const luminance = color => color.match(/[0-9.]+/g).slice(0, 3).reduce((sum, channel, index) => {
      const s = Number(channel) / 255;
      const linear = s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
      return sum + linear * [.2126, .7152, .0722][index];
    }, 0);
    const values = [style.backgroundColor, style.color].map(luminance);
    return (Math.max(...values) + .05) / (Math.min(...values) + .05);
  })()`);
  assert.ok(signInContrast >= 4.5, 'Google sign-in text contrast ' + signInContrast);
  await click('.demo-button');
  await wait('!!document.querySelector(".dashboard-kpis")');
  await capture('Today');
  for (const width of [600, 1024, 1199, 1200, 1440]) {
    await viewport(width);
    await checkRail(width < 1200);
  }
  await viewport(1024);
  await send('Emulation.setTouchEmulationEnabled', {enabled:true,maxTouchPoints:5});
  await checkRail(true);
  await click('.desktop-rail-toggle');
  await checkRail(false);
  await click('.sidebar-resize');
  await checkRail(true);
  await viewport(390);
  await delay(350);
  assert.ok(await js('!document.querySelector(".desktop-rail-toggle").offsetWidth && document.querySelector(".nav-item > span").offsetWidth > 0'));
  await viewport(1440);
  await nav('/');
  if (await js('!!document.querySelector(".demo-button")')) await click('.demo-button');
  await wait('!!document.querySelector(".dashboard-kpis")');
  await checkRail(true);
  await capture('icons-only');
  await click('.desktop-rail-toggle');
  await checkRail(false);
  assert.ok(await js('document.querySelector(".dashboard-kpis").offsetWidth > document.querySelector(".chart-panel").offsetWidth * 1.8'));
  await page('Companies');
  await grid('Companies');
  assert.equal(await js('document.querySelector(".company-directory td[data-field=actions] .button").offsetHeight'),24);
  await wait('document.querySelector(".company-directory td[data-field=contactName]")?.textContent.trim().length > 1');
  assert.equal(await js('document.querySelector(".company-directory td[data-field=leadCount]").textContent'), '1');
  await viewport(390,844);
  await delay(400);
  await capture('phoneCompanies');
  const pinned = await js('document.querySelector(".company-name").getBoundingClientRect().left');
  await js('const viewportEl = document.querySelector(".company-directory .table-viewport"); viewportEl.scrollLeft = viewportEl.scrollWidth');
  await delay(400);
  assert.ok(await js('document.querySelector(".company-directory td[data-field=actions] button").getBoundingClientRect().right <= innerWidth'));
  assert.ok(Math.abs(await js('document.querySelector(".company-name").getBoundingClientRect().left') - pinned) <= 1);
  await viewport(1440,900);
  await delay(400);
  await page('Tasks');
  await grid('Tasks');
  await click('.task-search input');
  await js("document.querySelector('.task-search input').focus()");
  await send('Input.insertText',{text:'Ananya'});
  await wait('document.querySelectorAll(".tasks-grid tbody tr").length === 2');
  await send('Input.insertText',{text:'xyz'});
  await click('.tasks-page button','Clear search');
  await click('.task-state-tabs button','Completed');
  await wait('!!document.querySelector(".tasks-panel[aria-label^=Completed]")');
  await click('.task-state-tabs button','Pending');
  assert.ok(await js('document.querySelector(".task-create-button").getBoundingClientRect().left - document.querySelector(".task-calendar-link").getBoundingClientRect().right < 28'));
  await click('.task-calendar-link');
  await click('.calendar-add');
  await wait('!!document.querySelector(".dialog input[name=title]")');
  await escape();
  await click('.calendar-view-buttons button','Month');
  await wait('!!document.querySelector(".month-tasks")');
  await capture('Calendar');
  await page('Team');
  await capture('Team');
  await page('Lead Assistant');
  await capture('Assistant');
  await page('Settings');
  await capture('settings');
  assert.equal(await js('document.querySelector(".settings-search").offsetHeight'),28);
  await click('.settings-directory a[href*="section=appearance"]');
  await wait('!!document.querySelector(".settings-subnav [aria-current=page]")');
  await capture('appearance');
  const styleAudit = await js(`(() => {
    const root = document.documentElement;
    const original = root.dataset.fontStyle;
    const failures = [];
    const picker = document.querySelector('[aria-describedby=interface-font-help]');
    for (const option of picker.options) {
      root.dataset.fontStyle = option.value;
      const nodes = document.querySelectorAll('.appearance-options button, .sidebar .nav-item, .settings-page h1, .settings-page select');
      for (const node of nodes) {
        const style = getComputedStyle(node);
        if (/Serif|Hand|Caveat|Lora/.test(style.fontFamily) || parseFloat(style.fontSize) < 12)
          failures.push([option.value, node.tagName, style.fontFamily, style.fontSize]);
      }
    }
    if (original === undefined) delete root.dataset.fontStyle;
    else root.dataset.fontStyle = original;
    return { failures, fonts: picker.options.length };
  })()`);
  assert.equal(styleAudit.fonts, 8);
  assert.deepEqual(styleAudit.failures, []);
  await page('Leads');
  await grid('Leads');
  await click('.lead-collection-actions .primary');
  await wait('!!document.querySelector(".dialog .astryx-date-input")');
  await capture('new');
  for (const selector of ['.material-field > input', '.material-field > select', '.astryx-date-input', '.button.primary']) {
    assert.equal(await js('document.querySelector(".dialog '+selector+'").offsetHeight'),28,selector);
  }
  for (const [selector,size] of [['.field-label',12], ['.field-hint',12], ['.dialog-heading p',12],
    ['.material-field > input',13], ['.astryx-date-input input',13], ['.button.primary',13], ['.dialog-heading h2',16]]) {
    assert.equal(await js('getComputedStyle(document.querySelector(".dialog '+selector+'")).fontSize'),size+'px',selector);
  }
  await escape();
  await click('.worksheet-name-button');
  await capture('record');
  assert.ok(await js('document.querySelector("[data-lead-card=details]").getBoundingClientRect().right <= document.querySelector("[data-lead-card=activity]").getBoundingClientRect().left'));
  await click('.detail-edit-button');
  await capture('edit');
  assert.ok(await js('Math.abs(document.querySelector(".dialog").getBoundingClientRect().right-innerWidth)<2'));
  await escape();
  for (const [selector, target] of [
    ['.detail-edit-button',28], ['.topbar .theme-toggle',28],
    ['.lead-page-actions .button',28], ['.lead-card-controls .icon-button',24],
  ]) {
    assert.equal(await js('document.querySelector('+JSON.stringify(selector)+')?.offsetHeight'), target, selector);
  }
  for (const collapsed of [false,true]) {
    if (collapsed) await click('.desktop-rail-toggle');
    await click('.sidebar-profile');
    await capture(collapsed ? 'account-rail' : 'account');
    assert.ok(await js(`(()=>{
      const a=document.querySelector('.account-actions');
      const r=a.getBoundingClientRect(), side=document.querySelector('.sidebar').getBoundingClientRect();
      const item=a.querySelector('button');
      return !document.querySelector('[role="dialog"]') && Math.abs(r.left-side.right)<2 &&
        Math.abs(innerHeight-r.bottom)<1 && r.width===296 && item.offsetHeight===48 &&
        a.matches('[role=menu]') && a.querySelector('[aria-label=Appearance]').offsetHeight===28 && document.activeElement===item &&
        item.contains(document.elementFromPoint(r.left+24,r.top+18)) && !document.querySelector('.main-shell').inert;
    })()`), 'Account controls must sit beside the profile and leave the workspace interactive');
    await escape();
    assert.ok(await js('!document.querySelector(".account-actions") && document.activeElement.matches(".sidebar-profile")'));
    await click('.sidebar-profile');
    await click('.sidebar-profile');
    assert.ok(await js('!document.querySelector(".account-actions")'));
  }
  await click('.desktop-rail-toggle');
  await click('.sidebar-profile');
  await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',x:500,y:15,clickCount:1});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',x:500,y:15,clickCount:1});
  await wait('!document.querySelector(".account-actions")');
  await click('.topbar .theme-toggle');
  await capture('dark-record');
  await click('.sidebar-profile');
  await capture('dark-account');
  await escape();
  await click('.topbar .theme-toggle');
  for (const [label, section] of [['My profile','profile'],['Appearance','appearance'],['Settings','']]) {
    await click('.sidebar-profile');
    await click('.account-actions [aria-label="'+label+'"]');
    await wait('!!document.querySelector(".settings-page") && !document.querySelector(".account-actions")');
    assert.equal(await js('document.querySelector(".settings-page").dataset.section || ""'),section);
    if (section === 'appearance') {
      await js(`(() => {
        const scale = document.querySelector('[aria-describedby=display-scale-help]');
        scale.value = '110';
        scale.dispatchEvent(new Event('change',{bubbles:true}));
      })()`);
      await click('.sidebar-profile');
      await click('.account-actions [aria-label="My profile"]');
      await click('.dialog button','Keep editing');
      assert.equal(await js('document.querySelector("[aria-describedby=display-scale-help]").value'), '110');
      await click('.sidebar-profile');
      await click('.account-actions [aria-label="My profile"]');
      await click('.dialog button','Discard changes');
      await wait('!!document.querySelector(".settings-page[data-section=profile]")');
    }
  }
  console.log('Desktop demo review passed');
} finally { await close(); }
