import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Room, Player } from '@codenames/shared';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '../../.data');
const ROOMS_FILE = path.join(DATA_DIR, 'rooms.json');

export interface PersistedRoom extends Room {
  players: Player[];
}

export function loadPersistedRooms(): PersistedRoom[] {
  try {
    if (!fs.existsSync(ROOMS_FILE)) return [];
    const raw = fs.readFileSync(ROOMS_FILE, 'utf8');
    const data = JSON.parse(raw) as PersistedRoom[];
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export function savePersistedRooms(
  rooms: Map<string, Room & { disconnectTimers?: unknown }>,
): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const data = [...rooms.values()].map(({ disconnectTimers: _t, ...room }) => room);
    fs.writeFileSync(ROOMS_FILE, JSON.stringify(data, null, 2));
  } catch (err) {
    console.warn('Failed to persist rooms:', err);
  }
}

export function deletePersistedRooms(): void {
  try {
    if (fs.existsSync(ROOMS_FILE)) fs.unlinkSync(ROOMS_FILE);
  } catch {
    /* ignore */
  }
}
