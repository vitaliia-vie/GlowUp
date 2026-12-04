// The link friends receive when you share GlowUp.
// TODO: replace with your real link (store page, landing page or Expo link).
// Later, a referral code can be added here, e.g. `${INVITE_URL}?ref=${code}`.
export const INVITE_URL = "https://example.com/glowup";

export function buildInviteMessage(): string {
  return `Hi! I use GlowUp to find and book beauty pros. Join me: ${INVITE_URL}`;
}
