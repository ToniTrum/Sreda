import { TrainingAnalytics } from "./analytics/TrainingAnalytics";
import { TaskBuilder } from "./roadmap-builder/TaskBuilder";
import { CompanyDiagramPage } from "./roadmap-builder/DiagramEditor";
import { ServerReview } from "./review/ServerReview";
import { DashboardPage } from "./dashboard/DashboardPage";
import { Navigate, Route } from "react-router-dom";
import { MentorLayout } from "./MentorLayout";
import { sections } from "./navigation";
import { LibraryPage } from "./library/LibraryPage";

export const mentorRoutes = (
  <Route path="/mentor" element={<MentorLayout />}>
    {sections.map(([path]) =>
      path === "" ? (
        <Route key="dashboard" index element={<DashboardPage />} />
      ) : (
        <Route
          key={path}
          path={path}
          element={
            path === "analytics" ? (
              <TrainingAnalytics />
            ) : path === "tasks" ? (
              <TaskBuilder />
            ) : path === "company" ? (
              <CompanyDiagramPage />
            ) : path === "library" ? (
              <LibraryPage />
            ) : path === "review" ? (
              <ServerReview />
            ) : null
          }
        />
      ),
    )}
    <Route path="employees/server/:id" element={<ServerReview />} />
    <Route path="employees/:id" element={<Navigate to="/mentor/employees" replace />} />
    <Route path="review/final/:id" element={<ServerReview />} />
    <Route path="support/:id" element={<Navigate to="/mentor/support" replace />} />
    <Route path="review/:id" element={<Navigate to="/mentor/review" replace />} />
  </Route>
);
