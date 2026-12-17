"use client";

import * as React from "react";
import Link from "next/link";
import {
  Eye,
  EyeOff,
  MessageSquare,
  Send,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { CommentView } from "@/modules/community/queries";
import {
  createCommentAction,
  deleteCommentAction,
  toggleHideCommentAction,
} from "@/modules/community/actions";
import { formatDatePtBr } from "@/lib/utils/format";
import { Button } from "@/components/ui/button";
import { Badge, Textarea } from "@/components/ui/input";

interface CommentsSectionProps {
  postId: string;
  initialComments: CommentView[];
  allowComments: boolean;
  allowPublicRegistration: boolean;
  currentUser: {
    profileId: string;
    role: "admin" | "member";
  } | null;
}

export function CommentsSection({
  postId,
  initialComments,
  allowComments,
  allowPublicRegistration,
  currentUser,
}: CommentsSectionProps) {
  const [comments, setComments] = React.useState<CommentView[]>(initialComments);
  const [content, setContent] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    setSubmitting(true);
    try {
      const res = await createCommentAction({
        postId,
        content: content.trim(),
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setComments((prev) => [...prev, res.comment]);
      setContent("");
      toast.success("Comentário publicado!");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(commentId: string) {
    setBusyId(commentId);
    try {
      const res = await deleteCommentAction(commentId);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      toast.success("Comentário removido.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleHide(comment: CommentView) {
    setBusyId(comment.id);
    try {
      const nextHidden = !comment.isHidden;
      const res = await toggleHideCommentAction(comment.id, nextHidden);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setComments((prev) =>
        prev.map((c) =>
          c.id === comment.id ? { ...c, isHidden: nextHidden } : c,
        ),
      );
      toast.success(
        nextHidden ? "Comentário ocultado para visitantes." : "Comentário restaurado.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="space-y-4 border-t border-[var(--border-default)] pt-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <MessageSquare className="h-5 w-5 text-[var(--accent-primary)]" />
          Comentários ({comments.length})
        </h2>
      </div>

      {/* Formulário ou convite para login */}
      {!allowComments ? (
        <p className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-4 py-3 text-xs text-[var(--text-secondary)]">
          Os comentários estão desativados pelo administrador no momento.
        </p>
      ) : currentUser ? (
        <form
          onSubmit={handleSubmit}
          className="space-y-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-4"
        >
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Deixe sua opinião, sugestão de ajuste ou dúvida sobre este conteúdo..."
            className="min-h-20"
            maxLength={2000}
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
              {content.length}/2000
            </span>
            <Button
              type="submit"
              size="sm"
              disabled={submitting || !content.trim()}
            >
              <Send className="h-3.5 w-3.5" />
              {submitting ? "Publicando..." : "Publicar Comentário"}
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-4 py-3 text-xs text-[var(--text-secondary)]">
          <span>Entre na sua conta para participar da discussão e curtir conteúdos.</span>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="inline-flex h-8 items-center rounded-lg bg-[var(--accent-primary)] px-3 font-semibold text-[var(--accent-foreground)]"
            >
              Entrar
            </Link>
            {allowPublicRegistration ? (
              <Link
                href="/cadastro"
                className="inline-flex h-8 items-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 font-medium text-[var(--text-primary)]"
              >
                Criar conta
              </Link>
            ) : null}
          </div>
        </div>
      )}

      {/* Lista de comentários */}
      {comments.length === 0 ? (
        <p className="text-xs text-[var(--text-secondary)]">
          Nenhum comentário ainda. Seja o primeiro a comentar!
        </p>
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => {
            const canDelete =
              currentUser &&
              (currentUser.role === "admin" ||
                currentUser.profileId === comment.authorProfileId);
            const isAdmin = currentUser?.role === "admin";

            return (
              <div
                key={comment.id}
                className={`rounded-xl border p-4 ${
                  comment.isHidden
                    ? "border-[#F59E0B]/40 bg-[#F59E0B]/5 opacity-80"
                    : "border-[var(--border-default)] bg-[var(--bg-card)]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {comment.authorName}
                    </span>
                    {comment.authorUsername ? (
                      <span className="text-[var(--text-secondary)]">
                        @{comment.authorUsername}
                      </span>
                    ) : null}
                    {comment.authorRole === "admin" ? (
                      <Badge className="inline-flex items-center gap-1 border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]">
                        <ShieldCheck className="h-3 w-3" /> Admin
                      </Badge>
                    ) : null}
                    {comment.isHidden ? (
                      <Badge className="border-[#F59E0B]/40 text-[#F59E0B]">
                        Oculto (Moderação)
                      </Badge>
                    ) : null}
                    <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                      · {formatDatePtBr(comment.createdAt)}
                    </span>
                  </div>

                  {canDelete || isAdmin ? (
                    <div className="flex items-center gap-1">
                      {isAdmin ? (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          disabled={busyId === comment.id}
                          title={
                            comment.isHidden
                              ? "Mostrar novamente"
                              : "Ocultar comentário"
                          }
                          onClick={() => void handleToggleHide(comment)}
                        >
                          {comment.isHidden ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                        </Button>
                      ) : null}
                      {canDelete ? (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          disabled={busyId === comment.id}
                          className="text-[#EF4444]"
                          title="Excluir comentário"
                          onClick={() => void handleDelete(comment.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                <p className="mt-2 whitespace-pre-line text-sm text-[var(--text-primary)]">
                  {comment.content}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
