import { describe, expect, it, vi } from 'vitest';
import {
  clamp,
  cn,
  createId,
  deepClone,
  formatZoom,
  isRecord,
  readFileAsDataUrl,
  readFileAsText,
  round,
  toFiniteNumber,
} from './utils';

describe('lib/utils', () => {
  it('clamp 限制数值范围', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(20, 0, 10)).toBe(10);
  });

  it('round 按小数位四舍五入', () => {
    expect(round(1.2345, 2)).toBe(1.23);
    expect(round(1.005, 1)).toBe(1);
    expect(round(2.5)).toBe(3);
  });

  it('toFiniteNumber 处理合法与非法输入', () => {
    expect(toFiniteNumber(12)).toBe(12);
    expect(toFiniteNumber('3.5')).toBe(3.5);
    expect(toFiniteNumber('abc', 7)).toBe(7);
    expect(toFiniteNumber(Number.NaN, 7)).toBe(7);
    expect(toFiniteNumber(Number.POSITIVE_INFINITY, 9)).toBe(9);
    expect(toFiniteNumber(null, 2)).toBe(0);
    expect(toFiniteNumber(undefined, 2)).toBe(2);
  });

  it('isRecord 仅对普通对象返回 true', () => {
    expect(isRecord({})).toBe(true);
    expect(isRecord([])).toBe(false);
    expect(isRecord(null)).toBe(false);
    expect(isRecord('x')).toBe(false);
  });

  it('deepClone 生成互不影响的副本', () => {
    const source = { nested: { list: [1, 2, 3] } };
    const copy = deepClone(source);
    copy.nested.list.push(4);
    expect(source.nested.list).toEqual([1, 2, 3]);
    expect(copy.nested.list).toEqual([1, 2, 3, 4]);
  });

  it('createId 生成带前缀的唯一标识', () => {
    const a = createId('w');
    const b = createId('w');
    expect(a).toMatch(/^w_/);
    expect(a).not.toBe(b);
  });

  it('formatZoom 输出百分比文本', () => {
    expect(formatZoom(0.456)).toBe('46%');
    expect(formatZoom(1)).toBe('100%');
    expect(formatZoom(0.1)).toBe('10%');
  });

  it('cn 合并并去重 Tailwind 类名', () => {
    expect(cn('tw:px-2', null, undefined, 'tw:px-4')).toBe('tw:px-4');
  });

  it('readFileAsText 与 readFileAsDataUrl 读取文件', async () => {
    const file = new File(['hello'], 'a.txt', { type: 'text/plain' });
    await expect(readFileAsText(file)).resolves.toBe('hello');
    const dataUrl = await readFileAsDataUrl(file);
    expect(dataUrl.startsWith('data:text/plain')).toBe(true);
  });

  it('readFileAsText 在读取失败时 reject', async () => {
    const original = FileReader.prototype.readAsText;
    const spy = vi.spyOn(FileReader.prototype, 'readAsText').mockImplementation(function (this: FileReader) {
      Object.defineProperty(this, 'error', { value: new Error('boom') });
      this.onerror?.(new ProgressEvent('error') as ProgressEvent<FileReader>);
    });
    await expect(readFileAsText(new File(['x'], 'x.txt'))).rejects.toThrow('boom');
    spy.mockRestore();
    FileReader.prototype.readAsText = original;
  });
});
