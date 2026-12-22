// Lesson notes are a structured document, never HTML text (AD-32). Six node types are allowed: paragraph, small
// heading, bullet list, numbered list, bold text and image. Everything else is dropped.

export interface NotesMark {
  type: 'bold';
}

export interface NotesNode {
  type: string;
  text?: string;
  marks?: NotesMark[];
  attrs?: Record<string, unknown>;
  content?: NotesNode[];
}

export interface NotesDoc {
  type: 'doc';
  content?: NotesNode[];
}

/** The one heading level teachers can use ("small heading", E02-REQ-18). */
export const NOTES_HEADING_LEVEL = 3;

export const EMPTY_NOTES: NotesDoc = { type: 'doc', content: [{ type: 'paragraph' }] };

function cleanChildren(nodes: NotesNode[] | undefined, allowed: ReadonlySet<string>): NotesNode[] {
  const out: NotesNode[] = [];
  for (const node of nodes ?? []) {
    const clean = cleanNode(node, allowed);
    if (clean) out.push(clean);
  }
  return out;
}

function cleanNode(node: NotesNode, allowed: ReadonlySet<string>): NotesNode | null {
  if (!allowed.has(node.type)) return null;
  switch (node.type) {
    case 'text': {
      if (typeof node.text !== 'string' || node.text === '') return null;
      const bold = (node.marks ?? []).some((mark) => mark.type === 'bold');
      return bold ? { type: 'text', text: node.text, marks: [{ type: 'bold' }] } : { type: 'text', text: node.text };
    }
    case 'image': {
      // An image keeps the storage path only, never a link (AD-32). One without a path cannot be shown, so it goes.
      const path = node.attrs?.path;
      if (typeof path !== 'string' || path === '') return null;
      const alt = node.attrs?.alt;
      return { type: 'image', attrs: { path, ...(typeof alt === 'string' && alt !== '' ? { alt } : {}) } };
    }
    case 'heading':
      return { type: 'heading', attrs: { level: NOTES_HEADING_LEVEL }, content: cleanChildren(node.content, allowed) };
    case 'paragraph': {
      const content = cleanChildren(node.content, allowed);
      return content.length > 0 ? { type: 'paragraph', content } : { type: 'paragraph' };
    }
    default: {
      // bulletList, orderedList, listItem
      return { type: node.type, content: cleanChildren(node.content, allowed) };
    }
  }
}

const ALLOWED = new Set(['paragraph', 'heading', 'bulletList', 'orderedList', 'listItem', 'text', 'image']);

/** Keeps only what the lesson view can draw. Run before notes are stored and before they are drawn. */
export function sanitizeNotes(doc: NotesDoc | null | undefined): NotesDoc {
  if (!doc || doc.type !== 'doc') return { type: 'doc', content: [{ type: 'paragraph' }] };
  const content = cleanChildren(doc.content, ALLOWED);
  return { type: 'doc', content: content.length > 0 ? content : [{ type: 'paragraph' }] };
}

/** The storage paths of the images a notes document uses. */
export function notesImagePaths(doc: NotesDoc | null | undefined): string[] {
  const paths: string[] = [];
  const walk = (nodes: NotesNode[] | undefined) => {
    for (const node of nodes ?? []) {
      if (node.type === 'image' && typeof node.attrs?.path === 'string') paths.push(node.attrs.path);
      walk(node.content);
    }
  };
  walk(doc?.content);
  return paths;
}

/** True when the document holds text or an image (an empty editor document does not count; E02-REQ-10). */
export function notesHaveContent(doc: NotesDoc | null | undefined): boolean {
  const has = (nodes: NotesNode[] | undefined): boolean =>
    (nodes ?? []).some((node) => node.type === 'image' || (node.type === 'text' && !!node.text) || has(node.content));
  return has(doc?.content);
}
