"use client";

import * as React from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { togglePostLikeAction } from "@/modules/community/actions";

interface LikeButtonProps {
  postId: string;
  initialCount: number;
  initialLiked: boolean;
  isAuthenticated: boolean;
}

export function LikeButton({
  postId,
  initialCount,
  initialLiked,
  isAuthenticated,
}: LikeButtonProps) {
  const [liked, setLiked] = React.useState(initialLiked);
  const [count, setCount] = React.useState(initialCount);
  const [pending, startTransition] = React.useTransition();

  function handleClick() {
    if (!isAuthenticated) {
      toast.info("Faça login para curtir conteúdos.");
      return;
    }

    const nextLiked = !liked;
    setLiked(nextLiked);
    setCount((c) => Math.max(0, c + (nextLiked ? 1 : -1)));

    startTransition(async () => {
      const res = await togglePostLikeAction(postId);
      if (!res.ok) {
        setLiked(!nextLiked);
        setCount((c) => Math.max(0, c + (nextLiked ? -1 : 1)));
        toast.error(res.error);
      }
    });
  }

  return (
    <button
      type="button"
      disabled={pending}
      onClick={handleClick}
      aria-label={liked ? "Descurtir" : "Curtir"}
      className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer ${
        liked
          ? "border-[#EF4444]/50 bg-[#EF4444]/15 text-[#EF4444]"
          : "border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[#EF4444]/40 hover:text-[var(--text-primary)]"
      }`}
    >
      <Heart className={`h-3.5 w-3.5 ${liked ? "fill-current" : ""}`} />
      <span className="tabular-nums">{count}</span>
    </button>
  );
}
