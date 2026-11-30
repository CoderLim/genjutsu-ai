import assert from 'node:assert/strict';
import test from 'node:test';

import { HIGGSFIELD_GENJUTSU_MODELS } from '@/modules/genjutsu/model-config';
import { getGenjutsuProductTemplateVideoKey } from '@/modules/genjutsu/storage';

import { assertInThisTownAiVideoInputs } from './assert';
import {
  IN_THIS_TOWN_AI_VIDEO_DUO_PROMPT,
  IN_THIS_TOWN_AI_VIDEO_PRODUCT_ID,
  IN_THIS_TOWN_AI_VIDEO_SOLO_PROMPT,
} from './constants';
import {
  assertInThisTownAiVideoProviderBinding,
  resolveInThisTownAiVideoProviderTarget,
} from './provider';

const duo = {
  product: IN_THIS_TOWN_AI_VIDEO_PRODUCT_ID,
  mode: 'objects-swap',
  prompt: IN_THIS_TOWN_AI_VIDEO_DUO_PROMPT,
  preset: 'duo',
  aspectRatio: '9:16',
  resolution: '480p',
  imageKeys: ['a', 'b'],
  contentTypes: ['image/jpeg', 'image/png'],
  contentLengths: [100, 200],
  useDefaultTemplate: true,
};

const solo = {
  product: IN_THIS_TOWN_AI_VIDEO_PRODUCT_ID,
  mode: 'objects-swap',
  prompt: IN_THIS_TOWN_AI_VIDEO_SOLO_PROMPT,
  preset: 'solo',
  aspectRatio: '9:16',
  resolution: '480p',
  imageKeys: ['a'],
  contentTypes: ['image/jpeg'],
  contentLengths: [100],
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

test('In This Town duo requires two photos, a server-owned template, fixed prompt and vertical aspect', () => {
  assert.doesNotThrow(() => assertInThisTownAiVideoInputs(duo));
  for (const change of [
    { imageKeys: ['a'] },
    { contentTypes: ['image/jpeg', 'video/mp4'] },
    { useDefaultTemplate: false },
    { prompt: 'anything' },
    { aspectRatio: '16:9' },
    { resolution: '1080p' },
    { mode: 'motion-transfer' },
    { prompt: IN_THIS_TOWN_AI_VIDEO_SOLO_PROMPT },
  ]) {
    assert.throws(() => assertInThisTownAiVideoInputs({ ...duo, ...change }));
  }
});

test('In This Town solo requires one photo and the solo prompt', () => {
  assert.doesNotThrow(() => assertInThisTownAiVideoInputs(solo));
  assert.throws(() =>
    assertInThisTownAiVideoInputs({
      ...solo,
      imageKeys: ['a', 'b'],
      contentTypes: ['image/jpeg', 'image/png'],
      contentLengths: [100, 200],
    })
  );
  assert.throws(() =>
    assertInThisTownAiVideoInputs({
      ...solo,
      prompt: IN_THIS_TOWN_AI_VIDEO_DUO_PROMPT,
    })
  );
});

test('In This Town preview accepts 480p with trimmed video plus cast photos', () => {
  const duoPreview = {
    ...duo,
    preview: true,
    useDefaultTemplate: false,
    videoKey: 'clip',
    contentTypes: ['video/mp4', ...duo.contentTypes],
    contentLengths: [300, ...duo.contentLengths],
  };
  assert.doesNotThrow(() => assertInThisTownAiVideoInputs(duoPreview));
  assert.throws(() =>
    assertInThisTownAiVideoInputs({ ...duoPreview, resolution: '720p' })
  );

  const soloPreview = {
    ...solo,
    preview: true,
    useDefaultTemplate: false,
    videoKey: 'clip',
    contentTypes: ['video/mp4', ...solo.contentTypes],
    contentLengths: [300, ...solo.contentLengths],
  };
  assert.doesNotThrow(() => assertInThisTownAiVideoInputs(soloPreview));
});
