/** Today in Vietnam time as `YYYY-MM-DD` (INV-4: access ends at the end of its last day, UTC+7). */
export function todayInVietnam(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
}
