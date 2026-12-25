-- Migration 14 (epic 3, story 3): the words of the open lessons of one course, for the flip-card review (S12).
-- AD-35: lock state comes only from course_lesson_states(). Read only: no result of a review is stored (E03-REQ-57).

-- E03-REQ-48: only words of lessons that are not locked (done or open, published) are returned. Hidden, draft and
-- locked lessons give nothing. A course the learner cannot access (no enrollment, expired) is not found (BR-06).
create function public.get_review_words(p_course_id uuid)
returns table (
  id           uuid,
  hanzi        text,
  pinyin       text,
  meaning      text,
  audio_status public.vocab_audio_status,
  audio_path   text
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_session_active() then
    perform public.raise_session_problem();
  end if;
  if public.current_account_role() <> 'learner' or not public.can_access_course(p_course_id) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  return query
    select w.id, w.hanzi, w.pinyin, coalesce(w.meanings ->> 'vi', ''), w.audio_status, w.audio_path
    from public.course_lesson_states(auth.uid(), p_course_id) s
    join public.vocabulary_items w on w.lesson_id = s.lesson_id
    where s.state <> 'locked'
    order by s.lesson_number, w.position, w.created_at;
end $$;

revoke all on function public.get_review_words(uuid) from public, anon;
grant execute on function public.get_review_words(uuid) to authenticated, service_role;
