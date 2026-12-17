import { and, asc, count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { postComments, postLikes, profiles, users } from "@/db/schema";

export interface CommentView {
  id: string;
  postId: string;
  content: string;
  isHidden: boolean;
  createdAt: string;
  authorProfileId: string;
  authorName: string;
  authorUsername: string | null;
  authorRole: "admin" | "member";
}

export interface PostEngagementData {
  likeCount: number;
  likedByMe: boolean;
  comments: CommentView[];
}

export async function getPostEngagement(options: {
  postId: string;
  currentProfileId?: string | null;
  isAdmin?: boolean;
}): Promise<PostEngagementData> {
  const [likeCountRow, myLikeRows, rawComments] = await Promise.all([
    db
      .select({ value: count() })
      .from(postLikes)
      .where(eq(postLikes.postId, options.postId)),
    options.currentProfileId
      ? db
          .select({ id: postLikes.id })
          .from(postLikes)
          .where(
            and(
              eq(postLikes.postId, options.postId),
              eq(postLikes.profileId, options.currentProfileId),
            ),
          )
          .limit(1)
      : Promise.resolve([]),
    db
      .select({
        id: postComments.id,
        postId: postComments.postId,
        content: postComments.content,
        isHidden: postComments.isHidden,
        createdAt: postComments.createdAt,
        authorProfileId: profiles.id,
        authorName: profiles.displayName,
        authorUsername: profiles.username,
        authorRole: profiles.role,
      })
      .from(postComments)
      .innerJoin(profiles, eq(postComments.profileId, profiles.id))
      .where(
        options.isAdmin
          ? eq(postComments.postId, options.postId)
          : and(
              eq(postComments.postId, options.postId),
              eq(postComments.isHidden, false),
            ),
      )
      .orderBy(asc(postComments.createdAt))
      .limit(200),
  ]);

  return {
    likeCount: Number(likeCountRow[0]?.value ?? 0),
    likedByMe: myLikeRows.length > 0,
    comments: rawComments.map((c) => ({
      ...c,
      createdAt: c.createdAt.toISOString(),
    })),
  };
}

export interface AdminUserRow {
  profileId: string;
  userId: string;
  displayName: string;
  username: string | null;
  bio: string | null;
  email: string;
  role: "admin" | "member";
  createdAt: Date;
}

export async function listAdminUsers(): Promise<AdminUserRow[]> {
  const rows = await db
    .select({
      profileId: profiles.id,
      userId: profiles.userId,
      displayName: profiles.displayName,
      username: profiles.username,
      bio: profiles.bio,
      email: users.email,
      role: profiles.role,
      createdAt: profiles.createdAt,
    })
    .from(profiles)
    .innerJoin(users, eq(profiles.userId, users.id))
    .orderBy(desc(profiles.createdAt))
    .limit(200);

  return rows;
}
