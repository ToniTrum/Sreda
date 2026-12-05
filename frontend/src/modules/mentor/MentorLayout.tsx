import { ServerPanel } from "./ServerPanel";
import { useEffect, useRef } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { BrandMark, Heading, Icon } from "../../shared/ui";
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
      <Icon name={icon} />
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
          <BrandMark />
          среда.
        </Link>
        <header className="top">
          <div className="top-label">
            Пространство администратора <span>/</span>
            <b>{title}</b>
          </div>
          <div className="top-actions">
          <Link to="/employee">Кабинет сотрудника</Link>
          <Link
            className="iconbutton"
            aria-label="Обращения"
            to="/mentor/support"
          ><Icon name="help" /></Link>
          </div>
        </header>
        <aside className="rail">
          <nav aria-label="Разделы кабинета">{links}</nav>
          <div className="rail-foot small">Администратор</div>
        </aside>
        <main id="main" className="main" tabIndex={-1}>
          <div className="page" key={pathname}>
            <Heading title={title} subtitle={description} />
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

