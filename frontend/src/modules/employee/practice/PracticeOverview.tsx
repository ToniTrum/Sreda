import { useEffect, useState } from "react";
import { useApp } from "../../../app/providers";
import { navigate } from "../../../app/employeeNavigation";
import { getAttempts } from "../../../shared/api/employeeWorkspace";
import { Card, Heading, Empty } from "../../../shared/ui";
export default function Practice() {
  const { user, roadmap } = useApp();
  const [attempts, setAttempts] = useState<Record<string, unknown>[]>([]);
  useEffect(() => {
    getAttempts(user.id)
      .then(setAttempts)
      .catch(() => setAttempts([]));
  }, [user.id]);
  const practice = roadmap.steps.filter(
    (s) =>
      s.block_type === "practice" ||
      s.block_type === "simulator" ||
      s.block_type === "sandbox",
  );
  return (
    <>
      <Heading
        title="Практика"
        subtitle="Рабочие задачи и результаты попыток."
      />
      <div className="frame stack">
        {practice.map((s) => (
          <Card key={s.step_id} title={s.module_title}>
            <p className="bodytext">{s.block_title}</p>
            <span className="pill">
              {s.status === "completed"
                ? "Завершено"
                : s.status === "locked"
                  ? "Откроется позже"
                  : "Доступно"}
            </span>
            <div className="actions">
              <button
                className="primary"
                disabled={s.status === "locked"}
                onClick={() => navigate("lesson", s.block_id)}
              >
                Открыть задачу →
              </button>
            </div>
          </Card>
        ))}
        {!practice.length && (
          <Empty>Практические задания пока не назначены.</Empty>
        )}
        {attempts.length > 0 && (
          <Card title="История попыток">
            {attempts.map((a, i) => (
              <div className="row" key={String(a.id || i)}>
                <span>
                  <b>Задание {String(a.task_id)}</b>
                  <small>
                    Попытка {String(a.attempt_number)} · {String(a.score)}{" "}
                    баллов
                  </small>
                </span>
                <span className="end">{a.passed ? "✓" : "↻"}</span>
              </div>
            ))}
          </Card>
        )}
      </div>
    </>
  );
}
