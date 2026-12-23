import { describe, expect, it } from 'vitest';
import { isHotkey, type KeyEventLike } from '@/lib/hotkeys';

const event = (overrides: Partial<KeyEventLike> = {}): KeyEventLike => ({
  key: '',
  code: '',
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  ...overrides,
});

describe('lib/hotkeys isHotkey', () => {
  it('mod 同时匹配 Cmd 与 Ctrl，且区分是否按下', () => {
    expect(isHotkey(event({ key: 'z', metaKey: true }), { mod: true, key: 'z' })).toBe(true);
    expect(isHotkey(event({ key: 'Z', ctrlKey: true }), { mod: true, key: 'z' })).toBe(true);
    expect(isHotkey(event({ key: 'z' }), { mod: true, key: 'z' })).toBe(false);
    expect(isHotkey(event({ key: 'z', metaKey: true }), { mod: false, key: 'z' })).toBe(false);
  });

  it('未声明的修饰键不参与比较，声明后严格匹配', () => {
    expect(isHotkey(event({ key: 'z', metaKey: true, shiftKey: true }), { mod: true, key: 'z' })).toBe(true);
    expect(
      isHotkey(event({ key: 'z', metaKey: true, shiftKey: true }), { mod: true, shift: true, key: 'z' }),
    ).toBe(true);
    expect(isHotkey(event({ key: 'z', metaKey: true }), { mod: true, shift: true, key: 'z' })).toBe(false);
    expect(
      isHotkey(event({ key: 'Enter', ctrlKey: true, altKey: true }), { mod: true, alt: true, key: 'Enter' }),
    ).toBe(true);
  });

  it('支持主按键数组与物理键码', () => {
    expect(isHotkey(event({ key: '=' }), { key: ['Delete', '='] })).toBe(true);
    expect(
      isHotkey(event({ key: 'DigitX', code: 'Digit1', shiftKey: true }), { shift: true, code: 'Digit1' }),
    ).toBe(true);
    expect(
      isHotkey(event({ key: '1', code: 'Digit2', shiftKey: true }), { shift: true, code: 'Digit1' }),
    ).toBe(false);
  });

  it('仅声明修饰键时不会误匹配任意按键', () => {
    expect(isHotkey(event({ shiftKey: true }), { shift: true })).toBe(false);
  });
});
