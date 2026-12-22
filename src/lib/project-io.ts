import { EXPORT_VERSION } from './constants';
import { parseImportedProject } from './factories';
import { downloadTextFile, readFileAsText } from './utils';
import type { ExportPayload, Project } from '@/types/dashboard';

/** 构造导出载荷（带应用标识与版本号，便于后续迁移） */
export function buildExportPayload(project: Project): ExportPayload {
  return {
    app: 'dashio-studio',
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    project,
  };
}

/** 生成安全的导出文件名 */
export function buildExportFileName(projectName: string): string {
  const safe = projectName
    .trim()
    .replace(/[\\/:*?"<>|\s]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return `${safe || 'dashboard'}.dashio.json`;
}

/** 导出工程为 JSON 文件 */
export function exportProjectFile(project: Project): string {
  const filename = buildExportFileName(project.name);
  downloadTextFile(filename, JSON.stringify(buildExportPayload(project), null, 2));
  return filename;
}

/** 解析导入文本，失败时抛出可读错误 */
export function parseProjectText(text: string): Project {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('文件不是有效的 JSON 格式');
  }
  const project = parseImportedProject(json);
  if (!project) {
    throw new Error('文件结构不符合 Dashio 工程格式（缺少部件列表）');
  }
  return project;
}

/** 读取并解析导入文件 */
export async function parseProjectFile(file: File): Promise<Project> {
  const text = await readFileAsText(file);
  return parseProjectText(text);
}
