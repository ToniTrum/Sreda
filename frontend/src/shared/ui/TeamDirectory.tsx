import { useState, type ReactNode } from "react";
import type { Colleague } from "../types";
import { Card } from "./index";

export function TeamDirectory({ colleagues, actions }: {
  colleagues: Colleague[];
  actions?: (person: Colleague) => ReactNode;
}) {
  const [search, setSearch] = useState("");
  return (
    <>
      <label className="search-label">
        Поиск по коллективу
        <input
          className="input"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Имя, отдел или тема консультации"
        />
      </label>
      <div className="team-grid">
        {colleagues
          .filter((c) =>
            [
              c.full_name,
              c.position,
            c.department,
              ...c.contact_topics,
              ...c.can_help,
              ...c.can_consult,
            ]
              .join(" ")
              .toLowerCase()
              .includes(search.toLowerCase()),
          )
          .map((c) => (
            <Card key={c.id} className="person-card">
              <div className="inline">
                <span className="person-avatar">
                  {c.full_name
                    .split(" ")
                    .map((x) => x[0])
                    .slice(0, 2)
                    .join("")}
                </span>
                <div>
                  <h2>{c.full_name}</h2>
                  <p className="small">
                    {[c.position, c.department].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </div>
              <p className="bodytext">{c.responsibilities}</p>
              <p>
                <b>Поможет:</b>{" "}
                {c.can_help.join(", ") ||
                  c.contact_topics.join(", ") ||
                  "Уточни у куратора"}
              </p>
              <p>
                <b>Проконсультирует:</b>{" "}
                {c.can_consult.join(", ") || "Темы пока не указаны"}
              </p>
              <p className="small">
                В компании с{" "}
                {c.joined_at
                  ? new Date(c.joined_at + "T00:00:00").toLocaleDateString(
                      "ru-RU",
                      { month: "long", year: "numeric" },
                    )
                  : "дата не указана"}
              </p>
              {actions?.(c)}
            </Card>
          ))}
      </div>
    </>
  );
}
