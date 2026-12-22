import { Editor } from '@tiptap/core';
import { describe, expect, it } from 'vitest';
import { sanitizeNotes, type NotesDoc } from '@shuoba/lesson-view';
import { createNotesExtensions } from './lib/notesExtensions.ts';

function pasted(html: string): NotesDoc {
  const editor = new Editor({ extensions: createNotesExtensions(), content: '<p></p>' });
  // Pasted HTML goes through the same schema rules as content set from HTML.
  editor.commands.setContent(html, { parseOptions: { preserveWhitespace: false } });
  const json = editor.getJSON() as NotesDoc;
  editor.destroy();
  return json;
}

function flatten(doc: NotesDoc): { types: Set<string>; marks: Set<string>; text: string } {
  const types = new Set<string>();
  const marks = new Set<string>();
  let text = '';
  const walk = (nodes: NonNullable<NotesDoc['content']>) => {
    for (const node of nodes) {
      types.add(node.type);
      for (const mark of node.marks ?? []) marks.add(mark.type);
      if (node.text) text += node.text;
      if (node.content) walk(node.content);
    }
  };
  walk(doc.content ?? []);
  return { types, marks, text };
}

describe('E02-REQ-19: pasting formatted text keeps the supported formats and drops all others', () => {
  it('keeps bold, small headings and lists', () => {
    const doc = pasted('<h3>Từ</h3><p>Hãy <strong>nhớ</strong></p><ul><li>một</li></ul><ol><li>hai</li></ol>');
    const { types, marks } = flatten(doc);
    expect(types).toEqual(new Set(['heading', 'paragraph', 'text', 'bulletList', 'listItem', 'orderedList']));
    expect(marks).toEqual(new Set(['bold']));
  });

  it('drops a table layout, color, italic, links, code and quotes but keeps the words', () => {
    const doc = pasted(
      '<table><tr><td>ô một</td><td>ô hai</td></tr></table>' +
        '<p style="color:red">đỏ</p><p><em>nghiêng</em> <a href="https://x.example">liên kết</a> <code>mã</code></p>' +
        '<blockquote>trích</blockquote><h1>to</h1><hr><pre>khối</pre>',
    );
    const { types, marks, text } = flatten(doc);
    expect([...types].sort()).toEqual(['paragraph', 'text']);
    expect(marks.size).toBe(0);
    expect(JSON.stringify(doc)).not.toMatch(/color|href|style|table|italic|link|code|blockquote|horizontalRule/);
    for (const word of ['ô một', 'ô hai', 'đỏ', 'nghiêng', 'liên kết', 'mã', 'trích', 'to', 'khối']) expect(text).toContain(word);
  });

  it('what the editor produces is already what sanitizeNotes keeps', () => {
    const doc = pasted('<h3>A</h3><p><strong>b</strong> c</p><ul><li>d</li></ul>');
    expect(sanitizeNotes(doc)).toEqual(doc);
  });
});
