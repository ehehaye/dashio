import { describe, expect, it, vi } from 'vitest';
import { createBlankProject } from './factories';
import {
  buildExportFileName,
  buildExportPayload,
  exportProjectFile,
  parseProjectFile,
  parseProjectText,
} from './project-io';
import * as utils from './utils';

describe('lib/project-io', () => {
  it('buildExportPayload 携带应用标识与版本', () => {
    const project = createBlankProject('导出');
    const payload = buildExportPayload(project);
    expect(payload.app).toBe('dashio-studio');
    expect(payload.version).toBe(1);
    expect(payload.project).toBe(project);
    expect(() => new Date(payload.exportedAt).toISOString()).not.toThrow();
  });

  it('buildExportFileName 清理非法字符与空白', () => {
    expect(buildExportFileName('增长驾驶舱')).toBe('增长驾驶舱.dashio.json');
    expect(buildExportFileName('a / b:c*?')).toBe('a-b-c.dashio.json');
    expect(buildExportFileName('   ')).toBe('dashboard.dashio.json');
    expect(buildExportFileName('///')).toBe('dashboard.dashio.json');
  });

  it('parseProjectText 解析合法 JSON 并给出可读错误', () => {
    const project = createBlankProject('文本导入');
    const text = JSON.stringify(buildExportPayload(project));
    expect(parseProjectText(text).name).toBe('文本导入');

    expect(() => parseProjectText('{oops')).toThrow('文件不是有效的 JSON 格式');
    expect(() => parseProjectText('{"name":"x"}')).toThrow('文件结构不符合 Dashio 工程格式');
  });

  it('parseProjectFile 读取并解析文件', async () => {
    const project = createBlankProject('文件导入');
    const file = new File([JSON.stringify(buildExportPayload(project))], 'x.json', {
      type: 'application/json',
    });
    await expect(parseProjectFile(file)).resolves.toMatchObject({ name: '文件导入' });
  });

  it('exportProjectFile 触发下载并返回文件名', () => {
    const spy = vi.spyOn(utils, 'downloadTextFile').mockImplementation(() => {});
    const project = createBlankProject('我的 看板');
    const filename = exportProjectFile(project);
    expect(filename).toBe('我的-看板.dashio.json');
    expect(spy).toHaveBeenCalledTimes(1);
    const [calledName, content] = spy.mock.calls[0] as [string, string];
    expect(calledName).toBe(filename);
    expect(JSON.parse(content).project.name).toBe('我的 看板');
    spy.mockRestore();
  });
});
