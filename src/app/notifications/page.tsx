'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  BellRing,
  CheckCheck,
  Info,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useBirthdayBuddy } from '@/context/birthday-context';
import { isWebPushConfigured } from '@/lib/supabase/config';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
} from '@/components/ui/primitives';

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export default function NotificationsPage() {
  const {
    mode,
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    runReminderCheckNow,
    triggerTestNotification,
    showToast,
  } = useBirthdayBuddy();

  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('default');
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [pushSubscribed, setPushSubscribed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      return;
    }
    setPermission(Notification.permission);
  }, []);

  const handleEnableBrowserPush = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showToast('Notifications unsupported', 'This browser does not support Notifications API.', 'error');
      return;
    }

    const result = await Notification.requestPermission();
    setPermission(result);

    if (result !== 'granted') {
      showToast('Permission not granted', `Browser permission is "${result}".`, 'error');
      return;
    }

    // Attempt Web Push subscription if VAPID public key is configured
    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (vapidKey && 'serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidKey),
        });
        const res = await fetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(sub.toJSON()),
        });
        if (res.ok) {
          setPushSubscribed(true);
          showToast('Web Push subscribed!', 'You will receive scheduled push notifications.', 'success');
          return;
        }
      } catch (err) {
        showToast(
          'Push subscription failed',
          err instanceof Error ? err.message : 'Check VAPID configuration',
          'error'
        );
        return;
      }
    }

    showToast(
      'Browser notifications enabled',
      'Local browser alerts are active. Configure VAPID keys + Supabase for background Web Push.',
      'success'
    );
  };

  const handleTest = async () => {
    const res = await triggerTestNotification();
    if (res.browserShown) {
      showToast('Test notification delivered!', 'Check your browser/OS notification tray.', 'success');
    } else {
      showToast(
        'In-app test notification added',
        res.reason || 'Browser OS alert was not shown.',
        'default'
      );
    }
  };

  const handleCheckDue = async () => {
    const count = await runReminderCheckNow();
    if (count > 0) {
      showToast(`${count} new reminder(s) generated`, undefined, 'success');
    } else {
      showToast('No new reminders due right now', 'All due reminders are already logged.');
    }
  };

  const displayed =
    filter === 'unread'
      ? notifications.filter((n) => !n.isRead)
      : notifications;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="text-sm text-[#6b5f85] dark:text-violet-300/80">
            Deduplicated birthday reminder history, browser push setup, and test alerts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleCheckDue}>
            <RefreshCw className="h-3.5 w-3.5" />
            Check Due Reminders
          </Button>
          <Button variant="secondary" size="sm" onClick={handleTest}>
            <BellRing className="h-3.5 w-3.5" />
            Test Notification
          </Button>
          {unreadNotificationCount > 0 && (
            <Button size="sm" onClick={markAllNotificationsRead}>
              <CheckCheck className="h-3.5 w-3.5" />
              Mark All Read
            </Button>
          )}
        </div>
      </div>

      {/* Push Status & Honest Architecture Info */}
      <Card className="p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-bold text-base">Browser Push & Scheduling Status</h2>
              <Badge
                variant={
                  permission === 'granted'
                    ? 'emerald'
                    : permission === 'denied'
                    ? 'rose'
                    : 'amber'
                }
              >
                Permission: {permission}
              </Badge>
              {pushSubscribed && <Badge variant="lavender">Push Subscribed</Badge>}
            </div>
            <p className="text-xs text-[#6b5f85] dark:text-violet-300/80 max-w-2xl flex items-start gap-1.5">
              <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-violet-500" />
              <span>
                {mode === 'local' && !isWebPushConfigured()
                  ? 'Running in Local Development Mode: in-app reminders and local browser notifications work when the app is open. Full background Web Push when the browser is closed requires deploying with Supabase + VAPID keys and the /api/notifications/dispatch cron job.'
                  : 'Server-side scheduled reminders run via /api/notifications/dispatch with duplicate prevention.'}
              </span>
            </p>
          </div>

          {permission !== 'granted' && permission !== 'unsupported' && (
            <Button onClick={handleEnableBrowserPush}>
              <Bell className="h-4 w-4" />
              Enable Browser Notifications
            </Button>
          )}
        </div>
      </Card>

      {/* Notification History */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold">Notification History</h2>
            {unreadNotificationCount > 0 && (
              <Badge variant="pink">{unreadNotificationCount} unread</Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={filter === 'all' ? 'secondary' : 'ghost'}
              onClick={() => setFilter('all')}
            >
              All ({notifications.length})
            </Button>
            <Button
              size="sm"
              variant={filter === 'unread' ? 'secondary' : 'ghost'}
              onClick={() => setFilter('unread')}
            >
              Unread ({unreadNotificationCount})
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {displayed.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-7 w-7" />}
              title="No notifications to display"
              description="Birthday reminders will appear here automatically based on your reminder schedule."
            />
          ) : (
            <div className="space-y-3">
              {displayed.map((n) => (
                <div
                  key={n.id}
                  className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                    n.isRead
                      ? 'border-[#efe9fc] dark:border-[#2e2447] bg-white/60 dark:bg-[#1a1428]/50'
                      : 'border-violet-300 dark:border-violet-700 bg-violet-50/70 dark:bg-violet-950/35'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {!n.isRead && (
                        <span className="h-2 w-2 rounded-full bg-pink-500" />
                      )}
                      <p className="font-semibold text-sm">{n.title}</p>
                      <Badge variant="slate">{n.deliveryStatus}</Badge>
                    </div>
                    <p className="text-xs text-[#5b4f75] dark:text-violet-200/80">
                      {n.body}
                    </p>
                    <p className="text-[11px] text-[#6b5f85] dark:text-violet-300/70">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {n.personId && n.personId !== 'test' && (
                      <Link href={`/people/${n.personId}`}>
                        <Button size="sm" variant="outline">
                          View Profile
                        </Button>
                      </Link>
                    )}
                    {!n.isRead && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => markNotificationRead(n.id)}
                      >
                        Mark Read
                      </Button>
                    )}
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Delete notification"
                      onClick={() => deleteNotification(n.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
