import { update, type Question, type Team } from "../team";
export const statuses = ["Открыто", "Передано", "Закрыто"];
export const status = (q: Question) =>
  q.response ? statuses[2] : q.transfers?.length ? statuses[1] : statuses[0];
const now = () => new Date().toISOString();
function required(text: string) {
  if (!text.trim()) throw Error("Введите текст.");
  return text.trim();
}
function write(change: (t: Team) => void) {
  return navigator.locks.request("sreda.support", () => update(change));
}
export function ask(
  employeeId: string,
  text: string,
  context: { lesson: string; assistant: string; sources: string },
) {
  return write((team) => {
    if (!team.employees.some((p) => p.id === employeeId))
      throw Error("Выберите сотрудника.");
    team.support.push({
      id: crypto.randomUUID(),
      employeeId,
      text: required(text),
      created: now(),
      ...context,
    });
  });
}
export function resolve(
  previous: Question,
  action: "answer" | "transfer",
  text: string,
) {
  return write((team) => {
    const q = team.support.find((x) => x.id === previous.id);
    if (!q || q.response || JSON.stringify(q) !== JSON.stringify(previous))
      throw Error("Обращение изменилось. Проверьте его статус.");
    if (action === "answer") {
      q.response = required(text);
      q.answered = now();
    } else {
      const owner = required(text);
      if (owner === q.owner) throw Error("Укажите другого ответственного.");
      q.owner = owner;
      (q.transfers ??= []).push({ owner, date: now() });
    }
  });
}
