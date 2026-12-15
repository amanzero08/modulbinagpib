import { useEffect, useRef, useState } from 'react';
import type { WorkshopForm } from '../types/form.ts';

interface UseRealtimeFormOptions {
  formId: string | null;
  clientId: string;
  onRemoteUpdate: (updatedForm: WorkshopForm) => void;
}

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
    let closedByCleanup = false;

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
        setConnected(true);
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
        if (!closedByCleanup) {
          reconnectTimer = window.setTimeout(connect, 3500);
        }
      };

      ws.onerror = () => {
        ws?.close();
      };
    };

    connect();

    return () => {
      closedByCleanup = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, [formId, clientId]);

  return { activeUsers, connected };
}
