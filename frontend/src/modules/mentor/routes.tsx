import { loadTeam } from "../../shared/team";
import { Link } from "react-router-dom";
function Archive({ routes = false }: { routes?: boolean }) {
  try {
    const team = loadTeam();
    const entries = routes ? team.roadmaps : team.employees;
    return entries.length ? (
      <details>
        <summary>Ранее сохранённые записи · {entries.length}</summary>
        <small>Архив на этом устройстве</small>
        {routes ? (
          <RoadmapsPage />
        ) : (
          team.employees.map((e) => (
            <Link key={e.id} className="row" to={"/mentor/employees/" + e.id}>
              {e.name} · {e.position}
            </Link>
          ))
        )}
      </details>
    ) : null;
  } catch {
    return <p>Архив недоступен.</p>;
  }
}
import { ServerReview } from "./review/ServerReview";
import { ServerDirectory } from "./employees/ServerDirectory";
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
              <Archive routes />
            ) : path === "library" ? (
              <LibraryPage />
            ) : (
              <>
                {path === "review" && (
                  <>
                    <ServerReview />
                    <Queue />
                  </>
                )}

                {path === "employees" ? <Archive /> : <Workspace page={path} />}
              </>
            )
          }
        />
      ),
    )}
    <Route path="employees/server/:id" element={<ServerReview />} />
    <Route path="employees/:id" element={<EmployeePage />} />
    <Route path="review/final/:id" element={<FinalPage />} />
    <Route path="support/:id" element={<SupportPage />} />
    <Route path="review/:id" element={<Workspace page="review" />} />
  </Route>
);
