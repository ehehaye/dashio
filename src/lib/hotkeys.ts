/** 键盘事件的最小字段子集，便于纯函数单测直接传入普通对象 */
export type KeyEventLike = Pick<
  KeyboardEvent,
  'key' | 'code' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey'
>;

export interface HotkeySpec {
  /** 主按键（忽略大小写），与 event.key 比较；传数组表示任一匹配 */
  key?: string | readonly string[];
  /** 物理键码，与 event.code 比较（如 Digit1，用于跨键盘布局匹配） */
  code?: string;
  /** 是否按住 Cmd/Ctrl（两者任一均算）；省略时不限制 */
  mod?: boolean;
  /** 是否按住 Shift；省略时不限制 */
  shift?: boolean;
  /** 是否按住 Alt；省略时不限制 */
  alt?: boolean;
}

/** 判断键盘事件是否匹配指定组合键；未声明的修饰键不参与比较 */
export function isHotkey(event: KeyEventLike, spec: HotkeySpec): boolean {
  if (spec.mod !== undefined && spec.mod !== (event.metaKey || event.ctrlKey)) return false;
  if (spec.shift !== undefined && spec.shift !== event.shiftKey) return false;
  if (spec.alt !== undefined && spec.alt !== event.altKey) return false;
  if (spec.code !== undefined && spec.code !== event.code) return false;
  if (spec.key !== undefined) {
    const keys = Array.isArray(spec.key) ? spec.key : [spec.key];
    if (!keys.some((item) => item.toLowerCase() === event.key.toLowerCase())) return false;
  }
  return spec.key !== undefined || spec.code !== undefined;
}
