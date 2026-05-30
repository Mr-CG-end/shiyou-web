'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { SyDialog } from '@/components/ui/SyDialog';
import { appCopy } from '@/content/copy';
import { getUnreadNotificationCount } from '@/libs/api/notifications';
import { clearSession, restoreSession } from '@/libs/auth/session';
import { buildNotificationsWsUrl, parseNotificationWsMessage } from '@/libs/notifications/ws';
import { useNotifications } from './NotificationsContext';

const RECONNECT_DELAY_MS = 3000;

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
  const { setHasAuthChecked, setIsAuthenticated, setItems, setUnreadCount } = useNotifications();
  const [accountAlert, setAccountAlert] = useState<AccountAlert | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let disposed = false;
    let shouldReconnect = true;

    async function refreshUnreadBaseline() {
      const result = await getUnreadNotificationCount();
      if (!disposed && result.ok) {
        setUnreadCount(result.data);
      }
    }

    async function connect() {
      const session = await restoreSession();
      if (disposed || session === null) {
        if (!disposed) {
          setHasAuthChecked(true);
          setIsAuthenticated(false);
          setItems([]);
          setUnreadCount(0);
        }
        return;
      }
      setHasAuthChecked(true);
      setIsAuthenticated(true);

      await refreshUnreadBaseline();
      if (disposed) {
        return;
      }

      const url = buildNotificationsWsUrl({
        token: session.token,
        locationOrigin: window.location.origin,
      });
      if (url === null) {
        return;
      }

      const socket = new WebSocket(url);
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
          return;
        }

        shouldReconnect = false;
        clearSession();
        setHasAuthChecked(true);
        setIsAuthenticated(false);
        setItems([]);
        setUnreadCount(0);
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
          void connect();
        }, RECONNECT_DELAY_MS);
      });
    }

    void connect();

    return () => {
      disposed = true;
      shouldReconnect = false;
      if (reconnectTimerRef.current !== null) {
        clearTimeout(reconnectTimerRef.current);
      }
      socketRef.current?.close();
    };
  }, [setHasAuthChecked, setIsAuthenticated, setItems, setUnreadCount]);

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
