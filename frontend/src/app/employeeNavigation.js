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
            : "today"),
        id,
    };
}
export function navigate(page, id) {
    location.hash = page + (id ? "/" + id : "");
}
