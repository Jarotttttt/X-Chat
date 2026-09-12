import { getDefaultSettings } from './providers.js';

const SETTINGS_KEY = 'xchat_settings';
const SESSIONS_KEY = 'xchat_sessions';

function isClient() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function loadSettings() {
  if (!isClient()) return getDefaultSettings();
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...getDefaultSettings(), ...JSON.parse(raw) } : getDefaultSettings();
  } catch {
    return getDefaultSettings();
  }
}

export function saveSettings(settings) {
  if (!isClient()) return;
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.error('Failed saving settings to localStorage', err);
  }
}

export function loadSessions() {
  if (!isClient()) return [];
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSessions(sessions) {
  if (!isClient()) return;
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch (err) {
    console.error('Failed saving sessions to localStorage', err);
  }
}

export function createNewSession(title = 'New Chat') {
  return {
    id: `session_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    title,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: []
  };
}

export function deleteSession(id) {
  const sessions = loadSessions();
  const filtered = sessions.filter((s) => s.id !== id);
  saveSessions(filtered);
  return filtered;
}

export function renameSession(id, title) {
  const sessions = loadSessions();
  const idx = sessions.findIndex((s) => s.id === id);
  if (idx === -1) return sessions;
  sessions[idx] = { ...sessions[idx], title: title.trim() || 'Untitled Chat', updatedAt: Date.now() };
  saveSessions(sessions);
  return sessions;
}

/** Remove every stored conversation AND credential. Returns fresh defaults. */
export function clearAllData() {
  if (!isClient()) return [];
  try {
    localStorage.removeItem(SESSIONS_KEY);
    localStorage.removeItem(SETTINGS_KEY);
  } catch (err) {
    console.error('Failed clearing local data', err);
  }
  return [];
}

/** Download every conversation + settings as a JSON file (keys included). */
export function exportAllData() {
  if (!isClient()) return;
  const payload = {
    exportedAt: new Date().toISOString(),
    settings: loadSettings(),
    sessions: loadSessions()
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `xchat-export-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
