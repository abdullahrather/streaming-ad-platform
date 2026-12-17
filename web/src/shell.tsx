/**
 * web/src/shell.tsx
 *
 * The frame around every signed-in page: the sidebar with grouped links and a
 * sliding marker for the current page, the top bar, and the command palette
 * that opens with Ctrl K (⌘K on a Mac).
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { User } from './api';
import { t } from './i18n';
import { BrandMark, LanguagePicker } from './ui';

export interface NavLink {
  path: string;
  label: string;
  icon: string;
  group: 'main' | 'manage' | 'platform';
}

const GROUPS: { id: NavLink['group']; title: string }[] = [
  { id: 'main', title: '' },
  { id: 'manage', title: t('Manage') },
  { id: 'platform', title: t('Platform') },
];

const COLLAPSED_KEY = 'streaming-ad-platform-sidebar';
const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform);

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);

const ICON = {
  menu: 'M4 7h16M4 12h16M4 17h16',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M20 20l-4-4',
  collapse: 'M15 6l-6 6 6 6M4 4v16',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z',
  play: 'M7 4.5v15l12-7.5z',
  docs: 'M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z',
  out: 'M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l4-4-4-4M14 12H4',
};

/** Places the marker behind the current link, and moves it when that changes. */
const useNavMarker = (current: string, collapsed: boolean) => {
  const nav = useRef<HTMLElement>(null);
  const marker = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const place = () => {
      const link = nav.current?.querySelector<HTMLElement>('[aria-current="page"]');
      const style = marker.current?.style;
      if (!style) return;
      style.opacity = link ? '1' : '0';
      if (!link) return;
      style.translate = `0 ${link.offsetTop}px`;
      style.height = `${link.offsetHeight}px`;
    };
    place();
    const observer = new ResizeObserver(place);
    if (nav.current) observer.observe(nav.current);
    return () => observer.disconnect();
  }, [current, collapsed]);

  return { nav, marker };
};

export const Shell = ({
  user,
  role,
  links,
  current,
  theme,
  onTheme,
  onSignOut,
  onOrganisation,
  children,
}: {
  user: User;
  role: string;
  links: NavLink[];
  current: string;
  theme: string;
  onTheme: () => void;
  onSignOut: () => void;
  onOrganisation: (id: string) => void;
  children: ReactNode;
}) => {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const { nav, marker } = useNavMarker(current, collapsed);
  const organisation = user.organisations.find((o) => o.id === user.organisationId)?.name;
  const themeLabel = theme === 'dark' ? t('Light theme') : t('Dark theme');

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSED_KEY, collapsed ? '1' : '0');
    } catch {
      // The choice then lasts for this visit.
    }
  }, [collapsed]);

  // A page change closes the phone menu.
  useEffect(() => setDrawer(false), [current]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        setPalette((open) => !open);
      }
      if (event.key === 'Escape') setDrawer(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="shell" data-collapsed={collapsed || undefined}>
      <aside className="sidebar" data-open={drawer || undefined} aria-label={t('Menu')}>
        <a href="#/" className="brand">
          <BrandMark />
          <span className="brand-name">
            <strong>{t('Streaming Ad Platform')}</strong>
            <span>{organisation}</span>
          </span>
        </a>
        <nav className="nav" aria-label={t('Main')} ref={nav}>
          <span className="nav-marker" aria-hidden="true" ref={marker} />
          {GROUPS.map((group) => {
            const inGroup = links.filter((link) => link.group === group.id);
            if (inGroup.length === 0) return null;
            return (
              <div className="nav-group" key={group.id}>
                {group.title && <p className="nav-heading">{group.title}</p>}
                {inGroup.map((link) => (
                  <a
                    key={link.path}
                    href={`#${link.path}`}
                    className="nav-link"
                    title={collapsed ? link.label : undefined}
                    aria-current={link.path === current ? 'page' : undefined}
                  >
                    <Icon d={link.icon} />
                    <span className="nav-label">{link.label}</span>
                  </a>
                ))}
              </div>
            );
          })}
        </nav>
        <button
          type="button"
          className="collapse-button"
          aria-pressed={collapsed}
          onClick={() => setCollapsed((value) => !value)}
        >
          <Icon d={ICON.collapse} />
          <span className="nav-label">{t('Collapse sidebar')}</span>
        </button>
      </aside>
      {drawer && <div className="drawer-backdrop" onClick={() => setDrawer(false)} />}

      <div className="main-column">
        <header className="topbar">
          <button
            type="button"
            className="icon-button menu-button"
            aria-label={t('Menu')}
            aria-expanded={drawer}
            onClick={() => setDrawer(true)}
          >
            <Icon d={ICON.menu} />
          </button>
          <button type="button" className="search-button" onClick={() => setPalette(true)}>
            <Icon d={ICON.search} />
            <span>{t('Search or jump to…')}</span>
            <kbd>{IS_MAC ? '⌘K' : 'Ctrl K'}</kbd>
          </button>
          <div className="topbar-end">
            {user.organisations.length > 1 && (
              <select
                className="organisation-select"
                aria-label={t('Organisation')}
                value={user.organisationId ?? ''}
                onChange={(event) => onOrganisation(event.target.value)}
              >
                {user.organisations.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              className="icon-button theme-button"
              aria-label={themeLabel}
              title={themeLabel}
              onClick={onTheme}
            >
              <Icon d={ICON.sun} />
              <Icon d={ICON.moon} />
            </button>
            <AccountMenu user={user} role={role} onSignOut={onSignOut} />
          </div>
        </header>
        {children}
      </div>

      {palette && (
        <CommandPalette
          links={links}
          themeLabel={themeLabel}
          onTheme={onTheme}
          onSignOut={onSignOut}
          onClose={() => setPalette(false)}
        />
      )}
    </div>
  );
};

/** The round button with the user's initial, and a popover with who they are and where to go. */
const AccountMenu = ({
  user,
  role,
  onSignOut,
}: {
  user: User;
  role: string;
  onSignOut: () => void;
}) => (
  <>
    <button
      type="button"
      className="avatar-button"
      popoverTarget="account-menu"
      aria-label={t('Account menu')}
    >
      {user.email.slice(0, 1).toUpperCase()}
    </button>
    <div id="account-menu" className="account-menu" popover="auto">
      <div className="who">
        <strong>{user.email}</strong>
        <span>{role}</span>
      </div>
      <a className="menu-item" href="/watch">
        <Icon d={ICON.play} />
        {t('Demo site')}
      </a>
      <a className="menu-item" href="/docs">
        <Icon d={ICON.docs} />
        {t('API docs')}
      </a>
      <LanguagePicker />
      <button type="button" className="menu-item" onClick={onSignOut}>
        <Icon d={ICON.out} />
        {t('Sign out')}
      </button>
    </div>
  </>
);

interface Command {
  id: string;
  label: string;
  hint: string;
  icon: string;
  run: () => void;
}

/** Jump to any page or run a common action by typing part of its name. */
const CommandPalette = ({
  links,
  themeLabel,
  onTheme,
  onSignOut,
  onClose,
}: {
  links: NavLink[];
  themeLabel: string;
  onTheme: () => void;
  onSignOut: () => void;
  onClose: () => void;
}) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const commands = useMemo<Command[]>(
    () => [
      ...links.map((link) => ({
        id: link.path,
        label: link.label,
        hint: t('Page'),
        icon: link.icon,
        run: () => {
          window.location.hash = `#${link.path}`;
        },
      })),
      { id: 'theme', label: themeLabel, hint: t('Action'), icon: ICON.sun, run: onTheme },
      {
        id: 'watch',
        label: t('Demo site'),
        hint: t('Action'),
        icon: ICON.play,
        run: () => window.location.assign('/watch'),
      },
      {
        id: 'docs',
        label: t('API docs'),
        hint: t('Action'),
        icon: ICON.docs,
        run: () => window.location.assign('/docs'),
      },
      { id: 'out', label: t('Sign out'), hint: t('Action'), icon: ICON.out, run: onSignOut },
    ],
    [links, themeLabel, onTheme, onSignOut],
  );

  const shown = commands.filter((command) =>
    command.label.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const index = Math.min(active, Math.max(shown.length - 1, 0));

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const run = (command: Command | undefined) => {
    if (!command) return;
    onClose();
    command.run();
  };

  return (
    <dialog
      ref={dialog}
      className="palette"
      aria-label={t('Search or jump to…')}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      <div className="palette-search">
        <Icon d={ICON.search} />
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={shown[index] ? `command-${shown[index].id}` : undefined}
          aria-label={t('Search or jump to…')}
          placeholder={t('Search or jump to…')}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              const step = event.key === 'ArrowDown' ? 1 : -1;
              setActive((index + step + shown.length) % Math.max(shown.length, 1));
            }
            if (event.key === 'Enter') run(shown[index]);
          }}
        />
        <kbd>Esc</kbd>
      </div>
      <ul id="palette-list" role="listbox" aria-label={t('Results')}>
        {shown.map((command, position) => (
          <li
            key={command.id}
            id={`command-${command.id}`}
            role="option"
            aria-selected={position === index}
            onPointerMove={() => setActive(position)}
            onClick={() => run(command)}
          >
            <Icon d={command.icon} />
            <span>{command.label}</span>
            <span className="palette-hint">{command.hint}</span>
          </li>
        ))}
        {shown.length === 0 && <li className="palette-empty">{t('Nothing matches.')}</li>}
      </ul>
    </dialog>
  );
};
