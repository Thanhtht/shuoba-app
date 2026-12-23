import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi as vitest } from 'vitest';
import type { LessonWord } from '@shuoba/lesson-view';
import { ApiError } from './lib/api.ts';
import { makeApi, makeLessonContent, renderApp } from './test-utils.tsx';

const info = { id: 'l1', course_id: 'course-1', name: 'Xin nghỉ phép', short_description: null, status: 'draft' as const, position: 1 };
const PAGE = '/courses/course-1/lessons/l1';

const word = (id: string, hanzi: string, pinyin: string, meaning: string, extra: Partial<LessonWord> = {}): LessonWord => ({
  id, position: 1, hanzi, pinyin, meaning, audio_status: 'ready', audio_source: 'generated', audio_path: `c/l1/${id}/f.mp3`, ...extra,
});
const w1 = word('w1', '请假', 'qǐngjià', 'xin nghỉ phép');
const w2 = word('w2', '生病', 'shēngbìng', 'bị ốm');

function pageApi(overrides: Parameters<typeof makeApi>[0] = {}, vocabulary: LessonWord[] = [w1, w2]) {
  return makeApi({ getLessonContent: vitest.fn().mockResolvedValue(makeLessonContent({ lesson: info, vocabulary })), ...overrides });
}

async function openTab(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('tab', { name: 'Từ vựng' }));
}

async function paste(user: ReturnType<typeof userEvent.setup>, text: string) {
  await user.click(screen.getAllByRole('button', { name: /^Thêm từ vựng|Thêm từ đầu tiên/ })[0]!);
  fireEvent.change(screen.getByLabelText('Danh sách từ'), { target: { value: text } });
  await user.click(screen.getByRole('button', { name: 'Kiểm tra danh sách' }));
  return screen.getByRole('dialog');
}

interface FakeAudio { src: string; play: ReturnType<typeof vitest.fn>; pause: ReturnType<typeof vitest.fn>; onended: (() => void) | null; onerror: (() => void) | null }
let audios: FakeAudio[] = [];
beforeEach(() => {
  audios = [];
  vitest.stubGlobal('Audio', function (this: FakeAudio, src: string) {
    this.src = src;
    this.play = vitest.fn().mockResolvedValue(undefined);
    this.pause = vitest.fn();
    this.onended = null;
    this.onerror = null;
    audios.push(this);
  });
});
afterEach(() => vitest.unstubAllGlobals());

describe('A03 lesson detail: Từ vựng tab (E02-REQ-38..52, 65)', () => {
  it('lists the words in order with pinyin, meaning and audio source', async () => {
    renderApp(pageApi(), PAGE);
    await openTab(userEvent.setup());
    const row = (await screen.findByText('请假')).closest('tr')!;
    expect(within(row).getByText('qǐngjià')).toBeInTheDocument();
    expect(within(row).getByText('xin nghỉ phép')).toBeInTheDocument();
    expect(within(row).getByText('Giọng tự tạo')).toBeInTheDocument();
  });

  it('E02-REQ-50: the audio button plays the stored file, only when tapped', async () => {
    const api = pageApi();
    const user = userEvent.setup();
    renderApp(api, PAGE);
    await openTab(user);
    await screen.findByText('请假');
    expect(audios).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: 'Nghe 请假' }));
    await waitFor(() => expect(audios).toHaveLength(1));
    expect(api.getFileUrl).toHaveBeenCalledWith('lesson-audio', 'c/l1/w1/f.mp3');
    expect(audios[0]?.play).toHaveBeenCalled();
  });

  describe('paste', () => {
    it('E02-REQ-38, 39: splits the pasted lines into an editable table before saving', async () => {
      const user = userEvent.setup();
      renderApp(pageApi({}, []), PAGE);
      await openTab(user);
      const dialog = await paste(user, '请假 | qǐngjià | xin nghỉ phép\n生病 | shēngbìng | bị ốm');
      expect(within(dialog).getByLabelText('Hán tự 1')).toHaveValue('请假');
      expect(within(dialog).getByLabelText('Pinyin 2')).toHaveValue('shēngbìng');
      expect(within(dialog).getByLabelText('Nghĩa 2')).toHaveValue('bị ốm');
      await user.clear(within(dialog).getByLabelText('Nghĩa 2'));
      await user.type(within(dialog).getByLabelText('Nghĩa 2'), 'ốm đau');
      expect(within(dialog).getByLabelText('Nghĩa 2')).toHaveValue('ốm đau');
    });

    it('E02-REQ-40: a red row names the problem and blocks saving until it is fixed', async () => {
      const api = pageApi({}, []);
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      const dialog = await paste(user, 'abc | abc | xin\n请假 | qǐngjià |');
      expect(within(dialog).getByText('Hán tự phải có chữ Hán.')).toBeInTheDocument();
      expect(within(dialog).getByText('Thiếu nghĩa.')).toBeInTheDocument();
      expect(within(dialog).getByText('Còn 2 dòng đỏ. Hãy sửa hoặc bỏ các dòng đó.')).toBeInTheDocument();
      expect(dialog.querySelectorAll('[data-row-status="red"]')).toHaveLength(2);
      expect(within(dialog).getByRole('button', { name: 'Lưu danh sách' })).toBeDisabled();
      await user.click(within(dialog).getByRole('button', { name: 'Bỏ dòng 1' }));
      await user.type(within(dialog).getByLabelText('Nghĩa 1'), 'xin nghỉ');
      expect(within(dialog).getByRole('button', { name: 'Lưu danh sách' })).toBeEnabled();
      expect(api.saveVocabulary).not.toHaveBeenCalled();
    });

    it('E02-REQ-41: yellow rows (no tone, wrong count, repeated) remind but still save', async () => {
      const api = pageApi({ saveVocabulary: vitest.fn().mockResolvedValue(['n1', 'n2', 'n3']) }, []);
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      const dialog = await paste(user, '你好 | ni hao | xin chào\n明天 | míng | ngày mai\n明天 | míngtiān | ngày mai');
      expect(within(dialog).getByText('Pinyin chưa có dấu thanh.')).toBeInTheDocument();
      expect(within(dialog).getByText('Số âm tiết pinyin khác số chữ Hán.')).toBeInTheDocument();
      expect(within(dialog).getByText('Từ này bị lặp trong danh sách.')).toBeInTheDocument();
      expect(dialog.querySelectorAll('[data-row-status="yellow"]')).toHaveLength(3);
      await user.click(within(dialog).getByRole('button', { name: 'Lưu danh sách' }));
      await waitFor(() => expect(api.saveVocabulary).toHaveBeenCalledTimes(1));
    });

    it('E02-REQ-42: a Traditional-only character gets a yellow reminder and can still be saved', async () => {
      const api = pageApi({}, []);
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      const dialog = await paste(user, '請假 | qǐngjià | xin nghỉ phép');
      await waitFor(() => expect(within(dialog).getByText(/Có chữ phồn thể \(請\)/)).toBeInTheDocument());
      expect(within(dialog).getByRole('button', { name: 'Lưu danh sách' })).toBeEnabled();
    });

    it('E02-REQ-43: "Thêm vào cuối" saves the trimmed rows in append mode and closes', async () => {
      const api = pageApi({ saveVocabulary: vitest.fn().mockResolvedValue(['n1']) });
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      const dialog = await paste(user, '  主管  | zhǔguǎn |  tổ trưởng ');
      await user.click(within(dialog).getByRole('button', { name: 'Thêm vào cuối' }));
      await waitFor(() => expect(api.saveVocabulary).toHaveBeenCalledWith('l1', [{ hanzi: '主管', pinyin: 'zhǔguǎn', meaning: 'tổ trưởng' }], 'append'));
      expect(await screen.findByText('Đã lưu 1 từ.')).toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('E02-REQ-43, 44: "Thay toàn bộ" asks for confirmation first, then replaces', async () => {
      const api = pageApi({ saveVocabulary: vitest.fn().mockResolvedValue([]) });
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      const dialog = await paste(user, '主管 | zhǔguǎn | tổ trưởng');
      await user.click(within(dialog).getByRole('button', { name: 'Thay toàn bộ' }));
      const confirm = await screen.findByRole('alertdialog');
      expect(within(confirm).getByText(/Bài đang có 2 từ/)).toBeInTheDocument();
      expect(api.saveVocabulary).not.toHaveBeenCalled();
      await user.click(within(confirm).getByRole('button', { name: 'Thay toàn bộ' }));
      await waitFor(() => expect(api.saveVocabulary).toHaveBeenCalledWith('l1', [{ hanzi: '主管', pinyin: 'zhǔguǎn', meaning: 'tổ trưởng' }], 'replace_all'));
    });

    it('a word already in the lesson is a yellow reminder', async () => {
      const user = userEvent.setup();
      renderApp(pageApi(), PAGE);
      await openTab(user);
      const dialog = await paste(user, '请假 | qǐngjià | xin nghỉ phép');
      expect(within(dialog).getByText(/Từ này đã có trong bài/)).toBeInTheDocument();
    });

    it('shows the server answer when saving is refused', async () => {
      const api = pageApi({ saveVocabulary: vitest.fn().mockRejectedValue(new ApiError('VOCABULARY_INVALID')) }, []);
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      const dialog = await paste(user, '请假 | qǐngjià | xin');
      await user.click(within(dialog).getByRole('button', { name: 'Lưu danh sách' }));
      expect(await within(dialog).findByText(/Danh sách từ chưa hợp lệ/)).toBeInTheDocument();
    });

    it('asks nothing of an empty paste', async () => {
      const user = userEvent.setup();
      renderApp(pageApi({}, []), PAGE);
      await openTab(user);
      await user.click(screen.getByRole('button', { name: /Thêm từ đầu tiên/ }));
      await user.click(screen.getByRole('button', { name: 'Kiểm tra danh sách' }));
      expect(screen.getByText('Hãy dán ít nhất một dòng.')).toBeInTheDocument();
    });
  });

  describe('audio', () => {
    const pending = (id: string, hanzi: string) => word(id, hanzi, 'x', 'y', { audio_status: 'pending', audio_source: null, audio_path: null });
    const failed = word('w3', '明天', 'míngtiān', 'ngày mai', { audio_status: 'failed', audio_source: null, audio_path: null });

    it('E02-REQ-46: opening a lesson with pending words asks the server for their audio, 20 at a time', async () => {
      const many = Array.from({ length: 25 }, (_, i) => pending(`p${i}`, '词'));
      const api = pageApi({}, many);
      renderApp(api, PAGE);
      await openTab(userEvent.setup());
      await waitFor(() => expect(api.generateWordAudio).toHaveBeenCalledTimes(2));
      expect((api.generateWordAudio as ReturnType<typeof vitest.fn>).mock.calls[0]?.[0]).toHaveLength(20);
      expect((api.generateWordAudio as ReturnType<typeof vitest.fn>).mock.calls[1]?.[0]).toHaveLength(5);
      expect(api.getLessonContent).toHaveBeenCalledTimes(3); // the list is read again after each batch
    });

    it('E02-REQ-46: changing the characters of a word in the same visit makes new audio', async () => {
      let words = [pending('p1', '请假')];
      const api = pageApi({
        getLessonContent: vitest.fn(async () => makeLessonContent({ vocabulary: words })),
        generateWordAudio: vitest.fn(async () => {
          words = words.map((w) => ({ ...w, audio_status: 'ready' as const, audio_source: 'generated' as const, audio_path: `${w.hanzi}.mp3` }));
          return [];
        }),
        updateWord: vitest.fn(async () => {
          words = [pending('p1', '放假')];
        }),
      });
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      await user.click(await screen.findByRole('button', { name: 'Nghe 请假' }).then(() => screen.getByRole('button', { name: 'Sửa 请假' })));
      await user.clear(screen.getByLabelText('Hán tự'));
      await user.type(screen.getByLabelText('Hán tự'), '放假');
      await user.click(screen.getByRole('button', { name: 'Lưu từ' }));
      expect(await screen.findByRole('button', { name: 'Nghe 放假' })).toBeInTheDocument();
      expect(api.generateWordAudio).toHaveBeenCalledTimes(2);
    });

    it('shows "Đang tạo âm thanh" on a pending word', async () => {
      const api = pageApi({ generateWordAudio: vitest.fn(() => new Promise<never>(() => {})) }, [pending('p1', '请假')]);
      renderApp(api, PAGE);
      await openTab(userEvent.setup());
      expect(await screen.findByText('Đang tạo âm thanh')).toBeInTheDocument();
    });

    it('E02-REQ-48: a failed word shows the failure and "Tạo lại", which asks again for that word only', async () => {
      const api = pageApi({}, [w1, failed]);
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      const row = (await screen.findByText('明天')).closest('tr')!;
      expect(within(row).getByText('Chưa tạo được âm thanh')).toBeInTheDocument();
      expect(within(screen.getByText('请假').closest('tr')!).getByRole('button', { name: 'Nghe 请假' })).toBeEnabled(); // the others play
      expect(api.generateWordAudio).not.toHaveBeenCalled(); // a failed word waits for the button
      await user.click(within(row).getByRole('button', { name: 'Tạo lại 明天' }));
      await waitFor(() => expect(api.generateWordAudio).toHaveBeenCalledWith(['w3']));
    });

    it('E02-REQ-65: at the monthly limit the words stay, the reason shows, and nothing is retried by itself', async () => {
      const api = pageApi({ generateWordAudio: vitest.fn().mockRejectedValue(new ApiError('TTS_LIMIT_REACHED')) }, [pending('p1', '请假'), pending('p2', '生病')]);
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      expect(await screen.findByText('Đã đủ hạn mức âm thanh tự tạo của tháng này')).toBeInTheDocument();
      expect(screen.getAllByText('Chờ tạo âm thanh')).toHaveLength(2);
      expect(screen.getByText('请假')).toBeInTheDocument();
      await new Promise((r) => setTimeout(r, 50));
      expect(api.generateWordAudio).toHaveBeenCalledTimes(1);
      await user.click(screen.getByRole('button', { name: 'Thử tạo lại các từ còn thiếu' }));
      await waitFor(() => expect(api.generateWordAudio).toHaveBeenCalledTimes(2));
    });

    it('another failure of the server shows a plain message and does not loop', async () => {
      const api = pageApi({ generateWordAudio: vitest.fn().mockRejectedValue(new ApiError('INTERNAL_ERROR')) }, [pending('p1', '请假')]);
      renderApp(api, PAGE);
      await openTab(userEvent.setup());
      expect(await screen.findByText('Chưa tạo được âm thanh lúc này. Các từ vẫn được lưu.')).toBeInTheDocument();
      await new Promise((r) => setTimeout(r, 50));
      expect(api.generateWordAudio).toHaveBeenCalledTimes(1);
    });

    it('E02-REQ-51: an own recording (MP3) replaces the audio', async () => {
      const api = pageApi();
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      await screen.findByText('请假');
      await user.click(screen.getByRole('button', { name: 'Ghi âm riêng 请假' }));
      const file = new File([new Uint8Array(8)], 'qingjia.mp3', { type: 'audio/mpeg' });
      await user.upload(screen.getByLabelText('Ghi âm riêng', { selector: 'input' }), file);
      await waitFor(() => expect(api.setWordRecording).toHaveBeenCalledWith('l1', 'w1', file));
      expect(await screen.findByText('Đã dùng bản ghi âm của bạn cho từ này.')).toBeInTheDocument();
    });

    it('refuses a recording that is not MP3 or M4A, or larger than 2 MB, before sending it', async () => {
      const api = pageApi();
      const user = userEvent.setup({ applyAccept: false });
      renderApp(api, PAGE);
      await openTab(user);
      await screen.findByText('请假');
      await user.click(screen.getByRole('button', { name: 'Ghi âm riêng 请假' }));
      const input = screen.getByLabelText('Ghi âm riêng', { selector: 'input' });
      await user.upload(input, new File([new Uint8Array(8)], 'a.wav', { type: 'audio/wav' }));
      expect(await screen.findByText('Chỉ nhận tệp MP3 hoặc M4A. Hãy chọn tệp khác.')).toBeInTheDocument();
      const big = new File([new Uint8Array(8)], 'a.mp3', { type: 'audio/mpeg' });
      Object.defineProperty(big, 'size', { value: 3 * 1024 * 1024 });
      await user.click(screen.getByRole('button', { name: 'Ghi âm riêng 请假' }));
      await user.upload(input, big);
      expect(await screen.findByText(/lớn hơn 2 MB/)).toBeInTheDocument();
      expect(api.setWordRecording).not.toHaveBeenCalled();
    });
  });

  describe('one word', () => {
    it('E02-REQ-45: edits one word through its own save', async () => {
      const api = pageApi();
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      await user.click(await screen.findByRole('button', { name: 'Sửa 请假' }));
      const dialog = screen.getByRole('dialog');
      await user.clear(within(dialog).getByLabelText('Nghĩa'));
      await user.type(within(dialog).getByLabelText('Nghĩa'), 'nghỉ phép');
      await user.click(within(dialog).getByRole('button', { name: 'Lưu từ' }));
      await waitFor(() => expect(api.updateWord).toHaveBeenCalledWith('w1', { hanzi: '请假', pinyin: 'qǐngjià', meaning: 'nghỉ phép' }));
    });

    it('warns before the characters change that the audio will be made again', async () => {
      const user = userEvent.setup();
      renderApp(pageApi(), PAGE);
      await openTab(user);
      await user.click(await screen.findByRole('button', { name: 'Sửa 请假' }));
      await user.type(within(screen.getByRole('dialog')).getByLabelText('Hán tự'), '条');
      expect(screen.getByText(/Đổi Hán tự sẽ làm mất âm thanh hiện tại/)).toBeInTheDocument();
    });

    it('refuses an edit that leaves a part empty', async () => {
      const api = pageApi();
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      await user.click(await screen.findByRole('button', { name: 'Sửa 请假' }));
      const dialog = screen.getByRole('dialog');
      await user.clear(within(dialog).getByLabelText('Pinyin'));
      await user.click(within(dialog).getByRole('button', { name: 'Lưu từ' }));
      expect(within(dialog).getByText('Thiếu pinyin.')).toBeInTheDocument();
      expect(api.updateWord).not.toHaveBeenCalled();
    });

    it('moves a word down and saves the whole order', async () => {
      const api = pageApi();
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      await user.click(await screen.findByRole('button', { name: 'Chuyển xuống 请假' }));
      await waitFor(() => expect(api.reorderWords).toHaveBeenCalledWith('l1', ['w2', 'w1']));
    });

    it('deletes a word only after confirmation', async () => {
      const api = pageApi();
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      await user.click(await screen.findByRole('button', { name: 'Xoá 生病' }));
      expect(api.deleteWord).not.toHaveBeenCalled();
      await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Xoá từ' }));
      await waitFor(() => expect(api.deleteWord).toHaveBeenCalledWith('w2'));
    });

    it('shows the server reason when the last content of a published lesson cannot be deleted', async () => {
      const api = pageApi({ deleteWord: vitest.fn().mockRejectedValue(new ApiError('LAST_CONTENT')) });
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      await user.click(await screen.findByRole('button', { name: 'Xoá 生病' }));
      await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Xoá từ' }));
      expect(await screen.findByText(/giữ ít nhất một loại nội dung/)).toBeInTheDocument();
    });
  });

  it('E02-REQ-49: publishing a lesson with words that have no audio reminds the teacher and still allows it', async () => {
    const api = pageApi({}, [w1, word('w9', '明天', 'míngtiān', 'mai', { audio_status: 'failed', audio_source: null, audio_path: null })]);
    const user = userEvent.setup();
    renderApp(api, PAGE);
    await user.click(await screen.findByRole('button', { name: 'Đăng bài' }));
    const dialog = screen.getByRole('alertdialog');
    expect(within(dialog).getByText(/Có 1 từ chưa có âm thanh/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Đăng bài' }));
    await waitFor(() => expect(api.setLessonStatus).toHaveBeenCalledWith('l1', 'published'));
  });

  it('no reminder when every word has audio', async () => {
    renderApp(pageApi(), PAGE);
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Đăng bài' }));
    expect(screen.queryByText(/chưa có âm thanh/)).not.toBeInTheDocument();
  });

  describe('voice check (E02-REQ-52)', () => {
    const samples = (n: number) => Array.from({ length: n }, (_, i) => ({ word: `w${i}`, audioBase64: i === 2 ? null : 'AQID' }));

    it('lists the voices, makes the samples and lets a teacher mark each word', async () => {
      const api = pageApi({ makeVoiceSamples: vitest.fn().mockResolvedValue(samples(30)) });
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      await user.click(await screen.findByRole('button', { name: 'Kiểm tra giọng đọc' }));
      const dialog = await screen.findByRole('dialog');
      expect(await within(dialog).findByRole('option', { name: /cmn-TW-Standard-A/ })).toBeInTheDocument();
      await user.click(within(dialog).getByRole('button', { name: 'Tạo mẫu nghe thử' }));
      await waitFor(() => expect(api.makeVoiceSamples).toHaveBeenCalledTimes(1));
      const [words, voice, convert] = (api.makeVoiceSamples as ReturnType<typeof vitest.fn>).mock.calls[0] as [string[], string, boolean];
      expect(words).toHaveLength(30);
      expect(words).toContain('银行');
      expect(voice).toBe('cmn-TW-Standard-A');
      expect(convert).toBe(false);
      await user.click(await within(dialog).findByRole('button', { name: '了解: Đúng' }));
      await user.click(within(dialog).getByRole('button', { name: '长大: Sai' }));
      expect(within(dialog).getByText('Đúng 1, sai 1, chưa nghe 28.')).toBeInTheDocument();
      await user.click(within(dialog).getByRole('button', { name: 'Nghe 了解' }));
      expect(audios[0]?.src).toBe('data:audio/mpeg;base64,AQID');
      expect(within(dialog).getByText('Không có âm thanh cho từ này')).toBeInTheDocument();
    });

    it('the first fallback can be tried: the sample request carries the Traditional conversion switch', async () => {
      const api = pageApi({ makeVoiceSamples: vitest.fn().mockResolvedValue(samples(30)) });
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      await user.click(await screen.findByRole('button', { name: 'Kiểm tra giọng đọc' }));
      const dialog = await screen.findByRole('dialog');
      await user.click(await within(dialog).findByRole('checkbox'));
      await user.click(within(dialog).getByRole('button', { name: 'Tạo mẫu nghe thử' }));
      await waitFor(() => expect((api.makeVoiceSamples as ReturnType<typeof vitest.fn>).mock.calls[0]?.[2]).toBe(true));
    });

    it('says so when the voices cannot be read (for example the key is not saved yet)', async () => {
      const api = pageApi({ listVoices: vitest.fn().mockRejectedValue(new ApiError('INTERNAL_ERROR')) });
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      await user.click(await screen.findByRole('button', { name: 'Kiểm tra giọng đọc' }));
      expect(await screen.findByText(/Chưa lấy được danh sách giọng/)).toBeInTheDocument();
    });

    it('says why when the samples are refused (monthly limit)', async () => {
      const api = pageApi({ makeVoiceSamples: vitest.fn().mockRejectedValue(new ApiError('TTS_LIMIT_REACHED')) });
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      await user.click(await screen.findByRole('button', { name: 'Kiểm tra giọng đọc' }));
      const dialog = await screen.findByRole('dialog');
      await user.click(await within(dialog).findByRole('button', { name: 'Tạo mẫu nghe thử' }));
      expect(await within(dialog).findByText(/Chưa tạo được mẫu nghe thử/)).toBeInTheDocument();
      expect(within(dialog).getByText(/hạn mức âm thanh/)).toBeInTheDocument();
    });
  });
});
