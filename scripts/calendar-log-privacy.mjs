// Pre-production only. Deliberately leave production and unrelated log streams intact.
import { cloud } from './cloud-access.mjs';
const project = 'sales-drone-avinya';
const logging = 'https://logging.googleapis.com/v2/projects/' + project;
const name = 'salesdrone_preprod_calendar_privacy';
const filter = [
  '(resource.type="cloud_run_revision" AND (resource.labels.service_name="salesdrone-preprod-ingress" OR resource.labels.service_name="preprodapi") OR resource.type="firebase_domain" AND resource.labels.site_name="sales-drone-avinya-preprod")',
  'AND (httpRequest.requestUrl:"/api/v1/calendar/feed" OR httpRequest.referer:"/api/v1/calendar/feed")',
].join(' ');
const projectInfo = await cloud('https://cloudresourcemanager.googleapis.com/v3/projects/' + project);
const { sinks, nextPageToken } = await cloud(logging + '/sinks');
if (projectInfo.parent || nextPageToken || sinks.length !== 2 || !sinks.some(s => s.name === '_Required'))
  throw Error('Review inherited or additional log destinations before enabling subscriptions');
const sink = sinks.find(s => s.name === '_Default');
if (!sink || sink.disabled) throw Error('Expected active default sink');
if (!sink.exclusions?.some(e => e.name === name) && process.argv.includes('--apply')) {
  await cloud(logging + '/exclusions', { method: 'POST', body: JSON.stringify({
    name, filter, description: 'Exclude private pre-production calendar URLs. Keep sanitized application outcomes.',
  }) });
}
const verified = await cloud(logging + '/sinks/_Default');
if (!verified.exclusions?.some(e => e.name === name && !e.disabled && e.filter === filter))
  throw Error('Missing calendar route privacy exclusion');
console.log('Verified pre-production calendar exclusion and project sink inventory. Run live canaries before activation.');
