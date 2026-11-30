import assert from 'node:assert/strict';
import test from 'node:test';

import { HIGGSFIELD_GENJUTSU_MODELS } from '@/modules/genjutsu/model-config';
import { getGenjutsuProductTemplateVideoKey } from '@/modules/genjutsu/storage';

import { assertInThisTownAiVideoInputs } from './assert';
import {
  IN_THIS_TOWN_AI_VIDEO_DEFAULT_PROMPT,
  IN_THIS_TOWN_AI_VIDEO_PRODUCT_ID,
} from './constants';
import {
  assertInThisTownAiVideoProviderBinding,
  resolveInThisTownAiVideoProviderTarget,
} from './provider';

const full = {
  product: IN_THIS_TOWN_AI_VIDEO_PRODUCT_ID,
  mode: 'objects-swap',
  prompt: IN_THIS_TOWN_AI_VIDEO_DEFAULT_PROMPT,
  aspectRatio: '9:16',
  resolution: '480p',
  imageKeys: ['a', 'b'],
  contentTypes: ['image/jpeg', 'image/png'],
  contentLengths: [100, 200],
  useDefaultTemplate: true,
};
test('In This Town binds the Light objects swap model and its own template', () => {
  const model = HIGGSFIELD_GENJUTSU_MODELS.light['objects-swap'];
  assert.deepEqual(resolveInThisTownAiVideoProviderTarget(), {
    provider: 'higgsfield',
    model,
  });
  assert.doesNotThrow(() =>
    assertInThisTownAiVideoProviderBinding('higgsfield', model)
  );
  assert.throws(() =>
    assertInThisTownAiVideoProviderBinding(
      'higgsfield',
      HIGGSFIELD_GENJUTSU_MODELS.standard['objects-swap']
    )
  );
  assert.match(
    getGenjutsuProductTemplateVideoKey(IN_THIS_TOWN_AI_VIDEO_PRODUCT_ID),
    /in-this-town-ai-video/
  );
});
test('In This Town requires two photos, a server-owned template, fixed prompt and vertical aspect', () => {
  assert.doesNotThrow(() => assertInThisTownAiVideoInputs(full));
  for (const change of [
    { imageKeys: ['a'] },
    { contentTypes: ['image/jpeg', 'video/mp4'] },
    { useDefaultTemplate: false },
    { prompt: 'anything' },
    { aspectRatio: '16:9' },
    { resolution: '1080p' },
    { mode: 'motion-transfer' },
  ]) {
    assert.throws(() => assertInThisTownAiVideoInputs({ ...full, ...change }));
  }
});
test('In This Town preview only accepts 480p and a video plus two photos', () => {
  const preview = {
    ...full,
    preview: true,
    useDefaultTemplate: false,
    videoKey: 'clip',
    contentTypes: ['video/mp4', ...full.contentTypes],
    contentLengths: [300, ...full.contentLengths],
  };
  assert.doesNotThrow(() => assertInThisTownAiVideoInputs(preview));
  assert.throws(() =>
    assertInThisTownAiVideoInputs({ ...preview, resolution: '720p' })
  );
});
