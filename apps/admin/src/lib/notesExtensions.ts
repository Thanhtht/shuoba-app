// The notes editor allows six node types only: paragraph, small heading, bullet list, numbered list, bold and image
// (AD-32, E02-REQ-18). Pasted formatting that is not on this list is dropped by the editor schema (E02-REQ-19).
import Image from '@tiptap/extension-image';
import StarterKit from '@tiptap/starter-kit';
import { NOTES_HEADING_LEVEL } from '@shuoba/lesson-view';

/** An image keeps its storage `path`; `src` is a temporary link used only while editing. */
const NoteImage = Image.extend({
  addAttributes() {
    return { ...this.parent?.(), path: { default: null } };
  },
}).configure({ inline: false, allowBase64: false });

export function createNotesExtensions() {
  return [
    StarterKit.configure({
      heading: { levels: [NOTES_HEADING_LEVEL] },
      blockquote: false,
      code: false,
      codeBlock: false,
      hardBreak: false,
      horizontalRule: false,
      italic: false,
      strike: false,
      underline: false,
      link: false,
    }),
    NoteImage,
  ];
}
