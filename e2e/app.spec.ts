import { expect, test, type Page } from '@playwright/test';

const ONBOARDING_KEY = 'dashio-studio:onboarding:v1';
const PROJECT_KEY = 'dashio-studio:project:v1';
const MOD = process.platform === 'darwin' ? 'Meta' : 'Control';

const ALL_WIDGET_TYPES = [
  'line',
  'area',
  'column',
  'bar',
  'dual-axes',
  'pie',
  'funnel',
  'waterfall',
  'liquid',
  'scatter',
  'heatmap',
  'histogram',
  'boxplot',
  'violin',
  'radar',
  'venn',
  'treemap',
  'sankey',
  'flow-diagram',
  'network-graph',
  'mindmap',
  'indented-tree',
  'organization-chart',
  'fishbone-diagram',
  'word-cloud',
  'table',
  'summary',
  'text',
  'rect',
  'circle',
  'triangle',
  'image',
  'datetime',
  'icon',
];

/** 收集页面运行时错误，测试结束时断言为空 */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

/** 跳过首次导览并清空本地工程，再打开应用 */
async function gotoApp(page: Page) {
  await page.addInitScript(
    ([onboardingKey, projectKey]) => {
      window.localStorage.setItem(onboardingKey as string, 'true');
      window.localStorage.removeItem(projectKey as string);
    },
    [ONBOARDING_KEY, PROJECT_KEY],
  );
  await page.goto('/');
  await expect(page.getByTestId('app-shell')).toBeVisible();
}

/** 读取状态栏中的部件数量 */
async function widgetCount(page: Page): Promise<number> {
  const text = (await page.getByTestId('widget-count').innerText()) ?? '';
  const match = /部件\s*(\d+)/.exec(text);
  return match ? Number(match[1]) : NaN;
}

/** 在图层面板中选中指定名称的部件 */
async function selectLayerByName(page: Page, name: string) {
  await page.getByRole('tab', { name: /图层/ }).click();
  await page.getByRole('listitem').filter({ hasText: name }).first().click();
}

test.describe('Dashio 端到端', () => {
  test('首次访问显示导览，完成后持久化不再出现', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/');
    await expect(page.getByTestId('app-shell')).toBeVisible();
    await expect(page.getByTestId('onboarding-tour')).toBeVisible();
    await expect(page.getByTestId('onboarding-tour')).toContainText('1 / 5');
    await page.getByTestId('tour-next').click();
    await expect(page.getByTestId('onboarding-tour')).toContainText('2 / 5');
    await page.getByRole('button', { name: '跳过导览' }).click();
    await expect(page.getByTestId('onboarding-tour')).toHaveCount(0);

    await page.reload();
    await expect(page.getByTestId('app-shell')).toBeVisible();
    await expect(page.getByTestId('onboarding-tour')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('组件库搜索、添加部件与数据编辑撤销', async ({ page }) => {
    const errors = trackErrors(page);
    await gotoApp(page);
    const initial = await widgetCount(page);
    expect(initial).toBeGreaterThan(0);

    // 搜索过滤
    await page.getByTestId('library-search').fill('雷达');
    await expect(page.getByTestId('library-item-radar')).toBeVisible();
    await expect(page.getByTestId('library-item-line')).toHaveCount(0);
    await page.getByRole('button', { name: '清空搜索' }).click();

    // 添加折线图
    await page.getByTestId('library-item-line').click();
    await expect.poll(() => widgetCount(page)).toBe(initial + 1);

    // 在图层列表选中折线图并在表格中编辑第一行时间
    await selectLayerByName(page, '折线图');
    await expect(page.getByTestId('data-table')).toBeVisible();
    const firstInput = page.getByTestId('data-table').locator('input').first();
    const originalValue = await firstInput.inputValue();
    await firstInput.fill('2031-01');
    await firstInput.press('Enter');
    await page.getByRole('tab', { name: '图层' }).click();
    await page.getByRole('listitem').filter({ hasText: '折线图' }).first().click();
    await expect(page.getByTestId('data-table').locator('input').first()).toHaveValue('2031-01');

    // 撤销恢复原值
    await page.keyboard.press(`${MOD}+z`);
    await expect(page.getByTestId('data-table').locator('input').first()).toHaveValue(originalValue);
    expect(errors).toEqual([]);
  });

  test('选中部件、方向键微移、拖拽移动与撤销', async ({ page }) => {
    const errors = trackErrors(page);
    await gotoApp(page);
    const widget = page.locator('[data-widget-type="line"]').first();
    const box = await widget.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await page.getByRole('tab', { name: '布局' }).click();
    const xInput = page.getByTestId('layout-x');
    const startX = Number(await xInput.inputValue());

    // 再次点击部件并让焦点回到画布，再使用方向键微移
    await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Shift+ArrowRight');
    await expect(page.getByTestId('layout-x')).toHaveValue(String(startX + 11));

    // 在画布上拖拽部件
    const beforeTransform = await widget.evaluate((el) => (el as HTMLElement).style.transform);
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await page.mouse.down();
    await page.mouse.move(box!.x + box!.width / 2 + 60, box!.y + box!.height / 2 + 40, { steps: 6 });
    await page.mouse.up();
    const afterTransform = await widget.evaluate((el) => (el as HTMLElement).style.transform);
    expect(afterTransform).not.toBe(beforeTransform);
    await page.keyboard.press(`${MOD}+z`);
    await expect
      .poll(() => widget.evaluate((el) => (el as HTMLElement).style.transform))
      .toBe(beforeTransform);
    expect(errors).toEqual([]);
  });

  test('放大画布并滚动时 Moveable 控制框跟随选中部件', async ({ page }) => {
    const errors = trackErrors(page);
    await gotoApp(page);
    const widget = page.locator('[data-widget-type="line"]').first();
    const box = await widget.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
    const controlBox = page.locator('.moveable-control-box');
    await expect(controlBox).toBeVisible();

    // 放大至画布出现滚动条
    for (let i = 0; i < 8; i += 1) {
      await page.getByRole('button', { name: '放大' }).click();
    }
    const viewport = page.getByTestId('canvas-viewport');
    await expect
      .poll(() =>
        viewport.evaluate((el) => el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight),
      )
      .toBe(true);

    /** 读取目标与 Moveable 控制框的屏幕位置 */
    const measure = () =>
      page.evaluate(() => {
        const target = document.querySelector('[data-widget-type="line"]');
        const control = document.querySelector<HTMLElement>('.moveable-control-box');
        const rect = target?.getBoundingClientRect();
        const transform = control?.style.transform ?? '';
        const matched = /translate3d\(([-\d.]+)px,\s*([-\d.]+)px/.exec(transform);
        return {
          target: rect ? { left: rect.left, top: rect.top } : null,
          control: matched ? { left: Number(matched[1]), top: Number(matched[2]) } : null,
        };
      });

    const before = await measure();
    expect(before.target).not.toBeNull();
    expect(before.control).not.toBeNull();
    expect(Math.abs(before.control!.left - before.target!.left)).toBeLessThan(2);
    expect(Math.abs(before.control!.top - before.target!.top)).toBeLessThan(2);

    // 滚动后控制框应与画布内容一起移动
    await viewport.evaluate((el) => {
      el.scrollLeft += 60;
      el.scrollTop += 40;
    });
    await expect
      .poll(async () => {
        const current = await measure();
        if (!current.target || !current.control) return Infinity;
        return Math.max(
          Math.abs(current.control.left - current.target.left),
          Math.abs(current.control.top - current.target.top),
        );
      })
      .toBeLessThan(2);
    const after = await measure();
    expect(after.target!.left).toBeLessThan(before.target!.left);
    expect(after.control!.left).toBeLessThan(before.control!.left);
    expect(errors).toEqual([]);
  });

  test('图层面板：显隐、锁定与删除保护', async ({ page }) => {
    const errors = trackErrors(page);
    await gotoApp(page);
    await page.getByRole('button', { name: '帮助菜单' }).click();
    await page.getByRole('menuitem', { name: /清空画板/ }).click();
    await expect.poll(() => widgetCount(page)).toBe(0);
    await page.getByTestId('library-item-line').click();
    await expect.poll(() => widgetCount(page)).toBe(1);
    await page.getByRole('tab', { name: /图层/ }).click();
    const lineRow = page.getByRole('listitem').filter({ hasText: '折线图' }).first();
    await lineRow.getByRole('button', { name: '隐藏 折线图' }).click();
    await expect(page.locator('[data-widget-type="line"]')).toHaveCount(0);
    await lineRow.getByRole('button', { name: '显示 折线图' }).click();
    await expect(page.locator('[data-widget-type="line"]')).toHaveCount(1);

    await lineRow.getByRole('button', { name: '锁定 折线图' }).click();
    await expect(lineRow.getByRole('button', { name: '删除 折线图' })).toBeDisabled();
    await lineRow.getByRole('button', { name: '解锁 折线图' }).click();

    const before = await widgetCount(page);
    await lineRow.getByRole('button', { name: '删除 折线图' }).click();
    await expect.poll(() => widgetCount(page)).toBe(before - 1);
    expect(errors).toEqual([]);
  });

  test('图层悬停时在画布上标注对应部件', async ({ page }) => {
    const errors = trackErrors(page);
    await gotoApp(page);
    await page.getByRole('tab', { name: /图层/ }).click();
    const row = page.getByRole('listitem').filter({ hasText: '洞察文案' }).first();
    await row.hover();
    const highlight = page.getByTestId('layer-hover-highlight');
    await expect(highlight).toBeVisible();
    await expect(page.locator('[data-testid^="hover-highlight-"]')).toContainText('洞察文案');

    // 移出图层列表后标注消失
    await page.getByTestId('canvas-viewport').hover({ position: { x: 8, y: 8 } });
    await expect(highlight).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('多选、对齐、复制与删除', async ({ page }) => {
    const errors = trackErrors(page);
    await gotoApp(page);
    const initial = await widgetCount(page);
    await page.getByTestId('library-item-rect').click();
    await page.getByTestId('library-item-rect').click();
    await expect.poll(() => widgetCount(page)).toBe(initial + 2);

    await page.getByRole('tab', { name: /图层/ }).click();
    const items = page.getByRole('listitem');
    // 最后添加的矩形已处于选中状态，Shift 点击另一个矩形追加选择
    await items.nth(1).click({ modifiers: ['Shift'] });
    await page.getByRole('tab', { name: /配置/ }).click();
    await expect(page.getByText('已选择 2 个部件')).toBeVisible();

    await page.getByRole('button', { name: '左对齐' }).click();
    await page.keyboard.press(`${MOD}+d`);
    await expect.poll(() => widgetCount(page)).toBe(initial + 4);
    await page.getByRole('button', { name: /删除所选部件/ }).click();
    await expect.poll(() => widgetCount(page)).toBe(initial + 2);
    expect(errors).toEqual([]);
  });

  test('模板中心套用与撤销', async ({ page }) => {
    const errors = trackErrors(page);
    await gotoApp(page);
    await page.getByRole('button', { name: '模板中心' }).click();
    await expect(page.getByTestId('template-operations')).toBeVisible();
    await page.getByTestId('template-operations').click();
    await expect(page.getByTestId('project-name-input')).toHaveValue('运营周报');
    await expect.poll(() => widgetCount(page)).toBe(6);

    await page.keyboard.press(`${MOD}+z`);
    await expect(page.getByTestId('project-name-input')).toHaveValue('增长驾驶舱');
    expect(errors).toEqual([]);
  });

  test('预览模式打开、缩放显示与 Esc 退出', async ({ page }) => {
    const errors = trackErrors(page);
    await gotoApp(page);
    await page.getByTestId('preview-button').click();
    await expect(page.getByTestId('preview-overlay')).toBeVisible();
    await expect(page.getByTestId('preview-board')).toBeVisible();
    await expect(page.getByTestId('preview-scale')).toContainText('全屏适应');
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('preview-overlay')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('导出 JSON、清空画板并通过导入恢复', async ({ page }) => {
    const errors = trackErrors(page);
    await gotoApp(page);
    const count = await widgetCount(page);

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: '导出配置' }).click(),
    ]);
    expect(download.suggestedFilename()).toBe('增长驾驶舱.dashio.json');
    const filePath = await download.path();
    expect(filePath).toBeTruthy();

    // 帮助菜单清空画板
    await page.getByRole('button', { name: '帮助菜单' }).click();
    await page.getByRole('menuitem', { name: /清空画板/ }).click();
    await expect.poll(() => widgetCount(page)).toBe(0);

    // 导入刚才导出的文件
    await page.getByTestId('import-file-input').setInputFiles(filePath as string);
    await expect.poll(() => widgetCount(page)).toBe(count);
    await expect(page.getByTestId('project-name-input')).toHaveValue('增长驾驶舱');
    expect(errors).toEqual([]);
  });

  test('暗色主题切换并持久化', async ({ page }) => {
    const errors = trackErrors(page);
    await gotoApp(page);
    await page.getByTestId('theme-toggle').click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/dark/);
    expect(errors).toEqual([]);
  });

  test('34 种部件均可添加并渲染', async ({ page }) => {
    const errors = trackErrors(page);
    test.setTimeout(180_000);
    await gotoApp(page);
    await page.keyboard.press('Escape');
    // 清空默认模板
    await page.getByRole('button', { name: '帮助菜单' }).click();
    await page.getByRole('menuitem', { name: /清空画板/ }).click();
    await expect.poll(() => widgetCount(page)).toBe(0);

    for (const [index, type] of ALL_WIDGET_TYPES.entries()) {
      await page.getByTestId(`library-item-${type}`).click();
      await expect.poll(() => widgetCount(page), { timeout: 5_000 }).toBe(index + 1);
    }
    await expect.poll(() => widgetCount(page)).toBe(34);
    // 等待懒加载的图表引擎完成渲染
    await expect(
      page.locator('[data-testid="chart-canvas"] canvas, [data-testid="chart-canvas"] svg').first(),
    ).toBeVisible({
      timeout: 20_000,
    });
    expect(errors).toEqual([]);
  });
});
