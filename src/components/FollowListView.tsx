import { notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getFollowList, getUserByHandle } from "@/lib/queries";
import { PageHeader, Tabs } from "./PageHeader";
import { UserRow } from "./UserRow";
import { EmptyState } from "./EmptyState";
import { UsersIcon } from "./Icons";

/** Shared body for /[handle]/followers and /[handle]/following. */
export async function FollowListView({
  handle,
  kind,
}: {
  handle: string;
  kind: "followers" | "following";
}) {
  const viewer = await currentUser();
  const user = getUserByHandle(handle);
  if (!user) notFound();

  const people = getFollowList({
    userId: user.id,
    viewerId: viewer?.id ?? "",
    kind,
  });

  return (
    <>
      <PageHeader title={user.name} subtitle={`@${user.handle}`} back>
        <Tabs
          current={`/${user.handle}/${kind}`}
          items={[
            { href: `/${user.handle}/followers`, label: "Followers" },
            { href: `/${user.handle}/following`, label: "Following" },
          ]}
        />
      </PageHeader>

      {people.length === 0 ? (
        <EmptyState
          icon={<UsersIcon size={20} />}
          title={
            kind === "followers"
              ? `@${user.handle} has no followers yet`
              : `@${user.handle} isn’t following anyone yet`
          }
          body={
            kind === "followers"
              ? "Be the first — good writing finds its readers."
              : "When they follow someone, you’ll see them listed here."
          }
        />
      ) : (
        <ul>
          {people.map((u) => (
            <li key={u.id} className="border-b border-line">
              <UserRow user={u} signedIn={!!viewer} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
