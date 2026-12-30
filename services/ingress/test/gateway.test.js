import {HEALTH_PATH} from '../src/contract.js';
import {checkIngress,checkIngressIdentity} from '../../../scripts/ingress-checks.mjs';
import {createHmac, randomUUID} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { gzipSync } from 'node:zlib';
import { once } from 'node:events';
import { createGateway, JSON_LIMIT } from '../src/gateway.js';
import { verifyEmailReceipt } from '../../../functions/src/email-delivery.js';

async function fixture(t, handler) {
  const calls = []; const logs = [];
  const upstream = http.createServer(async (req, res) => {
    const chunks = []; for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks);
    calls.push({ url: req.url, headers: req.headers, body });
    if (handler) return handler(req, res, body);
    res.setHeader('Content-Type', 'application/json'); res.end('{"ok":true}');
  }).listen(0, '127.0.0.1'); await once(upstream, 'listening');
  const gateway = createGateway({ calendarTransport:true, upstream: `http://127.0.0.1:${upstream.address().port}`, allowLocalTest: true, version: '2.6.1', commit: 'synthetic', log: x => logs.push(x), timeoutMs: 1000 }).listen(0, '127.0.0.1'); await once(gateway, 'listening');
  t.after(() => { gateway.closeAllConnections(); gateway.close(); upstream.closeAllConnections(); upstream.close(); });
  return { calls, logs, url: `http://127.0.0.1:${gateway.address().port}` };
}

test('malformed, primitive and invalid compressed JSON never reach backend', async t => {
  const f = await fixture(t);
  for (const body of ['{', 'null', '42', '"private"', '[1,]']) {
    const r = await fetch(f.url + '/api/v1/leads', { method: 'POST', headers: { 'content-type': 'application/json' }, body });
    assert.equal(r.status, 400); const j = await r.json(); assert.equal(j.error.code, 'BAD_JSON'); assert.match(j.error.requestId, /^[a-f0-9-]{36}$/); assert.equal(r.headers.get('x-app-version'), '2.6.1'); assert.equal(r.headers.get('cache-control'), 'no-store');
  }
  const r = await fetch(f.url + '/api/v1/leads', { method: 'POST', headers: { 'content-type': 'application/json', 'content-encoding': 'gzip' }, body: 'invalid' });
  assert.equal(r.status, 400); assert.equal(f.calls.length, 0);
});
test('compressed expansion is bounded before managed parser', async t => {
  const f = await fixture(t);
  const r = await fetch(f.url + '/api/v1/leads', { method: 'POST', headers: { 'content-type': 'application/json', 'content-encoding': 'gzip' }, body: gzipSync(JSON.stringify({ text: 'a'.repeat(JSON_LIMIT) })) });
  assert.equal(r.status, 413); assert.equal((await r.json()).error.code, 'PAYLOAD_TOO_LARGE'); assert.equal(f.calls.length, 0);
});
test('valid compressed JSON preserves original bytes and authenticated headers', async t => {
  const f = await fixture(t); const bytes = gzipSync('{"value":"synthetic"}');
  const r = await fetch(f.url + '/api/v1/leads?example=private', { method: 'POST', headers: { 'content-type': 'application/json', 'content-encoding': 'gzip', authorization: 'Bearer synthetic', 'x-firebase-appcheck': 'synthetic', 'idempotency-key': 'synthetic', 'x-serverless-authorization': 'spoofed' }, body: bytes });
  assert.equal(r.status, 200); assert.deepEqual(f.calls[0].body, bytes); assert.equal(f.calls[0].headers.authorization, 'Bearer synthetic'); assert.equal(f.calls[0].headers['x-firebase-appcheck'], 'synthetic'); assert.equal(f.calls[0].headers['x-serverless-authorization'], undefined); assert.ok(f.logs.every(x => !x.includes('private') && !x.includes('Bearer')));
});
test('Resend receipt signatures survive only the callback route with original bytes', async t => {
  const at = '2026-11-26T00:00:00.000Z';
  const key = Buffer.from('synthetic ingress receipt verification fixture');
  const secret = 'whsec_' + key.toString('base64');
  const paths = ['/api/v1/email/receipts/resend', '/api/v1/email/beta/receipts/resend'];
  const body = Buffer.from('{\n  "type": "email.delivered", "data": {}\n}\n');
  const id = 'msg_ingress_test';
  const timestamp = String(Date.parse(at) / 1000);
  const signature = createHmac('sha256', key).update(id + '.' + timestamp + '.').update(body).digest('base64');
  const headers = {
    'content-type': 'application/json',
    'svix-id': id,
    'svix-timestamp': timestamp,
    'svix-signature': 'v1,' + signature,
    'x-serverless-authorization': 'untrusted',
  };
  const f = await fixture(t, (req, res, bytes) => {
    try {
      verifyEmailReceipt(bytes, req.headers, secret, at);
      res.writeHead(200).end();
    } catch (error) {
      res.writeHead(error.status ?? 500).end();
    }
  });
  for (const path of paths) {
    const index = f.calls.length;
    const signed = await fetch(f.url + path, { method: 'POST', headers, body });
    assert.equal(signed.status, 200);
    assert.deepEqual(f.calls[index].body, body);
    assert.equal(f.calls[index].headers['x-serverless-authorization'], undefined);
    const tampered = await fetch(f.url + path, { method: 'POST', headers, body: body.toString().trim() });
    assert.equal(tampered.status, 401);
  }
  const unrelated = await fetch(f.url + '/api/v1/leads', { method: 'POST', headers, body });
  assert.equal(unrelated.status, 401);
  assert.ok(Object.keys(f.calls.at(-1).headers).every(name => !name.startsWith('svix-')));
  assert.ok(f.logs.every(entry => !entry.includes(signature) && !entry.includes(id)));
});
test('binary attachments and backend denials retain bytes and response contract', async t => {
  const f = await fixture(t, (req, res) => { res.statusCode = 403; res.setHeader('Content-Type', 'application/json'); res.end('{"error":{"code":"FORBIDDEN"}}'); });
  const bytes = Buffer.from([0, 255, 5, 128]);
  const r = await fetch(f.url + '/api/v1/leads/synthetic/attachments', { method: 'PUT', headers: { 'content-type': 'application/octet-stream' }, body: bytes });
  assert.equal(r.status, 403); assert.deepEqual(f.calls[0].body, bytes); assert.equal((await r.json()).error.code, 'FORBIDDEN');
});
test('unavailable upstream returns a safe envelope without transport details', async t => {
  const f = await fixture(t, (req) => req.socket.destroy());
  const r = await fetch(f.url + '/api/v1/leads'); assert.equal(r.status, 502); assert.equal((await r.json()).error.code, 'UPSTREAM_UNAVAILABLE');
});
test('fixed origin rejects unsafe configuration and non-api routes', async t => {
  assert.throws(() => createGateway({ calendarTransport:true, upstream: 'http://example.com' }));
  assert.throws(() => createGateway({ calendarTransport:true, upstream: 'https://example.com/?target=private' }));
  const f = await fixture(t); const r = await fetch(f.url + '/other'); assert.equal(r.status, 404); assert.equal(f.calls.length, 0);
  const health = await fetch(f.url + HEALTH_PATH); assert.deepEqual(await health.json(), { version: '2.6.1', commit: 'synthetic' });
  assert.deepEqual(await checkIngressIdentity(f.url,{version:'2.6.1',commit:'synthetic'}),{version:'2.6.1',commit:'synthetic'});
  await assert.rejects(checkIngressIdentity(f.url,{version:'2.6.1',commit:'wrong'}),/identity mismatch/);
});

test('plain oversized requests and unsupported encodings fail without forwarding', async t=>{
 const f=await fixture(t);
 const r=await fetch(f.url+'/api/v1/leads',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({value:'a'.repeat(JSON_LIMIT)})});assert.equal(r.status,413);assert.equal((await r.json()).error.code,'PAYLOAD_TOO_LARGE');
 const invalid=await fetch(f.url+'/api/v1/leads',{method:'POST',headers:{'content-type':'application/json','content-encoding':'synthetic'},body:'{}'});assert.equal(invalid.status,415);assert.equal(f.calls.length,0);
});
test('slow upstream is bounded and does not expose internal socket errors',async t=>{
 const f=await fixture(t,()=>{});const r=await fetch(f.url+'/api/v1/leads');assert.equal(r.status,504);assert.equal((await r.json()).error.code,'REQUEST_TIMEOUT');
});

test('a stalled one-byte response returns a bounded timeout before any bytes reach the client', async t => {
  const f = await fixture(t, (_req, res) => {
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Length', '2');
    res.write(Buffer.from([255]));
  });
  const response = await fetch(f.url + '/api/v1/leads');
  assert.equal(response.status, 504);
  assert.equal(response.headers.get('content-type'), 'application/json');
  assert.equal((await response.json()).error.code, 'REQUEST_TIMEOUT');
});

test('an incomplete request body gets a bounded safe timeout without reaching backend',async t=>{
 const f=await fixture(t);
 const result=await new Promise((resolve,reject)=>{
  const req=http.request(f.url+'/api/v1/leads',{method:'POST',headers:{'content-type':'application/json','content-length':'100'}},async res=>{const chunks=[];for await(const c of res)chunks.push(c);resolve({status:res.statusCode,body:JSON.parse(Buffer.concat(chunks).toString())});});
  req.on('error',reject);t.after(()=>req.destroy());req.write('{');
 });
 assert.equal(result.status,504);assert.equal(result.body.error.code,'REQUEST_TIMEOUT');assert.equal(f.calls.length,0);
});

test('production probes exercise real ingress denial/parser boundaries without authenticated writes',async t=>{
 const f=await fixture(t,(_req,res)=>{const requestId=randomUUID();res.statusCode=401;res.setHeader('X-Request-Id',requestId);res.setHeader('Content-Type','application/json');res.end(JSON.stringify({error:{code:'UNAUTHENTICATED',requestId}}));});
 const results=await checkIngress(f.url,{version:'2.6.1'});assert.equal(results.length,5);assert.ok(results.every(r=>r.status==='passed'));assert.equal(f.calls.length,2);assert.ok(f.calls.every(call=>!call.headers.authorization));
});

test('tagged staging accepts the prior backend version only on forwarded denials', async t => {
  const f = await fixture(t, (_req, res) => {
    const requestId = randomUUID();
    res.writeHead(401, {'Content-Type': 'application/json', 'X-Request-Id': requestId, 'X-App-Version': '2.6.0'});
    res.end(JSON.stringify({error: {code: 'UNAUTHENTICATED', requestId}}));
  });
  await assert.rejects(checkIngress(f.url, {version: '2.6.1'}, {largeBody: false}), /compressed-json-denial/);
  const results = await checkIngress(f.url, {version: '2.6.1'}, {largeBody: false, upstreamVersion: '2.6.0'});
  assert.equal(results.length, 4);
});

test('operational health avoids Cloud Run reserved paths and rejects managed HTML errors',async()=>{
 assert.ok(!HEALTH_PATH.endsWith('z')&&!HEALTH_PATH.startsWith('/_ah/'));
 await assert.rejects(checkIngressIdentity('https://synthetic.example.invalid',{version:'2.6.2',commit:'synthetic'},{fetchImpl:async()=>new Response('<html>provider error</html>',{status:404,headers:{'content-type':'text/html'}})}),/did not return application JSON/);
});

test('the hosted full-size upload can have a longer deadline without weakening any parser assertion', async (t) => {
  const f = await fixture(t, (_req, res) => {
    const requestId = randomUUID();
    res.writeHead(401, {'Content-Type': 'application/json', 'X-Request-Id': requestId});
    res.end(JSON.stringify({error: {code: 'UNAUTHENTICATED', requestId}}));
  });
  const deadlines = [];
  const timeout = AbortSignal.timeout;
  t.mock.method(AbortSignal, 'timeout', (ms) => {
    deadlines.push(ms);
    return timeout(ms);
  });
  const result = await checkIngress(f.url, {version: '2.6.1'}, {largeBodyTimeoutMs: 60000});
  assert.equal(result.length, 5);
  assert.deepEqual(deadlines, [30000, 30000, 30000, 30000, 60000]);
});

test('private feed removes URL, identity and spoofed headers before forwarding',async t=>{
  const {calls,logs,url}=await fixture(t,(_req,res)=>{
    res.setHeader('x-request-id','internal-only');
    res.end('ok');
  });
  const secret='q'.repeat(43);
  const target=url+'/api/v1/calendar/feed/'+secret+'.ics';
  const headers={authorization:'Bearer synthetic','x-sdr-calendar-proof':'bogus','x-sdr-calendar-probe':'empty','if-none-match':secret};
  for(const method of ['GET','HEAD']) {
    const response = await fetch(target,{method,headers});
    assert.equal(response.status,200);
    assert.ok(logs.some(line => JSON.parse(line).requestId === response.headers.get('x-request-id')));
  }
  for(const targetUrl of [target+'?other=1',target+'x',url+'/api/v1/calendar/feed',target+'a'.repeat(2000)])
    assert.equal((await fetch(targetUrl,{headers})).status,404);
  assert.equal((await fetch(target,{method:'POST'})).status,404);
  assert.equal(calls.length,2);
  for(const call of calls){
    assert.equal(call.url,'/api/v1/calendar/feed');
    assert.match(call.headers['x-sdr-calendar-proof'],/^[a-f0-9]{64}$/);
    assert.equal(call.headers.authorization,undefined);
    assert.equal(call.headers['x-sdr-calendar-probe'],undefined);
  }
  assert.ok(!JSON.stringify([calls,logs]).includes(secret));
});
