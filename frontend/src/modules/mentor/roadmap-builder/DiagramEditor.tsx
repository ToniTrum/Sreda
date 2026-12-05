import { Icon } from "../../../shared/ui";
import { useEffect, useRef, useState } from "react";
import type { Department, Diagram } from "../../../shared/types";
import { Remote } from "../../../shared/Remote";
import { ApiError } from "../../../shared/api/client";
import { getDepartments, getDiagram, saveDiagram } from "../../../shared/api/employeeWorkspace";
import { Card, Empty } from "../../../shared/ui";
async function loadCompanyDiagram() {
  const [departments, diagram] = await Promise.all([
    getDepartments(),
    getDiagram().catch((error) => {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }),
  ]);
  return { departments, diagram };
}

export function CompanyDiagramPage() {
  return (
    <Remote load={loadCompanyDiagram}>
      {({ departments, diagram }, refresh) => (
        <DiagramEditor departments={departments} diagram={diagram} onSaved={refresh} />
      )}
    </Remote>
  );
}

function DiagramEditor({
  diagram,
  departments,
  onSaved,
}: {
  diagram: Diagram | null;
  departments: Department[];
  onSaved: (d: Diagram) => void;
}) {
  const [nodes, setNodes] = useState<Diagram["nodes"]>([]);
  const [edges, setEdges] = useState<Diagram["edges"]>([]);
  const [title, setTitle] = useState("Карта компании");
  const [key, setKey] = useState("");
  const [source, setSource] = useState("");
  const [target, setTarget] = useState("");
  const [label, setLabel] = useState("");
  const [message, setMessage] = useState("");
  const [scale, setScale] = useState(100);
  const canvas = useRef<HTMLDivElement>(null);

  function changeScale(delta: number) {
    setScale((current) => Math.max(40, Math.min(180, current + delta)));
  }

  useEffect(() => {
    const field = canvas.current;
    if (!field) return;
    function wheel(event: WheelEvent) {
      event.preventDefault();
      changeScale(-Math.sign(event.deltaY) * 10);
    }
    field.addEventListener("wheel", wheel, { passive: false });
    return () => field.removeEventListener("wheel", wheel);
  }, []);

  const [pan, setPan] = useState({ x: 0, y: 0 });
  const panStart = useRef<{ pointerId: number; x: number; y: number } | null>(null);
  const drag = useRef<{
    id: string;
    x: number;
    y: number;
    nx: number;
    ny: number;
  } | null>(null);
  useEffect(() => {
    if (diagram) {
      setNodes(diagram.nodes);
      setEdges(diagram.edges);
      setTitle(diagram.title);
    }
  }, [diagram]);
  function addNode(id: string) {
    if (nodes.some((n) => n.id === id)) return;
    setNodes([
      ...nodes,
      {
        id,
        x: 60 + (nodes.length % 3) * 280,
        y: 70 + Math.floor(nodes.length / 3) * 190,
      },
    ]);
  }
  function addEdge() {
    if (!source || !target || source === target) return;
    setEdges([...edges, { source, target, label }]);
    setLabel("");
  }
  async function save() {
    try {
      const updated = await saveDiagram({ title, nodes, edges }, key);
      onSaved(updated);
      setMessage("Схема сохранена в базе данных.");
    } catch (e) {
      setMessage((e as Error).message);
    }
  }
  return (
    <div className="frame-wide stack">
      <Card>
        <p className="small space">
          Доступ руководителя проверяется сервером. Добавь отделы из заготовок,
          соедини их стрелками и сохрани. Зажми левую кнопку на фоне, чтобы передвинуть схему, или на карточке, чтобы передвинуть отдел.
        </p>
        <label className="word">
          Название
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <div className="inline wrap">
          {departments.map((d) => (
            <button
              key={d.id}
              className="secondary"
              disabled={nodes.some((n) => n.id === d.id)}
              onClick={() => addNode(d.id)}
            >
              + {d.title}
            </button>
          ))}
        </div>
        <div className="diagram-zoom" role="group" aria-label="Масштаб схемы">
          <button className="secondary" aria-label="Уменьшить масштаб" disabled={scale === 40} onClick={() => changeScale(-10)}>−</button>
          <output>{scale}%</output>
          <button className="secondary" aria-label="Увеличить масштаб" disabled={scale === 180} onClick={() => changeScale(10)}>+</button>
        </div>
        <div
          ref={canvas}
          className="editor-canvas"
          onPointerDown={(event) => {
            if (event.button !== 0 || (event.target as Element).closest(".canvas-node")) return;
            event.preventDefault();
            panStart.current = {
              pointerId: event.pointerId,
              x: event.clientX - pan.x,
              y: event.clientY - pan.y,
            };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            const start = panStart.current;
            if (start?.pointerId === event.pointerId) {
              setPan({ x: event.clientX - start.x, y: event.clientY - start.y });
            }
          }}
          onLostPointerCapture={(event) => {
            if (panStart.current?.pointerId === event.pointerId) panStart.current = null;
          }}
        >
          <div style={{ transformOrigin: "0 0", transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale / 100})` }}>
            <svg width="1200" height="650" aria-hidden="true">
              <defs>
                <marker
                  id="edit-arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M0 0 L10 5 L0 10 Z" fill="var(--line-strong)" />
                </marker>
              </defs>
              {edges.map((e, i) => {
                const a = nodes.find((n) => n.id === e.source),
                  b = nodes.find((n) => n.id === e.target);
                return a && b ? (
                  <line
                    key={i}
                    x1={a.x + 95}
                    y1={a.y + 68}
                    x2={b.x + 95}
                    y2={b.y + 68}
                    stroke="var(--line-strong)"
                    strokeWidth="2"
                    markerEnd="url(#edit-arrow)"
                  />
                ) : null;
              })}
            </svg>
            {nodes.map((n) => {
              const d = departments.find((x) => x.id === n.id);
              return (
                <div
                  key={n.id}
                  className="canvas-node editable"
                  style={{ left: n.x, top: n.y, background: d?.color }}
                  onPointerDown={(e) => {
                    if (e.button !== 0 || (e.target as Element).closest("button")) return;
                    drag.current = {
                      id: n.id,
                      x: e.clientX,
                      y: e.clientY,
                      nx: n.x,
                      ny: n.y,
                    };
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    if (drag.current?.id === n.id) {
                      const v = drag.current;
                      setNodes((old) =>
                        old.map((x) =>
                          x.id === n.id
                            ? {
                                ...x,
                                x: Math.max(
                                  0,
                                  Math.min(990, v.nx + (e.clientX - v.x) * 100 / scale),
                                ),
                                y: Math.max(
                                  0,
                                  Math.min(510, v.ny + (e.clientY - v.y) * 100 / scale),
                                ),
                              }
                            : x,
                        ),
                      );
                    }
                  }}
                  onPointerUp={() => (drag.current = null)}
                >
                  <span className="node-icon"><Icon name="company" /></span>
                  <strong>{d?.title || n.id}</strong>
                  <small>{d?.level} уровень</small>
                  <button
                    className="node-remove"
                    onClick={() => {
                      setNodes(nodes.filter((x) => x.id !== n.id));
                      setEdges(
                        edges.filter(
                          (x) => x.source !== n.id && x.target !== n.id,
                        ),
                      );
                    }}
                    aria-label={"Удалить " + (d?.title || n.id)}
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
        </div>
        <div className="diagram-edge-form">
          <select
            className="input narrow"
            value={source}
            onChange={(e) => setSource(e.target.value)}
          >
            <option value="">Отдел от</option>
            {nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {departments.find((d) => d.id === n.id)?.title}
              </option>
            ))}
          </select>
          <select
            className="input narrow"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          >
            <option value="">Отдел к</option>
            {nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {departments.find((d) => d.id === n.id)?.title}
              </option>
            ))}
          </select>
          <input
            className="input narrow"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Подпись стрелки"
          />
          <button className="secondary" onClick={addEdge}>
            Добавить связь
          </button>
        </div>
        {edges.map((e, i) => (
          <div className="row" key={i}>
            <span>
              {departments.find((d) => d.id === e.source)?.title} →{" "}
              {departments.find((d) => d.id === e.target)?.title} · {e.label}
            </span>
            <button
              className="quiet end"
              onClick={() => setEdges(edges.filter((_, j) => j !== i))}
            >
              Удалить
            </button>
          </div>
        ))}
        <label className="word space">
          Ключ руководителя
          <input
            className="input"
            type="password"
            autoComplete="off"
            value={key}
            onChange={(e) => setKey(e.target.value)}
          />
        </label>
        <button
          className="primary"
          disabled={!key || !nodes.length}
          onClick={save}
        >
          Сохранить схему
        </button>
        {message && <Empty>{message}</Empty>}
      </Card>
    </div>
  );
}
