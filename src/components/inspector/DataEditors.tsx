import { DeleteOutlined, HolderOutlined, PlusOutlined } from '@ant-design/icons';
import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/editor-store';
import type { DataField, DataSchema, Widget } from '@/types/dashboard';

/** 把未知数据规整为对象数组 */
function normalizeRows(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  return value.map((row) =>
    row && typeof row === 'object' && !Array.isArray(row) ? { ...(row as Record<string, unknown>) } : {},
  );
}

/** 单元格值转为输入框文本 */
function cellText(value: unknown): string {
  if (value === undefined || value === null) return '';
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'string') return value;
  return String(value);
}

/** 新建一行时各字段的默认值 */
function createEmptyRow(fields: DataField[]): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  fields.forEach((field) => {
    if (field.type === 'number') row[field.key] = 0;
    else if (field.type === 'boolean') row[field.key] = false;
    else if (field.type === 'select') row[field.key] = field.options?.[0]?.value ?? '';
    else row[field.key] = '';
  });
  return row;
}

/** 结构化数据表格编辑器（行拖拽排序、增删行、输入失焦提交） */
export function DataTableEditor({
  widget,
  schema,
}: {
  widget: Pick<Widget, 'id' | 'props'>;
  schema: DataSchema;
}) {
  const fields = schema.fields ?? [];
  const externalRows = useMemo(() => normalizeRows(widget.props.data), [widget.props.data]);
  const externalKey = useMemo(() => JSON.stringify(externalRows), [externalRows]);
  // 外部数据（撤销、模板、JSON 编辑）变化时通过 key 重置本地草稿，避免 effect 同步状态
  return (
    <DataTableEditorInner
      key={externalKey}
      widgetId={widget.id}
      fields={fields}
      initialRows={externalRows}
      externalKey={externalKey}
    />
  );
}

function DataTableEditorInner({
  widgetId,
  fields,
  initialRows,
  externalKey,
}: {
  widgetId: string;
  fields: DataField[];
  initialRows: Record<string, unknown>[];
  externalKey: string;
}) {
  const patchWidgetProps = useEditorStore((state) => state.patchWidgetProps);
  const [rows, setRows] = useState<Record<string, unknown>[]>(() => initialRows);
  const dragIndexRef = useRef<number | null>(null);

  const commit = (next: Record<string, unknown>[]) => {
    setRows(next);
    if (JSON.stringify(next) !== externalKey) {
      patchWidgetProps(widgetId, { data: next });
    }
  };

  const updateCell = (rowIndex: number, key: string, value: unknown) => {
    setRows((prev) => prev.map((row, index) => (index === rowIndex ? { ...row, [key]: value } : row)));
  };

  const commitDraft = () => {
    if (JSON.stringify(rows) !== externalKey) {
      patchWidgetProps(widgetId, { data: rows });
    }
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.currentTarget.blur();
    } else if (event.key === 'Escape') {
      setRows(initialRows);
      event.currentTarget.blur();
    }
  };

  const addRow = () => commit([...rows, createEmptyRow(fields)]);

  const removeRow = (index: number) => commit(rows.filter((_, rowIndex) => rowIndex !== index));

  const reorder = (from: number, to: number) => {
    if (from === to) return;
    const next = [...rows];
    const [moved] = next.splice(from, 1);
    if (!moved) return;
    next.splice(to, 0, moved);
    commit(next);
  };

  return (
    <div className="tw:flex tw:flex-col tw:gap-2">
      <div className="thin-scrollbar tw:-mx-1 tw:overflow-x-auto tw:px-1 tw:pb-1">
        <table
          className="tw:w-full tw:border-separate tw:border-spacing-0 tw:text-xs"
          data-testid="data-table"
        >
          <thead>
            <tr>
              <th className="tw:w-6 tw:rounded-l-lg tw:bg-muted tw:px-1 tw:py-1.5" aria-label="拖拽排序" />
              {fields.map((field) => (
                <th
                  key={field.key}
                  className="tw:whitespace-nowrap tw:bg-muted tw:px-1 tw:py-1.5 tw:text-left tw:text-[11px] tw:font-semibold tw:text-muted-foreground tw:first-of-type:rounded-l-lg"
                >
                  {field.label}
                </th>
              ))}
              <th className="tw:w-11 tw:whitespace-nowrap tw:rounded-r-lg tw:bg-muted tw:px-1 tw:py-1.5 tw:text-center tw:text-[11px] tw:font-semibold tw:text-muted-foreground">
                操作
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr
                key={rowIndex}
                className="tw:group"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  const from = dragIndexRef.current ?? Number(event.dataTransfer.getData('text/plain'));
                  dragIndexRef.current = null;
                  if (Number.isInteger(from)) reorder(from, rowIndex);
                }}
              >
                <td className="tw:py-1 tw:pr-0.5">
                  <span
                    draggable
                    title="拖拽调整行顺序"
                    onDragStart={(event) => {
                      dragIndexRef.current = rowIndex;
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData('text/plain', String(rowIndex));
                    }}
                    className="tw:flex tw:h-7 tw:w-5 tw:cursor-grab tw:items-center tw:justify-center tw:rounded tw:text-muted-foreground/60 tw:transition-colors tw:hover:bg-secondary tw:hover:text-foreground tw:active:cursor-grabbing"
                  >
                    <HolderOutlined className="tw:text-[11px]" />
                  </span>
                </td>
                {fields.map((field) => {
                  const raw = row[field.key];
                  if (field.type === 'boolean') {
                    return (
                      <td key={field.key} className="tw:py-1 tw:pr-1">
                        <div className="tw:flex tw:h-7 tw:items-center tw:justify-center">
                          <input
                            type="checkbox"
                            aria-label={field.label}
                            checked={raw === true}
                            onChange={(event) => {
                              const next = rows.map((item, index) =>
                                index === rowIndex ? { ...item, [field.key]: event.target.checked } : item,
                              );
                              commit(next);
                            }}
                            className="tw:h-3.5 tw:w-3.5 tw:cursor-pointer tw:rounded tw:border-input tw:accent-[var(--primary)]"
                          />
                        </div>
                      </td>
                    );
                  }
                  return (
                    <td key={field.key} className="tw:py-1 tw:pr-1">
                      <Input
                        aria-label={field.label}
                        inputMode={field.type === 'number' ? 'decimal' : 'text'}
                        value={cellText(raw)}
                        placeholder={field.placeholder}
                        onChange={(event) => {
                          const text = event.target.value;
                          if (field.type === 'number') {
                            // 允许输入过程中的中间态（如 "-"、"."），提交时由配置构建器收敛为有限数字
                            if (text.trim() === '') updateCell(rowIndex, field.key, '');
                            else if (/^-?\d*\.?\d*$/.test(text.trim()))
                              updateCell(rowIndex, field.key, Number(text));
                            else updateCell(rowIndex, field.key, text);
                          } else {
                            updateCell(rowIndex, field.key, text);
                          }
                        }}
                        onBlur={commitDraft}
                        onKeyDown={handleInputKeyDown}
                        className={cn(
                          'tw:h-7 tw:min-w-[58px] tw:rounded-md tw:px-1.5 tw:py-0 tw:text-xs tw:shadow-none',
                          field.type === 'number' && 'tw:tabular-nums',
                        )}
                      />
                    </td>
                  );
                })}
                <td className="tw:py-1 tw:text-center">
                  <button
                    type="button"
                    aria-label={`删除第 ${rowIndex + 1} 行`}
                    title="删除此行"
                    onClick={() => removeRow(rowIndex)}
                    className="tw:inline-flex tw:h-7 tw:w-6 tw:items-center tw:justify-center tw:rounded-md tw:text-muted-foreground/70 tw:transition-colors tw:hover:bg-rose-500/10 tw:hover:text-rose-500 tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40 tw:outline-none"
                  >
                    <DeleteOutlined className="tw:text-xs" />
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={fields.length + 2}
                  className="tw:py-6 tw:text-center tw:text-xs tw:text-muted-foreground"
                >
                  暂无数据，点击下方按钮添加一行
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={addRow}
        className="tw:w-full tw:border-dashed tw:text-muted-foreground tw:hover:text-foreground"
      >
        <PlusOutlined className="tw:text-[10px]" />
        添加一行
      </Button>
    </div>
  );
}

/** JSON 数据编辑器：适用于树、图、双轴等复杂结构 */
export function JsonDataEditor({
  widget,
  schema,
}: {
  widget: Pick<Widget, 'id' | 'props'>;
  schema: DataSchema;
}) {
  const externalText = useMemo(() => {
    try {
      return JSON.stringify(widget.props.data ?? null, null, 2);
    } catch {
      return '';
    }
  }, [widget.props.data]);
  return (
    <JsonEditorInner key={externalText} widgetId={widget.id} schema={schema} initialText={externalText} />
  );
}

function JsonEditorInner({
  widgetId,
  schema,
  initialText,
}: {
  widgetId: string;
  schema: DataSchema;
  initialText: string;
}) {
  const patchWidgetProps = useEditorStore((state) => state.patchWidgetProps);
  const [draft, setDraft] = useState(initialText);
  const [error, setError] = useState<string | null>(null);

  const parseDraft = (): { ok: true; value: unknown } | { ok: false } => {
    try {
      const value: unknown = JSON.parse(draft);
      return { ok: true, value };
    } catch (err) {
      setError(err instanceof Error ? err.message : 'JSON 解析失败');
      return { ok: false };
    }
  };

  const format = () => {
    const result = parseDraft();
    if (result.ok) {
      setDraft(JSON.stringify(result.value, null, 2));
      setError(null);
    }
  };

  const apply = () => {
    const result = parseDraft();
    if (!result.ok) return;
    setError(null);
    patchWidgetProps(widgetId, { data: result.value });
  };

  return (
    <div className="tw:flex tw:flex-col tw:gap-2">
      {schema.jsonHint && (
        <div className="tw:rounded-lg tw:border tw:border-border/70 tw:bg-muted/60 tw:px-2.5 tw:py-2 tw:font-mono tw:text-[11px] tw:leading-relaxed tw:text-muted-foreground">
          {schema.jsonHint}
        </div>
      )}
      <Textarea
        aria-label="JSON 数据"
        data-testid="json-editor"
        spellCheck={false}
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
          if (error) setError(null);
        }}
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
            event.preventDefault();
            apply();
          }
        }}
        className={cn(
          'thin-scrollbar tw:min-h-[210px] tw:max-h-[360px] tw:resize-y tw:font-mono tw:text-xs tw:leading-relaxed',
          error && 'tw:border-rose-400 tw:focus-visible:border-rose-400 tw:focus-visible:ring-rose-400/15',
        )}
      />
      {error && (
        <div
          role="alert"
          className="tw:rounded-lg tw:bg-rose-500/10 tw:px-2.5 tw:py-1.5 tw:text-[11px] tw:leading-relaxed tw:text-rose-600 tw:dark:text-rose-400"
        >
          JSON 格式错误：{error}
        </div>
      )}
      <div className="tw:flex tw:items-center tw:gap-2">
        <Button variant="outline" size="sm" onClick={format} className="tw:flex-1">
          格式化
        </Button>
        <Button size="sm" onClick={apply} className="tw:flex-1">
          应用更改
        </Button>
      </div>
    </div>
  );
}

/** 长文本数据编辑器（摘要卡片 T8 文本） */
export function TextDataEditor({
  widget,
  schema,
}: {
  widget: Pick<Widget, 'id' | 'props'>;
  schema: DataSchema;
}) {
  const value = typeof widget.props.text === 'string' ? widget.props.text : '';
  return <TextEditorInner key={value} widgetId={widget.id} schema={schema} initialValue={value} />;
}

function TextEditorInner({
  widgetId,
  schema,
  initialValue,
}: {
  widgetId: string;
  schema: DataSchema;
  initialValue: string;
}) {
  const patchWidgetProps = useEditorStore((state) => state.patchWidgetProps);
  const [draft, setDraft] = useState(initialValue);
  const dirty = draft !== initialValue;

  const apply = () => {
    if (dirty) patchWidgetProps(widgetId, { text: draft });
  };

  return (
    <div className="tw:flex tw:flex-col tw:gap-2">
      {schema.jsonHint && (
        <p className="tw:text-[11px] tw:leading-relaxed tw:text-muted-foreground">{schema.jsonHint}</p>
      )}
      <Textarea
        aria-label="文本数据"
        data-testid="text-editor"
        value={draft}
        spellCheck={false}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={apply}
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
            event.preventDefault();
            apply();
            event.currentTarget.blur();
          }
        }}
        className="thin-scrollbar tw:min-h-[240px] tw:resize-y tw:font-mono tw:text-xs tw:leading-relaxed"
      />
      <Button size="sm" onClick={apply} disabled={!dirty} className="tw:w-full">
        {dirty ? '应用文本' : '已同步'}
      </Button>
    </div>
  );
}

/** 数据编辑器入口：按 Schema 模式分发 */
export function DataEditor({ widget, schema }: { widget: Widget; schema: DataSchema }) {
  if (schema.mode === 'rows') return <DataTableEditor widget={widget} schema={schema} />;
  if (schema.mode === 'json') return <JsonDataEditor widget={widget} schema={schema} />;
  if (schema.mode === 'text') return <TextDataEditor widget={widget} schema={schema} />;
  return null;
}
