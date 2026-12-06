import { request } from "./client";
export const getEmployees = () => request("/users?role=employee");
export const getUsers = () => request("/users");
export const getUser = (id) => request("/users/" + encodeURIComponent(id));
export const getRoadmap = (id) => request("/employees/" + encodeURIComponent(id) + "/roadmap");
export const getBlock = (id) => request("/blocks/" + encodeURIComponent(id));
export const getDepartments = () => request("/company/departments");
export const getDiagram = () => request("/company/diagram");
export const saveDiagram = (diagram, key) => request("/company/diagram", {
    method: "PUT",
    headers: { "X-Manager-Key": key },
    json: diagram,
});
export const getColleagues = () => request("/company/colleagues");
export const getMaterials = () => request("/materials");
export const getAttempts = (id) => request("/employees/" + encodeURIComponent(id) + "/attempts");
export const getReport = (id) => request("/employees/" + encodeURIComponent(id) + "/report");
export const submitTask = (taskId, employeeId, userAnswer) => request("/tasks/" + encodeURIComponent(taskId) + "/submit", {
    method: "POST",
    json: { employee_id: employeeId, user_answer: userAnswer },
    timeoutMs: 150000,
});
export const createSupport = (employeeId, question, blockId) => request("/support-requests", {
    method: "POST",
    json: { employee_id: employeeId, question, block_id: blockId || null },
});
export const getSupport = (employeeId) => request("/support-requests?employee_id=" + encodeURIComponent(employeeId));
export const track = (employeeId, event, metadata = {}) => request("/company/events", {
    method: "POST",
    json: { employee_id: employeeId, event, metadata },
}).catch(() => undefined);
export const completeBlock = (blockId, employeeId) => request("/blocks/" + encodeURIComponent(blockId) + "/complete", {
    method: "POST", json: { employee_id: employeeId },
});
