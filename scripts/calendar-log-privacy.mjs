// Pre-production only. Deliberately leave production and unrelated log streams intact.
import { cloud } from './cloud-access.mjs';
const project = 'sales-drone-avinya';
const logging = 'https://logging.googleapis.com/v2/projects/' + project;
const name = 'salesdrone_preprod_calendar_privacy';
const filter = [
  '((resource.type="cloud_run_revision" AND (resource.labels.service_name="salesdrone-preprod-ingress" OR resource.labels.service_name="preprodapi")) OR (resource.type="firebase_domain" AND resource.labels.site_name="sales-drone-avinya-preprod"))',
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

// Never accept a URL or token as input. A routing change can take time to
// propagate. Only a fresh batch with both positive controls counts as evidence.
if (process.argv.includes('--probe')) {
  const { randomBytes } = await import('node:crypto');
  const marker = () => randomBytes(16).toString('hex');
  const start = new Date().toISOString();
  const probes = [];
  for (const host of ['salesdrone-preprod-ingress-qoyfkgcrbq-el.a.run.app','sales-drone-avinya-preprod.web.app']) {
    for (const [action, expected] of [['probe',200],['denied',404],['control',401]]) {
      const a = marker(), b = marker();
      const suffix = action === 'control' ? 'snapshot?probe=' + a
        : 'feed/' + action + '-' + a + '.ics?probe=' + b;
      const response = await fetch('https://' + host + '/api/v1/calendar/' + suffix,
        { redirect:'error', signal:AbortSignal.timeout(60000) });
      const body = await response.text();
      if (response.status !== expected || !response.headers.get('cache-control')?.includes('no-store')
          || body.includes(a) || body.includes(b) || (expected === 200 &&
          (!body.startsWith('BEGIN:VCALENDAR') || body.includes('VEVENT'))))
        throw Error('Unexpected synthetic probe response from ' + host + ' for ' + action);
      probes.push({action,a,b,expected,requestId:response.headers.get('x-request-id')});
    }
  }
  console.log('Synthetic markers only for the separate tenant check', start,
    probes.map(({action,a,b}) => action === 'control' ? [a] : [a,b]));
  await new Promise(resolve => setTimeout(resolve, 60000));
  const end = new Date().toISOString();
  const filter = 'timestamp>="' + start + '" AND timestamp<="' + end + '" AND ' +
    '(resource.labels.service_name="salesdrone-preprod-ingress" OR resource.labels.service_name="preprodapi" OR resource.type="firebase_domain")';
  const result = await cloud('https://logging.googleapis.com/v2/entries:list', {
    method:'POST', body:JSON.stringify({resourceNames:['projects/'+project], filter, pageSize:1000}),
  });
  if (result.nextPageToken) throw Error('Incomplete logging window. Repeat during a quiet period.');
  const rows = result.entries || [];
  for (const p of probes) {
    if (p.action === 'control') {
      for (const service of ['salesdrone-preprod-ingress','preprodapi'])
        if (!rows.some(row => row.resource.labels.service_name === service && row.httpRequest?.requestUrl?.includes(p.a)))
          throw Error('Missing log ingestion control at ' + service);
    } else {
      if (rows.some(row => [p.a,p.b].some(value => JSON.stringify(row).includes(value))))
        throw Error('Synthetic calendar URL marker found in Cloud Logging');
      if (!p.requestId || !rows.some(({jsonPayload:r}) => r?.route === '/calendar/feed' &&
          r.requestId === p.requestId && r.status === p.expected && Number.isFinite(r.durationMs)))
        throw Error('Missing sanitized calendar status or duration');
    }
  }
  console.log('Cloud Logging controls passed. Dynatrace and client checks remain separate.');
}
