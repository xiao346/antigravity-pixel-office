/**
 * Cross-platform Antigravity brain/ directory discovery (App / CLI / IDE).
 * Strictly read-only: never writes to Antigravity internal directories.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PRODUCT_DIRS = ['antigravity', 'antigravity-cli', 'antigravity-ide'];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f-]{12,}$/i;
const APP_DATA_CACHE_TTL_MS = 60_000;
const RECENT_CACHE_TTL_MS = 15_000;
const SUBAGENT_SCAN_LIMIT = 36;
const SUBAGENT_SCAN_WINDOW_MS = 48 * 60 * 60_000;
const MAX_SWARM_MEMBERS_CACHE = 48;

let appDataCache = { key: null, ts: 0, dirs: [] };
let recentCache = {
  key: null,
  ts: 0,
  results: [],
  allById: new Map(),
  childToOwner: new Map(),
};
const swarmMembersCache = new Map(); // membersPath -> { mtimeMs, size, roster }

export function invalidateRecentConversationsCache() {
  recentCache.ts = 0;
}

export function discoverAppDataDirs(explicitDir) {
  const key = explicitDir || '';
  const now = Date.now();
  if (appDataCache.key === key && now - appDataCache.ts < APP_DATA_CACHE_TTL_MS && appDataCache.dirs.length > 0) {
    return appDataCache.dirs;
  }
  const candidates = [];
  const seen = new Set();

  const add = (dir) => {
    if (!dir) return;
    const resolved = path.resolve(dir);
    if (seen.has(resolved)) return;
    try {
      const brain = path.join(resolved, 'brain');
      if (fs.existsSync(brain) && fs.statSync(brain).isDirectory()) {
        seen.add(resolved);
        candidates.push(resolved);
      }
    } catch {
      // ignore inaccessible paths
    }
  };

  add(explicitDir);
  add(process.env.ANTIGRAVITY_SIDECAR_APP_DATA_DIR);
  add(process.env.ANTIGRAVITY_EXECUTABLE_DATA_DIR);

  const geminiRoot = path.join(os.homedir(), '.gemini');
  for (const name of PRODUCT_DIRS) {
    add(path.join(geminiRoot, name));
  }

  // Fallback: scan any other ~/.gemini/<product>/brain
  try {
    for (const entry of fs.readdirSync(geminiRoot, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        add(path.join(geminiRoot, entry.name));
      }
    }
  } catch {
    // ~/.gemini may not exist on demo machines
  }

  appDataCache = { key, ts: now, dirs: candidates };
  return candidates;
}

export function transcriptPathFor(appDataDir, convId) {
  return path.join(appDataDir, 'brain', convId, '.system_generated', 'logs', 'transcript.jsonl');
}

export function swarmDirFor(appDataDir, convId) {
  return path.join(appDataDir, 'brain', convId, '.system_generated', 'swarm');
}

export function subagentsDirFor(appDataDir, convId) {
  return path.join(appDataDir, 'brain', convId, '.system_generated', 'subagents');
}

/**
 * Cached read for `.system_generated/swarm/members.json`.
 * Only re-parses when file mtimeMs or byte size changes; tolerates transient partial writes.
 */
export function readSwarmMembersCached(membersPath) {
  if (!membersPath) return { exists: false, mtimeMs: 0, roster: null };
  let st;
  try {
    st = fs.statSync(membersPath);
  } catch {
    swarmMembersCache.delete(membersPath);
    return { exists: false, mtimeMs: 0, roster: null };
  }

  const cached = swarmMembersCache.get(membersPath);
  if (cached && cached.mtimeMs === st.mtimeMs && cached.size === st.size) {
    return { exists: true, mtimeMs: st.mtimeMs, roster: cached.roster };
  }

  try {
    const roster = JSON.parse(fs.readFileSync(membersPath, 'utf8'));
    swarmMembersCache.delete(membersPath);
    swarmMembersCache.set(membersPath, { mtimeMs: st.mtimeMs, size: st.size, roster });
    if (swarmMembersCache.size > MAX_SWARM_MEMBERS_CACHE) {
      swarmMembersCache.delete(swarmMembersCache.keys().next().value);
    }
    return { exists: true, mtimeMs: st.mtimeMs, roster };
  } catch {
    // Partial rewrite in flight: fall back to last known good snapshot if any
    return { exists: true, mtimeMs: st.mtimeMs, roster: cached?.roster || null };
  }
}

export function isSwarmMemberKilled(m) {
  if (!m) return true;
  if (m.killed) return true;
  const phase = String(m.phase || '').toUpperCase();
  const desired = String(m.desired_state || '').toUpperCase();
  return phase === 'KILLED' || desired === 'KILLED';
}

export function isSwarmMemberWorkingHint(m) {
  if (!m || isSwarmMemberKilled(m)) return false;
  const phase = String(m.phase || '').toUpperCase();
  if (phase === 'STOPPED') return false;
  const wakeMode = String(m.wake_mode || '').toLowerCase();
  if (wakeMode) return wakeMode === 'working';
  const legacy = String(m.state || m.status || '').toLowerCase();
  return legacy === 'working';
}

function ensureRecentIndex(appDataDirs, forceRefresh = false) {
  const key = appDataDirs.join('|');
  const now = Date.now();
  if (!forceRefresh && recentCache.key === key && now - recentCache.ts < RECENT_CACHE_TTL_MS) {
    return recentCache;
  }

  const allEntries = [];
  const allById = new Map();
  for (const appData of appDataDirs) {
    const brainDir = path.join(appData, 'brain');
    let entries = [];
    try {
      entries = fs.readdirSync(brainDir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const ent of entries) {
      if (!ent.isDirectory() || !UUID_RE.test(ent.name)) continue;
      const convId = ent.name;
      const tPath = transcriptPathFor(appData, convId);
      try {
        const st = fs.statSync(tPath);
        const sDir = swarmDirFor(appData, convId);
        const membersPath = path.join(sDir, 'members.json');
        const hasSwarm = fs.existsSync(membersPath);
        const item = {
          convId,
          appData,
          product: path.basename(appData),
          transcriptPath: tPath,
          rawMtimeMs: st.mtimeMs,
          mtimeMs: st.mtimeMs,
          size: st.size,
          hasSwarm,
          swarmAliveCount: 0,
          swarmWorkingCount: 0,
          swarmMembersMtimeMs: 0,
        };
        const existing = allById.get(convId);
        if (!existing || item.rawMtimeMs > existing.rawMtimeMs) {
          allById.set(convId, item);
        }
      } catch {
        // conversation without transcript yet
      }
    }
  }

  for (const item of allById.values()) {
    allEntries.push(item);
  }

  const childToOwner = new Map(); // childConvId -> { parentConvId, kind: 'swarm' | 'subagent', killed: boolean }

  // 1. Index Swarm members so worker conversations roll up into their Coordinator!
  for (const item of allEntries) {
    if (!item.hasSwarm) continue;
    const sDir = swarmDirFor(item.appData, item.convId);
    const membersPath = path.join(sDir, 'members.json');
    const { exists, mtimeMs: membersMtimeMs, roster } = readSwarmMembersCached(membersPath);
    if (!exists || !roster?.members) continue;

    item.swarmMembersMtimeMs = membersMtimeMs;
    if (membersMtimeMs > item.mtimeMs) item.mtimeMs = membersMtimeMs;

    try {
      const boardSt = fs.statSync(path.join(sDir, 'board.jsonl'));
      if (boardSt.mtimeMs > item.mtimeMs) item.mtimeMs = boardSt.mtimeMs;
    } catch {
      // board.jsonl may not exist yet
    }

    let aliveCount = 0;
    let workingCount = 0;
    for (const [mName, m] of Object.entries(roster.members)) {
      if (!m || !m.conversation_id) continue;
      const mConv = String(m.conversation_id);
      if (mConv === item.convId || m.role === 'coordinator' || mName.toLowerCase() === 'coordinator') {
        if (isSwarmMemberWorkingHint(m)) workingCount++;
        continue;
      }

      const killed = isSwarmMemberKilled(m);
      const prevOwner = childToOwner.get(mConv);
      if (!prevOwner || (prevOwner.killed && !killed) || prevOwner.kind !== 'swarm') {
        childToOwner.set(mConv, { parentConvId: item.convId, kind: 'swarm', killed });
      }

      if (!killed) {
        aliveCount++;
        const memberConv = allById.get(mConv);
        if (memberConv && memberConv.rawMtimeMs > item.mtimeMs) {
          item.mtimeMs = memberConv.rawMtimeMs;
        }
        if (isSwarmMemberWorkingHint(m)) {
          const memberAgeMs = memberConv ? Math.max(0, now - memberConv.rawMtimeMs) : Infinity;
          const freshestAgeMs = Math.min(memberAgeMs, Math.max(0, now - membersMtimeMs));
          if (freshestAgeMs < 15 * 60_000) {
            workingCount++;
          }
        }
      }
    }
    item.swarmAliveCount = aliveCount;
    item.swarmWorkingCount = workingCount;
  }

  // 2. Index recent regular subagents (.system_generated/subagents/<childId>.json) so active child
  //    subagent transcripts also roll up into their parent conversation instead of hijacking primary!
  const recentRaw = [...allEntries].sort((a, b) => b.rawMtimeMs - a.rawMtimeMs);
  let scannedSub = 0;
  for (const item of recentRaw) {
    if (scannedSub >= SUBAGENT_SCAN_LIMIT) break;
    if (now - item.rawMtimeMs > SUBAGENT_SCAN_WINDOW_MS && !item.hasSwarm) break;
    scannedSub++;
    const subDir = subagentsDirFor(item.appData, item.convId);
    let subFiles = [];
    try {
      subFiles = fs.readdirSync(subDir);
    } catch {
      continue;
    }
    for (const file of subFiles) {
      if (!file.endsWith('.json')) continue;
      const childId = file.slice(0, -5);
      if (!UUID_RE.test(childId) || childId === item.convId) continue;
      if (!childToOwner.has(childId)) {
        childToOwner.set(childId, { parentConvId: item.convId, kind: 'subagent', killed: false });
        const childConv = allById.get(childId);
        if (childConv && childConv.rawMtimeMs > item.mtimeMs) {
          item.mtimeMs = childConv.rawMtimeMs;
        }
      }
    }
  }

  // Top-level conversations exclude Swarm worker & child subagent conversations whose parent exists
  const topLevel = allEntries.filter((item) => {
    const owner = childToOwner.get(item.convId);
    return !(owner && owner.parentConvId !== item.convId && allById.has(owner.parentConvId));
  });
  topLevel.sort((a, b) => b.mtimeMs - a.mtimeMs);

  recentCache = {
    key,
    ts: now,
    results: topLevel,
    allById,
    childToOwner,
  };
  return recentCache;
}

/**
 * Resolves a Swarm worker or child subagent conversation ID back to its parent Coordinator conversation ID.
 */
export function resolveOwnerConversationId(appDataDirs, convId, { includeKilled = false } = {}) {
  if (!convId) return convId;
  const idx = ensureRecentIndex(appDataDirs, false);
  let curr = convId;
  for (let hop = 0; hop < 3; hop++) {
    const owner = idx.childToOwner.get(curr);
    if (!owner || !owner.parentConvId || owner.parentConvId === curr) break;
    if (owner.kind === 'swarm' && owner.killed && !includeKilled) break;
    if (!idx.allById.has(owner.parentConvId)) break;
    curr = owner.parentConvId;
  }
  return curr;
}

/**
 * O(1) incremental activity timestamp bump when fs.watch sees a write in a watched conversation.
 * Rolls worker / subagent writes straight up to their Swarm / parent Coordinator in ~0.01ms!
 */
export function touchConversationActivity(convId, mtimeMs = Date.now()) {
  if (!convId || recentCache.ts === 0) return;
  const item = recentCache.allById.get(convId);
  if (item) {
    if (mtimeMs > item.rawMtimeMs) item.rawMtimeMs = mtimeMs;
    if (mtimeMs > item.mtimeMs) item.mtimeMs = mtimeMs;
  }
  const owner = recentCache.childToOwner.get(convId);
  if (owner && (!owner.killed || owner.kind !== 'swarm')) {
    const parent = recentCache.allById.get(owner.parentConvId);
    if (parent && mtimeMs > parent.mtimeMs) {
      parent.mtimeMs = mtimeMs;
    }
  }
  recentCache.results.sort((a, b) => b.mtimeMs - a.mtimeMs);
}

/**
 * Lists recent top-level conversations across all discovered brain/ roots sorted newest-first
 * by effective activity timestamp (including alive Swarm workers & child subagents).
 */
export function listRecentConversations(appDataDirs, limit = 25, forceRefresh = false) {
  const idx = ensureRecentIndex(appDataDirs, forceRefresh);
  return idx.results.slice(0, limit);
}
