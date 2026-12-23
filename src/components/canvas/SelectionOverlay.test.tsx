import { act, render, waitFor } from '@testing-library/react';
import { createRef } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SelectionOverlay } from '@/components/canvas/SelectionOverlay';
import { createBlankProject } from '@/lib/factories';
import { resetEditorStore, useEditorStore } from '@/store/editor-store';

const moveableSpies = vi.hoisted(() => ({ updateRect: vi.fn() }));

vi.mock('react-moveable', async () => {
  const { Component } = await import('react');
  class MoveableMock extends Component<Record<string, unknown>> {
    updateRect = moveableSpies.updateRect;
    render() {
      return null;
    }
  }
  return { default: MoveableMock };
});

const state = () => useEditorStore.getState();

beforeEach(() => {
  moveableSpies.updateRect.mockClear();
  resetEditorStore(createBlankProject('选择层测试'));
});

describe('SelectionOverlay 滚动同步', () => {
  it('画布滚动时调用 Moveable.updateRect 刷新控制框位置', async () => {
    act(() => {
      state().addWidget('text');
    });
    const widget = state().project.widgets[0];
    expect(widget).toBeTruthy();
    if (!widget) return;
    act(() => state().select(widget.id));

    const scrollRef = createRef<HTMLDivElement>();
    const boardRef = createRef<HTMLDivElement>();

    const { rerender } = render(
      <div ref={scrollRef}>
        <div ref={boardRef}>
          <div data-widget-id={widget.id} className="dashio-widget" />
        </div>
      </div>,
    );

    rerender(
      <div ref={scrollRef}>
        <div ref={boardRef}>
          <div data-widget-id={widget.id} className="dashio-widget" />
        </div>
        <SelectionOverlay
          boardRef={boardRef}
          scrollContainerRef={scrollRef}
          board={state().project.board}
          widgets={state().project.widgets}
          zoom={2}
        />
      </div>,
    );

    act(() => {
      scrollRef.current?.dispatchEvent(new Event('scroll'));
    });

    await waitFor(() => expect(moveableSpies.updateRect).toHaveBeenCalled());
  });
});

describe('SelectionOverlay 几何同步', () => {
  it('对齐改变部件坐标后调用 Moveable.updateRect 刷新控制框位置', () => {
    act(() => {
      state().addWidget('text');
    });
    const widget = state().project.widgets[0];
    expect(widget).toBeTruthy();
    if (!widget) return;
    act(() => state().select(widget.id));

    const boardRef = createRef<HTMLDivElement>();
    const renderOverlay = () => (
      <div ref={boardRef}>
        <div data-widget-id={widget.id} className="dashio-widget" />
        <SelectionOverlay
          boardRef={boardRef}
          board={state().project.board}
          widgets={state().project.widgets}
          zoom={1}
        />
      </div>
    );

    const { rerender } = render(renderOverlay());
    moveableSpies.updateRect.mockClear();

    act(() => state().alignSelected('hcenter'));
    rerender(renderOverlay());

    expect(moveableSpies.updateRect).toHaveBeenCalled();
  });
});
