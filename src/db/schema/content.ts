import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  uuid,
  jsonb,
  bigint,
  date,
  numeric,
  primaryKey,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { profiles } from "./auth";

export const mediaFolders = pgTable("media_folders", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  parentId: uuid("parent_id"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const media = pgTable("media", {
  id: uuid("id").defaultRandom().primaryKey(),
  folderId: uuid("folder_id").references(() => mediaFolders.id, { onDelete: "set null" }),
  storageProvider: text("storage_provider")
    .$type<"vercel-blob" | "r2">()
    .notNull()
    .default("vercel-blob"),
  storageKey: text("storage_key").notNull().unique(),
  thumbnailKey: text("thumbnail_key"),
  publicUrl: text("public_url").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  originalFilename: text("original_filename").notNull(),
  displayName: text("display_name").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
  width: integer("width"),
  height: integer("height"),
  title: text("title"),
  caption: text("caption"),
  description: text("description"),
  altText: text("alt_text"),
  creditSource: text("credit_source"),
  tags: text("tags").array().notNull().default([]),
  visibility: text("visibility").$type<"public" | "private">().notNull().default("public"),
  uploadedBy: uuid("uploaded_by").references(() => profiles.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const categories = pgTable("categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  color: text("color").default("#C4F82A"),
  icon: text("icon"),
  sortOrder: integer("sort_order").notNull().default(0),
  isVisible: boolean("is_visible").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tags = pgTable("tags", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  color: text("color").default("#2A3038"),
  icon: text("icon"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const gameVersions = pgTable("game_versions", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  releaseDate: date("release_date"),
  notes: text("notes"),
  isCurrent: boolean("is_current").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const posts = pgTable("posts", {
  id: uuid("id").defaultRandom().primaryKey(),
  postType: text("post_type")
    .$type<"article" | "build" | "tactic" | "guide" | "update" | "setting_page">()
    .notNull()
    .default("article"),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  summary: text("summary"),
  contentJson: jsonb("content_json").$type<Record<string, unknown>>().notNull(),
  contentText: text("content_text").notNull().default(""),
  coverMediaId: uuid("cover_media_id").references(() => media.id, { onDelete: "set null" }),
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "set null" }),
  authorId: uuid("author_id").references(() => profiles.id, { onDelete: "set null" }),
  gameVersionId: uuid("game_version_id").references(() => gameVersions.id, {
    onDelete: "set null",
  }),
  status: text("status").$type<"draft" | "published" | "archived">().notNull().default("draft"),
  visibility: text("visibility")
    .$type<"public" | "private" | "unlisted">()
    .notNull()
    .default("public"),
  isPinned: boolean("is_pinned").notNull().default(false),
  isFeatured: boolean("is_featured").notNull().default(false),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const postTags = pgTable(
  "post_tags",
  {
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.postId, table.tagId] })],
);

export const postMedia = pgTable("post_media", {
  id: uuid("id").defaultRandom().primaryKey(),
  postId: uuid("post_id")
    .notNull()
    .references(() => posts.id, { onDelete: "cascade" }),
  mediaId: uuid("media_id")
    .notNull()
    .references(() => media.id, { onDelete: "restrict" }),
  usageType: text("usage_type")
    .$type<"cover" | "content" | "gallery" | "screenshot">()
    .notNull()
    .default("content"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const postVersions = pgTable("post_versions", {
  id: uuid("id").defaultRandom().primaryKey(),
  postId: uuid("post_id")
    .notNull()
    .references(() => posts.id, { onDelete: "cascade" }),
  versionLabel: text("version_label").notNull(),
  title: text("title").notNull(),
  summary: text("summary"),
  contentJson: jsonb("content_json").$type<Record<string, unknown>>().notNull(),
  buildSnapshotJson: jsonb("build_snapshot_json").$type<Record<string, unknown> | null>(),
  gameVersionId: uuid("game_version_id").references(() => gameVersions.id, {
    onDelete: "set null",
  }),
  changeNotes: text("change_notes"),
  createdBy: uuid("created_by").references(() => profiles.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const buildStatuses = pgTable("build_statuses", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  color: text("color").notNull().default("#C4F82A"),
  sortOrder: integer("sort_order").notNull().default(0),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const builds = pgTable("builds", {
  id: uuid("id").defaultRandom().primaryKey(),
  postId: uuid("post_id")
    .notNull()
    .unique()
    .references(() => posts.id, { onDelete: "cascade" }),
  buildStatusId: uuid("build_status_id").references(() => buildStatuses.id, {
    onDelete: "set null",
  }),
  primaryPosition: text("primary_position"),
  secondaryPositions: text("secondary_positions").array().notNull().default([]),
  archetype: text("archetype"),
  height: text("height"),
  weight: text("weight"),
  preferredFoot: text("preferred_foot"),
  level: text("level"),
  playstyleSummary: text("playstyle_summary"),
  mode: text("mode"),
  pointsInvested: integer("points_invested"),
  pointsRemaining: integer("points_remaining"),
  requirements: text("requirements"),
  strengths: text("strengths").array().notNull().default([]),
  weaknesses: text("weaknesses").array().notNull().default([]),
  positioningInstructions: text("positioning_instructions"),
  gameplayRecommendations: text("gameplay_recommendations"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const buildAttributes = pgTable("build_attributes", {
  id: uuid("id").defaultRandom().primaryKey(),
  buildId: uuid("build_id")
    .notNull()
    .references(() => builds.id, { onDelete: "cascade" }),
  categoryName: text("category_name").notNull(),
  attributeName: text("attribute_name"),
  value: integer("value"),
  maxValue: integer("max_value").notNull().default(99),
  isCategorySummary: boolean("is_category_summary").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const masteries = pgTable("masteries", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  iconMediaId: uuid("icon_media_id").references(() => media.id, { onDelete: "set null" }),
  extraMediaId: uuid("extra_media_id").references(() => media.id, { onDelete: "set null" }),
  description: text("description"),
  pointsCost: integer("points_cost").notNull().default(0),
  requirements: text("requirements"),
  benefits: text("benefits"),
  relatedArchetypes: text("related_archetypes").array().notNull().default([]),
  relatedPositions: text("related_positions").array().notNull().default([]),
  category: text("category"),
  stageLevel: text("stage_level"),
  notes: text("notes"),
  galleryMediaIds: uuid("gallery_media_ids").array().notNull().default([]),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const masteryDependencies = pgTable(
  "mastery_dependencies",
  {
    masteryId: uuid("mastery_id")
      .notNull()
      .references(() => masteries.id, { onDelete: "cascade" }),
    requiresMasteryId: uuid("requires_mastery_id")
      .notNull()
      .references(() => masteries.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.masteryId, table.requiresMasteryId] })],
);

export const buildMasteries = pgTable(
  "build_masteries",
  {
    buildId: uuid("build_id")
      .notNull()
      .references(() => builds.id, { onDelete: "cascade" }),
    masteryId: uuid("mastery_id")
      .notNull()
      .references(() => masteries.id, { onDelete: "cascade" }),
    notes: text("notes"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.buildId, table.masteryId] })],
);

export const buildPlaystyles = pgTable(
  "build_playstyles",
  {
    buildId: uuid("build_id")
      .notNull()
      .references(() => builds.id, { onDelete: "cascade" }),
    playstyleId: uuid("playstyle_id")
      .notNull()
      .references(() => playstyles.id, { onDelete: "cascade" }),
    tier: text("tier").$type<"normal" | "plus">().notNull().default("normal"),
    notes: text("notes"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.buildId, table.playstyleId] })],
);

export const masteryCombinations = pgTable("mastery_combinations", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  availablePoints: integer("available_points").notNull().default(0),
  totalPointsUsed: integer("total_points_used").notNull().default(0),
  selectedMasteryIds: uuid("selected_mastery_ids").array().notNull().default([]),
  buildId: uuid("build_id").references(() => builds.id, { onDelete: "set null" }),
  createdBy: uuid("created_by").references(() => profiles.id, { onDelete: "set null" }),
  visibility: text("visibility").$type<"public" | "private">().notNull().default("private"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CollectEntityType =
  | "post"
  | "build"
  | "mastery"
  | "playstyle"
  | "tactic";

export const favorites = pgTable("favorites", {
  id: uuid("id").defaultRandom().primaryKey(),
  profileId: uuid("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  entityType: text("entity_type").$type<CollectEntityType>().notNull(),
  entityId: uuid("entity_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const collections = pgTable("collections", {
  id: uuid("id").defaultRandom().primaryKey(),
  profileId: uuid("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  description: text("description"),
  visibility: text("visibility").$type<"public" | "private">().notNull().default("private"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const collectionItems = pgTable("collection_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  collectionId: uuid("collection_id")
    .notNull()
    .references(() => collections.id, { onDelete: "cascade" }),
  entityType: text("entity_type").$type<CollectEntityType>().notNull(),
  entityId: uuid("entity_id").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
});

export interface BoardArrow {
  id: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  color: string;
}

export interface BoardConfigJson {
  arrows: BoardArrow[];
}

export const formations = pgTable("formations", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  code: text("code").notNull(),
  description: text("description"),
  isPreset: boolean("is_preset").notNull().default(false),
  boardConfigJson: jsonb("board_config_json")
    .$type<BoardConfigJson>()
    .notNull()
    .default({ arrows: [] }),
  createdBy: uuid("created_by").references(() => profiles.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const formationPlayers = pgTable("formation_players", {
  id: uuid("id").defaultRandom().primaryKey(),
  formationId: uuid("formation_id")
    .notNull()
    .references(() => formations.id, { onDelete: "cascade" }),
  shirtNumber: integer("shirt_number"),
  labelName: text("label_name"),
  positionCode: text("position_code").notNull(),
  xPercent: numeric("x_percent", { precision: 5, scale: 2 }).notNull(),
  yPercent: numeric("y_percent", { precision: 5, scale: 2 }).notNull(),
  markerColor: text("marker_color").notNull().default("#C4F82A"),
  instructions: text("instructions"),
  recommendedBuildId: uuid("recommended_build_id").references(() => builds.id, {
    onDelete: "set null",
  }),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const tactics = pgTable("tactics", {
  id: uuid("id").defaultRandom().primaryKey(),
  postId: uuid("post_id")
    .notNull()
    .unique()
    .references(() => posts.id, { onDelete: "cascade" }),
  formationId: uuid("formation_id").references(() => formations.id, {
    onDelete: "set null",
  }),
  isStartingLineup: boolean("is_starting_lineup").notNull().default(false),
  playStyle: text("play_style"),
  offensiveStrategy: text("offensive_strategy"),
  defensiveStrategy: text("defensive_strategy"),
  individualInstructionsJson: jsonb("individual_instructions_json")
    .$type<Array<{ position: string; instruction: string }>>()
    .notNull()
    .default([]),
  strengths: text("strengths").array().notNull().default([]),
  weaknesses: text("weaknesses").array().notNull().default([]),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const playstyles = pgTable("playstyles", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  iconMediaId: uuid("icon_media_id").references(() => media.id, { onDelete: "set null" }),
  imageMediaId: uuid("image_media_id").references(() => media.id, { onDelete: "set null" }),
  description: text("description"),
  category: text("category"),
  variant: text("variant").$type<"normal" | "plus">().notNull().default("normal"),
  pairedPlaystyleId: uuid("paired_playstyle_id"),
  benefits: text("benefits"),
  requirements: text("requirements"),
  recommendedPositions: text("recommended_positions").array().notNull().default([]),
  relatedArchetypes: text("related_archetypes").array().notNull().default([]),
  notes: text("notes"),
  galleryMediaIds: uuid("gallery_media_ids").array().notNull().default([]),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export interface ClubStrategiesJson {
  linkedTacticIds?: string[];
  offensivePlan?: string;
  defensivePlan?: string;
  setPieces?: string;
  matchdayRules?: string;
}

export const clubs = pgTable("clubs", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  crestMediaId: uuid("crest_media_id").references(() => media.id, {
    onDelete: "set null",
  }),
  description: text("description"),
  strategiesJson: jsonb("strategies_json")
    .$type<ClubStrategiesJson>()
    .notNull()
    .default({}),
  notes: text("notes"),
  visibility: text("visibility")
    .$type<"public" | "private">()
    .notNull()
    .default("private"),
  ownerId: uuid("owner_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const clubPlayers = pgTable("club_players", {
  id: uuid("id").defaultRandom().primaryKey(),
  clubId: uuid("club_id")
    .notNull()
    .references(() => clubs.id, { onDelete: "cascade" }),
  profileId: uuid("profile_id").references(() => profiles.id, {
    onDelete: "set null",
  }),
  playerName: text("player_name").notNull(),
  primaryPosition: text("primary_position"),
  secondaryPositions: text("secondary_positions").array().notNull().default([]),
  roleNotes: text("role_notes"),
  assignedBuildId: uuid("assigned_build_id").references(() => builds.id, {
    onDelete: "set null",
  }),
  tacticalInstructions: text("tactical_instructions"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const postLikes = pgTable(
  "post_likes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [uniqueIndex("uq_post_likes_pair").on(table.postId, table.profileId)],
);

export const postComments = pgTable("post_comments", {
  id: uuid("id").defaultRandom().primaryKey(),
  postId: uuid("post_id")
    .notNull()
    .references(() => posts.id, { onDelete: "cascade" }),
  profileId: uuid("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  isHidden: boolean("is_hidden").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
