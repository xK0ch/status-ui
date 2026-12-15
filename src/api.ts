export interface ServerStatus {
  id: string;
  name: string;
  online: boolean;
  expectedOnline: boolean;
  players: number | null;
  maxPlayers: number | null;
  version: string | null;
  map: string | null;
  motd: string | null;
  latencyMs: number | null;
  error: string | null;
  lastChecked: string;
}

export type ConnectionState = 'connecting' | 'live' | 'reconnecting';

const LOCAL_BACKEND_ORIGIN = 'http://localhost:8080';
const SAME_ORIGIN_AS_PAGE = '';
const API_ORIGIN = import.meta.env.DEV ? LOCAL_BACKEND_ORIGIN : SAME_ORIGIN_AS_PAGE;
const STREAM_URL = `${API_ORIGIN}/api/status/stream`;
const RETRY_AFTER_HTTP_ERROR_MS = 5_000;

export function connectStatus(
  onData: (servers: ServerStatus[]) => void,
  onConnection: (state: ConnectionState) => void,
): void {
  const source = new EventSource(STREAM_URL);
  source.addEventListener('open', () => onConnection('live'));
  source.addEventListener('status', (event) => onData(JSON.parse(event.data)));
  source.addEventListener('error', () => {
    onConnection('reconnecting');
    if (source.readyState === EventSource.CLOSED) {
      setTimeout(() => connectStatus(onData, onConnection), RETRY_AFTER_HTTP_ERROR_MS);
    }
  });
}
