import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { getSuggestions, getTrends } from "@/lib/queries";
import { Onboarding } from "@/components/Onboarding";

export const metadata: Metadata = { title: "Welcome" };
export const dynamic = "force-dynamic";

export default async function WelcomePage() {
  const viewer = await currentUser();
  if (!viewer) redirect("/signup");
  // Onboarding is a one-time thing. Anyone who has already been through it —
  // or deliberately skipped — goes straight to the feed.
  if (viewer.onboarded_at) redirect("/home");

  const people = getSuggestions(viewer.id, 8);
  const topics = getTrends(8, viewer.id);

  return (
    <Onboarding
      people={people}
      topics={topics}
      name={viewer.name.split(/\s+/)[0] || viewer.handle}
    />
  );
}
