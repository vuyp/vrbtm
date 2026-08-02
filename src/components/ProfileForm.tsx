"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { updateProfileAction, type ProfileState } from "@/lib/actions";
import { useToast } from "./Toast";
import type { User } from "@/lib/types";

function Field({
  label,
  hint,
  error,
  children,
  counter,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  counter?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="text-caption font-medium text-muted">{label}</span>
        {counter ? <span className="tabular text-micro text-faint">{counter}</span> : null}
      </span>
      {children}
      {error ? (
        <span className="mt-1.5 block text-meta text-rose">{error}</span>
      ) : hint ? (
        <span className="mt-1.5 block text-meta text-faint">{hint}</span>
      ) : null}
    </label>
  );
}

export function ProfileForm({ user }: { user: User }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(
    updateProfileAction,
    {},
  );
  const [bio, setBio] = useState(user.bio);
  const [name, setName] = useState(user.name);
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    if (state.ok) {
      toast("Profile updated.", { tone: "success" });
      router.refresh();
    }
  }, [state, toast, router]);

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Display name" error={state.errors?.name} counter={`${name.length}/50`}>
        <input
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={50}
          required
          className="field"
        />
      </Field>

      <Field label="Bio" error={state.errors?.bio} counter={`${bio.length}/200`}>
        <textarea
          name="bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={200}
          rows={3}
          placeholder="Tell people who you are."
          className="field resize-none leading-relaxed"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Location" error={state.errors?.location}>
          <input
            name="location"
            defaultValue={user.location}
            maxLength={40}
            placeholder="Lisbon"
            className="field"
          />
        </Field>
        <Field label="Pronouns" error={state.errors?.pronouns}>
          <input
            name="pronouns"
            defaultValue={user.pronouns}
            maxLength={24}
            placeholder="they/them"
            className="field"
          />
        </Field>
      </div>

      <Field
        label="Website"
        error={state.errors?.website}
        hint="We’ll add https:// if you leave it off."
      >
        <input
          name="website"
          defaultValue={user.website}
          placeholder="yoursite.com"
          className="field"
        />
      </Field>

      <div className="flex items-center justify-end gap-3 pt-1">
        {state.errors?.form ? (
          <span className="text-caption text-rose">{state.errors.form}</span>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className="btn btn-primary"
        >
          {pending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
