// WebSocket API — authenticated connection
const WS_URL = import.meta.env.DEV
  ? "ws://localhost:3456"
  : `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}`;

let ws: WebSocket | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let authToken: string | null = null;
let authenticated = false;
const pendingMessages: unknown[] = [];

export function setAuthToken(token: string | null): void {
  authToken = token;
  authenticated = false;
  if (token) {
    if (ws?.readyState === WebSocket.OPEN) {
      // Re-authenticate on existing connection
      ws.send(JSON.stringify({ type: "authenticate", token }));
    } else {
      connectWebSocket();
    }
  } else {
    // Logout — close WS
    ws?.close();
    ws = null;
  }
}

export function connectWebSocket(): void {
  if (ws?.readyState === WebSocket.OPEN || ws?.readyState === WebSocket.CONNECTING) return;

  ws = new WebSocket(WS_URL);

  ws.onopen = () => {
    console.log("Connected to server");
    if (authToken) {
      ws?.send(JSON.stringify({ type: "authenticate", token: authToken }));
    }
  };

  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);

    // Track auth state internally
    if (data.type === "authenticated") {
      authenticated = true;
      // Send webviewReady to get initial data
      ws?.send(JSON.stringify({ type: "webviewReady" }));
      // Flush queued messages
      while (pendingMessages.length > 0) {
        const m = pendingMessages.shift();
        ws?.send(JSON.stringify(m));
      }
    } else if (data.type === "authError") {
      authenticated = false;
      localStorage.removeItem("pixel-agents-token");
    }

    window.dispatchEvent(new MessageEvent("message", { data }));
  };

  ws.onclose = () => {
    authenticated = false;
    if (authToken) {
      reconnectTimer = setTimeout(connectWebSocket, 2000);
    }
  };

  ws.onerror = () => ws?.close();
}

export function sendMessage(msg: unknown): void {
  if (ws?.readyState === WebSocket.OPEN && authenticated) {
    ws.send(JSON.stringify(msg));
  } else {
    // Queue until authenticated
    pendingMessages.push(msg);
  }
}

export function cleanup(): void {
  if (reconnectTimer) clearTimeout(reconnectTimer);
  ws?.close();
}
