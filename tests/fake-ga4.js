// fake-ga4.js
// Tools for the GA4 request tests (tests/ga4-requests.spec.js). They make sure test data never
// reaches the real Google Analytics, while still letting the tests read every GA4 request.
//
// How it works:
// 1. The test browser is started with a rule that sends EVERY web address to a small fake server
//    on this computer, except www.googletagmanager.com (so the real GTM container loads) and the
//    local copy of the shop. So even an address we didn't expect can't reach the internet.
// 2. The fake server answers every request itself and keeps a copy. Every answer carries the
//    header "x-fake-ga4: 1", so its answers can be told apart from a real Google server's.
// 3. Chrome's own network log records every request the browser makes, including requests sent
//    as a page closes (which Playwright's own request interception can miss). After each test the
//    log is checked: every request to any address other than the shop and GTM must have been
//    answered by the fake server, or have failed. Anything else counts as a leak.
//
// Works on macOS and Linux (for example GitHub Actions). It needs the openssl command, which both have.

const fs = require('fs');
const os = require('os');
const path = require('path');
const net = require('net');
const http = require('http');
const https = require('https');
const { execFileSync } = require('child_process');

const MARKER_HEADER = 'x-fake-ga4';
const GTM_HOST = 'www.googletagmanager.com';
const LOCAL_HOSTS = ['127.0.0.1', 'localhost', '::1', '[::1]'];
// The only GTM addresses the browser may use for real (www.googletagmanager.com is left open on
// purpose, so the real container loads):
// - the container and the Google tag library (GET only)
// - GTM's own diagnostics requests, /a and /td. Google sends these now and then. They carry
//   timing data and the page path, but must never carry GA4 event data.
const GTM_LIBRARY_PATHS = ['/gtm.js', '/gtag/js'];
const GTM_DIAGNOSTIC_PATHS = ['/a', '/td'];
// Must never appear in a GTM diagnostics request: GA4 event names or fields, product lists,
// a GA4 measurement ID, an order or product ID, or an email address.
const GTM_FORBIDDEN = /(^|[?&])(en|ep\.[a-z_]+|epn\.[a-z_]+|pr\d+|cu)=|tid=G-|NN-\d|%40|@/i;

// ---------- Certificate ----------

// A throwaway self-signed certificate, made fresh in a temporary folder. Never stored in the repo.
function makeCertificate() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fake-ga4-cert-'));
  const keyFile = path.join(dir, 'key.pem');
  const certFile = path.join(dir, 'cert.pem');
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', keyFile,
    '-out', certFile, '-days', '1', '-subj', '/CN=fake-ga4.test'], { stdio: 'ignore' });
  const result = { key: fs.readFileSync(keyFile), cert: fs.readFileSync(certFile) };
  fs.rmSync(dir, { recursive: true, force: true });   // keep it in memory only
  return result;
}

// ---------- The fake server ----------

// Starts the fake server on a free port. It speaks both HTTPS and plain HTTP on the same port.
// "transform" lets a test change what is recorded (used only for the deliberate breaks).
async function startFakeServer(certificate, transform = (r) => [r]) {
  const requests = [];

  function handle(req, res) {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const record = {
        method: req.method,
        host: (req.headers.host || '').replace(/:\d+$/, ''),
        url: req.url,
        body: Buffer.concat(chunks).toString('utf8'),
        time: Date.now()
      };
      for (const r of transform(record)) requests.push(r);
      const origin = req.headers.origin;
      res.writeHead(req.url.includes('/g/collect') || req.method === 'OPTIONS' ? 204 : 404, {
        [MARKER_HEADER]: '1',
        'Access-Control-Allow-Origin': origin || '*',
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Allow-Headers': '*'
      });
      res.end();
    });
  }

  const httpsServer = https.createServer(certificate, handle);
  const httpServer = http.createServer(handle);
  // Look at the first byte: 0x16 starts a TLS (HTTPS) handshake, anything else is plain HTTP.
  const server = net.createServer((socket) => {
    socket.once('data', (first) => {
      socket.pause();
      socket.unshift(first);
      (first[0] === 0x16 ? httpsServer : httpServer).emit('connection', socket);
      process.nextTick(() => socket.resume());
    });
    socket.on('error', () => {});
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

  return {
    port: server.address().port,
    requests,
    reset() { requests.length = 0; },
    async close() {
      await new Promise((resolve) => server.close(resolve));
      httpsServer.close(); httpServer.close();
    }
  };
}

// A port with nothing listening, for the "requests should only fail" check.
async function closedPort() {
  const s = net.createServer();
  await new Promise((resolve) => s.listen(0, '127.0.0.1', resolve));
  const port = s.address().port;
  await new Promise((resolve) => s.close(resolve));
  return port;
}

// Chrome settings for these tests only.
function browserArgs(fakePort, netLogFile) {
  const shopHosts = LOCAL_HOSTS.map((h) => 'EXCLUDE ' + h);
  return [
    `--host-resolver-rules=MAP * 127.0.0.1:${fakePort}, EXCLUDE ${GTM_HOST}, ${shopHosts.join(', ')}`,
    '--disable-quic',                 // no HTTP/3, so nothing goes around the rule over UDP
    '--ignore-certificate-errors',    // accept the fake server's self-signed certificate (these tests only)
    `--log-net-log=${netLogFile}`,
    '--net-log-capture-mode=Everything'
  ];
}

// ---------- Reading Chrome's network log ----------

function readNetLog(file) {
  let text = fs.readFileSync(file, 'utf8').trim();
  // If Chrome stopped before finishing the file, close the JSON so it can still be read.
  if (!text.endsWith('}')) text = text.replace(/,\s*$/, '') + ']}';
  const log = JSON.parse(text);
  const eventName = {};
  for (const [name, id] of Object.entries(log.constants.logEventTypes)) eventName[id] = name;

  const bySource = new Map();
  for (const e of log.events) {
    if (!bySource.has(e.source.id)) bySource.set(e.source.id, []);
    bySource.get(e.source.id).push(e);
  }

  const requests = [];
  for (const events of bySource.values()) {
    const start = events.find((e) => eventName[e.type] === 'URL_REQUEST_START_JOB');
    if (!start || !start.params || !start.params.url) continue;
    const headerLines = events
      .filter((e) => eventName[e.type] === 'HTTP_TRANSACTION_READ_RESPONSE_HEADERS')
      .flatMap((e) => (e.params && e.params.headers) || []);
    const netErrors = events.map((e) => e.params && e.params.net_error).filter((n) => n);
    requests.push({
      url: start.params.url,
      method: start.params.method,
      gotResponse: headerLines.length > 0,
      fromFake: headerLines.some((h) => h.toLowerCase().startsWith(MARKER_HEADER + ':')),
      netErrors
    });
  }
  return requests;
}

// Every problem in the network log: any request that may have reached a real server other than
// the local shop or the two allowed GTM addresses.
function findLeaks(netLogRequests) {
  const leaks = [];
  for (const r of netLogRequests) {
    let url;
    try { url = new URL(r.url); } catch (e) { continue; }
    if (!['http:', 'https:'].includes(url.protocol)) continue;
    if (LOCAL_HOSTS.includes(url.hostname)) continue;
    if (url.hostname === GTM_HOST) {
      const isLibrary = r.method === 'GET' && GTM_LIBRARY_PATHS.includes(url.pathname);
      const isDiagnostic = ['GET', 'POST'].includes(r.method) && GTM_DIAGNOSTIC_PATHS.includes(url.pathname);
      if (!isLibrary && !isDiagnostic) {
        leaks.push({ reason: 'unexpected GTM request', url: r.url, method: r.method });
      } else if (isDiagnostic && GTM_FORBIDDEN.test(url.search)) {
        leaks.push({ reason: 'GTM diagnostics request holds GA4 event data', url: r.url });
      }
      continue;
    }
    // Any other address: it must have been answered by the fake server, or got no answer at all.
    if (r.gotResponse && !r.fromFake) leaks.push({ reason: 'answered by a real server', url: r.url });
  }
  return leaks;
}

// ---------- Reading GA4 requests ----------

const PLAN_EVENTS = [
  'view_item_list', 'select_item', 'view_item', 'add_to_cart', 'remove_from_cart',
  'view_cart', 'begin_checkout', 'add_shipping_info', 'add_payment_info', 'purchase'
];

// "idNN-001~nmRidge Ballpoint Pen~caPens~pr4.5~qt1" -> { id, nm, ca, pr, qt }
function parseProduct(text) {
  const out = {};
  for (const part of text.split('~')) out[part.slice(0, 2)] = part.slice(2);
  return out;
}

// One GA4 request can hold several events: shared values are in the address, and each line
// of the body (if any) is one event. With no body, the address alone is one event.
function eventsFromRequest(record) {
  const url = new URL(record.url, 'https://' + (record.host || 'unknown'));
  const shared = Object.fromEntries(url.searchParams);
  const lines = record.body.split(/\r?\n/).filter((l) => l.trim() !== '');
  const eventParams = lines.length ? lines.map((l) => ({ ...shared, ...Object.fromEntries(new URLSearchParams(l)) })) : [shared];
  return eventParams.map((p) => ({
    name: p.en,
    params: p,
    host: record.host,
    products: Object.keys(p).filter((k) => /^pr\d+$/.test(k))
      .sort((a, b) => Number(a.slice(2)) - Number(b.slice(2)))
      .map((k) => parseProduct(p[k]))
  }));
}

module.exports = {
  makeCertificate, startFakeServer, closedPort, browserArgs, readNetLog, findLeaks,
  eventsFromRequest, PLAN_EVENTS, GTM_HOST, MARKER_HEADER
};
