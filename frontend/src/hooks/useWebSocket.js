import { useEffect, useRef, useState, useCallback } from "react";

/**
 * useWebSocket — manages a WebSocket connection to the api-gateway.
 * Auto-reconnects on disconnect (up to maxRetries).
 */
export function useWebSocket({ url, onMessage, enabled = true, maxRetries = 5 } = {}) {
  const [status, setStatus]   = useState("idle"); // idle | connecting | open | closed | error
  const wsRef   = useRef(null);
  const retries = useRef(0);
  const timerRef = useRef(null);

  const connect = useCallback(() => {
    if (!url || !enabled) return;
    setStatus("connecting");

    const token = localStorage.getItem("hc_token");
    const wsUrl = url.startsWith("ws") ? url : `ws://localhost:5000/ws?token=${token}`;

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setStatus("open");
      retries.current = 0;
    };

    ws.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        onMessage?.(data);
      } catch {}
    };

    ws.onclose = () => {
      setStatus("closed");
      if (retries.current < maxRetries) {
        const delay = Math.min(1000 * 2 ** retries.current, 30000);
        retries.current += 1;
        timerRef.current = setTimeout(connect, delay);
      }
    };

    ws.onerror = () => setStatus("error");
  }, [url, enabled, onMessage, maxRetries]);

  useEffect(() => {
    connect();
    return () => {
      clearTimeout(timerRef.current);
      wsRef.current?.close();
    };
  }, [connect]);

  const send = useCallback((payload) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  return { status, send };
}
