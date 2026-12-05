export type Page =
  | "today"
  | "path"
  | "lesson"
  | "practice"
  | "company"
  | "progress";
export function readRoute() {
  const [page = "today", id] = location.hash.slice(1).split("/");
  return {
    page: ([
      "today",
      "path",
      "lesson",
      "practice",
      "company",
      "progress",
    ].includes(page)
      ? page
      : "today") as Page,
    id,
  };
}
export function navigate(page: Page, id?: string) {
  location.hash = page + (id ? "/" + id : "");
}
