import { renderSdlcGuide } from './sdlc-guide.mjs';
import { renderReleaseNotes, renderRoadmap } from './whats-new.mjs';
import { publicReleaseAnnouncement } from './release-announcement.mjs';
import { publicRoadmapFeatures } from './public-roadmap.mjs';
import { execFileSync } from 'node:child_process';
import { renderProductGuide } from './product-guide.mjs';
import { renderSettings } from './settings-reference.mjs';
import { TOKEN_SCOPES } from '../functions/src/api-scopes.js';
// Curated public build: never copy docs/, arbitrary captures or workspace files.
import { readFile, writeFile, mkdir, copyFile, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const pkg = JSON.parse(await readFile('package.json', 'utf8')),
  out = 'site/.build';
const sourceCommit =
  process.env.GITHUB_SHA ||
  execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
if (!/^[a-f0-9]{40}$/.test(sourceCommit))
  throw Error('Invalid documentation source commit');
await mkdir(out, { recursive: true });
const manifest = JSON.parse(
  await readFile('site/assets/screenshots/manifest.json', 'utf8'),
);
function stamp(html) {
  return html
    .replace(
      '<head>',
      '<head><meta name="salesdrone-commit" content="' + sourceCommit + '">',
    )
    .replace(/assets\/screenshots\/([a-z0-9-]+\.jpg)/g, (_match, name) => {
      const item = manifest.find((r) => r.file === name);
      if (!item || !screenshots.includes(name))
        throw Error('Screenshot reference is missing a reviewed publication asset: ' + name);
      return 'assets/screenshots/' + name + '?sha=' + item.sha256.slice(0, 12);
    });
}
const screenshots = [
  'lead-feature-access-demo.jpg',
  'lead-feature-access-guide.jpg',
  'lead-feature-access-mobile-guide.jpg',
  'people-export-guide.jpg',
  'lead-feature-access-mobile-demo.jpg',
  'team-demo.jpg',
  'team-mobile-demo.jpg',
  'team-activity-demo.jpg',
  'lead-tasks-demo.jpg',
  'hygiene-demo.jpg',
  'hygiene-mobile-demo.jpg',
  'assistant-demo.jpg',
  'assistant-mobile-demo.jpg',
  'research-settings-demo.jpg',
  'dashboard-stage-demo.jpg',
  'dashboard-stage-mobile-demo.jpg',
  'lead-form-selects-demo.jpg',
  'lead-form-selects-mobile-demo.jpg',
  'status-mapping-options-demo.jpg',
  'dashboard-missing-demo.jpg',
  'dashboard-missing-mobile-demo.jpg',
  'companies-demo.jpg',
  'import-workbook-update-demo.jpg',
  'import-fields-demo.jpg',
  'import-fields-mobile-demo.jpg',
  'import-comments-demo.jpg',
  'import-comments-mobile-demo.jpg',
  'dashboard-fields-demo.jpg',
  'dashboard-fields-mobile-demo.jpg',
  'status-mapping-demo.jpg',
  'status-mapping-mobile-demo.jpg',
  'popup-select-demo.jpg',
  'lead-filters-demo.jpg',
  'lead-filters-mobile-demo.jpg',
  'lead-header-mobile-demo.jpg',
  'lead-avatar-picker-desktop.jpg',
  'lead-avatar-picker-mobile.jpg',
  'outreach-mobile-demo.jpg',
  'outreach-demo.jpg',
  'field-manager-mobile-demo.jpg',
  'field-manager-demo.jpg',
  'field-manager-multi-select-demo.jpg',
  'product-choice-rename-demo.jpg',
  'lead-product-multi-select-mobile-demo.jpg',
  'lead-product-multi-select-demo.jpg',
  'startup-mobile-demo.jpg',
  'archives-demo.jpg',
  'archives-mobile.jpg',
  'lead-data-reset-demo.jpg',
  'lead-data-reset-mobile.jpg',
  'tasks-demo.jpg',
  'calendar-week-demo.jpg',
  'calendar-subscription-demo.jpg',
  'workspace-leads-demo.jpg',
  'workspace-filters-demo.jpg',
  'mobile-filters-demo.jpg',
  'workspace-columns-demo.jpg',
  'mobile-columns-demo.jpg',
  'workspace-tasks-demo.jpg',
  'workspace-companies-demo.jpg',
  'mobile-leads-table-demo.jpg',
  'mobile-tasks-table-demo.jpg',
  'mobile-account-demo.jpg',
  'mobile-lead-actions-demo.jpg',
  'calendar-day-mobile-demo.jpg',
  'profile-activity-desktop-demo.jpg',
  'profile-activity-mobile-demo.jpg',
  'mobile-tasks-demo.jpg',
  'batch-edit-demo.jpg',
  'batch-edit-mobile.jpg',
  'edit-lead-demo.jpg',
  'lead-files-demo.jpg',
  'lead-files-mobile.jpg',
  'display-scale-demo.jpg',
  'score-ring-demo.jpg',
  'activity-demo.jpg',
  'font-settings-demo.jpg',
  'login-demo.jpg',
  'laptop-demo.jpg',
  'tablet-demo.jpg',
  'import-demo.jpg',
  'import-review-demo.jpg',
  'import-review-mobile-demo.jpg',
  'dashboard-demo.jpg',
  'leads-demo.jpg',
  'mobile-leads-demo.jpg',
  'journey-demo.jpg',
  'lead-workspace-demo.jpg',
  'notifications-demo.jpg',
  'mobile-demo.jpg',
  'api-portal-demo.jpg',
  'developer-settings-demo.jpg',
  'book-mode-light.jpg',
  'book-mode-dark.jpg',
  'book-mode-mobile.jpg',
  'book-settings-demo.jpg',
  'appearance-palettes-demo.jpg',
  'book-lead-detail-demo.jpg',
  'book-dashboard-demo.jpg',
  'book-form-mobile-demo.jpg',
  'email-workspace-demo.jpg',
  'email-preferences-demo.jpg',
  'email-weekly-branded-demo.jpg',
  'email-weekly-dark-demo.jpg',
  'email-release-announcement-demo.jpg',
  'email-preprod-test-outcome-demo.jpg',
];
for (const name of screenshots) {
  const source = 'site/assets/screenshots/' + name,
    bytes = await readFile(source);
  const record = manifest.find((r) => r.file === name);
  if (
    !record ||
    !['synthetic-demo', 'public-contract'].includes(record.mode) ||
    record.sha256 !== createHash('sha256').update(bytes).digest('hex')
  )
    throw Error('Screenshot is not a reviewed public capture: ' + name);
  await mkdir(out + '/assets/screenshots', { recursive: true });
  await copyFile(source, out + '/assets/screenshots/' + name);
}
for (const name of [
  '01-one-lead-many-conversations.png',
  '02-notes-to-reminders.png',
  '03-tested-release-observed.png',
]) {
  await mkdir(out + '/assets/illustrations', { recursive: true });
  await copyFile(
    'assets/salesdrone-guide-illustrations/' + name,
    out + '/assets/illustrations/' + name,
  );
}
for (const [source, target] of [
  [
    'apps/web/public/brand/avinya-enterprises-mark.svg',
    'assets/brand/avinya-enterprises-mark.svg',
  ],
  ['apps/web/public/icon.svg', 'assets/brand/icon.svg'],
  ['apps/web/public/brand/salesdrone-mark.png', 'assets/brand/salesdrone-mark.png'],
  [
    'node_modules/@fontsource-variable/open-sans/files/open-sans-latin-wght-normal.woff2',
    'assets/fonts/open-sans.woff2',
  ],
  [
    'node_modules/@fontsource-variable/open-sans/LICENSE',
    'assets/fonts/open-sans-LICENSE.txt',
  ],
  [
    'apps/web/public/fonts/google-sans/google-sans-latin-wght-normal.woff2',
    'assets/fonts/google-sans.woff2',
  ],
  [
    'node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2',
    'assets/fonts/manrope.woff2',
  ],
  [
    'apps/web/public/licenses/google-sans-OFL.txt',
    'assets/fonts/google-sans-LICENSE.txt',
  ],
  [
    'apps/web/public/licenses/Manrope-OFL.txt',
    'assets/fonts/manrope-LICENSE.txt',
  ],
]) {
  await mkdir(out + '/' + target.split('/').slice(0, -1).join('/'), {
    recursive: true,
  });
  await copyFile(source, out + '/' + target);
}
const template = await readFile('site/index.html', 'utf8');
const sectionIds = [...template.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)].map(
  (match) => match[1],
);
const navigation = template.match(
  /<nav aria-label="Guide sections">([\s\S]*?)<\/nav>/,
)?.[1];
const linkIds = [...(navigation || '').matchAll(/href="#([^"]+)"/g)].map(
  (match) => match[1],
);
if (
  !sectionIds.length ||
  new Set(sectionIds).size !== sectionIds.length ||
  JSON.stringify(sectionIds) !== JSON.stringify(linkIds)
)
  throw Error(
    'Guide navigation must match the unique section anchors in document order.',
  );
for (const id of sectionIds) {
  const marker = '{{SECTION_NUMBER:' + id + '}}';
  if (template.split(marker).length - 1 !== 2)
    throw Error(
      'Each guide section needs matching navigation and heading numbers: ' + id,
    );
}
const html = template
  .replace(/\{\{SECTION_NUMBER:([^}]+)\}\}/g, (_marker, id) => {
    const index = sectionIds.indexOf(id);
    if (index < 0) throw Error('Unknown guide section: ' + id);
    return String(index + 1).padStart(2, '0');
  })
  .replaceAll('{{APP_VERSION}}', pkg.version)
  .replaceAll(
    '{{API_COUNT}}',
    String(
      Object.values(
        JSON.parse(await readFile('docs/openapi.json', 'utf8')).paths,
      ).reduce(
        (n, p) =>
          n +
          Object.keys(p).filter((m) =>
            ['get', 'post', 'patch', 'put', 'delete'].includes(m),
          ).length,
        0,
      ),
    ),
  );
await writeFile(out + '/index.html', stamp(html));
await copyFile('site/guide.css', out + '/guide.css');
await writeFile(out + '/.nojekyll', '');
console.log(
  'Built curated public guide v' +
    pkg.version +
    ' with ' +
    screenshots.length +
    ' reviewed public screenshots.',
);

const settings = renderSettings(
  JSON.parse(await readFile('docs/settings-reference.json', 'utf8')),
  JSON.parse(await readFile('apps/web/src/lib/settings-sections.json', 'utf8')),
  TOKEN_SCOPES,
  pkg.version,
);
await writeFile(out + '/settings.html', stamp(settings.html));
if ((await readFile('docs/SETTINGS.md', 'utf8')) !== settings.markdown)
  throw Error('Stale settings reference: npm run docs:settings');

const product = renderProductGuide(
  JSON.parse(await readFile('docs/product-guide.json', 'utf8')),
  pkg.version,
  manifest,
);
await writeFile(out + '/product.html', stamp(product.html));
await copyFile('site/product.css', out + '/product.css');
await copyFile('site/product-search.js', out + '/product-search.js');

if ((await readFile('docs/PRODUCT-GUIDE.md', 'utf8')) !== product.markdown)
  throw Error('Stale product handbook: npm run docs:product');

const { sprints, redesign, preview } = JSON.parse(await readFile('docs/whats-new/roadmap.json', 'utf8'));
await mkdir(out + '/astryx', { recursive: true });
for (const [source, target] of [
  ['@astryxdesign/core/reset.css', 'reset.css'],
  ['@astryxdesign/core/astryx.css', 'core.css'],
  ['@astryxdesign/theme-neutral/theme.css', 'neutral.css'],
]) {
  await copyFile(fileURLToPath(import.meta.resolve(source)), out + '/astryx/' + target);
}
await copyFile('node_modules/@astryxdesign/theme-neutral/LICENSE', out + '/astryx/LICENSE.txt');
await mkdir(out + '/assets/roadmap', { recursive: true });
for (const name of ['flight-plan.webp', 'workspace-redesign.webp']) {
  await copyFile('site/assets/roadmap/' + name, out + '/assets/roadmap/' + name);
}
const publicReleases = JSON.parse(await readFile('docs/whats-new/releases.json', 'utf8'));
const changelog = await readFile('CHANGELOG.md', 'utf8');
const announcementPath = out + '/release-announcement.json';
await rm(announcementPath, { force: true });
if (process.env.DOCS_PUBLISHED_RELEASES) {
  const releases = JSON.parse(await readFile(process.env.DOCS_PUBLISHED_RELEASES, 'utf8'));
  const versions = new Set([...changelog.matchAll(/^## \[(\d+\.\d+\.\d+)\] - /gm)]
    .map(([, version]) => version));
  const dates = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
  });
  const published = new Map(releases
    .filter(({ tagName, isDraft, publishedAt }) => !isDraft && publishedAt && /^v\d+\.\d+\.\d+$/.test(tagName))
    .map(({ tagName, publishedAt }) => [tagName.slice(1), dates.format(new Date(publishedAt))]));
  if (!published.has(pkg.version)) throw Error('Current GitHub release is missing a publication date');
  const announcement = publicReleaseAnnouncement({
    version: pkg.version, commit: sourceCommit, releases,
    notes: publicReleases[pkg.version], changelog,
  });
  if (announcement) await writeFile(announcementPath, JSON.stringify(announcement));
  for (const [version, date] of published) {
    if (versions.has(version))
      publicReleases[version] = { ...publicReleases[version], published: date };
  }
}
const features = process.env.DOCS_ROADMAP_ISSUES
  ? publicRoadmapFeatures(JSON.parse(await readFile(process.env.DOCS_ROADMAP_ISSUES, 'utf8')))
  : preview;
await writeFile(out + '/roadmap.html', stamp(renderRoadmap(sprints, redesign, features)));
const releaseNotes = renderReleaseNotes(changelog, publicReleases, features, sprints);
await writeFile(out + '/releases.html', stamp(releaseNotes.index));
await mkdir(out + '/release-notes', { recursive: true });
for (const [version, html] of releaseNotes.pages)
  await writeFile(out + '/release-notes/v' + version + '.html', stamp(html));
await copyFile('site/release-filter.js', out + '/release-filter.js');
await copyFile('site/whats-new.css', out + '/whats-new.css');

await writeFile(out + '/sdlc.html', stamp(renderSdlcGuide()));
await copyFile('site/sdlc.css', out + '/sdlc.css');
await mkdir(out + '/assets/sdlc', { recursive: true });
for (const name of ['delivery-workflow.webp', 'verification-evidence.webp'])
  await copyFile('site/assets/sdlc/' + name, out + '/assets/sdlc/' + name);
