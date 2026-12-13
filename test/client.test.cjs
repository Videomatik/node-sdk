const assert = require('node:assert/strict');
const test = require('node:test');
const axios = require('axios');
const { pathToFileURL } = require('node:url');

const probe = require.resolve('probe-image-size');
const images = [];
require(probe);
const originalProbe = require.cache[probe].exports;
require.cache[probe].exports = async (url) => {
  images.push(url);
  return { width: 120, height: 30 };
};
const Api = require('..');
require.cache[probe].exports = originalProbe;

function fixture(data, host = 'https://example.invalid/v2') {
  const client = new Api({ apiKey: 'test-only-request-key', host });
  const calls = [];
  client.axios.defaults.adapter = async (config) => {
    calls.push(config);
    return { status: 200, statusText: 'OK', headers: {}, data, config };
  };
  return { client, calls };
}

test('CommonJS and default import return the same client class', async () => {
  const esm = await import(pathToFileURL(require.resolve('..')).href);
  assert.equal(esm.default, Api);
  assert.equal(typeof Api, 'function');
});

test('uses the existing endpoint and authentication for template calls', async () => {
  const client = new Api({ apiKey: 'local-fixture' });
  assert.equal(client.host, 'https://api.videomatik.com.br');
  const { client: custom, calls } = fixture([{ name: 'Square' }]);
  assert.deepEqual(await custom.getTemplateCompositions('ad-3'), [{ name: 'Square' }]);
  assert.equal(calls[0].url, '/v1/templates/ad-3/compositions');
  assert.equal(calls[0].baseURL, 'https://example.invalid/v2');
  assert.equal(calls[0].headers.get('authorization'), 'test-only-request-key');
});

test('the SDK keeps references with spaces and punctuation in one URL component', async () => {
  const { client, calls } = fixture({});
  await client.getTemplateCustomJSON('Demo #2');
  await client.getTemplateCompositions('Demo #2');
  await client.getOneVideoRequest('Part A/B');
  assert.deepEqual(calls.map((v) => v.url), [
    '/v1/templates/Demo%20%232/custom-json',
    '/v1/templates/Demo%20%232/compositions',
    '/v1/video-requests/Part%20A%2FB',
  ]);
});

test('authorization is redacted in serialized transport errors', async () => {
  const { client, calls } = fixture({});
  await client.getOneVideoRequest(123);
  const error = new axios.AxiosError('offline fixture', 'ERR_NETWORK', calls[0]);
  assert.equal(calls[0].url, '/v1/video-requests/123');
  assert.equal(JSON.stringify(error).includes('test-only-request-key'), false);
  assert.equal(calls[0].headers.get('authorization'), 'test-only-request-key');
});

test('authenticated requests follow redirects only on their configured origin', async () => {
  const { client, calls } = fixture([]);
  await client.listVideoRequests();
  assert.equal(calls[0].allowAbsoluteUrls, false);
  const redirect = calls[0].beforeRedirect;
  assert.doesNotThrow(() => redirect({ href: 'https://example.invalid/v2/results' }));
  assert.throws(() => redirect({ href: 'https://elsewhere.invalid/v2/' }), /origin/);
});

test('pagination and both JSON response encodings remain supported', async () => {
  const { client, calls } = fixture([
    { id: 7, customJSON: '{"value":"a"}' },
    { id: 8, customJSON: { value: 'b' } },
  ]);
  const rows = await client.listVideoRequests({ limit: 6, offset: 0 });
  assert.deepEqual(calls[0].params, { limit: 6, offset: 0 });
  assert.deepEqual(rows.map((v) => v.customJSON.value), ['a', 'b']);
});

test('creation preserves actions and JSON in a single POST', async () => {
  const { client, calls } = fixture({ id: 'new-id', customJSON: '{}' });
  const video = { templateId: 'demo', customJSON: {}, actions: [{ type: 'webhook', url: 'https://example.invalid/hook' }] };
  assert.deepEqual(await client.createVideoRequest(video), { id: 'new-id', customJSON: {} });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, 'post');
  assert.equal(calls[0].url, '/v1/video-requests');
  assert.deepEqual(JSON.parse(calls[0].data), video);
});

test('size lookups stay opt-in and skip empty slots', async () => {
  const source = 'https://static.example.invalid/placeholder.png';
  const { client } = fixture({ images: [{ source, tag: 'banner' }, { tag: 'logo' }] });
  const original = await client.getTemplateCustomJSON('banner');
  assert.equal(original.images[0].width, undefined);
  assert.deepEqual(images, []);
  const result = await client.getTemplateCustomJSON('banner', { getImageSizes: true });
  assert.deepEqual(images, [source]);
  assert.deepEqual(result.images, [{ source, tag: 'banner', width: 120, height: 30 }, { tag: 'logo' }]);
});
