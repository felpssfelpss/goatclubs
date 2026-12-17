import { cn } from "@/lib/utils/cn";

interface SiteBrandLogoProps {
  siteName: string;
  logoMediaId?: string | null;
  size?: "sm" | "lg";
  className?: string;
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "CL";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function SiteBrandLogo({
  siteName,
  logoMediaId,
  size = "sm",
  className,
}: SiteBrandLogoProps) {
  const sizeClass =
    size === "lg" ? "h-12 w-12 rounded-xl text-sm" : "h-8 w-8 rounded-lg text-xs";

  if (logoMediaId) {
    return (
      <div
        className={cn(
          "flex shrink-0 items-center justify-center overflow-hidden border border-[var(--border-default)] bg-[var(--bg-card)] p-0.5",
          sizeClass,
          className,
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/api/media/${logoMediaId}/file`}
          alt={`Logo ${siteName}`}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center bg-[var(--accent-primary)] font-extrabold text-[var(--accent-foreground)]",
        sizeClass,
        className,
      )}
    >
      {getInitials(siteName)}
    </div>
  );
}
