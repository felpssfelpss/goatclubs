import { getCurrentSession } from "@/lib/auth/guards";
import { listPlaystyles } from "@/modules/playstyles/queries";
import { getSiteSettings } from "@/modules/settings/queries";
import { ContentRenderer } from "@/components/editor/content-renderer";
import { PlaystylesPublicClient } from "@/components/playstyles/playstyles-public-client";

export const dynamic = "force-dynamic";

export default async function PlaystylesPage() {
  const session = await getCurrentSession();
  const isAdmin = session?.profile.role === "admin";

  const [settings, items] = await Promise.all([
    getSiteSettings(),
    listPlaystyles({ includeInactive: false }),
  ]);

  const header = settings.playstylesPageHeaderJson;
  const hasRichHeader =
    Array.isArray(header?.contentJson?.content) &&
    header.contentJson.content.length > 0;

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-6">
        {header?.heroMediaId ? (
          <div className="overflow-hidden rounded-xl border border-[var(--border-default)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/media/${header.heroMediaId}/file`}
              alt={header.title || "Instalações"}
              className="max-h-64 w-full object-cover"
            />
          </div>
        ) : null}

        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {header?.title || "Instalações"}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {header?.subtitle ||
              "Catálogo gerenciável de instalações do clube, melhorias e benefícios."}
          </p>
        </div>

        {hasRichHeader ? (
          <div className="border-t border-[var(--border-default)] pt-4">
            <ContentRenderer content={header.contentJson} />
          </div>
        ) : null}
      </section>

      <PlaystylesPublicClient playstyles={items} isAdmin={isAdmin} />
    </div>
  );
}
