import { useEffect, useState, type ReactNode } from 'react';
import type { NotesDoc, NotesNode } from './notes.ts';
import { sanitizeNotes } from './notes.ts';
import { lessonViewText } from './vi.ts';

/** Returns a link for a stored file; the link expires, so the view asks again when it needs one (BR-07). `fresh` skips any kept link. */
export type GetFileUrl = (bucket: 'lesson-images' | 'lesson-videos' | 'lesson-audio', path: string, options?: { fresh?: boolean }) => Promise<string>;

function NoteImage({ path, alt, getFileUrl }: { path: string; alt?: string; getFileUrl: GetFileUrl }) {
  const [state, setState] = useState<{ url?: string; failed?: boolean }>({});
  useEffect(() => {
    let cancelled = false;
    setState({});
    getFileUrl('lesson-images', path).then(
      (url) => !cancelled && setState({ url }),
      () => !cancelled && setState({ failed: true }),
    );
    return () => {
      cancelled = true;
    };
  }, [path, getFileUrl]);
  if (state.url) return <img className="lv-note-image" src={state.url} alt={alt ?? ''} />;
  return (
    <p className="lv-note-image-placeholder" role={state.failed ? 'alert' : undefined}>
      {state.failed ? lessonViewText.imageFailed : lessonViewText.imageLoading}
    </p>
  );
}

function renderNodes(nodes: NotesNode[] | undefined, getFileUrl: GetFileUrl): ReactNode[] {
  return (nodes ?? []).map((node, index) => {
    switch (node.type) {
      case 'text':
        return node.marks?.some((m) => m.type === 'bold') ? <strong key={index}>{node.text}</strong> : node.text;
      case 'paragraph':
        return <p key={index}>{renderNodes(node.content, getFileUrl)}</p>;
      case 'heading':
        return <h3 key={index}>{renderNodes(node.content, getFileUrl)}</h3>;
      case 'bulletList':
        return <ul key={index}>{renderNodes(node.content, getFileUrl)}</ul>;
      case 'orderedList':
        return <ol key={index}>{renderNodes(node.content, getFileUrl)}</ol>;
      case 'listItem':
        return <li key={index}>{renderNodes(node.content, getFileUrl)}</li>;
      case 'image':
        return typeof node.attrs?.path === 'string' ? (
          <NoteImage
            key={index}
            path={node.attrs.path}
            {...(typeof node.attrs.alt === 'string' ? { alt: node.attrs.alt } : {})}
            getFileUrl={getFileUrl}
          />
        ) : null;
      default:
        return null;
    }
  });
}

/** Draws a notes document with React elements only. It never inserts HTML (AD-32). */
export function NotesView({ doc, getFileUrl }: { doc: NotesDoc; getFileUrl: GetFileUrl }) {
  return <div className="lv-notes">{renderNodes(sanitizeNotes(doc).content, getFileUrl)}</div>;
}
