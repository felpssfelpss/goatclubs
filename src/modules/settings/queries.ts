import { asc, eq, and } from "drizzle-orm";
import { db } from "@/db";
import {
  categories,
  navigationItems,
  siteSettings,
  tags,
  type NavigationItem,
  type SiteSettings,
  type ThemeColorsConfig,
} from "@/db/schema";

export const DEFAULT_THEME_COLORS: ThemeColorsConfig = {
  dark: {
    bgPrimary: "#0D0F12",
    bgSecondary: "#15181D",
    bgCard: "#1C2026",
    border: "#2A3038",
    accent: "#C4F82A",
    textPrimary: "#F5F5F5",
    textSecondary: "#9CA3AF",
  },
  light: {
    bgPrimary: "#F7F8FA",
    bgSecondary: "#FFFFFF",
    bgCard: "#FFFFFF",
    border: "#E2E6EC",
    accent: "#65A30D",
    textPrimary: "#111418",
    textSecondary: "#525B68",
  },
};

export const FALLBACK_SITE_SETTINGS: SiteSettings = {
  id: 1,
  siteName: "CLUBS LAB",
  siteTagline: "EA SPORTS FC 27",
  homeTitle: "Central de Conhecimento do Modo Clubs",
  homeDescription:
    "Builds, prints, maestrias, formações, táticas e guias organizados em um só lugar.",
  logoMediaId: null,
  faviconMediaId: null,
  heroMediaId: null,
  themeColorsJson: DEFAULT_THEME_COLORS,
  externalLinksJson: [],
  footerText: "CLUBS LAB — Central independente para o modo Clubs.",
  maxUploadSizeMb: 15,
  masteriesPageHeaderJson: {
    title: "Maestrias",
    subtitle: "Catálogo gerenciável e calculadora interativa de pontos.",
    heroMediaId: null,
    contentJson: { type: "doc", content: [] },
  },
  playstylesPageHeaderJson: {
    title: "Instalações",
    subtitle: "Catálogo gerenciável de instalações do clube e melhorias.",
    heroMediaId: null,
    contentJson: { type: "doc", content: [] },
  },
  sectionVisibilityJson: {
    showPinned: true,
    showFeatured: true,
    showRecentBuilds: true,
    showPublicGallery: true,
  },
  updatedAt: new Date(),
};

export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const [row] = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.id, 1))
      .limit(1);

    return row ?? FALLBACK_SITE_SETTINGS;
  } catch {
    return FALLBACK_SITE_SETTINGS;
  }
}

export async function getActiveNavigationItems(options: {
  isAdmin: boolean;
}): Promise<NavigationItem[]> {
  try {
    const rows = await db
      .select()
      .from(navigationItems)
      .where(
        and(
          eq(navigationItems.isVisible, true),
          eq(navigationItems.phaseEnabled, true),
        ),
      )
      .orderBy(asc(navigationItems.sortOrder));

    return rows.filter((item) => !item.requiresAdmin || options.isAdmin);
  } catch {
    return [];
  }
}

export async function getPublicTaxonomySummary() {
  try {
    const [visibleCategories, allTags] = await Promise.all([
      db
        .select()
        .from(categories)
        .where(eq(categories.isVisible, true))
        .orderBy(asc(categories.sortOrder)),
      db.select().from(tags).orderBy(asc(tags.name)),
    ]);

    return {
      categories: visibleCategories,
      tags: allTags,
    };
  } catch {
    return {
      categories: [],
      tags: [],
    };
  }
}
