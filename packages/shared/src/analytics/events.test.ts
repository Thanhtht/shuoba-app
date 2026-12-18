import { afterEach, describe, expect, it, vi } from 'vitest';
import { ANALYTICS_EVENT_NAMES, setTrackSink, track } from './events.ts';

afterEach(() => setTrackSink(null));

describe('track()', () => {
  it('is a no-op without a sink', () => {
    expect(() => track('login_succeeded', { account_id: 'a1' })).not.toThrow();
  });
  it('sends login_succeeded with the account id only', () => {
    const sink = vi.fn();
    setTrackSink(sink);
    track('login_succeeded', { account_id: 'a1' });
    expect(sink).toHaveBeenCalledWith('login_succeeded', { account_id: 'a1' });
  });
  it('lists login_succeeded in snake_case past tense', () => {
    expect(ANALYTICS_EVENT_NAMES).toContain('login_succeeded');
  });
});
