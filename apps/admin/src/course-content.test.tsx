import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Editor } from '@tiptap/core';
import { describe, expect, it, vi as vitest } from 'vitest';
import { ApiError } from './lib/api.ts';
import { makeApi, makeCourse, makeLesson, makeLessonContent, renderApp } from './test-utils.tsx';

const courses = [
  makeCourse({ id: 'course-1', name: 'Tiếng Trung nhà máy', short_description: 'Cho người đi làm ở Đài Loan', position: 1 }),
  makeCourse({ id: 'course-2', name: 'Tiếng Trung giao tiếp', position: 2, status: 'hidden' }),
];

describe('A01 course list (E02-REQ-01..05)', () => {
  it('E02-REQ-01: lists courses in order with name, short description and status', async () => {
    renderApp(makeApi({ listCourses: vitest.fn().mockResolvedValue(courses) }), '/courses');
    const first = (await screen.findByRole('link', { name: 'Tiếng Trung nhà máy' })).closest('tr')!;
    expect(within(first).getByText('Cho người đi làm ở Đài Loan')).toBeInTheDocument();
    expect(within(first).getByText('Đang mở')).toBeInTheDocument();
    const second = screen.getByRole('link', { name: 'Tiếng Trung giao tiếp' }).closest('tr')!;
    expect(within(second).getByText('Đã ẩn')).toBeInTheDocument();
  });

  it('shows the empty state with a button to create the first course', async () => {
    renderApp(makeApi({ listCourses: vitest.fn().mockResolvedValue([]) }), '/courses');
    expect(await screen.findByText('Chưa có khoá học nào. Tạo khoá học đầu tiên')).toBeInTheDocument();
  });

  it('E02-REQ-02: edits the name and short description', async () => {
    const api = makeApi({ listCourses: vitest.fn().mockResolvedValue(courses) });
    renderApp(api, '/courses');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Sửa Tiếng Trung nhà máy' }));
    const dialog = screen.getByRole('dialog');
    await user.clear(within(dialog).getByLabelText('Tên khoá học'));
    await user.type(within(dialog).getByLabelText('Tên khoá học'), 'Tiếng Trung xưởng');
    await user.clear(within(dialog).getByLabelText('Mô tả ngắn'));
    await user.click(within(dialog).getByRole('button', { name: 'Lưu khoá học' }));
    expect(api.updateCourse).toHaveBeenCalledWith('course-1', { name: 'Tiếng Trung xưởng', short_description: null });
    expect(await screen.findByText('Đã lưu khoá học.')).toBeInTheDocument();
  });

  it('E02-REQ-02: saves a new order', async () => {
    const api = makeApi({ listCourses: vitest.fn().mockResolvedValue(courses) });
    renderApp(api, '/courses');
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Chuyển xuống Tiếng Trung nhà máy' }));
    expect(api.reorderCourses).toHaveBeenCalledWith(['course-2', 'course-1']);
  });

  it('E02-REQ-03: hiding a course asks first and says learners keep access; there is no delete (E02-REQ-05)', async () => {
    const api = makeApi({ listCourses: vitest.fn().mockResolvedValue(courses) });
    renderApp(api, '/courses');
    const user = userEvent.setup();
    expect(screen.queryByRole('button', { name: /xoá/i })).not.toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Ẩn khoá học Tiếng Trung nhà máy' }));
    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveTextContent('Học viên đang học vẫn học tiếp');
    await user.click(within(dialog).getByRole('button', { name: 'Ẩn khoá học' }));
    expect(api.setCourseStatus).toHaveBeenCalledWith('course-1', 'hidden');
    expect(await screen.findByText('Đã ẩn khoá học.')).toBeInTheDocument();
  });

  it('shows a hidden course again', async () => {
    const api = makeApi({ listCourses: vitest.fn().mockResolvedValue(courses) });
    renderApp(api, '/courses');
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Hiện lại Tiếng Trung giao tiếp' }));
    expect(api.setCourseStatus).toHaveBeenCalledWith('course-2', 'active');
  });

  it('the sidebar has the Nội dung group with Khoá học', async () => {
    renderApp(makeApi({ listCourses: vitest.fn().mockResolvedValue(courses) }), '/courses');
    const nav = await screen.findByRole('navigation');
    expect(within(nav).getByText('Nội dung')).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Khoá học' })).toHaveAttribute('aria-current', 'page');
  });
});

const lessons = [
  makeLesson({ id: 'l1', name: 'Chào hỏi đồng nghiệp', position: 1, status: 'published', first_published_at: '2026-12-22T00:00:00Z', video_count: 2, word_count: 10, question_count: 5 }),
  makeLesson({ id: 'l2', name: 'An toàn lao động', position: 2, status: 'draft' }),
  makeLesson({ id: 'l3', name: 'Xin nghỉ phép', position: 3, status: 'hidden', first_published_at: '2026-12-21T00:00:00Z' }),
];

function lessonApi(overrides = {}) {
  return makeApi({
    listCourses: vitest.fn().mockResolvedValue(courses),
    listLessons: vitest.fn().mockResolvedValue(lessons),
    ...overrides,
  });
}

describe('A02 course detail (E02-REQ-06..17)', () => {
  it('E02-REQ-07: lists lessons in order with counts and status', async () => {
    renderApp(lessonApi(), '/courses/course-1');
    const row = (await screen.findByRole('link', { name: 'Chào hỏi đồng nghiệp' })).closest('tr')!;
    expect(within(row).getByText('Đã đăng')).toBeInTheDocument();
    for (const count of ['2', '10', '5']) expect(within(row).getByText(count)).toBeInTheDocument();
    expect(screen.getByText('Bản nháp')).toBeInTheDocument();
    expect(screen.getByText('Đã ẩn')).toBeInTheDocument();
  });

  it('E02-REQ-06: adds a lesson (a draft at the end)', async () => {
    const api = lessonApi();
    renderApp(api, '/courses/course-1');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Thêm bài học' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('Bài mới là bản nháp');
    await user.type(within(dialog).getByLabelText('Tên bài'), ' Bài mới ');
    await user.click(within(dialog).getByRole('button', { name: 'Thêm bài học' }));
    expect(api.createLesson).toHaveBeenCalledWith('course-1', { name: 'Bài mới', short_description: null });
    expect(await screen.findByText('Đã thêm bài học.')).toBeInTheDocument();
  });

  it('refuses an empty lesson name', async () => {
    const api = lessonApi();
    renderApp(api, '/courses/course-1');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Thêm bài học' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Thêm bài học' }));
    expect(await screen.findByText('Hãy nhập tên bài.')).toBeInTheDocument();
    expect(api.createLesson).not.toHaveBeenCalled();
  });

  it('E02-REQ-09: publishes a draft after confirmation', async () => {
    const api = lessonApi();
    renderApp(api, '/courses/course-1');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Đăng bài An toàn lao động' }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Đăng bài' }));
    expect(api.setLessonStatus).toHaveBeenCalledWith('l2', 'published');
    expect(await screen.findByText('Đã đăng bài.')).toBeInTheDocument();
  });

  it('E02-REQ-49, 58: the course page gives the same reminders as the lesson page before publishing', async () => {
    const word = { id: 'w1', position: 1, hanzi: '请假', pinyin: 'qǐngjià', meaning: 'xin nghỉ', audio_status: 'failed' as const, audio_source: null, audio_path: null };
    const api = makeApi({
      listLessons: vitest.fn().mockResolvedValue([makeLesson({ word_count: 1 })]),
      getLessonContent: vitest.fn().mockResolvedValue(makeLessonContent({ vocabulary: [word] })),
    });
    renderApp(api, '/courses/course-1');
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Đăng bài Chào hỏi đồng nghiệp' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(within(dialog).getByText(/Có 1 từ chưa có âm thanh/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Bài chưa có câu hỏi/)).toBeInTheDocument();
  });

  it('E02-REQ-10: an empty lesson is refused with the reason and stays a draft', async () => {
    const api = lessonApi({ setLessonStatus: vitest.fn().mockRejectedValue(new ApiError('LESSON_EMPTY')) });
    renderApp(api, '/courses/course-1');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Đăng bài An toàn lao động' }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Đăng bài' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Bài học chưa có nội dung');
  });

  it('E02-REQ-11: hides a published lesson and shows a hidden one', async () => {
    const api = lessonApi();
    renderApp(api, '/courses/course-1');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Ẩn bài Chào hỏi đồng nghiệp' }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Ẩn bài' }));
    expect(api.setLessonStatus).toHaveBeenCalledWith('l1', 'hidden');
    await user.click(await screen.findByRole('button', { name: 'Hiện lại Xin nghỉ phép' }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Hiện lại bài' }));
    expect(api.setLessonStatus).toHaveBeenCalledWith('l3', 'published');
  });

  it('E02-REQ-13, 14: only a never-published draft can be deleted', async () => {
    const api = lessonApi();
    renderApp(api, '/courses/course-1');
    const user = userEvent.setup();
    await screen.findByRole('link', { name: 'An toàn lao động' });
    expect(screen.getAllByRole('button', { name: /^Xoá bài nháp/ })).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Xoá bài nháp An toàn lao động' }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Xoá bài nháp' }));
    expect(api.deleteDraftLesson).toHaveBeenCalledWith('l2');
    expect(await screen.findByText('Đã xoá bài nháp.')).toBeInTheDocument();
  });

  it('E02-REQ-15: saves a new lesson order', async () => {
    const api = lessonApi();
    renderApp(api, '/courses/course-1');
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Chuyển lên An toàn lao động' }));
    expect(api.reorderLessons).toHaveBeenCalledWith('course-1', ['l2', 'l1', 'l3']);
  });

  it('shows the order error when the list changed elsewhere', async () => {
    const api = lessonApi({ reorderLessons: vitest.fn().mockRejectedValue(new ApiError('ORDER_CHANGED')) });
    renderApp(api, '/courses/course-1');
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Chuyển lên An toàn lao động' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Danh sách vừa được người khác thay đổi');
  });
});

const notesDoc = {
  type: 'doc' as const,
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Xin chào' }] }],
};

function lessonPageApi(overrides = {}) {
  return lessonApi({
    getLessonContent: vitest.fn().mockResolvedValue(
      makeLessonContent({
        lesson: { id: 'l1', course_id: 'course-1', name: 'Chào hỏi đồng nghiệp', short_description: null, status: 'published', position: 1 },
        notes: { content: notesDoc, version: 3 },
      }),
    ),
    ...overrides,
  });
}

async function editorOf(): Promise<Editor> {
  // The lesson page opens on the Video tab; the notes editor lives on the Ghi chú tab.
  const tab = await screen.findByRole('tab', { name: 'Ghi chú' });
  if (tab.getAttribute('aria-selected') !== 'true') await userEvent.setup().click(tab);
  const dom = await waitFor(() => {
    const el = document.querySelector('.ProseMirror') as (HTMLElement & { editor?: Editor }) | null;
    if (!el?.editor) throw new Error('editor not ready');
    return el;
  });
  return dom.editor as Editor;
}

describe('A03 lesson detail: notes (E02-REQ-18..21, 63) and preview (E02-REQ-22..24)', () => {
  it('opens the saved notes in the editor and keeps Save off until something changes', async () => {
    renderApp(lessonPageApi(), '/courses/course-1/lessons/l1');
    await editorOf();
    expect(await screen.findByText('Xin chào')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lưu ghi chú' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Chữ đậm' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tiêu đề nhỏ' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Danh sách' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Danh sách số' })).toBeInTheDocument();
  });

  it('E02-REQ-18: saves the notes with the version that was opened', async () => {
    const api = lessonPageApi();
    renderApp(api, '/courses/course-1/lessons/l1');
    const editor = await editorOf();
    act(() => {
      editor.commands.insertContent('<h3>Mới</h3>');
    });
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Lưu ghi chú' }));
    expect(api.saveLessonNotes).toHaveBeenCalledTimes(1);
    const [lessonId, doc, version] = (api.saveLessonNotes as ReturnType<typeof vitest.fn>).mock.calls[0] as [string, { content: { type: string }[] }, number];
    expect(lessonId).toBe('l1');
    expect(version).toBe(3);
    expect(doc.content.map((n) => n.type)).toContain('heading');
    expect(await screen.findByText('Đã lưu ghi chú.')).toBeInTheDocument();
  });

  it('unsaved notes are still there after a look at another tab', async () => {
    renderApp(lessonPageApi(), '/courses/course-1/lessons/l1');
    const editor = await editorOf();
    act(() => {
      editor.commands.insertContent('Chưa kịp lưu');
    });
    const user = userEvent.setup();
    await user.click(screen.getByRole('tab', { name: 'Video' }));
    await user.click(screen.getByRole('tab', { name: 'Ghi chú' }));
    expect(screen.getByText(/Chưa kịp lưu/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lưu ghi chú' })).toBeEnabled();
  });

  it('a save reads the lesson again, so a later visit opens the saved text and version', async () => {
    const api = lessonPageApi();
    renderApp(api, '/courses/course-1/lessons/l1');
    const editor = await editorOf();
    act(() => {
      editor.commands.insertContent('Mới');
    });
    const before = (api.getLessonContent as ReturnType<typeof vitest.fn>).mock.calls.length;
    await userEvent.setup().click(screen.getByRole('button', { name: 'Lưu ghi chú' }));
    await waitFor(() => expect((api.getLessonContent as ReturnType<typeof vitest.fn>).mock.calls.length).toBeGreaterThan(before));
  });

  it('asks before a link leaves the page with unsaved notes, also from another tab', async () => {
    renderApp(lessonPageApi(), '/courses/course-1/lessons/l1');
    const editor = await editorOf();
    act(() => {
      editor.commands.insertContent('Chưa kịp lưu');
    });
    const user = userEvent.setup();
    await user.click(screen.getByRole('tab', { name: 'Video' }));
    await user.click(screen.getByRole('link', { name: /^←/ }));
    const dialog = screen.getByRole('alertdialog');
    expect(within(dialog).getByText('Rời trang khi ghi chú chưa lưu?')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Huỷ' }));
    expect(screen.getByRole('tab', { name: 'Ghi chú' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /^←/ }));
    await user.click(screen.getByRole('button', { name: 'Rời trang' }));
    expect(await screen.findByRole('button', { name: 'Thêm bài học' })).toBeInTheDocument();
  });

  it('E02-REQ-63: when another teacher saved first, warns and offers to view the newer notes or overwrite them', async () => {
    const newer = { type: 'doc' as const, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Bản của Cô Mai' }] }] };
    const getLessonContent = vitest
      .fn()
      .mockResolvedValueOnce(makeLessonContent({ lesson: { id: 'l1', course_id: 'course-1', name: 'Chào hỏi', short_description: null, status: 'published', position: 1 }, notes: { content: notesDoc, version: 3 } }))
      .mockResolvedValue(makeLessonContent({ lesson: { id: 'l1', course_id: 'course-1', name: 'Chào hỏi', short_description: null, status: 'published', position: 1 }, notes: { content: newer, version: 4 } }));
    const saveLessonNotes = vitest.fn().mockRejectedValueOnce(new ApiError('NOTES_CHANGED')).mockResolvedValue(5);
    const api = lessonPageApi({ getLessonContent, saveLessonNotes });
    renderApp(api, '/courses/course-1/lessons/l1');
    const editor = await editorOf();
    act(() => {
      editor.commands.insertContent('<p>Của tôi</p>');
    });
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Lưu ghi chú' }));
    const warning = await screen.findByText('Giáo viên khác vừa lưu ghi chú của bài này');
    expect(warning).toBeInTheDocument();
    // Nothing was lost silently: the teacher's text is still in the editor.
    expect(editor.getText()).toContain('Của tôi');

    await user.click(screen.getByRole('button', { name: 'Xem bản mới' }));
    expect(await within(await screen.findByRole('dialog')).findByText('Bản của Cô Mai')).toBeInTheDocument();
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Quay lại bản của tôi' }));

    await user.click(screen.getByRole('button', { name: 'Ghi đè bằng bản của tôi' }));
    await waitFor(() => expect(saveLessonNotes).toHaveBeenCalledTimes(2));
    expect(saveLessonNotes.mock.calls[1]?.[2]).toBe(4);
    expect(await screen.findByText('Đã lưu ghi chú.')).toBeInTheDocument();
  });

  it('E02-REQ-63: "Dùng bản mới" replaces the editor with the newer notes', async () => {
    const newer = { type: 'doc' as const, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Bản của Cô Mai' }] }] };
    const getLessonContent = vitest
      .fn()
      .mockResolvedValueOnce(makeLessonContent({ lesson: { id: 'l1', course_id: 'course-1', name: 'Chào hỏi', short_description: null, status: 'published', position: 1 }, notes: { content: notesDoc, version: 3 } }))
      .mockResolvedValue(makeLessonContent({ lesson: { id: 'l1', course_id: 'course-1', name: 'Chào hỏi', short_description: null, status: 'published', position: 1 }, notes: { content: newer, version: 4 } }));
    const api = lessonPageApi({ getLessonContent, saveLessonNotes: vitest.fn().mockRejectedValue(new ApiError('NOTES_CHANGED')) });
    renderApp(api, '/courses/course-1/lessons/l1');
    const editor = await editorOf();
    act(() => {
      editor.commands.insertContent('<p>Của tôi</p>');
    });
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Lưu ghi chú' }));
    await user.click(await screen.findByRole('button', { name: 'Xem bản mới' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Dùng bản mới' }));
    await waitFor(() => expect(editor.getText()).toContain('Bản của Cô Mai'));
    expect(editor.getText()).not.toContain('Của tôi');
  });

  it('E02-REQ-17: shows the refusal when the last content of a live lesson would go', async () => {
    const api = lessonPageApi({ saveLessonNotes: vitest.fn().mockRejectedValue(new ApiError('LAST_CONTENT')) });
    renderApp(api, '/courses/course-1/lessons/l1');
    const editor = await editorOf();
    act(() => {
      editor.commands.setContent('<p></p>', { emitUpdate: true });
    });
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Lưu ghi chú' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Nếu muốn bỏ hết, hãy ẩn bài');
  });

  it('E02-REQ-21: refuses a GIF and says why; nothing is uploaded', async () => {
    const api = lessonPageApi();
    renderApp(api, '/courses/course-1/lessons/l1');
    await editorOf();
    const gif = new File([new Uint8Array([71, 73, 70])], 'hoat-hinh.gif', { type: 'image/gif' });
    await userEvent.setup({ applyAccept: false }).upload(screen.getByTestId('notes-image-input'), gif);
    expect(await screen.findByRole('alert')).toHaveTextContent('Chỉ nhận ảnh JPG hoặc PNG');
    expect(api.uploadNoteImage).not.toHaveBeenCalled();
  });

  it('the cursor is in the line below a new image, so typing does not replace the image', async () => {
    vitest.stubGlobal('createImageBitmap', vitest.fn().mockResolvedValue({ width: 10, height: 10, close: () => undefined }));
    const context = vitest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: () => undefined } as never);
    const toBlob = vitest.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) => done(new Blob(['x'], { type: 'image/png' })));
    try {
      renderApp(lessonPageApi(), '/courses/course-1/lessons/l1');
      const editor = await editorOf();
      act(() => {
        editor.commands.setTextSelection(editor.state.doc.content.size - 1); // the usual case: the image goes at the end
      });
      await userEvent.setup().upload(screen.getByTestId('notes-image-input'), new File(['x'], 'anh.png', { type: 'image/png' }));
      await waitFor(() => expect(JSON.stringify(editor.getJSON())).toContain('"image"'));
      // An image that stays selected would be replaced by the next key press.
      expect(editor.state.selection.$from.parent.type.name).toBe('paragraph');
      expect(editor.state.selection.empty).toBe(true);
    } finally {
      context.mockRestore();
      toBlob.mockRestore();
      vitest.unstubAllGlobals();
    }
  });

  it('E02-REQ-22, 23: "Xem như học viên" shows the saved lesson in a phone frame, whatever its status', async () => {
    const api = lessonPageApi();
    renderApp(api, '/courses/course-1/lessons/l1');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Xem như học viên' }));
    const dialog = await screen.findByRole('dialog');
    const frame = within(dialog).getByTestId('phone-frame');
    expect(await within(frame).findByRole('heading', { name: 'Chào hỏi đồng nghiệp' })).toBeInTheDocument();
    expect(within(frame).getByText('Bài 1')).toBeInTheDocument();
    expect(within(frame).getByRole('tab', { name: 'Ghi chú' })).toBeInTheDocument();
    expect(within(frame).getByText('Xin chào')).toBeInTheDocument();
    // E02-REQ-24: the preview only reads; it never calls a write.
    for (const write of ['saveLessonNotes', 'setLessonStatus', 'createLesson'] as const) expect(api[write]).not.toHaveBeenCalled();
  });

  it('shows draft lessons in the preview too', async () => {
    const api = lessonPageApi({
      getLessonContent: vitest.fn().mockResolvedValue(
        makeLessonContent({
          lesson: { id: 'l2', course_id: 'course-1', name: 'An toàn lao động', short_description: null, status: 'draft', position: 2 },
          notes: null,
        }),
      ),
    });
    renderApp(api, '/courses/course-1/lessons/l2');
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Xem như học viên' }));
    expect(await within(await screen.findByTestId('phone-frame')).findByText('Bài này chưa có nội dung.')).toBeInTheDocument();
  });

  it('E02-REQ-09: publishes the lesson from its own page', async () => {
    const api = lessonPageApi({
      getLessonContent: vitest.fn().mockResolvedValue(
        makeLessonContent({
          lesson: { id: 'l2', course_id: 'course-1', name: 'An toàn lao động', short_description: null, status: 'draft', position: 2 },
        }),
      ),
    });
    renderApp(api, '/courses/course-1/lessons/l2');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Đăng bài' }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Đăng bài' }));
    expect(api.setLessonStatus).toHaveBeenCalledWith('l2', 'published');
  });
});
