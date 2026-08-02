export type User = {
  id: string;
  handle: string;
  name: string;
  bio: string;
  location: string;
  website: string;
  pronouns: string;
  verified: number;
  post_count: number;
  follower_count: number;
  following_count: number;
  pinned_post_id: string | null;
  onboarded_at: number | null;
  created_at: number;
};

/** A user as rendered in a list, with the viewer's relationship attached. */
export type UserCard = User & {
  is_following: number;
  follows_you: number;
  is_self: number;
  is_muted: number;
  is_blocked: number;
};

/** Who is allowed to reply to a post. */
export type ReplyPolicy = "everyone" | "followed" | "mentioned";

export type Post = {
  id: string;
  author_id: string;
  body: string;
  reply_to_id: string | null;
  root_id: string | null;
  quote_of_id: string | null;
  like_count: number;
  repost_count: number;
  reply_count: number;
  quote_count: number;
  reply_policy: ReplyPolicy;
  edited_at: number | null;
  thread_index: number | null;
  created_at: number;
};

export type PollOption = {
  id: string;
  label: string;
  vote_count: number;
};

export type Poll = {
  options: PollOption[];
  /** Total votes cast across every option. */
  total: number;
  closes_at: number;
  closed: boolean;
  /** The option this viewer chose, if they have voted. */
  voted_option_id: string | null;
};

/** A post joined with its author and the viewer's interaction state. */
export type FeedPost = Post & {
  author: User;
  liked: boolean;
  reposted: boolean;
  bookmarked: boolean;
  following_author: boolean;
  /** True when the viewer is allowed to reply under this post's policy. */
  can_reply: boolean;
  poll?: Poll | null;
  quoted?: QuotedPost | null;
  reply_to_handle?: string | null;
  /** Set when the post surfaces in a feed because someone reposted it. */
  reposted_by?: { handle: string; name: string } | null;
  /** Set on a profile timeline when the author has pinned this post. */
  pinned?: boolean;
};

export type PostEdit = {
  id: string;
  body: string;
  created_at: number;
};

export type QuotedPost = {
  id: string;
  body: string;
  created_at: number;
  author: Pick<User, "id" | "handle" | "name" | "verified">;
};

export type NotificationType =
  | "like"
  | "repost"
  | "reply"
  | "quote"
  | "follow"
  | "mention";

export type Actor = Pick<User, "id" | "handle" | "name" | "verified">;

/**
 * One row in the notifications list. Likes, reposts and follows arrive in
 * bursts, so they're collapsed into a single entry with every actor attached.
 */
export type Notification = {
  id: string;
  type: NotificationType;
  created_at: number;
  unread: boolean;
  actors: Actor[];
  /** Total actors, including any beyond the ones listed. */
  count: number;
  post: { id: string; body: string; author_handle: string } | null;
};

export type Trend = {
  tag: string;
  posts: number;
  authors: number;
  /**
   * Posts per day over the last week, oldest first — enough to draw the
   * sparkline that tells you whether a topic is rising or already over.
   */
  spark?: number[];
  /** Whether the viewer follows this topic. */
  followed?: boolean;
};
