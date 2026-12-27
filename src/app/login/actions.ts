"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { appPassword, SESSION_COOKIE, SESSION_MAX_AGE, sessionToken } from "@/lib/auth";
import { clearAttempts, MAX_ATTEMPTS, registerAttempt } from "@/lib/loginLimit";

/** Adresse du visiteur, fournie par Vercel. */
async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
}

export async function login(_prev: string | null, formData: FormData): Promise<string | null> {
  const password = appPassword();
  const attempt = String(formData.get("password") ?? "");

  // Compté avant la vérification: une fois bloqué, même le bon mot de passe attend.
  const ip = await clientIp();
  const { count, secondsLeft } = await registerAttempt(ip);
  if (count > MAX_ATTEMPTS) {
    const minutes = Math.max(1, Math.ceil(secondsLeft / 60));
    return `Trop d'essais. Réessayez dans ${minutes} minute${minutes > 1 ? "s" : ""}.`;
  }

  if (!password || (await sessionToken(attempt)) !== (await sessionToken(password))) {
    const left = MAX_ATTEMPTS - count;
    return left > 0
      ? `Mot de passe incorrect. Il reste ${left} essai${left > 1 ? "s" : ""}.`
      : "Mot de passe incorrect. Connexion bloquée pendant 10 minutes au maximum.";
  }
  await clearAttempts(ip);

  (await cookies()).set(SESSION_COOKIE, await sessionToken(password), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });
  redirect("/");
}

export async function logout(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
