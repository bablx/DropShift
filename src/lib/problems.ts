// Turns server errors into plain words. Never shows raw error text to a user.
const WORDS: Record<string, string> = {
  otp_expired: 'That code doesn’t match, or it’s too old. Try again.',
  over_sms_send_rate_limit: 'Wait a minute before asking for another code.',
  over_request_rate_limit: 'Too many tries. Wait a few minutes, then try again.',
  phone_provider_disabled: 'Phone sign-in isn’t switched on yet.',
  sms_send_failed: 'We couldn’t send a code to this number.',
  under_18: 'You need to be 18 or over to work here',
  bad_date_of_birth: 'Check your date of birth',
  not_signed_in: 'Your login has ended. Please sign in again.',
};

export function problemText(error: unknown): string {
  const { code, message, name } = (error ?? {}) as { code?: string; message?: string; name?: string };
  const known = WORDS[code ?? ''] ?? WORDS[message ?? ''];
  if (known) return known;
  if (name === 'AuthRetryableFetchError' || message === 'timeout' || /fetch|network/i.test(message ?? '')) return 'Can’t connect. Check your internet and try again.';
  return 'Something went wrong. Please try again.';
}
