import { useEffect, useRef, useState } from 'react';
import type { WorkshopForm } from '../types/form.ts';

interface UseRealtimeFormOptions {
  formId: string | null;
  clientId: string;
  onRemoteUpdate: (updatedForm: WorkshopForm) => void;
}

const HEARTBEAT_INTERVAL_MS = 25_000;
const MAX_RECONNECT_DELAY_MS = 30_000;

export function useRealtimeForm({
  formId,
  clientId,
  onRemoteUpdate,
}: UseRealtimeFormOptions) {
  const [activeUsers, setActiveUsers] = useState(1);
  const [connected, setConnected] = useState(false);
  const onRemoteUpdateRef = useRef(onRemoteUpdate);
  onRemoteUpdateRef.current = onRemoteUpdate;

  useEffect(() => {
    if (!formId) return;

    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let heartbeatTimer: number | null = null;
    let closedByCleanup = false;
    let attempt = 0;

    const clearTimers = () => {
      if (reconnectTimer) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (heartbeatTimer) {
        window.clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
    };

    const connect = () => {
      if (closedByCleanup) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws?formId=${encodeURIComponent(formId)}`;
      try {
        ws = new WebSocket(url);
      } catch {
        return;
      }

      ws.onopen = () => {
        attempt = 0;
        setConnected(true);
        heartbeatTimer = window.setInterval(() => {
          if (ws?.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ event: 'ping' }));
          }
        }, HEARTBEAT_INTERVAL_MS);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.event === 'presence' && typeof msg.activeUsers === 'number') {
            setActiveUsers(Math.max(1, msg.activeUsers));
          } else if (
            msg.event === 'form_updated' &&
            msg.data &&
            msg.changedBy !== clientId
          ) {
            onRemoteUpdateRef.current(msg.data as WorkshopForm);
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (heartbeatTimer) {
          window.clearInterval(heartbeatTimer);
          heartbeatTimer = null;
        }
        if (!closedByCleanup) {
          // Exponential backoff with jitter to avoid reconnect storms.
          const delay = Math.min(
            MAX_RECONNECT_DELAY_MS,
            1_000 * 2 ** Math.min(attempt, 5)
          );
          attempt += 1;
          reconnectTimer = window.setTimeout(
            connect,
            delay + Math.floor(Math.random() * 400)
          );
        }
      };

      ws.onerror = () => {
        ws?.close();
      };
    };

    connect();

    return () => {
      closedByCleanup = true;
      clearTimers();
      ws?.close();
    };
  }, [formId, clientId]);

  return { activeUsers, connected };
}
