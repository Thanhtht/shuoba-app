import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router';
import { NodeSelection, TextSelection } from '@tiptap/pm/state';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import { NotesView, notesHaveContent, sanitizeNotes, type NotesDoc, type NotesNode } from '@shuoba/lesson-view';
import { useApi } from '../auth/AuthProvider.tsx';
import { vi } from '../i18n/vi.ts';
import { ApiError, type AdminApi } from '../lib/api.ts';
import { errorText } from '../lib/errorText.ts';
import { NoteImageError, prepareNoteImage } from '../lib/noteImage.ts';
import { createNotesExtensions } from '../lib/notesExtensions.ts';
import { ConfirmDialog } from './ConfirmDialog.tsx';
import { Modal, primaryButtonClass, secondaryButtonClass } from './Modal.tsx';

/** While editing, images need a link the browser can open; the stored document keeps only the path (AD-32). */
async function withImageLinks(doc: NotesDoc, getFileUrl: AdminApi['getFileUrl']): Promise<NotesDoc> {
  async function walk(nodes: NotesNode[] | undefined): Promise<NotesNode[] | undefined> {
    if (!nodes) return nodes;
    return Promise.all(
      nodes.map(async (node) => {
        if (node.type === 'image' && typeof node.attrs?.path === 'string') {
          const src = await getFileUrl('lesson-images', node.attrs.path).catch(() => '');
          return { ...node, attrs: { ...node.attrs, src } };
        }
        const content = await walk(node.content);
        return content ? { ...node, content } : node;
      }),
    );
  }
  const content = await walk(doc.content);
  return content ? { ...doc, content } : doc;
}

function ToolbarButton({
  label,
  active = false,
  disabled = false,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-9 min-w-9 items-center justify-center rounded-xs border px-2 text-sm font-medium disabled:opacity-50 ${
        active ? 'border-brand-red bg-tint-red text-brand-red' : 'border-admin-divider bg-surface text-admin-ink-table'
      }`}
    >
      {children}
    </button>
  );
}

function Toolbar({ editor, onPickImage, uploading }: { editor: Editor; onPickImage: () => void; uploading: boolean }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive('bold'),
      heading: e.isActive('heading'),
      bullet: e.isActive('bulletList'),
      ordered: e.isActive('orderedList'),
    }),
  });
  return (
    <div role="toolbar" aria-label={vi.notes.toolbarLabel} className="flex flex-wrap gap-2 border-b border-admin-divider px-4 py-3">
      <ToolbarButton label={vi.notes.bold} active={state.bold} onClick={() => editor.chain().focus().toggleBold().run()}>
        <span className="font-bold">B</span>
      </ToolbarButton>
      <ToolbarButton label={vi.notes.heading} active={state.heading} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
        <span className="font-semibold">H</span>
      </ToolbarButton>
      <ToolbarButton label={vi.notes.bulletList} active={state.bullet} onClick={() => editor.chain().focus().toggleBulletList().run()}>
        •
      </ToolbarButton>
      <ToolbarButton label={vi.notes.orderedList} active={state.ordered} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
        1.
      </ToolbarButton>
      <ToolbarButton label={vi.notes.image} disabled={uploading} onClick={onPickImage}>
        <span className="px-1">{vi.notes.image}</span>
      </ToolbarButton>
    </div>
  );
}

interface EditorBodyProps {
  lessonId: string;
  initial: NotesDoc;
  initialVersion: number;
  onSaved: () => void;
}

function EditorBody({ lessonId, initial, initialVersion, onSaved }: EditorBodyProps) {
  const api = useApi();
  const [version, setVersion] = useState(initialVersion);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string>();
  const [conflict, setConflict] = useState(false);
  const [newer, setNewer] = useState<{ doc: NotesDoc; version: number } | null>(null);
  const [leaveTo, setLeaveTo] = useState<string>();
  const navigate = useNavigate();
  const fileInput = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions: createNotesExtensions(),
    content: initial,
    editorProps: { attributes: { 'aria-label': vi.notes.editorLabel, role: 'textbox', 'aria-multiline': 'true', class: 'notes-prose' } },
    onUpdate: () => setDirty(true),
  });

  useEffect(() => {
    if (!dirty) return;
    // Closing the tab with unsaved notes asks first.
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    // So does a link to another page of the website, which the browser does not see as closing the tab.
    const warnLink = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(link instanceof HTMLAnchorElement) || link.target === '_blank' || link.origin !== window.location.origin) return;
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) return; // opens another tab
      event.preventDefault();
      event.stopPropagation();
      setLeaveTo(link.pathname + link.search);
    };
    window.addEventListener('beforeunload', warn);
    document.addEventListener('click', warnLink, true);
    return () => {
      window.removeEventListener('beforeunload', warn);
      document.removeEventListener('click', warnLink, true);
    };
  }, [dirty]);

  if (!editor) return null;

  async function save(expected: number) {
    if (!editor) return;
    setSaving(true);
    setError(undefined);
    try {
      const doc = sanitizeNotes(editor.getJSON() as NotesDoc);
      const next = await api.saveLessonNotes(lessonId, doc, expected);
      setVersion(next);
      setDirty(false);
      setConflict(false);
      onSaved();
    } catch (e) {
      if (e instanceof ApiError && e.code === 'NOTES_CHANGED') setConflict(true);
      else setError(errorText(e));
    } finally {
      setSaving(false);
    }
  }

  async function openNewer() {
    setError(undefined);
    try {
      const latest = await api.getLessonContent(lessonId);
      setNewer({ doc: latest.notes?.content ?? { type: 'doc' }, version: latest.notes?.version ?? 0 });
    } catch (e) {
      setError(errorText(e));
    }
  }

  async function overwrite() {
    setError(undefined);
    try {
      const latest = await api.getLessonContent(lessonId);
      await save(latest.notes?.version ?? 0);
    } catch (e) {
      setError(errorText(e));
    }
  }

  async function useNewer() {
    if (!newer || !editor) return;
    const doc = await withImageLinks(sanitizeNotes(newer.doc), api.getFileUrl);
    editor.commands.setContent(doc);
    setVersion(newer.version);
    setDirty(false);
    setConflict(false);
    setNewer(null);
  }

  async function addImage(file: File | undefined) {
    if (!file || !editor) return;
    setError(undefined);
    setUploading(true);
    try {
      const { blob, extension } = await prepareNoteImage(file);
      const path = await api.uploadNoteImage(lessonId, blob, extension);
      const src = await api.getFileUrl('lesson-images', path);
      editor
        .chain()
        .focus()
        .insertContent({ type: 'image', attrs: { src, path } })
        .command(({ tr }) => {
          // The editor leaves the new image selected, and typing would replace it: put the cursor in the line below.
          if (!(tr.selection instanceof NodeSelection)) return true;
          const below = tr.selection.to;
          const paragraph = editor.schema.nodes.paragraph;
          if (!tr.doc.resolve(below).nodeAfter?.isTextblock && paragraph) tr.insert(below, paragraph.create());
          tr.setSelection(TextSelection.create(tr.doc, below + 1));
          return true;
        })
        .run();
      setDirty(true);
    } catch (e) {
      if (e instanceof NoteImageError) {
        setError(e.kind === 'type' ? vi.notes.imageNotAllowed : e.kind === 'size' ? vi.notes.imageTooLarge : vi.notes.imageUnreadable);
      } else {
        setError(errorText(e));
      }
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  return (
    <div>
      <div className="overflow-hidden rounded-xs bg-surface shadow-[0_1px_4px_rgba(25,42,62,0.08)]">
        <Toolbar editor={editor} uploading={uploading} onPickImage={() => fileInput.current?.click()} />
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png"
          aria-label={vi.notes.image}
          className="hidden"
          data-testid="notes-image-input"
          onChange={(e) => void addImage(e.target.files?.[0])}
        />
        <div className="notes-editor px-6 py-4">
          <EditorContent editor={editor} />
        </div>
      </div>

      {uploading && <p className="mt-3 text-admin-ink-secondary">{vi.notes.uploading}</p>}
      {error && (
        <p role="alert" className="mt-3 rounded-sm bg-error-tint p-3 text-error-ink">
          {error}
        </p>
      )}
      {conflict && (
        <div role="alert" className="mt-3 rounded-sm bg-status-warn-bg p-4 text-status-warn-ink">
          <p className="font-medium">{vi.notes.changedTitle}</p>
          <p className="mb-3">{vi.notes.changedBody}</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className={secondaryButtonClass} onClick={() => void openNewer()}>
              {vi.notes.viewNewer}
            </button>
            <button type="button" className={primaryButtonClass} disabled={saving} onClick={() => void overwrite()}>
              {vi.notes.overwrite}
            </button>
          </div>
        </div>
      )}

      <div className="mt-4 flex items-center justify-end gap-4">
        {dirty && <span className="text-admin-ink-secondary">{vi.notes.unsaved}</span>}
        <button type="button" className={primaryButtonClass} disabled={saving || !dirty} onClick={() => void save(version)}>
          {saving ? vi.notes.saving : vi.notes.save}
        </button>
      </div>

      {/* Outside the tab panel, which is hidden while another tab is open. */}
      {leaveTo !== undefined &&
        createPortal(
          <ConfirmDialog
            title={vi.notes.leaveTitle}
            body={vi.notes.leaveBody}
            confirmLabel={vi.notes.leaveConfirm}
            onCancel={() => setLeaveTo(undefined)}
            onConfirm={async () => {
              await navigate(leaveTo);
            }}
          />,
          document.body,
        )}

      {newer && (
        <Modal title={vi.notes.newerTitle} onClose={() => setNewer(null)}>
          <div className="max-h-[60vh] overflow-y-auto rounded-sm border border-admin-divider">
            {notesHaveContent(newer.doc) ? (
              <NotesView doc={newer.doc} getFileUrl={api.getFileUrl} />
            ) : (
              <p className="p-4 text-admin-ink-secondary">{vi.notes.placeholder}</p>
            )}
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" className={secondaryButtonClass} onClick={() => setNewer(null)}>
              {vi.notes.newerClose}
            </button>
            <button type="button" className={primaryButtonClass} onClick={() => void useNewer()}>
              {vi.notes.useNewer}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

/** The notes tab of A03: a rich editor for one notes page per lesson (E02-REQ-18 to E02-REQ-21, E02-REQ-63). */
export function NotesEditor({
  lessonId,
  notes,
  onSaved,
}: {
  lessonId: string;
  notes: { content: NotesDoc; version: number } | null;
  onSaved: () => void;
}) {
  const api = useApi();
  const [prepared, setPrepared] = useState<NotesDoc>();
  useEffect(() => {
    let cancelled = false;
    void withImageLinks(sanitizeNotes(notes?.content), api.getFileUrl).then((doc) => {
      if (!cancelled) setPrepared(doc);
    });
    return () => {
      cancelled = true;
    };
    // The editor opens once for the version the teacher loaded; later saves must not reset it.
  }, [lessonId]);
  if (!prepared) return <p className="text-admin-ink-secondary">{vi.common.loading}</p>;
  return <EditorBody lessonId={lessonId} initial={prepared} initialVersion={notes?.version ?? 0} onSaved={onSaved} />;
}
