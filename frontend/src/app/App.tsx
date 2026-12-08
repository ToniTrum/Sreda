import { BrandMark, Feedback, Icon } from "../shared/ui";
import { useEffect, useState } from "react";
import { Context } from "./providers";
import { navigate, readRoute, type Page } from "./employeeNavigation";
import {
  getEmployees,
  getRoadmap,
  getUser,
  getUsers,
  track,
} from "../shared/api/employeeWorkspace";
import type { Roadmap, User } from "../shared/types";
import Dashboard from "../modules/employee/dashboard/Dashboard";
import Learning from "../modules/employee/learning/Learning";
import Practice from "../modules/employee/practice/PracticeOverview";
import Company from "../modules/employee/blueprint/Company";
import Progress from "../modules/employee/progress/Progress";
import Companion from "../modules/employee/companion/Companion";
const labels: { page: Page; title: string; icon: string }[] = [
  { page: "today", title: "Сегодня", icon: "sun" },
  { page: "path", title: "Мой путь", icon: "path" },
  { page: "practice", title: "Практика", icon: "work" },
  { page: "company", title: "Компания", icon: "company" },
  { page: "progress", title: "Мой прогресс", icon: "progress" },
];
export default function EmployeeWorkspace() {
  const [route, setRoute] = useState(readRoute());
  const [employees, setEmployees] = useState<User[]>([]);
  const [people, setPeople] = useState<User[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [error, setError] = useState("");
  const [help, setHelp] = useState(false);
  useEffect(() => {
    const onHash = () => setRoute(readRoute());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => {
    getUsers()
      .then(setPeople)
      .catch(() => {});
    getEmployees()
      .then((list) => {
        setEmployees(list);
        const requested = new URLSearchParams(location.search).get("employee");
        const saved = requested || localStorage.getItem("sreda-test-user");
        const next = list.find((u) => u.id === saved) || (requested ? undefined : list[0]);
        if (next) setUser(next);
        else setError(requested ? "Сотрудник по этой ссылке не найден." : "В базе нет сотрудников.");
      })
      .catch((e) => setError(e.message));
  }, []);
  async function refresh() {
    if (!user) return;
    try {
      const [u, r] = await Promise.all([getUser(user.id), getRoadmap(user.id)]);
      setUser(u);
      setRoadmap(r);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => {
    if (!user) return;
    let active = true;
    const id = user.id;
    function reload() {
      getRoadmap(id)
        .then(data => { if (active) setRoadmap(data); })
        .catch(error => { if (active) setError(error.message); });
    }
    reload();
    void track(id, "page_view", { page: route.page });
    window.addEventListener("focus", reload);
    return () => { active = false; window.removeEventListener("focus", reload); };
  }, [user?.id, route.page]);
  function switchUser(id: string) {
    const next = employees.find((u) => u.id === id);
    if (!next) return;
    const url = new URL(location.href);
    url.searchParams.set("employee", id);
    history.replaceState(null, "", url);
    localStorage.setItem("sreda-test-user", id);
    setRoadmap(null);
    setUser(next);
    navigate("today");
  }
  function renderPage() {
    switch (route.page) {
      case "today":
        return <Dashboard employees={employees} people={people} switchUser={switchUser} openHelp={() => setHelp(true)} />;
      case "path":
        return <Learning />;
      case "lesson":
        return <Learning blockId={route.id} />;
      case "practice":
        return <Practice />;
      case "company":
        return <Company tab={route.id} />;
      case "progress":
        return <Progress />;
    }
  }

  const content =
    user && roadmap ? (
      <Context.Provider value={{ user, roadmap, refresh }}>
        {renderPage()}
        {help && <Companion key={JSON.stringify([user.id, route.page, route.id])} blockId={route.page === "lesson" ? route.id : undefined} close={() => setHelp(false)} />}
      </Context.Provider>
    ) : (
      <Feedback tone={error ? "error" : "loading"}>{error || "Загружаем данные…"}</Feedback>
    );
  return (
    <div className="shell">
      <a href="#today" className="brand" aria-label="Среда — сегодня">
        <BrandMark />среда.
      </a>
      <header className="top">
        <div className="top-label">
          Пространство сотрудника <span>/</span>
          <b>
            {labels.find((x) => x.page === route.page)?.title || "Мой путь"}
          </b>
        </div>
        <div className="top-actions">
          <button className="tool" onClick={() => setHelp(true)}>
            <Icon name="help" /> <span>Помощь</span>
          </button>
          <button
            className="avatar"
            onClick={() => navigate("progress")}
            aria-label="Открыть профиль"
          >
            {user?.full_name
              .split(" ")
              .map((x) => x[0])
              .slice(0, 2)
              .join("") || "СР"}
          </button>
        </div>
      </header>
      <aside className="rail">
        <nav aria-label="Разделы кабинета">
          {labels.map((x) => (
            <a
              key={x.page}
              href={"#" + x.page}
              className={
                "navlink " +
                (route.page === x.page ||
                (route.page === "lesson" && x.page === "path")
                  ? "active"
                  : "")
              }
            >
              <Icon name={x.icon} />
              {x.title}
            </a>
          ))}
        </nav>
        <div className="rail-foot">
          <span className="navfoot">Примконструкт · адаптация</span>
        </div>
      </aside>
      <main className="main" id="main">
        {content}
      </main>
      <nav className="phonebar" aria-label="Мобильная навигация">
        {labels.map((x) => (
          <a
            key={x.page}
            href={"#" + x.page}
            className={route.page === x.page ? "active" : ""}
          >
            <Icon name={x.icon} />
            {x.title}
          </a>
        ))}
      </nav>
    </div>
  );
}
