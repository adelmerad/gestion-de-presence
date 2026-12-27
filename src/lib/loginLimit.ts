import { countLoginAttempt, isRedisConfigured, resetLoginAttempts } from "./redisStore";

// 3 essais de mot de passe par adresse IP, puis blocage jusqu'à la fin des 10 minutes.
export const MAX_ATTEMPTS = 3;
const WINDOW_SECONDS = 10 * 60;

// Sans Redis (développement): compteur en mémoire.
const local = new Map<string, { count: number; expiresAt: number }>();

/** Compte un essai. Renvoie son numéro et le temps restant avant la remise à zéro. */
export async function registerAttempt(ip: string): Promise<{ count: number; secondsLeft: number }> {
  if (isRedisConfigured()) return countLoginAttempt(ip, WINDOW_SECONDS);

  const now = Date.now();
  const current = local.get(ip);
  const entry = current && current.expiresAt > now ? current : { count: 0, expiresAt: now + WINDOW_SECONDS * 1000 };
  entry.count++;
  local.set(ip, entry);
  return { count: entry.count, secondsLeft: Math.ceil((entry.expiresAt - now) / 1000) };
}

/** Bon mot de passe: on repart de zéro. */
export async function clearAttempts(ip: string): Promise<void> {
  if (isRedisConfigured()) return resetLoginAttempts(ip);
  local.delete(ip);
}
