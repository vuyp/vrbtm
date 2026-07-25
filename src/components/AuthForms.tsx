"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  demoLogInAction,
  logInAction,
  signUpAction,
  type AuthState,
} from "@/lib/actions";
import { HANDLE_RE } from "@/lib/validation";
import { Avatar } from "./Avatar";

const inputClass =
  "w-full rounded-[12px] border border-line bg-surface px-3.5 py-3 text-[15.5px] outline-none transition-colors placeholder:text-faint focus:border-accent-line focus:bg-canvas";

function Field({
  label,
  error,
  children,
  hint,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13.5px] font-medium text-muted">{label}</span>
      {children}
      {error ? (
        <span className="mt-1.5 block text-[13px] text-rose">{error}</span>
      ) : hint ? (
        <span className="mt-1.5 block text-[12.5px] text-faint">{hint}</span>
      ) : null}
    </label>
  );
}

function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-[12px] border border-rose/30 bg-rose-soft px-3.5 py-2.5 text-[13.5px] text-rose"
    >
      {message}
    </p>
  );
}

function SubmitButton({ pending, children }: { pending: boolean; children: string }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-full bg-accent py-3 text-[15.5px] font-semibold text-on-accent transition enabled:hover:brightness-110 enabled:active:scale-[.99] disabled:opacity-60"
    >
      {pending ? "One moment…" : children}
    </button>
  );
}

export function LogInForm({
  next,
  demoAccounts,
}: {
  next?: string;
  demoAccounts: { handle: string; name: string }[];
}) {
  const [state, action, pending] = useActionState<AuthState, FormData>(logInAction, {});

  return (
    <div>
      <h1 className="wordmark text-[40px] leading-none">Welcome back</h1>
      <p className="mt-2 text-[15px] text-muted">
        Sign in to keep the conversation going.
      </p>

      <form action={action} className="mt-7 flex flex-col gap-4">
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <FormError message={state.errors?.form} />

        <Field label="Email or handle" error={state.errors?.identifier}>
          <input
            name="identifier"
            autoComplete="username"
            required
            placeholder="you@example.com"
            className={inputClass}
          />
        </Field>

        <Field label="Password" error={state.errors?.password}>
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className={inputClass}
          />
        </Field>

        <SubmitButton pending={pending}>Sign in</SubmitButton>
      </form>

      {demoAccounts.length > 0 ? (
        <div className="mt-8">
          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-line" />
            <span className="text-[12.5px] text-faint">or look around as</span>
            <span className="h-px flex-1 bg-line" />
          </div>
          <div className="mt-4 grid gap-2">
            {demoAccounts.map((a) => (
              <button
                key={a.handle}
                type="button"
                onClick={() => demoLogInAction(a.handle)}
                className="flex items-center gap-3 rounded-[14px] border border-line bg-surface px-3 py-2.5 text-left transition-all hover:-translate-y-px hover:border-accent-line"
              >
                <Avatar handle={a.handle} name={a.name} size={34} link={false} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14.5px] font-semibold">
                    {a.name}
                  </span>
                  <span className="block truncate text-[13px] text-muted">
                    @{a.handle}
                  </span>
                </span>
                <span className="shrink-0 text-[13px] text-accent">Enter →</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <p className="mt-8 text-center text-[14.5px] text-muted">
        New here?{" "}
        <Link href="/signup" className="font-semibold text-accent hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}

export function SignUpForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signUpAction, {});
  const [handle, setHandle] = useState("");

  const handleValid = handle === "" || HANDLE_RE.test(handle);

  return (
    <div>
      <h1 className="wordmark text-[40px] leading-none">Claim your handle</h1>
      <p className="mt-2 text-[15px] text-muted">
        One account, one voice. It takes about twenty seconds.
      </p>

      <form action={action} className="mt-7 flex flex-col gap-4">
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <FormError message={state.errors?.form} />

        <Field label="Name" error={state.errors?.name}>
          <input
            name="name"
            autoComplete="name"
            required
            maxLength={50}
            placeholder="Ada Lovelace"
            className={inputClass}
          />
        </Field>

        <Field
          label="Handle"
          error={state.errors?.handle}
          hint={
            handle && handleValid
              ? `Your profile will live at verbatim.social/${handle}`
              : "3–20 characters — letters, numbers and underscores."
          }
        >
          <span className="relative block">
            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[15.5px] text-faint">
              @
            </span>
            <input
              name="handle"
              value={handle}
              onChange={(e) => setHandle(e.target.value.replace(/[^\w]/g, ""))}
              required
              maxLength={20}
              autoCapitalize="none"
              spellCheck={false}
              placeholder="ada"
              className={`${inputClass} pl-8 ${
                !handleValid ? "border-rose/50" : ""
              }`}
            />
          </span>
        </Field>

        <Field label="Email" error={state.errors?.email}>
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            className={inputClass}
          />
        </Field>

        <Field
          label="Password"
          error={state.errors?.password}
          hint="At least 8 characters."
        >
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            className={inputClass}
          />
        </Field>

        <SubmitButton pending={pending}>Create account</SubmitButton>
      </form>

      <p className="mt-6 text-center text-[13px] leading-relaxed text-faint">
        Everything you post on Verbatim is public. Be someone worth quoting.
      </p>

      <p className="mt-6 text-center text-[14.5px] text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
