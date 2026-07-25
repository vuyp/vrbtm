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
  created_at: number;
};

/** A user as rendered in a list, with the viewer's relationship attached. */
export type UserCard = User & {
  is_following: number;
  follows_you: number;
  is_self: number;
};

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
  created_at: number;
};

/** A post joined with its author and the viewer's interaction state. */
export type FeedPost = Post & {
  author: User;
  liked: boolean;
  reposted: boolean;
  bookmarked: boolean;
  following_author: boolean;
  quoted?: QuotedPost | null;
  reply_to_handle?: string | null;
  /** Set when the post surfaces in a feed because someone reposted it. */
  reposted_by?: { handle: string; name: string } | null;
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
};
