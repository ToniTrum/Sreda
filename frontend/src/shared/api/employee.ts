import { loadTeam } from "../team";
import { list } from "../localLibrary";
export type Attempt = {
  id: string;
  roadmapId: string;
  blockId: string;
  date: string;
  status: "passed" | "retry" | "pending";
  answer: string;
  error: string;
  feedback: string;
};
const key = (id: string) => "sreda.attempts.v1." + id;
function parse(raw: unknown): Attempt {
  if (!raw || typeof raw !== "object") throw Error("Ожидается объект попытки");
  const {
    id,
    roadmapId,
    blockId,
    date,
    status,
    answer,
    error = "",
    feedback = "",
  } = raw as Attempt;
  if (
    ![id, roadmapId, blockId, date, answer].every(
      (v) => typeof v === "string" && v.trim(),
    ) ||
    typeof error !== "string" ||
    typeof feedback !== "string" ||
    !Number.isFinite(Date.parse(date)) ||
    !["passed", "retry", "pending"].includes(status)
  )
    throw Error("Проверьте поля попытки, дату и статус по шаблону.");
  return {
    id,
    roadmapId,
    blockId,
    date: new Date(date).toISOString(),
    status,
    answer,
    error,
    feedback,
  };
}
export function profile(id: string) {
  const team = loadTeam();
  const person = team.employees.find((x) => x.id === id);
  const attempts: Attempt[] = JSON.parse(
    localStorage.getItem(key(id)) ?? "[]",
  ).map(parse);
  attempts.sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  return {
    person,
    attempts,
    all: team.roadmaps,
    routes: team.roadmaps.filter(
      (r) => r.position.toLowerCase() === person?.position.toLowerCase(),
    ),
    blocks: list().flatMap(m => m.blocks.map(b=>({...b,file:m.file,materialId:m.id}))),
    reviews: team.review.filter((x) => x.employeeId === id),
  };
}
export function importAttempts(id: string, json: string) {
  const input = JSON.parse(json.replace(/^\uFEFF/, ""));
  const { person, routes, attempts } = profile(id);
  if (
    !person ||
    input?.employeeId !== id ||
    !Array.isArray(input.attempts) ||
    !input.attempts.length
  )
    throw Error("Проверьте сотрудника и список попыток.");
  const merged = new Map(attempts.map((a) => [a.id, a]));
  for (const raw of input.attempts) {
    const a = parse(raw);
    if (
      !routes.some((r) => r.id === a.roadmapId && r.blocks.includes(a.blockId))
    )
      throw Error("Блок отсутствует в назначенном маршруте.");
    const old = merged.get(a.id);
    if (
      old &&
      JSON.stringify(old) !== JSON.stringify(a) &&
      !(
        old.status === "pending" &&
        a.status !== "pending" &&
        old.answer === a.answer &&
        old.date === a.date &&
        old.roadmapId === a.roadmapId &&
        old.blockId === a.blockId
      )
    )
      throw Error("Конфликт идентификаторов попыток.");
    merged.set(a.id, a);
  }
  localStorage.setItem(key(id), JSON.stringify([...merged.values()]));
}

