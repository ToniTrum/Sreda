import { Icon } from "../../../shared/ui";
import { useEffect, useState } from "react";
import { useApp } from "../../../app/providers";
import { getReport } from "../../../shared/api/employeeWorkspace";
import { Card, Heading } from "../../../shared/ui";
import { navigate } from "../../../app/employeeNavigation";
export default function Progress() {
  const { user, roadmap } = useApp();
  const [report, setReport] = useState<Record<string, unknown> | null>(null);
  useEffect(() => {
    getReport(user.id)
      .then(setReport)
      .catch(() => setReport(null));
  }, [user.id, roadmap.completed_steps]);
  return (
    <>
      <Heading
        title="Мой прогресс"
        subtitle="Основания оценки и готовность к самостоятельной работе."
      />
      <div className="pair">
        <Card title="Обязательные модули" className="lav">
          <div className="number space">
            {roadmap.completed_steps} / {roadmap.total_steps}
          </div>
          <div className="mini-mosaic">
            {roadmap.steps.map((s) => (
              <i
                key={s.step_id}
                className={s.status === "completed" ? "done" : ""}
              />
            ))}
          </div>
          <button className="textlink" onClick={() => navigate("path")}>
            Посмотреть маршрут →
          </button>
        </Card>
        <Card title="Готовность к работе">
          <p className="bodytext">
            {user.readiness_verdict === "ready"
              ? "Готовность подтверждена руководителем."
              : user.readiness_verdict === "extra_practice"
                ? "Назначена дополнительная практика."
                : "Решение руководителя ожидается после практики."}
          </p>
          {report?.readiness_comment != null && (
            <p>{String(report.readiness_comment)}</p>
          )}
        </Card>
      </div>
      <div className="section">
        <Card title="Шаги маршрута">
          {roadmap.steps.map((s) => (
            <button
              className="row"
              key={s.step_id}
              onClick={() => navigate("lesson", s.block_id)}
            >
              <span
                className={"stamp " + (s.status === "completed" ? "mint" : "")}
              >
                {s.status === "completed" ? "✓" : "○"}
              </span>
              <span>
                <b>{s.module_title}</b>
                <small>{s.block_title}</small>
              </span>
              <span className="end"><Icon name="next" /></span>
            </button>
          ))}
        </Card>
      </div>
    </>
  );
}
