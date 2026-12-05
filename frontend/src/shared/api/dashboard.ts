import { report } from "./analytics";
import { history, outcomes } from "./acceptance";
import { list } from "../localLibrary";
type Task = { target: string; title: string; detail: string };
const enc = encodeURIComponent;
export function overview() {
  const { team, tasks, blocks } = report("");
  const help = new Set<string>();
  const entries = (kind: "review" | "support", title: string) =>
    team[kind]
      .filter((x) => !x.response)
      .map((x) => {
        const person = team.employees.find((p) => p.id === x.employeeId);
        if (person && kind === "support") help.add(person.id);
        return {
          target: kind + "/" + enc(x.id),
          title,
          detail:
            (person ? person.name + " · " + person.position + " · " : "") +
            x.text,
        };
      });
  const reviews = entries("review", "Проверить работу");
  const questions = entries("support", "Ответить на вопрос");
  const drafts = blocks
    .filter((b) => !b.approved)
    .map((b) => ({
      target: "library#block-" + enc(b.id),
      title: "Проверить черновик",
      detail: b.source + " · " + b.text,
    }));
  const finals: Task[] = [],
    difficulties: Task[] = [];
  const progress: number[] = [];
  let adapting = 0;
  for (const p of team.employees) {
    const assigned = tasks.filter((t) => t.person.id === p.id);
    if (!assigned.length) continue;
    const last = history(p.id)[0];
    const passed = assigned.filter((t) => t.passed).length;
    progress.push(passed / assigned.length);
    const who = p.name + " · " + p.position;
    const current =
      last &&
      assigned.length === last.proof.criteria.length &&
      assigned.every((t) =>
        last.proof.criteria.some(
          (c) => c.key === JSON.stringify([t.route.id, t.id]),
        ),
      );
    if (current && last.result === outcomes[0]) continue;
    adapting++;
    const changed =
      current &&
      assigned.some(
        (t) =>
          JSON.stringify(t.tries) !==
          JSON.stringify(
            last.proof.criteria.find(
              (c) => c.key === JSON.stringify([t.route.id, t.id]),
            )?.attempts,
          ),
      );
    if (passed === assigned.length && (!current || changed))
      finals.push({
        target: "review/final/" + enc(p.id),
        title: "Провести приёмку",
        detail: who + " · Все учебные блоки зачтены",
      });
    else if (current) {
      help.add(p.id);
      difficulties.push({
        target: "employees/" + enc(p.id),
        title: last.result,
        detail: who + " · " + last.reason,
      });
    }
    for (const t of assigned) {
      const a = t.tries.at(-1);
      if (!t.passed && a?.status === "retry") {
        help.add(p.id);
        difficulties.push({
          target: "employees/" + enc(p.id) + "#attempt-" + enc(a.id),
          title: "Разобрать попытку",
          detail: [
            who,
            t.route.name,
            t.block?.text,
            a.error || a.feedback || "Требуется доработка",
          ].join(" · "),
        });
      }
    }
  }
  const groups = [
    { label: "Работы на проверке", items: reviews },
    { label: "Открытые обращения", items: questions },
    { label: "Ожидают приёмки", items: finals },
    { label: "Черновики блоков", items: drafts },
  ];
  const queue = groups.flatMap((g) => g.items).concat(difficulties);
  const fallback = !blocks.length
    ? ["library", "Добавить инструкцию"]
    : !team.roadmaps.length
      ? ["roadmaps", "Собрать маршрут"]
      : ["employees", "Открыть команду"];
  const next = queue[0] ?? {
    target: fallback[0],
    title: fallback[1],
    detail: "Открытых задач пока нет.",
  };
  return {
    queue,
    groups,
    next,
    adapting,
    help: help.size,
    materials: list(),
    average: progress.length
      ? Math.round(
          (100 * progress.reduce((a, b) => a + b, 0)) / progress.length,
        ) + "%"
      : "Нет назначений",
  };
}
