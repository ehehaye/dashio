import { useDarkMode } from '@reactuses/core';

export const THEME_STORAGE_KEY = 'dashio-studio:theme';

/**
 * 应用外壳明暗主题：
 * 借助 reactuse 的 useDarkMode 管理 html 上的 dark 类与本地持久化。
 */
export function useAppTheme() {
  const [isDark, toggle, setDark] = useDarkMode({
    defaultValue: false,
    classNameDark: 'dark',
    classNameLight: 'light',
    storageKey: THEME_STORAGE_KEY,
  });

  return {
    isDark: isDark === true,
    toggle: toggle,
    setDark: (value: boolean) => setDark(value),
  };
}
