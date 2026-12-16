import { useEffect, useRef, useState } from 'react';
import type { WorkshopForm } from '../types/form.ts';

interface UseRealtimeFormOptions {
  formId: string | null;
  clientId: string;
  onRemoteUpdate: (updatedForm: WorkshopForm) => void;
}

const HEARTBEAT_INTERVAL_MS = 25_000;
const MAX_RECONNECT_DELAY_MS = 30_000;
const MAX_INITIAL_WS_FAILS = 2;
const POLL_INTERVAL_MS = 12_000;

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
    let pollTimer: number | null = null;
    let closedByCleanup = false;
    let openedOnce = false;
    let attempt = 0;
    let lastRemoteUpdatedAt = '';

    const clearTimers = () => {
      if (reconnectTimer) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (heartbeatTimer) {
        window.clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
      if (pollTimer) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
    };

    const startPollingFallback = () => {
      if (pollTimer || closedByCleanup) return;
      const pollOnce = async () => {
        if (closedByCleanup || document.visibilityState !== 'visible' || !navigator.onLine) {
          return;
        }
        try {
          const res = await fetch(`/api/form/${encodeURIComponent(formId)}`);
          if (!res.ok) return;
          const json = await res.json();
          const remote = json?.data as WorkshopForm | undefined;
          if (remote?.updatedAt && remote.updatedAt !== lastRemoteUpdatedAt) {
            if (lastRemoteUpdatedAt !== '') {
              onRemoteUpdateRef.current(remote);
            }
            lastRemoteUpdatedAt = remote.updatedAt;
          }
        } catch {
          // ignore transient network errors
        }
      };
      void pollOnce();
      pollTimer = window.setInterval(() => void pollOnce(), POLL_INTERVAL_MS);
    };

    const connect = () => {
      if (closedByCleanup) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws?formId=${encodeURIComponent(formId)}`;
      try {
        ws = new WebSocket(url);
      } catch {
        startPollingFallback();
        return;
      }

      ws.onopen = () => {
        openedOnce = true;
        attempt = 0;
        setConnected(true);
        if (pollTimer) {
          window.clearInterval(pollTimer);
          pollTimer = null;
        }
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
            const remote = msg.data as WorkshopForm;
            if (remote.updatedAt) lastRemoteUpdatedAt = remote.updatedAt;
            onRemoteUpdateRef.current(remote);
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
        if (closedByCleanup) return;

        attempt += 1;
        // On serverless hosts (e.g. Vercel) without /ws, fall back to lightweight polling.
        if (!openedOnce && attempt >= MAX_INITIAL_WS_FAILS) {
          startPollingFallback();
          return;
        }

        const delay = Math.min(
          MAX_RECONNECT_DELAY_MS,
          1_000 * 2 ** Math.min(attempt, 5)
        );
        reconnectTimer = window.setTimeout(
          connect,
          delay + Math.floor(Math.random() * 400)
        );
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
