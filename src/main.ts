import { connectStatus, type ConnectionState, type ServerStatus } from './api';

const serverList = document.querySelector<HTMLElement>('#servers')!;
const conn = document.querySelector<HTMLElement>('#conn')!;
const connLabel = document.querySelector<HTMLElement>('#conn-label')!;
const favicon = document.querySelector<HTMLLinkElement>('#favicon')!;

const CONNECTION_LABELS: Record<ConnectionState, string> = {
  connecting: 'Connecting…',
  live: 'Live',
  reconnecting: 'Reconnecting…',
};

type CardState = 'online' | 'down' | 'idle';

const STATE_LABELS: Record<CardState, string> = {
  online: 'Online',
  down: 'Down',
  idle: 'Offline',
};

function cardState(server: ServerStatus): CardState {
  if (server.online) return 'online';
  return server.expectedOnline ? 'down' : 'idle';
}

connectStatus(
  (servers) => {
    render(servers);
    updateFavicon(servers);
  },
  (state) => {
    conn.dataset.state = state;
    connLabel.textContent = CONNECTION_LABELS[state];
  },
);

window.setInterval(refreshRelativeTimestamps, 1000);

function refreshRelativeTimestamps(): void {
  for (const label of serverList.querySelectorAll<HTMLElement>('[data-checked]')) {
    label.textContent = formatAgo(label.dataset.checked!);
  }
}

function updateFavicon(servers: ServerStatus[]): void {
  const anyServerDown = servers.some((server) => cardState(server) === 'down');
  favicon.href = anyServerDown ? '/favicon-offline.ico' : '/favicon.ico';
}

function render(servers: ServerStatus[]): void {
  if (servers.length === 0) {
    serverList.replaceChildren(element('p', 'empty', 'No servers configured.'));
    return;
  }
  const running = servers.filter((server) => server.online);
  const downBeforeIdle = servers
    .filter((server) => !server.online)
    .sort((a, b) => Number(b.expectedOnline) - Number(a.expectedOnline));
  serverList.replaceChildren(
    ...[
      renderGroup('online', 'Online', running),
      renderGroup('offline', 'Offline', downBeforeIdle),
    ].filter((group) => group !== null),
  );
}

function renderGroup(id: string, title: string, servers: ServerStatus[]): HTMLElement | null {
  if (servers.length === 0) return null;

  const heading = element('h2', 'group-title', title);
  heading.append(element('span', 'group-count', String(servers.length)));

  const cards = element('div', 'server-grid');
  cards.append(...servers.map(renderCard));

  const group = element('section', 'server-group');
  group.dataset.group = id;
  group.append(heading, cards);
  return group;
}

function renderCard(server: ServerStatus): HTMLElement {
  const state = cardState(server);

  const head = element('div', 'status-head');
  head.append(element('h3', '', server.name), element('span', 'status-state', STATE_LABELS[state]));

  const main = element('div', 'card-main');
  main.append(head);
  if (server.online) main.append(renderOnlineMetrics(server));

  const detailLine = { online: server.motd, down: server.error, idle: 'Not currently running' }[state];
  if (detailLine) main.append(element('p', 'status-detail', detailLine));

  const updated = element('span', 'status-updated', formatAgo(server.lastChecked));
  updated.dataset.checked = server.lastChecked;
  const footer = element('div', 'status-footer');
  footer.append(updated);

  const card = element('article', 'card');
  card.dataset.state = state;
  card.append(main, footer);
  return card;
}

function renderOnlineMetrics(server: ServerStatus): HTMLElement {
  const meta = element('dl', 'status-meta');

  if (server.players !== null) {
    const max = server.maxPlayers !== null ? ` / ${server.maxPlayers}` : '';
    meta.append(metaItem('users', 'Players', `${server.players}${max}`));
  } else if (server.maxPlayers !== null) {
    meta.append(metaItem('users', 'Slots', String(server.maxPlayers)));
  }
  if (server.version) meta.append(metaItem('tag', 'Version', server.version));
  if (server.map) meta.append(metaItem('map', 'Map', server.map));
  if (server.latencyMs !== null) meta.append(metaItem('gauge-high', 'Ping', `${server.latencyMs} ms`));

  if (meta.childElementCount === 0) {
    const item = element('div');
    item.append(element('dd', 'status-dim', 'Reachable'));
    meta.append(item);
  }
  return meta;
}

function metaItem(icon: string, label: string, value: string): HTMLElement {
  const term = element('dt');
  term.innerHTML = `<svg class="icon" aria-hidden="true"><use href="/icons.svg#${icon}" /></svg>`;
  term.append(` ${label}`);

  const item = element('div');
  item.append(term, element('dd', '', value));
  return item;
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  text = '',
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = text;
  return node;
}

function formatAgo(iso: string): string {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 5) return 'just now';
  if (seconds < 60) return `${seconds} s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  return `${hours} h ago`;
}
