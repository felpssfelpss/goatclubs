"use client";

import * as React from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import type { CollectEntityType } from "@/db/schema";
import { toggleFavoriteAction } from "@/modules/collections/actions";

interface FavoriteButtonProps {
  entityType: CollectEntityType;
  entityId: string;
  initialFavorited: boolean;
  isAuthenticated: boolean;
}

export function FavoriteButton({
  entityType,
  entityId,
  initialFavorited,
  isAuthenticated,
}: FavoriteButtonProps) {
  const [favorited, setFavorited] = React.useState(initialFavorited);
  const [pending, startTransition] = React.useTransition();

  function handleClick() {
    if (!isAuthenticated) {
      toast.info("Faça login para salvar favoritos.");
      return;
    }

    startTransition(async () => {
      const res = await toggleFavoriteAction({ entityType, entityId });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setFavorited(res.favorited);
      toast.success(
        res.favorited ? "Adicionado aos favoritos!" : "Removido dos favoritos.",
      );
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer ${
        favorited
          ? "border-[#F59E0B]/60 bg-[#F59E0B]/15 text-[#F59E0B]"
          : "border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/50 hover:text-[var(--text-primary)]"
      }`}
    >
      <Star className={`h-3.5 w-3.5 ${favorited ? "fill-current" : ""}`} />
      <span>{favorited ? "Favoritado" : "Favoritar"}</span>
    </button>
  );
}
