import { profile } from "./employee";
export const outcomes = [
  "Готов к самостоятельной работе",
  "Нужна дополнительная практика",
  "Продолжить обучение с наставником",
];
export const marks = ["Не проверено", "Подтверждено", "Требуется доработка"];
export function evidence(id: string) {
  const p = profile(id);
  if (!p.person) throw Error("Сотрудник не найден.");
  const criteria = p.routes.flatMap((r) =>
    r.blocks.map((k) => {
      const block = p.blocks.find((b) => b.id === k);
      return {
        key: JSON.stringify([r.id, k]),
        title: r.name + " · " + (block?.text ?? "Блок недоступен"),
        available: !!block?.approved,
        attempts: p.attempts.filter(
          (a) => a.roadmapId === r.id && a.blockId === k,
        ),
      };
    }),
  );
  return { name: p.person.name, criteria, works: p.reviews };
}
type Evidence = ReturnType<typeof evidence>;
type Check = { title: string; mark: string; note: string };
export type Decision = {
  id: string;
  date: string;
  author: string;
  result: string;
  reason: string;
  repeat: string;
  checks: Check[];
  practice: Check[];
  proof: Evidence;
};
const key = (id: string) => "sreda.final.v1." + id;
export function history(id: string): Decision[] {
  const records = JSON.parse(localStorage.getItem(key(id)) ?? "[]");
  if (!Array.isArray(records)) throw Error("Ошибка чтения истории.");
  return records;
}
export function record(
  id: string,
  proof: Evidence,
  previous: string | undefined,
  input: Pick<
    Decision,
    "author" | "result" | "reason" | "repeat" | "checks" | "practice"
  >,
) {
  const records = history(id);
  if (
    previous !== records[0]?.id ||
    JSON.stringify(proof) !== JSON.stringify(evidence(id))
  )
    throw Error("Данные изменились. Обновите страницу.");
  const { author, result, reason, repeat, checks, practice } = input;
  if (!author.trim() || !reason.trim() || !outcomes.includes(result))
    throw Error("Укажите автора, решение и обоснование.");
  if (
    checks.length !== proof.criteria.length ||
    !practice.length ||
    [...checks, ...practice].some(
      (c) =>
        !c.title.trim() ||
        !marks.includes(c.mark) ||
        (c.mark !== marks[0] && !c.note.trim()),
    )
  )
    throw Error("Укажите критерии и поясните каждую выставленную отметку.");
  if (repeat && !proof.criteria.some((c) => c.key === repeat))
    throw Error("Выберите назначенный блок.");
  if (
    result === outcomes[0] &&
    (repeat ||
      !checks.length ||
      proof.criteria.some((c) => !c.available || !c.attempts.length) ||
      [...checks, ...practice].some((c) => c.mark !== marks[1]))
  )
    throw Error(
      "Для готовности нужны попытки по каждому назначенному блоку, подтверждение всех критериев и реальной практики. Снимите направление на повторение.",
    );
  const next = [
    {
      ...input,
      proof,
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
    },
    ...records,
  ];
  localStorage.setItem(key(id), JSON.stringify(next));
  return next;
}
