import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  uuid,
  jsonb,
} from "drizzle-orm/pg-core";
import { categories, media } from "./content";

export interface ThemePalette {
  bgPrimary: string;
  bgSecondary: string;
  bgCard: string;
  border: string;
  accent: string;
  textPrimary: string;
  textSecondary: string;
}

export interface ThemeColorsConfig {
  dark: ThemePalette;
  light: ThemePalette;
}

export interface ExternalLinkItem {
  label: string;
  url: string;
}

export interface PageHeaderConfig {
  title: string;
  subtitle: string;
  heroMediaId: string | null;
  contentJson: Record<string, unknown>;
}

export interface SectionVisibilityConfig {
  showPinned: boolean;
  showFeatured: boolean;
  showRecentBuilds: boolean;
  showPublicGallery: boolean;
  allowPublicRegistration?: boolean;
  allowComments?: boolean;
}

export const siteSettings = pgTable("site_settings", {
  id: integer("id").primaryKey().default(1),
  siteName: text("site_name").notNull().default("CLUBS LAB"),
  siteTagline: text("site_tagline").notNull().default("EA SPORTS FC 27"),
  homeTitle: text("home_title").notNull().default("Central de Conhecimento do Modo Clubs"),
  homeDescription: text("home_description")
    .notNull()
    .default(
      "Builds, prints, maestrias, formações, táticas e guias organizados em um só lugar.",
    ),
  logoMediaId: uuid("logo_media_id").references(() => media.id, { onDelete: "set null" }),
  faviconMediaId: uuid("favicon_media_id").references(() => media.id, { onDelete: "set null" }),
  heroMediaId: uuid("hero_media_id").references(() => media.id, { onDelete: "set null" }),
  themeColorsJson: jsonb("theme_colors_json").$type<ThemeColorsConfig>().notNull(),
  externalLinksJson: jsonb("external_links_json")
    .$type<ExternalLinkItem[]>()
    .notNull()
    .default([]),
  footerText: text("footer_text")
    .notNull()
    .default("CLUBS LAB — Central independente para o modo Clubs."),
  maxUploadSizeMb: integer("max_upload_size_mb").notNull().default(15),
  masteriesPageHeaderJson: jsonb("masteries_page_header_json")
    .$type<PageHeaderConfig>()
    .notNull(),
  playstylesPageHeaderJson: jsonb("playstyles_page_header_json")
    .$type<PageHeaderConfig>()
    .notNull(),
  sectionVisibilityJson: jsonb("section_visibility_json")
    .$type<SectionVisibilityConfig>()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const navigationItems = pgTable("navigation_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  groupKey: text("group_key").$type<"main" | "personal">().notNull(),
  label: text("label").notNull(),
  href: text("href").notNull(),
  icon: text("icon"),
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "set null" }),
  sortOrder: integer("sort_order").notNull().default(0),
  isVisible: boolean("is_visible").notNull().default(true),
  requiresAdmin: boolean("requires_admin").notNull().default(false),
  phaseEnabled: boolean("phase_enabled").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type SiteSettings = typeof siteSettings.$inferSelect;
export type NavigationItem = typeof navigationItems.$inferSelect;
