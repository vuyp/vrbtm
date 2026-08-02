import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { SignUpForm } from "@/components/AuthForms";

export const metadata: Metadata = {
  title: "Create your account",
  description: "Claim your handle on Verbatim.",
};
export const dynamic = "force-dynamic";

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  if (await currentUser()) redirect("/home");
  const { next } = await searchParams;
  return <SignUpForm next={next} />;
}
