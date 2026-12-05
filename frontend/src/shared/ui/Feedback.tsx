import type { ReactNode } from "react";

export function Feedback({ tone, children }: { tone: "loading" | "error" | "success"; children: ReactNode }) {
  return <p className="feedback" data-tone={tone} role={tone === "error" ? "alert" : "status"}>{children}</p>;
}
