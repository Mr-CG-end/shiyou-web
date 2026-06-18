'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { SyDialog } from '@/components/ui/SyDialog';
import { appCopy } from '@/content/copy';
import type { Notification } from '@/content/mock/notifications';
import { getUnreadNotificationCount } from '@/libs/api/notifications';
import { clearSession, restoreSession, subscribeSessionClear } from '@/libs/auth/session';
import { buildNotificationsWsUrl, parseNotificationWsMessage } from '@/libs/notifications/ws';
import { useNotifications } from './NotificationsContext';

const RECONNECT_DELAY_MS = 3000;

export function shouldRefreshUnreadBaseline(params: {
  hasAuthChecked: boolean;
  isAuthenticated: boolean;
}): boolean {
  return params.hasAuthChecked && params.isAuthenticated;
}

type NotificationAuthStateActions = {
  setHasAuthChecked: (value: boolean) => void;
  setIsAuthenticated: (value: boolean) => void;
  setItems: (value: readonly Notification[]) => void;
  setSessionToken: (value: string | null) => void;
  setUnreadCount: (value: number) => void;
};

export function resetNotificationAuthState(actions: NotificationAuthStateActions): void {
  actions.setHasAuthChecked(true);
  actions.setIsAuthenticated(false);
  actions.setItems([]);
  actions.setSessionToken(null);
  actions.setUnreadCount(0);
}

type AccountAlert =
  | {
      type: 'ban_alert';
      message: string;
      reason?: string;
      until?: string | null;
    }
  | {
      type: 'account_changed';
      message: string;
    };

export function NotificationsRealtimeBridge() {
  const router = useRouter();
  const {
    hasAuthChecked,
    isAuthenticated,
    setHasAuthChecked,
    setIsAuthenticated,
    setItems,
    setUnreadCount,
  } = useNotifications();
  const [accountAlert, setAccountAlert] = useState<AccountAlert | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let disposed = false;

    async function restoreAuthState() {
      const session = await restoreSession();
      if (disposed || session === null) {
        if (!disposed) {
          resetNotificationAuthState({
            setHasAuthChecked,
            setIsAuthenticated,
            setItems,
            setSessionToken,
            setUnreadCount,
          });
        }
        return;
      }
      setHasAuthChecked(true);
      setIsAuthenticated(true);
      setSessionToken(session.token);
    }

    void restoreAuthState();

    return () => {
      disposed = true;
    };
  }, [setHasAuthChecked, setIsAuthenticated, setItems, setUnreadCount]);

  useEffect(
    () =>
      subscribeSessionClear(() => {
        resetNotificationAuthState({
          setHasAuthChecked,
          setIsAuthenticated,
          setItems,
          setSessionToken,
          setUnreadCount,
        });
      }),
    [setHasAuthChecked, setIsAuthenticated, setItems, setUnreadCount],
  );

  useEffect(() => {
    let active = true;

    async function refreshUnreadBaseline() {
      const result = await getUnreadNotificationCount();
      if (active && result.ok) {
        setUnreadCount(result.data);
      }
    }

    if (shouldRefreshUnreadBaseline({ hasAuthChecked, isAuthenticated })) {
      void refreshUnreadBaseline();
    }

    return () => {
      active = false;
    };
  }, [hasAuthChecked, isAuthenticated, setUnreadCount]);

  useEffect(() => {
    let disposed = false;
    let shouldReconnect = true;

    function connect() {
      if (sessionToken === null) {
        return;
      }

      const url = buildNotificationsWsUrl({
        token: sessionToken,
        locationOrigin: window.location.origin,
      });
      if (url === null) {
        return;
      }

      let socket: WebSocket;
      try {
        socket = new WebSocket(url);
      } catch {
        if (!disposed && shouldReconnect) {
          reconnectTimerRef.current = setTimeout(() => {
            connect();
          }, RECONNECT_DELAY_MS);
        }
        return;
      }
      socketRef.current = socket;

      socket.addEventListener('message', (event) => {
        if (typeof event.data !== 'string') {
          return;
        }

        const message = parseNotificationWsMessage(event.data);
        if (message === null) {
          return;
        }

        if (message.type === 'unread_count') {
          setUnreadCount(message.count);
          if (window.location.pathname === '/notifications') {
            window.dispatchEvent(new CustomEvent('shiyou-notifications-reload'));
          }
          return;
        }

        shouldReconnect = false;
        clearSession();
        resetNotificationAuthState({
          setHasAuthChecked,
          setIsAuthenticated,
          setItems,
          setSessionToken,
          setUnreadCount,
        });
        socket.close();

        if (message.type === 'ban_alert') {
          setAccountAlert({
            type: 'ban_alert',
            message: message.message ?? appCopy.accountAlert.banFallbackMessage,
            reason: message.reason,
            until: message.until,
          });
          return;
        }

        setAccountAlert({
          type: 'account_changed',
          message: message.message ?? appCopy.accountAlert.changeFallbackMessage,
        });
      });

      socket.addEventListener('close', () => {
        if (disposed || !shouldReconnect) {
          return;
        }
        reconnectTimerRef.current = setTimeout(() => {
          connect();
        }, RECONNECT_DELAY_MS);
      });
    }

    connect();

    return () => {
      disposed = true;
      shouldReconnect = false;
      if (reconnectTimerRef.current !== null) {
        clearTimeout(reconnectTimerRef.current);
      }
      const currentSocket = socketRef.current;
      if (currentSocket) {
        currentSocket.close();
      }
    };
  }, [sessionToken, setHasAuthChecked, setIsAuthenticated, setItems, setUnreadCount]);

  function handleConfirm() {
    setAccountAlert(null);
    router.replace('/login');
  }

  const isBanAlert = accountAlert?.type === 'ban_alert';
  const title = isBanAlert ? appCopy.accountAlert.banTitle : appCopy.accountAlert.changeTitle;
  let untilDisplay: string | undefined;
  if (accountAlert?.type === 'ban_alert') {
    untilDisplay =
      accountAlert.until === null ? appCopy.accountAlert.permanentUntil : accountAlert.until;
  }

  return (
    <SyDialog
      dismissible={false}
      onClose={handleConfirm}
      open={accountAlert !== null}
      primaryAction={{
        label: appCopy.accountAlert.confirm,
        onClick: handleConfirm,
        tone: isBanAlert ? 'danger' : 'primary',
      }}
      title={title}
    >
      {accountAlert ? (
        <div className="space-y-3 text-sm leading-6 text-sy-text">
          <p className="text-sy-text-secondary">{accountAlert.message}</p>
          {accountAlert.type === 'ban_alert' && (accountAlert.reason || untilDisplay) ? (
            <dl className="space-y-2">
              {accountAlert.reason ? (
                <div className="flex gap-2">
                  <dt className="shrink-0 text-sy-text-secondary">
                    {appCopy.accountAlert.reasonLabel}
                  </dt>
                  <dd className="flex-1">{accountAlert.reason}</dd>
                </div>
              ) : null}
              {untilDisplay ? (
                <div className="flex gap-2">
                  <dt className="shrink-0 text-sy-text-secondary">
                    {appCopy.accountAlert.untilLabel}
                  </dt>
                  <dd className="flex-1">{untilDisplay}</dd>
                </div>
              ) : null}
            </dl>
          ) : null}
        </div>
      ) : null}
    </SyDialog>
  );
}
