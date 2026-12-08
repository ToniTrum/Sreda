import { ApiError, request } from "./client";
import { getDepartments, getDiagram } from "./employeeWorkspace";
import type { Department, Diagram } from "../types";

type Position = { department: string; responsibilities: string };

export async function loadCompanyStructure() {
  const [catalog, saved] = await Promise.all([
    getDepartments(),
    getDiagram().catch((error: unknown) => {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }),
  ]);

  const departments: Department[] = [...catalog];
  if (!departments.length) {
    const positions = await request<Position[]>("positions");
    for (const position of positions) {
      const title = position.department.trim();
      if (title && !departments.some(d => d.title === title)) {
        departments.push({ id: title, title, responsibility: "", level: "", color: "" });
      }
    }
  }

  const diagram: Diagram = saved ?? {
    id: "main", title: "Карта компании", edges: [],
    nodes: departments.map((d, i) => ({ id: d.id, x: 60 + (i % 3) * 280, y: 70 + Math.floor(i / 3) * 190 })),
  };
  // Saved nodes can outlive their department directory entries.
  for (const node of diagram.nodes) {
    if (!departments.some(d => d.id === node.id)) {
      departments.push({ id: node.id, title: node.id, responsibility: "", level: "", color: "" });
    }
  }
  return { departments, diagram };
}
