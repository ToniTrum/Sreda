import { ServerPanel } from "../ServerPanel";
import { Remote } from "../../../shared/Remote";
import { Link } from "react-router-dom";
import { art, penguin } from "../../../shared/art";
import { overview } from "../../../shared/api/dashboard";
export function DashboardPage() {
  return <Remote load={overview}>{data => <Dashboard data={data} />}</Remote>;
}

function Dashboard({ data }: { data: Awaited<ReturnType<typeof overview>> }) {
  const { queue, groups, next, materials, average, adapting, help } = data;
  const { target, title } = next;
  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <span className="tag">Следующий шаг</span>
          <h2>{title}</h2>
          <p>{next.detail}</p>
          <Link className="primary" to={"/mentor/" + target}>
            Перейти →
          </Link>
        </div>
        <div
          className="illustration"
          dangerouslySetInnerHTML={{ __html: art }}
        />
      </section>
      <div className="dashboard-summary"><ServerPanel section="" /></div>
      <section className="box dashboard-summary">
        <h2>Сводка команды</h2>
        <div className="actions">
          <span>На адаптации · {adapting}</span>
          <span>Нужна помощь · {help}</span>
          <span>Средний прогресс · {average}</span>
        </div>
        <small>
          Среднее по сотрудникам с назначениями, по доле зачтённых блоков у
          каждого.
        </small>
        <div className="actions">
          {groups.map((g) =>
            g.items.length ? (
              <Link
                className="secondary"
                key={g.label}
                to={"/mentor/" + g.items[0].target}
              >
                {g.label} · {g.items.length}
              </Link>
            ) : (
              <span key={g.label}>{g.label} · 0</span>
            ),
          )}
        </div>
      </section>
      <nav className="actions" aria-label="Быстрые действия">
        <Link className="textlink" to="/mentor/roadmaps">
          Создать маршрут
        </Link>
        <Link className="textlink" to="/mentor/library">
          Добавить материал
        </Link>
        <Link className="textlink" to="/mentor/analytics">
          Открыть отчёт
        </Link>
        <Link className="textlink" to="/mentor/support">
          Обращения
        </Link>
      </nav>
      <div className="homegrid">
        <section className="box">
          <h2>Требуют внимания</h2>
          {!queue.length && <p>Очередь пуста.</p>}
          {queue.map((t, i) => (
            <Link key={t.target + i} className="row" to={"/mentor/" + t.target}>
              <span>
                <strong>{t.title}</strong>
                <br />
                {t.detail}
              </span>
            </Link>
          ))}
        </section>
        <section className="box yellow pinbox dashboard-materials">
          <div>
            <span className="tag">База знаний</span>
            <h2>Материалы</h2>
            <p className="small">Инструкций · {materials.length}</p>
          </div>
          <Link className="textlink" to="/mentor/library">
            В библиотеку →
          </Link>
          <div
            className="mascot"
            dangerouslySetInnerHTML={{ __html: penguin() }}
          />
        </section>
      </div>
    </>
  );
}



