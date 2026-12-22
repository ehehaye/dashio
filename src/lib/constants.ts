export const APP_NAME = 'Dashio';
export const PROJECT_STORAGE_KEY = 'dashio-studio:project:v1';
export const EXPORT_VERSION = 1 as const;
/** 单步撤销栈最大深度 */
export const HISTORY_LIMIT = 60;
/** 画板默认尺寸（16:9 全高清） */
export const DEFAULT_BOARD_WIDTH = 1920;
export const DEFAULT_BOARD_HEIGHT = 1080;
export const MIN_WIDGET_SIZE = 40;
/** 缩放范围 */
export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 2;
/** 组件库拖拽到画布的自定义 MIME */
export const WIDGET_DRAG_MIME = 'application/x-dashio-widget';
/** 首次导览完成标记存储键 */
export const ONBOARDING_STORAGE_KEY = 'dashio-studio:onboarding:v1';
/** 项目开源仓库地址 */
export const GITHUB_REPO_URL = 'https://github.com/ehehaye/dashio';
