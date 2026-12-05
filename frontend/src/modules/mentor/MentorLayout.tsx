import { ServerPanel } from "./ServerPanel";
import { useEffect, useRef } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { ic } from "../../shared/art";
import { sections } from "./navigation";

export function MentorLayout() {
  const { pathname } = useLocation();
  const [, title, , description] =
    sections.find(
      (s) => s[0] === (pathname.toLowerCase().split("/")[2] || ""),
    ) ?? sections[0];
  const mobile = useRef<HTMLElement>(null);
  useEffect(() => {
    document.title = "Среда · " + title;
    mobile.current?.querySelector(".active")?.scrollIntoView({
      block: "nearest",
      inline: "center",
    });
  }, [title]);
  const links = sections.map(([path, name, icon]) => (
    <NavLink
      key={path}
      end={!path}
      className="navlink"
      to={path ? "/mentor/" + path : "/mentor"}
    >
      <span dangerouslySetInnerHTML={{ __html: ic(icon) }} />
      {name}
    </NavLink>
  ));
  return (
    <>
      <a className="skip" href="#main">
        К содержанию
      </a>
      <div className="shell">
        <Link className="brand" to="/mentor">
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <path
              fill="currentColor"
              d="M1 1h16v16H1zM23 1h16v9a7 7 0 0 1-7 7h-9zM1 23h16v9a7 7 0 0 1-7 7H1zM23 23h16v16H23z"
            />
          </svg>
          среда.
        </Link>
        <header className="top">
          <div className="top-label">
            Пространство администратора <span>/</span>
            <b>{title}</b>
          </div>
          <Link to="/employee">Кабинет сотрудника</Link>
          <Link
            className="iconbutton"
            aria-label="Обращения"
            to="/mentor/support"
            dangerouslySetInnerHTML={{ __html: ic("help") }}
          />
        </header>
        <aside className="rail">
          <nav aria-label="Разделы кабинета">{links}</nav>
          <div className="rail-foot small">Администратор</div>
        </aside>
        <main id="main" className="main" tabIndex={-1}>
          <div className="page" key={pathname}>
            <div className="heading">
              <h1>{title}</h1>
              <p className="sub">{description}</p>
            </div>
            {pathname.split("/")[2] && !pathname.split("/")[3] && (
              <ServerPanel section={pathname.split("/")[2] || ""} />
            )}
            <Outlet />
          </div>
        </main>
        <nav ref={mobile} className="phonebar" aria-label="Мобильная навигация">
          {links}
        </nav>
      </div>
    </>
  );
}

