import { useEffect, useState } from 'react';

/** 返回当前时间戳，live 为 true 时每秒更新，用于时钟类基础元素 */
export function useNow(live: boolean): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!live) return undefined;
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [live]);

  return now;
}

const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** 依据格式标识格式化时间 */
export function formatDateTime(date: Date, format: string): string {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  const seconds = pad(date.getSeconds());

  switch (format) {
    case 'date':
      return `${year}-${pad(month)}-${pad(day)}`;
    case 'time':
      return `${hours}:${minutes}:${seconds}`;
    case 'cn-date':
      return `${year}年${month}月${day}日 ${WEEKDAYS[date.getDay()]}`;
    case 'full':
    default:
      return `${year}-${pad(month)}-${pad(day)} ${hours}:${minutes}:${seconds}`;
  }
}
