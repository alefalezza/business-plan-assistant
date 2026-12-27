import assert from 'node:assert/strict';
import { test } from 'vitest';
import { readPublicUrl } from '../../build/page.ts';

test('l’indirizzo di pubblicazione è facoltativo', () => {
  assert.equal(readPublicUrl(undefined), null);
  assert.equal(readPublicUrl(' '), null);
});

test('la sottocartella finisce sempre con una barra', () => {
  assert.equal(readPublicUrl('https://piani.example')?.href, 'https://piani.example/');
  assert.equal(readPublicUrl('https://example.com/piano?x=1#y')?.href, 'https://example.com/piano/');
  assert.equal(readPublicUrl('http://localhost:8080')?.pathname, '/');
});

test('un indirizzo senza https o incompleto ferma la build', () => {
  for (const wrong of ['http://example.com', 'example.com/piano', '/piano'])
    assert.throws(() => readPublicUrl(wrong), /PUBLIC_URL/);
});
