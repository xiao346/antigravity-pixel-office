/**
 * Near-Zero-Latency OS File Watcher (fs.watch) for Antigravity transcripts & swarm boards.
 * Fires subscribers within ~25ms of any byte appended to transcript.jsonl / board.jsonl / members.json.
 * Enforces an LRU cap (16 active conversation watch slots) so long-running sessions never leak OS handles.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  invalidateRecentConversationsCache,
  swarmDirFor,
  touchConversationActivity,
  transcriptPathFor,
} from './discovery.mjs';

const MAX_WATCHED_CONVS = 24;

export class RealtimeOfficeWatcher {
  constructor(collector) {
    this.collector = collector;
    this.rootWatchers = new Map(); // brainDirPath -> FSWatcher (pinned)
    this.convWatchers = new Map(); // convId -> { watchers: FSWatcher[], watchedDirs: Set<string>, hasSwarmDir: boolean }
    this.listeners = new Set(); // fn(rev)
    this.rev = 1;
    this.debounceTimer = null;
    this.heartbeat = null;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    if (this.listeners.size === 1) {
      this.start();
    }
    return () => {
      this.listeners.delete(fn);
      if (this.listeners.size === 0) {
        this.stop();
      }
    };
  }

  start() {
    this.syncWatches();
    // Low-overhead 30s fallback resync (new brain/ folders are picked up immediately via brain/ fs.watch!)
    this.heartbeat = setInterval(() => this.syncWatches(), 30_000);
    if (typeof this.heartbeat.unref === 'function') this.heartbeat.unref();
  }

  stop() {
    if (this.heartbeat) clearInterval(this.heartbeat);
    this.heartbeat = null;
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = null;
    for (const w of this.rootWatchers.values()) {
      try { w.close(); } catch {}
    }
    this.rootWatchers.clear();
    for (const entry of this.convWatchers.values()) {
      for (const w of entry.watchers) {
        try { w.close(); } catch {}
      }
    }
    this.convWatchers.clear();
  }

  bump(reason = 'fs') {
    if (this.debounceTimer) return;
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      this.rev++;
      for (const fn of this.listeners) {
        try { fn(this.rev, reason); } catch {}
      }
    }, 25);
  }

  _watchBrainRoot(dirPath) {
    if (!dirPath || this.rootWatchers.has(dirPath)) return;
    try {
      if (!fs.existsSync(dirPath)) return;
      const watcher = fs.watch(dirPath, { persistent: false }, () => {
        invalidateRecentConversationsCache();
        this.bump('brain_dir');
      });
      watcher.on('error', () => {
        try { watcher.close(); } catch {}
        this.rootWatchers.delete(dirPath);
      });
      this.rootWatchers.set(dirPath, watcher);
    } catch {
      // ignore unwatched path
    }
  }

  _watchConv(convId, dirs) {
    if (!convId) return;
    let entry = this.convWatchers.get(convId);
    if (entry) {
      // Refresh LRU order
      this.convWatchers.delete(convId);
      this.convWatchers.set(convId, entry);
      // Fast exit when both logs/ and swarm/ are already watched
      if (entry.hasSwarmDir) return;
    } else {
      entry = { watchers: [], watchedDirs: new Set(), hasSwarmDir: false };
    }

    for (const appData of dirs) {
      const candidates = [
        { dirPath: path.dirname(transcriptPathFor(appData, convId)), kind: 'logs' },
        { dirPath: swarmDirFor(appData, convId), kind: 'swarm' },
      ];
      for (const { dirPath, kind } of candidates) {
        if (entry.watchedDirs.has(dirPath)) continue;
        try {
          if (!fs.existsSync(dirPath)) continue;
          const watcher = fs.watch(dirPath, { persistent: false }, (_eventType, filename) => {
            const name = filename ? String(filename) : '';
            if (!name || /\.(jsonl|json)$/i.test(name)) {
              if (kind === 'swarm') {
                // Roster or board updated (new/killed/paused/resumed worker): refresh Swarm index immediately!
                invalidateRecentConversationsCache();
              } else {
                // O(1) incremental activity timestamp bump so Swarm Coordinator stays at recent[0]!
                touchConversationActivity(convId, Date.now());
              }
              this.bump(name || kind);
            }
          });
          watcher.on('error', () => {
            try { watcher.close(); } catch {}
            entry.watchedDirs.delete(dirPath);
            if (kind === 'swarm') entry.hasSwarmDir = false;
          });
          entry.watchers.push(watcher);
          entry.watchedDirs.add(dirPath);
          if (kind === 'swarm') entry.hasSwarmDir = true;
        } catch {
          // ignore unwatched path
        }
      }
    }

    if (entry.watchers.length > 0 && !this.convWatchers.has(convId)) {
      this.convWatchers.set(convId, entry);
      while (this.convWatchers.size > MAX_WATCHED_CONVS) {
        const oldestKey = this.convWatchers.keys().next().value;
        const oldestEntry = this.convWatchers.get(oldestKey);
        this.convWatchers.delete(oldestKey);
        for (const w of oldestEntry?.watchers || []) {
          try { w.close(); } catch {}
        }
      }
    }
  }

  /**
   * Ensure watches cover brain/ roots + active/recent conversation log & swarm dirs (LRU capped).
   */
  syncWatches(extraConvIds = []) {
    const dirs = this.collector.getAppDataDirs();
    for (const appData of dirs) {
      this._watchBrainRoot(path.join(appData, 'brain'));
    }

    const recent = this.collector.listSessions(8);
    const targetIds = new Set([...recent.map((r) => r.id), ...extraConvIds.filter(Boolean)]);
    for (const convId of targetIds) {
      this._watchConv(convId, dirs);
    }
  }

  ensureConversationWatched(convId, childIds = []) {
    const dirs = this.collector.getAppDataDirs();
    if (convId) {
      const entry = this.convWatchers.get(convId);
      // Always re-check primary conv if swarm/ wasn't attached yet (handles /swarm launched mid-chat!)
      if (!entry || !entry.hasSwarmDir) {
        this._watchConv(convId, dirs);
      }
    }
    const missingChildren = childIds.filter((id) => id && !this.convWatchers.has(id));
    if (missingChildren.length > 0) {
      for (const cid of missingChildren) {
        this._watchConv(cid, dirs);
      }
    }
  }
}
