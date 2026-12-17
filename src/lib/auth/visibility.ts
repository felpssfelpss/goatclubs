export function canViewContent(input: {
  status: "draft" | "published" | "archived";
  visibility: "public" | "private" | "unlisted";
  isAdmin: boolean;
  isDirectLink?: boolean;
}): boolean {
  if (input.isAdmin) return true;
  if (input.status !== "published") return false;
  if (input.visibility === "public") return true;
  if (input.visibility === "unlisted" && input.isDirectLink) return true;
  return false;
}
