import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => cleanup());

// The lesson page loads lazily (editor, video tools). The first test that opens it waits for that code on a slow machine.
configure({ asyncUtilTimeout: 5000 });

// ProseMirror (the notes editor) measures text with browser APIs that jsdom does not have.
if (typeof Range !== 'undefined') {
  const emptyRect = { x: 0, y: 0, width: 0, height: 0, top: 0, right: 0, bottom: 0, left: 0, toJSON: () => ({}) };
  Range.prototype.getBoundingClientRect = () => emptyRect as DOMRect;
  Range.prototype.getClientRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] }) as unknown as DOMRectList;
}
if (typeof document !== 'undefined' && !document.elementFromPoint) document.elementFromPoint = () => null;
