import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { LogInForm } from "@/components/AuthForms";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to Verbatim.",
};
export const dynamic = "force-dynamic";

export default async function LogInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  if (await currentUser()) redirect("/home");
  const { next } = await searchParams;

  // Seeded accounts double as one-click demo logins.
  const demoAccounts = db
    .prepare(
      `SELECT handle, name FROM users WHERE password_hash LIKE 'scrypt$%'
        ORDER BY follower_count DESC LIMIT 2`,
    )
    .all() as { handle: string; name: string }[];

  return <LogInForm next={next} demoAccounts={demoAccounts} />;
}
