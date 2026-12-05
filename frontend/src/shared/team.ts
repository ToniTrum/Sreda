export type Employee = {
  photo?: string;
  id: string;
  name: string;
  position: string;
};
export type Roadmap = {
  id: string;
  name: string;
  position: string;
  blocks: string[];
};
export type Entry = {
  id: string;
  employeeId: string;
  text: string;
  response?: string;
};
export type Team = {
  employees: Employee[];
  roadmaps: Roadmap[];
  support: Question[];
  review: Entry[];
};
const key = "sreda.team.v1";
export function loadTeam(): Team {
  const raw = localStorage.getItem(key);
  if (raw === null)
    return { employees: [], roadmaps: [], support: [], review: [] };
  const team = JSON.parse(raw);
  for (const field of ["employees", "roadmaps", "support", "review"]) {
    if (!Array.isArray(team?.[field]))
      throw Error("Не удалось прочитать данные команды");
  }
  return team;
}
export function update(change: (team: Team) => void) {
  const team = loadTeam();
  change(team);
  localStorage.setItem(key, JSON.stringify(team));
}

export function savePhoto(id: string, photo?: string) {
  update((team) => {
    const employee = team.employees.find((e) => e.id === id);
    if (!employee) throw Error("Сотрудник не найден.");
    employee.photo = photo;
  });
}

export type Question = Entry & {
  created?: string;
  answered?: string;
  owner?: string;
  lesson?: string;
  assistant?: string;
  sources?: string;
  transfers?: { owner: string; date: string }[];
};
