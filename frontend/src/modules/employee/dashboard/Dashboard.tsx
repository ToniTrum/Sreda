import { Icon } from "../../../shared/ui";
import { Penguin } from "../companion/Penguin";
import { Heading, Card, Empty } from "../../../shared/ui";
import { useApp } from "../../../app/providers";
import { navigate } from "../../../app/employeeNavigation";
import type { User } from "../../../shared/types";
export default function Dashboard({
  employees,
  people,
  switchUser,
  openHelp,
}: {
  openHelp: () => void;
  employees: User[];
  people: User[];
  switchUser: (id: string) => void;
}) {
  const { user, roadmap } = useApp();
  const next = roadmap.steps.find((s) => s.status === "available");
  const mentor = people.find((x) => x.id === user.mentor_id);
  return (
    <>
      <div className="headingline">
        <Heading
          title="Сегодня"
          subtitle={`${user.full_name.split(" ")[0]}, вот твой ближайший шаг.`}
        />
        <label className="test-switch">
          Тест: новичок
          <select value={user.id} onChange={(e) => switchUser(e.target.value)}>
            {employees.map((x) => (
              <option key={x.id} value={x.id}>
                {x.full_name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <section className="hero">
        <div className="hero-text">
          <span className="tag">
            ✦ {next ? "Следующий шаг" : "Маршрут завершён"}
          </span>
          <h2>{next?.module_title || "Можно двигаться дальше"}</h2>
          <p>
            {next?.block_title ||
              "Все назначенные шаги пройдены. Посмотри свой прогресс."}
          </p>
          <button
            className="primary"
            onClick={() =>
              navigate(next ? "lesson" : "progress", next?.block_id)
            }
          >
            {next ? "Открыть модуль" : "Мой прогресс"} →
          </button>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit o1" />
          <div className="orbit o2" />
          <div className="orbit o3" />
          <span>✦</span>
        </div>
      </section>
      <div className="homegrid">
        <Card title="План на день">
          <div className="space">
            <button className="row" onClick={() => navigate("path")}>
              <span className="stamp lav"><Icon name="path" /></span>
              <span>
                <b>Маршрут адаптации</b>
                <small>
                  {roadmap.completed_steps} из {roadmap.total_steps} шагов
                  завершено
                </small>
              </span>
              <span className="end"><Icon name="next" /></span>
            </button>
            {mentor && (
              <button
                className="row"
                onClick={() => navigate("company", "team")}
              >
                <span className="stamp mint"><Icon name="person" /></span>
                <span>
                  <b>{mentor.full_name}</b>
                  <small>Твой куратор</small>
                </span>
                <span className="end"><Icon name="next" /></span>
              </button>
            )}
          </div>
        </Card>
        <Card className="yellow pinbox">
          <div>
            <span className="tag"><Icon name="help" /> Помощь рядом</span>
            <h2>Спросить Пига</h2>
            <p className="small">Вопросы о работе и регламенте.</p>
          </div>
          <button className="mascot penguin-button" onClick={openHelp} aria-label="Спросить Пига">
            <Penguin />
          </button>
          <button className="textlink" onClick={openHelp}>
            Открыть диалог →
          </button>
        </Card>
      </div>
      {!roadmap.total_steps && (
        <Empty>Маршрут ещё не назначен. Обратись к куратору.</Empty>
      )}
    </>
  );
}
