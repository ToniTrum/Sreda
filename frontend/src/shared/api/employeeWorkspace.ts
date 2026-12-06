import type {
  Block,
  Colleague,
  Department,
  Diagram,
  Roadmap,
  User,
} from "../types";
import { request } from "./client";
export const getEmployees = () => request<User[]>("/users?role=employee");
export const getUsers = () => request<User[]>("/users");
export const getUser = (id: string) =>
  request<User>("/users/" + encodeURIComponent(id));
export const getRoadmap = (id: string) =>
  request<Roadmap>("/employees/" + encodeURIComponent(id) + "/roadmap");
export const getBlock = (id: string) =>
  request<Block>("/blocks/" + encodeURIComponent(id));
export const getDepartments = () =>
  request<Department[]>("/company/departments");
export const getDiagram = () => request<Diagram>("/company/diagram");
export const saveDiagram = (
  diagram: Pick<Diagram, "title" | "nodes" | "edges">,
  key: string,
) =>
  request<Diagram>("/company/diagram", {
    method: "PUT",
    headers: { "X-Manager-Key": key },
    json: diagram,
  });
export const getColleagues = () => request<Colleague[]>("/company/colleagues");
export const getMaterials = () =>
  request<
    { id: string; title: string; sections: { title: string; text: string }[] }[]
  >("/materials");
export const getAttempts = (id: string) =>
  request<Record<string, unknown>[]>(
    "/employees/" + encodeURIComponent(id) + "/attempts",
  );
export const getReport = (id: string) =>
  request<Record<string, unknown>>(
    "/employees/" + encodeURIComponent(id) + "/report",
  );
export const submitTask = (
  taskId: string,
  employeeId: string,
  userAnswer: Record<string, unknown>,
) =>
  request<Record<string, unknown>>(
    "/tasks/" + encodeURIComponent(taskId) + "/submit",
    {
      method: "POST",
      json: { employee_id: employeeId, user_answer: userAnswer },
      timeoutMs: 150000,
    },
  );
export const createSupport = (
  employeeId: string,
  question: string,
  blockId?: string,
) =>
  request<Record<string, unknown>>("/support-requests", {
    method: "POST",
    json: { employee_id: employeeId, question, block_id: blockId || null },
  });
export const getSupport = (employeeId: string) =>
  request<Record<string, unknown>[]>(
    "/support-requests?employee_id=" + encodeURIComponent(employeeId),
  );
export const track = (
  employeeId: string,
  event: string,
  metadata: Record<string, unknown> = {},
) =>
  request("/company/events", {
    method: "POST",
    json: { employee_id: employeeId, event, metadata },
  }).catch(() => undefined);
export const completeBlock = (blockId: string, employeeId: string) =>
  request<Roadmap>("/blocks/" + encodeURIComponent(blockId) + "/complete", {
    method: "POST", json: { employee_id: employeeId },
  });
