import { useEffect, useRef, useState } from "react";
import { useApp } from "../../../app/providers";
import { navigate } from "../../../app/employeeNavigation";
import {
  getColleagues,
  getDepartments,
  getDiagram,
  getMaterials,
  track,
} from "../../../shared/api/employeeWorkspace";
import type { Colleague, Department, Diagram } from "../../../shared/types";
import { Card, Heading, Empty } from "../../../shared/ui";
export default function Company({ tab: requestedTab }: { tab?: string }) {
  const tab = requestedTab === "team" || requestedTab === "docs" ? requestedTab : "";
  const { user } = useApp();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [diagram, setDiagram] = useState<Diagram | null>(null);
  const [colleagues, setColleagues] = useState<Colleague[]>([]);
  const [materials, setMaterials] = useState<
    { id: string; title: string; sections: { title: string; text: string }[] }[]
  >([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [zoom, setZoom] = useState(0.75);
  const [pan, setPan] = useState({ x: 20, y: 25 });
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(
    null,
  );
  useEffect(() => {
    Promise.all([
      getDepartments(),
      getDiagram(),
      getColleagues(),
      getMaterials(),
    ])
      .then(([d, g, c, m]) => {
        setDepartments(d);
        setDiagram(g);
        setColleagues(c);
        setMaterials(m);
      })
      .catch((e) => setError(e.message));
  }, []);
  const my = colleagues.find((c) => c.id === user.id);
  const myDept = departments.find((d) => d.title === my?.department);
  const selectedDept = departments.find((d) => d.id === selected);
  const members = colleagues.filter(
    (c) => c.department === selectedDept?.title,
  );
  const tabs = [
    ["", "Работа компании"],
    ["team", "Коллектив"],
    ["docs", "Документы и термины"],
  ];
  function focusMy() {
    if (!myDept || !diagram) return;
    const node = diagram.nodes.find((n) => n.id === myDept.id);
    if (!node) return;
    setSelected(node.id);
    setZoom(0.9);
    setPan({ x: 200 - node.x * 0.9, y: 180 - node.y * 0.9 });
    void track(user.id, "own_department_opened", { department_id: node.id });
  }
  function onWheel(e: React.WheelEvent) {
    e.preventDefault();
    setZoom((z) =>
      Math.max(0.4, Math.min(1.7, z * (e.deltaY < 0 ? 1.1 : 0.9))),
    );
  }
  return (
    <>
      <Heading
        title="Компания"
        subtitle="Как устроена работа, кто помогает и где найти документы."
      />
      <div className="tabs">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            className={"tab " + ((tab || "") === id ? "on" : "")}
            onClick={() => navigate("company", id || undefined)}
          >
            {label}
          </button>
        ))}
      </div>
      {!tab ? (
        <>
          <div className="canvas-toolbar">
            <div>
              <b>{diagram?.title || "Карта компании"}</b>
              <p className="small">
                Перетаскивай поле, масштабируй колесом и выбирай отдел.
              </p>
            </div>
            <div className="inline">
              <button className="secondary" onClick={focusMy}>
                Мой отдел
              </button>
              <button
                className="iconbutton"
                onClick={() => setZoom((z) => Math.min(1.7, z + 0.15))}
                aria-label="Увеличить"
              >
                +
              </button>
              <button
                className="iconbutton"
                onClick={() => setZoom((z) => Math.max(0.4, z - 0.15))}
                aria-label="Уменьшить"
              >
                −
              </button>
            </div>
          </div>
          <div className="company-layout">
            <div
              className="canvas-frame"
              onWheel={onWheel}
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest(".canvas-node")) return;
                drag.current = {
                  x: e.clientX,
                  y: e.clientY,
                  px: pan.x,
                  py: pan.y,
                };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (drag.current)
                  setPan({
                    x: drag.current.px + e.clientX - drag.current.x,
                    y: drag.current.py + e.clientY - drag.current.y,
                  });
              }}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
            >
              <div
                className="canvas-world"
                style={{
                  transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})`,
                }}
              >
                {diagram && (
                  <>
                    <svg
                      className="canvas-edges"
                      width="1200"
                      height="650"
                      aria-hidden="true"
                    >
                      <defs>
                        <marker
                          id="arrow"
                          viewBox="0 0 10 10"
                          refX="8"
                          refY="5"
                          markerWidth="7"
                          markerHeight="7"
                          orient="auto-start-reverse"
                        >
                          <path d="M0 0 L10 5 L0 10 Z" fill="#8b9488" />
                        </marker>
                      </defs>
                      {diagram.edges.map((edge, i) => {
                        const a = diagram.nodes.find(
                            (n) => n.id === edge.source,
                          ),
                          b = diagram.nodes.find((n) => n.id === edge.target);
                        if (!a || !b) return null;
                        return (
                          <g key={i}>
                            <line
                              x1={a.x + 95}
                              y1={a.y + 68}
                              x2={b.x + 95}
                              y2={b.y + 68}
                              stroke="#8b9488"
                              strokeWidth="2"
                              markerEnd="url(#arrow)"
                            />
                            <text
                              x={(a.x + b.x) / 2 + 95}
                              y={(a.y + b.y) / 2 + 55}
                              textAnchor="middle"
                            >
                              {edge.label}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                    {diagram.nodes.map((n) => {
                      const d = departments.find((x) => x.id === n.id);
                      return (
                        d && (
                          <button
                            key={n.id}
                            className={
                              "canvas-node " +
                              (selected === n.id ? "selected" : "")
                            }
                            style={{ left: n.x, top: n.y, background: d.color }}
                            onClick={() => {
                              setSelected(n.id);
                              void track(user.id, "department_opened", {
                                department_id: n.id,
                              });
                            }}
                          >
                            <span className="node-icon">▦</span>
                            <strong>{d.title}</strong>
                            <small>{d.level} уровень</small>
                          </button>
                        )
                      );
                    })}
                  </>
                )}
              </div>
            </div>
            <aside className="canvas-details">
              {selectedDept ? (
                <>
                  <span className="pill">{selectedDept.level} уровень</span>
                  <h2>{selectedDept.title}</h2>
                  <p>{selectedDept.responsibility}</p>
                  <h3>Коллектив отдела</h3>
                  {members.length ? (
                    members.map((m) => (
                      <button
                        className="member-line"
                        key={m.id}
                        onClick={() => navigate("company", "team")}
                      >
                        <b>{m.full_name}</b>
                        <small>{m.position}</small>
                      </button>
                    ))
                  ) : (
                    <p className="small">Сотрудники пока не указаны.</p>
                  )}
                </>
              ) : (
                <>
                  <span className="stamp lav">⌂</span>
                  <h2>Выбери отдел</h2>
                  <p>
                    Открой карточку, чтобы увидеть уровень ответственности и
                    сотрудников.
                  </p>
                  {myDept && (
                    <button className="textlink" onClick={focusMy}>
                      Найти мой отдел →
                    </button>
                  )}
                </>
              )}
            </aside>
          </div>
          {error && <Empty>{error}</Empty>}
        </>
      ) : tab === "team" ? (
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
                        {c.position} · {c.department}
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
                </Card>
              ))}
          </div>
        </>
      ) : (
        <div className="frame stack">
          {materials.map((m) => (
            <Card key={m.id} title={m.title}>
              {m.sections.map((s) => (
                <details className="detail" key={s.title}>
                  <summary>{s.title}</summary>
                  <p>{s.text}</p>
                </details>
              ))}
            </Card>
          ))}
          {!materials.length && <Empty>Материалы пока не добавлены.</Empty>}
        </div>
      )}
    </>
  );
}
