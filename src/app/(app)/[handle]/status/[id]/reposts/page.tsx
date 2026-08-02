import type { Metadata } from "next";
import { ReactorListView } from "@/components/ReactorListView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reposted by",
};

export default async function Page({
  params,
}: {
  params: Promise<{ handle: string; id: string }>;
}) {
  const { handle, id } = await params;
  return <ReactorListView handle={handle} postId={id} kind="reposts" />;
}
