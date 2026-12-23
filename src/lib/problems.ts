// Turns server errors into plain words. Never shows raw error text to a user.
const WORDS: Record<string, string> = {
  otp_expired: 'That code doesn’t match, or it’s too old. Try again.',
  over_sms_send_rate_limit: 'Wait a minute before asking for another code.',
  over_request_rate_limit: 'Too many tries. Wait a few minutes, then try again.',
  phone_provider_disabled: 'Phone sign-in isn’t switched on yet.',
  sms_send_failed: 'We couldn’t send a code to this number.',
  under_18: 'You need to be 18 or over to work here',
  bad_date_of_birth: 'Check your date of birth',
  job_gone: 'That job is gone. Someone else took it, or time ran out.',
  already_busy: 'You already have a job on.',
  already_hiring: 'You already have a job open. Finish or cancel it first.',
  not_free: 'They just got busy. Pick someone else.',
  no_place: 'Turn on location so we can find people near you.',
  no_shop: 'Fill in who’s hiring first.',
  go_live_first: 'Go live first, then try again.',
  wrong_code: 'That code doesn’t match. Check their phone and try again.',
  too_late: 'That just changed. Take another look.',
  bad_upi: 'A UPI ID looks like name@bank. You can find it in your UPI app.',
  too_many: 'You’ve sent a lot of reports today. Try again tomorrow.',
  price_changed: 'The price just changed. Check it, then try again.',
  finish_first: 'Finish or cancel your current job first. If a shift is over, settle the payment.',
  not_signed_in: 'Your login has ended. Please sign in again.',
};

export function problemText(error: unknown): string {
  const { code, message, name } = (error ?? {}) as { code?: string; message?: string; name?: string };
  const known = WORDS[code ?? ''] ?? WORDS[message ?? ''];
  if (known) return known;
  if (name === 'AuthRetryableFetchError' || message === 'timeout' || /fetch|network/i.test(message ?? '')) return 'Can’t connect. Check your internet and try again.';
  return 'Something went wrong. Please try again.';
}
