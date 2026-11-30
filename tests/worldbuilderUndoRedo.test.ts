import { describe, expect, it } from 'vitest';
import { UndoRedoStack } from '../src/worldbuilder/commandStack';

describe('Worldbuilder Undo/Redo Command Stack (Loop 03)', () => {
  it('reverses and replays transform, add, and remove commands accurately', () => {
    const stack = new UndoRedoStack();
    const state = { x: 0, items: ['a'] };

    stack.pushAndExecute({
      label: 'Move x to 15',
      execute: () => { state.x = 15; },
      undo: () => { state.x = 0; },
    });
    expect(state.x).toBe(15);

    stack.pushAndExecute({
      label: 'Add b',
      execute: () => { state.items.push('b'); },
      undo: () => { state.items.pop(); },
    });
    expect(state.items).toEqual(['a', 'b']);

    stack.undo();
    expect(state.items).toEqual(['a']);
    stack.undo();
    expect(state.x).toBe(0);
    expect(stack.canUndo()).toBe(false);

    stack.redo();
    expect(state.x).toBe(15);
    stack.redo();
    expect(state.items).toEqual(['a', 'b']);
  });
});
