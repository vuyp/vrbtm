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
      <span className="mb-1.5 block text-caption font-medium text-muted">{label}</span>
      {children}
      {error ? (
        <span className="mt-1.5 block text-meta text-rose">{error}</span>
      ) : hint ? (
        <span className="mt-1.5 block text-meta text-faint">{hint}</span>
      ) : null}
    </label>
  );
}

function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-[12px] border border-rose/30 bg-rose-soft px-3.5 py-2.5 text-caption text-rose"
    >
      {message}
    </p>
  );
}

function SubmitButton({
  pending,
  pendingLabel,
  children,
}: {
  pending: boolean;
  pendingLabel: string;
  children: string;
}) {
  return (
    <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full">
      {pending ? pendingLabel : children}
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
      <h1 className="text-display font-semibold tracking-[-0.028em]">Welcome back</h1>
      <p className="mt-2 text-body text-muted">Sign in to your Verbatim account.</p>

      <form action={action} className="mt-7 flex flex-col gap-4">
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <FormError message={state.errors?.form} />

        <Field label="Email or handle" error={state.errors?.identifier}>
          <input
            name="identifier"
            autoComplete="username"
            required
            placeholder="you@example.com"
            className="field"
          />
        </Field>

        <Field label="Password" error={state.errors?.password}>
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="field"
          />
        </Field>

        <SubmitButton pending={pending} pendingLabel="Signing in…">
          Sign in
        </SubmitButton>
      </form>

      {demoAccounts.length > 0 ? (
        <div className="mt-8">
          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-line" />
            <span className="text-meta text-faint">or try a demo account</span>
            <span className="h-px flex-1 bg-line" />
          </div>
          <div className="mt-4 grid gap-2">
            {demoAccounts.map((a) => (
              <button
                key={a.handle}
                type="button"
                onClick={() => demoLogInAction(a.handle)}
                className="flex items-center gap-3 rounded-[14px] border border-line px-3 py-2.5 text-left transition-colors hover:border-line-strong hover:bg-surface-2"
              >
                <Avatar handle={a.handle} name={a.name} size={34} link={false} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-ui font-semibold">
                    {a.name}
                  </span>
                  <span className="block truncate text-meta text-muted">
                    @{a.handle}
                  </span>
                </span>
                <span className="shrink-0 text-meta font-medium text-accent">Sign in</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <p className="mt-8 text-center text-ui text-muted">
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
      <h1 className="text-display font-semibold tracking-[-0.028em]">
        Create your account
      </h1>
      <p className="mt-2 text-body text-muted">
        Free, and it takes under a minute.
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
            className="field"
          />
        </Field>

        <Field
          label="Handle"
          error={state.errors?.handle}
          hint={
            handle && handleValid
              ? `Your profile will live at /${handle}`
              : "3–20 characters — letters, numbers and underscores."
          }
        >
          <span className="relative block">
            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-body text-faint">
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
              className={`field pl-8 ${!handleValid ? "border-rose/50" : ""}`}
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
            className="field"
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
            className="field"
          />
        </Field>

        <SubmitButton pending={pending} pendingLabel="Creating account…">
          Create account
        </SubmitButton>
      </form>

      <p className="mt-6 text-center text-meta leading-relaxed text-faint">
        Posts, replies, likes and follows on Verbatim are public.
      </p>

      <p className="mt-6 text-center text-ui text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
