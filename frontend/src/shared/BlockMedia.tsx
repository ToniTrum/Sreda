import type { MediaItem } from "./library";

export function BlockMedia({ items }: { items?: MediaItem[] }) {
  const base = new URL(import.meta.env.VITE_API_BASE || "/api/v1", window.location.href);
  return <>{items?.map((item, index) => {
    const src = new URL(item.url, base).href;
    const style = { maxWidth: "100%", maxHeight: "70vh" };
    return <figure key={index}>
      {item.type === "video"
        ? <video src={src} controls playsInline preload="metadata" aria-label={item.title} style={style} />
        : <img src={src} alt={item.title} loading="lazy" style={style} />}
      {item.caption && <figcaption>{item.caption}</figcaption>}
    </figure>;
  })}</>;
}
