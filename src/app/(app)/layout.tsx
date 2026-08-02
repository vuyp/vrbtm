import { currentUser } from "@/lib/auth";
import {
  getFollowedTopics,
  getSuggestions,
  getTrends,
  getUnreadCount,
} from "@/lib/queries";
import { ComposerProvider } from "@/components/ComposerProvider";
import { PostStreamProvider } from "@/components/PostStream";
import { ShortcutsProvider } from "@/components/Shortcuts";
import { Sidebar } from "@/components/Sidebar";
import { RightRail } from "@/components/RightRail";
import { RailSlot } from "@/components/RailSlot";
import { MobileNav } from "@/components/MobileNav";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const viewer = await currentUser();
  const viewerId = viewer?.id ?? "";
  const unread = viewer ? getUnreadCount(viewer.id) : 0;
  const trends = getTrends(6, viewerId);
  const suggestions = getSuggestions(viewerId, 3);
  const topics = getFollowedTopics(viewerId, 6);

  return (
    <PostStreamProvider>
      <ComposerProvider
        viewer={viewer ? { handle: viewer.handle, name: viewer.name } : null}
      >
        <ShortcutsProvider viewer={viewer}>
          <div className="relative z-1 mx-auto flex w-full max-w-[1280px] justify-center px-0 sm:px-4 lg:px-6">
            <aside className="sticky top-0 hidden h-dvh shrink-0 lg:block lg:w-[84px] xl:w-[262px]">
              <Sidebar viewer={viewer} unread={unread} />
            </aside>

            <main
              id="main"
              tabIndex={-1}
              className="min-h-dvh w-full min-w-0 border-line pb-[4.5rem] outline-none lg:w-[600px] lg:shrink-0 lg:border-x lg:pb-0"
            >
              {children}
            </main>

            <RailSlot>
              <RightRail
                trends={trends}
                suggestions={suggestions}
                topics={topics}
                signedIn={!!viewer}
              />
            </RailSlot>
          </div>

          <MobileNav viewer={viewer} unread={unread} />
        </ShortcutsProvider>
      </ComposerProvider>
    </PostStreamProvider>
  );
}
