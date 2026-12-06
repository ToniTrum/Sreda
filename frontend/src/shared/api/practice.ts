import { request } from "./client";
export type Task = {
  id: string;
  question: string;
  task_type: string;
  criteria: string[];
  payload: {
    options?: { id: string; text: string }[];
    items?: { id: string; text: string }[];
    suppliers?: { id: string; name: string; price?: number; days?: number }[];
  };
};
export type Block = {
  id: string;
  title: string;
  module_title: string;
  media_items?: import("../library").MediaItem[]; theory_markdown: string;
  tasks: Task[];
};
export type Person = {
  position_id?: string;
  id: string;
  full_name: string;
  role: string;
  readiness_verdict: string;
  readiness_comment?: string;
};
export type Attempt = {
  id: number;
  task_id: string;
  employee_id: string;
  attempt_number: number;
  created_at: string;
  user_answer: { selected?: string; text?: string; transcript?: {role:string;text:string}[] };
  score: number;
  passed: boolean;
  manager_verified: boolean;
  manager_comment?: string;
  ai_feedback: { passed?: boolean; summary?: string; score?: number; mistakes?: string[]; study_recommendations?: string[] };
};
export const enc = encodeURIComponent;
const post = <T>(path: string, json: unknown) =>
  request<T>(path, { method: "POST", json });
export const blocks = () => request<Omit<Block, "tasks">[]>("blocks");
export const detail = (id: string) => request<Block>("blocks/" + enc(id));
export const users = () => request<Person[]>("users?role=employee");
export const attempts = (id: string) =>
  request<Attempt[]>("employees/" + enc(id) + "/attempts");
export const card = (id: string) => "/mentor/employees/server/" + enc(id);
export function answer(
  task: string,
  employee_id: string,
  selected: string,
  text: string,
) {
  if (!text.trim() || !selected || !employee_id)
    throw Error("Заполните решение.");
  return post<Attempt>("tasks/" + enc(task) + "/submit", {
    employee_id,
    user_answer: { selected, text: text.trim() },
  });
}
export async function report(id?: string) {
  const people = (await users()).filter((p) => !id || p.id === id);
  const rows = (await Promise.all(people.map((p) => attempts(p.id)))).flat();
  const details = await Promise.all((await blocks()).map((b) => detail(b.id)));
  return { people, rows, tasks: details.flatMap((b) => b.tasks) };
}
export function verify(
  id: number,
  score: number,
  passed: boolean,
  comment: string,
) {
  if (!Number.isInteger(score) || score < 0 || score > 100 || !comment.trim())
    throw Error("Проверьте балл и комментарий.");
  return request("attempts/" + id + "/verify", {
    method: "PATCH",
    json: { score, passed, comment: comment.trim() },
  });
}
export const verdicts: Record<string, string> = {
  in_progress: "Обучение продолжается",
  ready: "Готов к самостоятельной работе",
  extra_practice: "Нужна дополнительная практика",
  mentor_needed: "Продолжить с наставником",
};
export async function readiness(
  id: string,
  verdict: string,
  comment: string,
  observed: boolean,
) {
  if (!comment.trim()) throw Error("Обоснуйте решение.");
  if (verdict === "ready") {
    const rows = await attempts(id);
    const tasks = new Set(rows.map((r) => r.task_id));
    const route = await request<{
      total_steps: number;
      completed_steps: number;
    }>("employees/" + enc(id) + "/roadmap");
    if (
      !observed ||
      !route.total_steps ||
      !rows.length ||
      route.completed_steps < route.total_steps ||
      [...tasks].some(
        (t) =>
          !rows.some((r) => r.task_id === t && r.passed && r.manager_verified),
      )
    )
      throw Error(
        "Подтвердите реальную практику, завершение назначенных этапов и зачёт наставником по выполненным заданиям.",
      );
  }
  return request("users/" + enc(id) + "/readiness", {
    method: "PATCH",
    json: { verdict, comment: comment.trim() },
  });
}
