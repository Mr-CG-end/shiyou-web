import { describe, expect, it } from 'vitest';
import { buildNotificationsWsUrl, parseNotificationWsMessage } from './ws';

describe('notifications websocket helpers', () => {
  it('builds a browser websocket url with token query auth', () => {
    expect(
      buildNotificationsWsUrl({
        token: 'access-token-1',
        apiBaseUrl: 'https://api.example.com',
      }),
    ).toBe('wss://api.example.com/api/v1/ws?token=access-token-1');
  });

  it('does not build a websocket url without an access token', () => {
    expect(
      buildNotificationsWsUrl({
        token: '',
        apiBaseUrl: 'https://api.example.com',
      }),
    ).toBeNull();
  });

  it('parses unread count messages by payload shape', () => {
    expect(
      parseNotificationWsMessage(
        JSON.stringify({
          type: 'anything',
          data: { un_read_count: 7 },
        }),
      ),
    ).toEqual({ type: 'unread_count', count: 7 });
  });

  it('parses account interruption messages', () => {
    expect(
      parseNotificationWsMessage(
        JSON.stringify({
          type: 'ban_alert',
          data: { ban_reason: '违规发布', ban_until: null, message: '账号已被封禁' },
        }),
      ),
    ).toEqual({
      type: 'ban_alert',
      reason: '违规发布',
      until: null,
      message: '账号已被封禁',
    });

    expect(
      parseNotificationWsMessage(
        JSON.stringify({
          type: 'account_changed',
          data: { change_type: 'password', message: '密码已变更' },
        }),
      ),
    ).toEqual({
      type: 'account_changed',
      changeType: 'password',
      message: '密码已变更',
    });
  });
});
