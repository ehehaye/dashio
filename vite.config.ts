/// <reference types="vitest/config" />
import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { codeInspectorPlugin } from 'code-inspector-plugin';
import { defineConfig } from 'vite';
import cdn from 'vite-plugin-cdn-import';

export default defineConfig(({ command }) => ({
  plugins: [
    // 开发环境启用点击页面元素跳转编辑器源码（仅 dev 生效；需排在 react 插件之前）
    command === 'serve' && codeInspectorPlugin({ bundler: 'vite' }),
    react(),
    tailwindcss(),
    // 生产构建将 GPT-Vis 引擎改为从 npmmirror CDN 加载（React 19 / react-moveable 等无 UMD 产物，继续打包）
    cdn({
      prodUrl: 'https://registry.npmmirror.com/{name}/{version}/files/{path}',
      modules: [{ name: '@antv/gpt-vis', var: 'GPTVis', path: 'dist/umd/index.min.js' }],
      // 使用 defer 避免 2.5MB UMD 脚本阻塞首屏解析；defer 脚本按文档顺序先于 module 入口执行
      generateScriptTag: (_name, scriptUrl) => ({
        attrs: { src: scriptUrl, defer: true, crossorigin: 'anonymous' },
      }),
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5180,
    strictPort: false,
  },
  preview: {
    port: 4173,
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('react-moveable') || id.includes('react-selecto')) return 'vendor-moveable';
          if (id.includes('@radix-ui')) return 'vendor-radix';
          if (/node_modules\/(react|react-dom|scheduler|zustand)\//.test(id)) return 'vendor-react';
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.d.ts',
        'src/main.tsx',
        'src/test/**',
        'src/**/*.{test,spec}.{ts,tsx}',
        'src/components/ui/**',
      ],
      thresholds: {
        statements: 60,
        branches: 55,
        functions: 55,
        lines: 60,
      },
    },
  },
}));
