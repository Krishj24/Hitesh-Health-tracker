import { redirect } from "next/navigation";

import { currentUser, hashPassword, signupCode, startSession, verifyPassword } from "@/lib/auth";
import { ensureSchema, sql } from "@/lib/db";

export const dynamic = "force-dynamic";

const USERNAME = /^[a-z0-9._-]{3,32}$/;

function field(form: FormData, name: string): string {
  const v = form.get(name);
  return typeof v === "string" ? v : "";
}

async function signIn(formData: FormData) {
  "use server";
  await ensureSchema();

  const username = field(formData, "username").trim().toLowerCase();
  const password = field(formData, "password");
  const rows = (await sql`
    SELECT id, password_hash FROM users WHERE username = ${username}`) as {
    id: number;
    password_hash: string;
  }[];
  const user = rows[0];
  if (!user || !verifyPassword(password, user.password_hash)) {
    redirect("/login?e=bad");
  }
  await startSession(user.id);
  redirect("/");
}

async function signUp(formData: FormData) {
  "use server";
  await ensureSchema();

  const username = field(formData, "username").trim().toLowerCase();
  const password = field(formData, "password");
  const code = signupCode();

  if (code && field(formData, "code") !== code) redirect("/login?m=signup&e=code");
  if (!USERNAME.test(username)) redirect("/login?m=signup&e=name");
  if (password.length < 6) redirect("/login?m=signup&e=pw");

  const taken = (await sql`SELECT 1 FROM users WHERE username = ${username}`) as unknown[];
  if (taken.length) redirect("/login?m=signup&e=taken");

  const [{ n }] = (await sql`SELECT count(*)::int AS n FROM users`) as { n: number }[];
  const [{ id }] = (await sql`
    INSERT INTO users (username, password_hash)
    VALUES (${username}, ${hashPassword(password)}) RETURNING id`) as { id: number }[];

  // The very first account inherits everything logged before accounts existed.
  if (n === 0) {
    await sql`UPDATE readings SET user_id = ${id} WHERE user_id IS NULL`;
    await sql`UPDATE meds SET user_id = ${id} WHERE user_id IS NULL`;
    await sql`
      INSERT INTO user_settings (user_id, key, value)
      SELECT ${id}, key, value FROM settings ON CONFLICT DO NOTHING`;
  }

  await startSession(id);
  redirect("/");
}

const ERRORS: Record<string, string> = {
  bad: "Wrong username or password.",
  code: "That sign-up code is not right.",
  name: "Username: 3–32 letters, numbers, dot, dash or underscore.",
  pw: "Password needs at least 6 characters.",
  taken: "That username is already taken.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ e?: string; m?: string }>;
}) {
  if (await currentUser()) redirect("/");
  const { e, m } = await searchParams;
  const signup = m === "signup";
  const needsCode = signup && !!signupCode();

  return (
    <div className="flex min-h-[70vh] flex-col justify-center">
      <h1 className="text-2xl font-bold">Vitals monitor</h1>
      <p className="mt-1 text-sm text-slate-500">
        {signup ? "Create your own account. Your records stay private to you." : "Sign in to your records."}
      </p>
      <form action={signup ? signUp : signIn} className="mt-6 space-y-3">
        <input
          type="text"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          className="field"
          placeholder="Username"
          autoFocus
          required
        />
        <input
          type="password"
          name="password"
          autoComplete={signup ? "new-password" : "current-password"}
          className="field"
          placeholder="Password"
          required
        />
        {needsCode && (
          <input type="text" name="code" className="field" placeholder="Sign-up code" required />
        )}
        {e && <p className="text-sm text-rose-600">{ERRORS[e] ?? "Something went wrong."}</p>}
        <button className="btn-primary w-full">{signup ? "Create account" : "Sign in"}</button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-500">
        {signup ? (
          <>
            Already have an account?{" "}
            <a href="/login" className="font-medium text-teal-600">Sign in</a>
          </>
        ) : (
          <>
            New here?{" "}
            <a href="/login?m=signup" className="font-medium text-teal-600">Create an account</a>
          </>
        )}
      </p>
    </div>
  );
}
