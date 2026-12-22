import { describe, expect, it } from 'vitest';
import { computePreviewScale } from './preview';

describe('lib/preview computePreviewScale', () => {
  const board = { width: 1920, height: 1080 };

  it('fullscreen 取宽高比例的较小值并扣除留白', () => {
    const scale = computePreviewScale({ ...board, scaleMode: 'fullscreen' }, { width: 1024, height: 768 });
    expect(scale).toBeCloseTo(Math.min((1024 - 64) / 1920, (768 - 64) / 1080), 5);
  });

  it('width 仅按宽度适应', () => {
    const scale = computePreviewScale({ ...board, scaleMode: 'width' }, { width: 1024, height: 768 });
    expect(scale).toBeCloseTo((1024 - 64) / 1920, 5);
  });

  it('height 仅按高度适应', () => {
    const scale = computePreviewScale({ ...board, scaleMode: 'height' }, { width: 1024, height: 768 });
    expect(scale).toBeCloseTo((768 - 64) / 1080, 5);
  });

  it('original 始终为 1', () => {
    expect(computePreviewScale({ ...board, scaleMode: 'original' }, { width: 200, height: 200 })).toBe(1);
  });

  it('缩放值被限制在 0.05 ~ 4 之间', () => {
    expect(
      computePreviewScale({ width: 4000, height: 4000, scaleMode: 'fullscreen' }, { width: 10, height: 10 }),
    ).toBe(0.05);
    expect(
      computePreviewScale({ width: 100, height: 100, scaleMode: 'width' }, { width: 4000, height: 4000 }),
    ).toBe(4);
  });
});
