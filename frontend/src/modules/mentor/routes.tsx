import { SupportPage } from "./support/SupportPage";
import { DashboardPage } from "./dashboard/DashboardPage";
import { AnalyticsPage } from "./analytics/AnalyticsPage";
import { Queue, FinalPage } from "./review/FinalPage";
import { EmployeePage } from "./employees/EmployeePage";
import { RoadmapsPage } from "./roadmap-builder/RoadmapsPage";
import { Route } from "react-router-dom";
import { MentorLayout } from "./MentorLayout";
import { sections } from "./navigation";
import { LibraryPage } from "./library/LibraryPage";
import { Workspace } from "./pages";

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
            path === "support" ? (
              <SupportPage />
            ) : path === "analytics" ? (
              <AnalyticsPage />
            ) : path === "roadmaps" ? (
              <RoadmapsPage />
            ) : path === "library" ? (
              <LibraryPage />
            ) : (
              <>
                {path === "review" && <Queue />}
                <Workspace page={path} />
              </>
            )
          }
        />
      ),
    )}
    <Route path="employees/:id" element={<EmployeePage />} />
    <Route path="review/final/:id" element={<FinalPage />} />
    <Route path="support/:id" element={<SupportPage />} />
    <Route path="review/:id" element={<Workspace page="review" />} />
  </Route>
);
