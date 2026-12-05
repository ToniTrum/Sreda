const key = "sreda.team.v1";
export function loadTeam() {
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
export function update(change) {
    const team = loadTeam();
    change(team);
    localStorage.setItem(key, JSON.stringify(team));
}
export function savePhoto(id, photo) {
    update((team) => {
        const employee = team.employees.find((e) => e.id === id);
        if (!employee)
            throw Error("Сотрудник не найден.");
        employee.photo = photo;
    });
}
