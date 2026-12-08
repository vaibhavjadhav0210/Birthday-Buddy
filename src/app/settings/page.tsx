'use client';

import React, { useState } from 'react';
import {
  Bell,
  Database,
  Download,
  LogOut,
  Palette,
  Sparkles,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { useBirthdayBuddy } from '@/context/birthday-context';
import { exportBackupPayload } from '@/lib/storage/local-store';
import {
  downloadTextFile,
  generateIcsCalendar,
  peopleToCsv,
} from '@/lib/utils';
import type { AccentColor, BirthdayBuddyBackup, ThemeMode } from '@/types';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Input,
  Modal,
  Select,
} from '@/components/ui/primitives';

const TIMEZONES = [
  'Asia/Kolkata',
  'UTC',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Dubai',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];

const REMINDER_PRESETS = [30, 14, 7, 3, 1, 0];

export default function SettingsPage() {
  const {
    mode,
    user,
    settings,
    people,
    reminderPreferences,
    giftIdeas,
    birthdayWishes,
    notifications,
    hasDemoData,
    updateSettings,
    removeDemoData,
    restoreDemoData,
    importBackup,
    importPeopleFromCsv,
    clearAllData,
    signOut,
    showToast,
  } = useBirthdayBuddy();

  const [displayName, setDisplayName] = useState(settings.displayName);
  const [budget, setBudget] = useState(String(settings.monthlyGiftBudget));
  const [currency, setCurrency] = useState(settings.currencySymbol);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const toggleDefaultDay = async (day: number) => {
    const set = new Set(settings.defaultReminderDays);
    if (set.has(day)) {
      set.delete(day);
    } else {
      set.add(day);
    }
    await updateSettings({
      defaultReminderDays: Array.from(set).sort((a, b) => b - a),
    });
  };

  const handleExportJson = () => {
    const payload = exportBackupPayload({
      initialized: true,
      settings,
      people,
      reminderPreferences,
      giftIdeas,
      birthdayWishes,
      notifications,
    });
    downloadTextFile(
      `birthday-buddy-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    showToast('JSON backup downloaded!', undefined, 'success');
  };

  const handleExportCsv = () => {
    const csv = peopleToCsv(people);
    downloadTextFile(
      `birthday-buddy-people-${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
    showToast('CSV exported!', undefined, 'success');
  };

  const handleExportIcs = () => {
    const ics = generateIcsCalendar(people, settings.timezone);
    downloadTextFile('birthday-buddy-calendar.ics', ics, 'text/calendar');
    showToast('ICS calendar exported!', undefined, 'success');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BirthdayBuddyBackup;
      await importBackup(parsed);
    } catch (err) {
      showToast(
        'Restore failed',
        err instanceof Error ? err.message : 'Invalid JSON backup',
        'error'
      );
    }
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const count = await importPeopleFromCsv(text);
      showToast(`Imported ${count} people from CSV!`, undefined, 'success');
    } catch (err) {
      showToast(
        'CSV import failed',
        err instanceof Error ? err.message : 'Check CSV columns',
        'error'
      );
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings & Personalization</h1>
        <p className="text-sm text-[#6b5f85] dark:text-violet-300/80">
          Customize appearance, timezone, reminders, and manage backups.
        </p>
      </div>

      {/* Profile & Account */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-violet-600" />
            <h2 className="text-base font-bold">Profile & Storage Mode</h2>
          </div>
          <Badge variant={mode === 'supabase' ? 'emerald' : 'lavender'}>
            {mode === 'supabase' ? 'Supabase Cloud' : 'Local Development Mode'}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Your Display Name
              </label>
              <div className="flex gap-2">
                <Input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your name"
                />
                <Button
                  size="sm"
                  onClick={() => updateSettings({ displayName: displayName.trim() || 'Friend' })}
                >
                  Save
                </Button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Timezone
              </label>
              <Select
                value={settings.timezone}
                onChange={(e) => updateSettings({ timezone: e.target.value })}
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {mode === 'supabase' && user && (
            <div className="flex items-center justify-between pt-2 border-t border-[#f0ebfc] dark:border-[#2e2447]">
              <span className="text-xs text-[#6b5f85]">
                Signed in as <strong>{user.email}</strong>
              </span>
              <Button size="sm" variant="outline" onClick={signOut}>
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Appearance & Celebrations */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-pink-500" />
            <h2 className="text-base font-bold">Appearance & Celebrations</h2>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Theme</label>
              <Select
                value={settings.theme}
                onChange={(e) =>
                  updateSettings({ theme: e.target.value as ThemeMode })
                }
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
                <option value="system">System</option>
              </Select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Accent Color
              </label>
              <Select
                value={settings.accentColor}
                onChange={(e) =>
                  updateSettings({ accentColor: e.target.value as AccentColor })
                }
              >
                <option value="lavender">Lavender (Default)</option>
                <option value="rose">Rose Pink</option>
                <option value="violet">Deep Violet</option>
                <option value="indigo">Indigo</option>
                <option value="emerald">Emerald</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Monthly Gift Budget & Currency
              </label>
              <div className="flex gap-2">
                <Input
                  className="w-16"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                />
                <Input
                  type="number"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                />
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    updateSettings({
                      currencySymbol: currency || '₹',
                      monthlyGiftBudget: Number(budget) || 5000,
                    })
                  }
                >
                  Update
                </Button>
              </div>
            </div>

            <div className="flex flex-col justify-center gap-2.5">
              <label className="inline-flex items-center justify-between text-sm cursor-pointer">
                <span>Birthday Confetti Animation</span>
                <input
                  type="checkbox"
                  checked={settings.confettiEnabled}
                  onChange={(e) =>
                    updateSettings({ confettiEnabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-violet-600"
                />
              </label>
              <label className="inline-flex items-center justify-between text-sm cursor-pointer">
                <span>Notification Sound</span>
                <input
                  type="checkbox"
                  checked={settings.soundEnabled}
                  onChange={(e) =>
                    updateSettings({ soundEnabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-violet-600"
                />
              </label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Default Reminder Settings */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-violet-600" />
            <h2 className="text-base font-bold">Default Reminder Schedule</h2>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-xs font-semibold mb-2">
              Default Advance Reminder Intervals
            </p>
            <div className="flex flex-wrap gap-2">
              {REMINDER_PRESETS.map((day) => {
                const active = settings.defaultReminderDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDefaultDay(day)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer transition ${
                      active
                        ? 'bg-violet-600 text-white border-violet-600'
                        : 'bg-white dark:bg-[#140f21] border-[#e2d8fa] dark:border-[#372b54] text-[#6b5f85]'
                    }`}
                  >
                    {day === 0
                      ? 'On the Birthday'
                      : day === 1
                      ? '1 day before'
                      : `${day} days before`}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="max-w-xs">
            <label className="block text-xs font-semibold mb-1.5">
              Default Notification Time
            </label>
            <Input
              type="time"
              value={settings.defaultNotificationTime}
              onChange={(e) =>
                updateSettings({ defaultNotificationTime: e.target.value })
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Data Export, Import & Demo Controls */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-violet-600" />
            <h2 className="text-base font-bold">Data Export, Backup & Demo Data</h2>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap gap-2.5">
            <Button variant="outline" size="sm" onClick={handleExportCsv}>
              <Download className="h-3.5 w-3.5" />
              Export People (CSV)
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportJson}>
              <Download className="h-3.5 w-3.5" />
              Export Full Backup (JSON)
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportIcs}>
              <Download className="h-3.5 w-3.5" />
              Export Calendar (.ICS)
            </Button>
          </div>

          <div className="flex flex-wrap gap-3 pt-2 border-t border-[#f0ebfc] dark:border-[#2e2447]">
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#e2d8fa] dark:border-[#372b54] text-xs font-medium cursor-pointer hover:bg-violet-50 dark:hover:bg-violet-950/40">
              <Upload className="h-3.5 w-3.5 text-violet-600" />
              Restore JSON Backup
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleImportJson}
              />
            </label>

            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#e2d8fa] dark:border-[#372b54] text-xs font-medium cursor-pointer hover:bg-violet-50 dark:hover:bg-violet-950/40">
              <Upload className="h-3.5 w-3.5 text-pink-600" />
              Import People from CSV
              <input
                type="file"
                accept=".csv"
                className="hidden"
                onChange={handleImportCsv}
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#f0ebfc] dark:border-[#2e2447]">
            <div className="flex flex-wrap gap-2">
              {hasDemoData ? (
                <Button variant="secondary" size="sm" onClick={removeDemoData}>
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove All Demo Data
                </Button>
              ) : (
                <Button variant="secondary" size="sm" onClick={restoreDemoData}>
                  <Sparkles className="h-3.5 w-3.5" />
                  Load Sample Demo Data
                </Button>
              )}
            </div>

            <Button
              variant="danger"
              size="sm"
              onClick={() => setConfirmClearOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear All Local Data
            </Button>
          </div>
        </CardContent>
      </Card>

      <Modal
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        title="Clear All Birthday Buddy Data?"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#5b4f75] dark:text-violet-200">
            This will remove all people, gifts, wishes, and notification history. Consider exporting a JSON backup first.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmClearOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                await clearAllData();
                setConfirmClearOpen(false);
              }}
            >
              Yes, Clear Everything
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
