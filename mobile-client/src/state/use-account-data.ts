import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  AccountApiError, apiOrigin, authenticate, pullSnapshot, pushSnapshot, revokeSession,
  type AuthMode, type Credentials, type RemoteSnapshot, type Session,
} from '@/data/account-api';
import {
  emptyAppData, loadAccountSnapshot, loadAppData, saveAccountSnapshot, saveAppData,
  type AccountSnapshot,
} from '@/data/app-storage';
import { analyzeFoodPhoto as requestFoodPhoto, type FoodPhotoMode } from '@/data/food-photo-api';
import { loadSession, storeSession } from '@/data/session-storage';
import type { AppData } from '@/domain/types';

export type SyncStatus = 'idle' | 'pending' | 'syncing' | 'synced' | 'offline' | 'conflict' | 'expired' | 'too-large';

type ActiveAccount = { session: Session; snapshot: AccountSnapshot };
const PULL_INTERVAL_MS = 30000;
const PUSH_DELAY_MS = 550;

function fromRemote(remote: RemoteSnapshot): AccountSnapshot {
  return { revision: remote.revision, data: remote.data ?? emptyAppData(), dirty: false };
}

function comparableData(data: AppData): string {
  return JSON.stringify(data, (_key, value: unknown) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
    return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a < b ? -1 : a === b ? 0 : 1));
  });
}

function sameData(left: AppData, right: AppData | null): boolean {
  return right !== null && comparableData(left) === comparableData(right);
}

export function useAccountData() {
  const guestRef = useRef<AppData | null>(null);
  const accountRef = useRef<ActiveAccount | null>(null);
  const [guest, setGuest] = useState<AppData | null>(null);
  const [account, setAccount] = useState<ActiveAccount | null>(null);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saveError, setSaveError] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const statusRef = useRef<SyncStatus>('idle');
  const [confirmedEmpty, setConfirmedEmpty] = useState(false);
  const operationRef = useRef(false);
  const syncRef = useRef<Session | null>(null);
  const latestWrite = useRef<Promise<void>>(Promise.resolve());

  const changeStatus = useCallback((status: SyncStatus) => {
    statusRef.current = status;
    setSyncStatus(status);
  }, []);

  const setActiveAccount = useCallback((active: ActiveAccount | null) => {
    accountRef.current = active;
    setAccount(active);
  }, []);

  const rememberWrite = useCallback((write: Promise<void>) => {
    latestWrite.current = write;
    void write.then(() => {
      if (latestWrite.current === write) setSaveError(false);
    }, () => {
      if (latestWrite.current === write) setSaveError(true);
    });
    return write;
  }, []);

  const saveAccount = useCallback((active: ActiveAccount) => rememberWrite(
    saveAccountSnapshot(active.session.origin, active.session.accountId, active.snapshot),
  ), [rememberWrite]);

  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      const [savedGuest, session] = await Promise.all([loadAppData(), loadSession()]);
      let active: ActiveAccount | null = null;
      if (session) {
        const cached = await loadAccountSnapshot(session.origin, session.accountId);
        if (cached) active = { session, snapshot: cached };
        else {
          try {
            const snapshot = fromRemote(await pullSnapshot(session));
            await saveAccountSnapshot(session.origin, session.accountId, snapshot);
            active = { session, snapshot };
          } catch (error) {
            if (error instanceof AccountApiError && error.status === 401) await storeSession(null);
            // Without a cached account, the guest workspace is still usable offline.
          }
        }
      }
      if (!mounted) return;
      guestRef.current = savedGuest;
      setGuest(savedGuest);
      setActiveAccount(active);
      changeStatus(active?.snapshot.dirty ? 'pending' : 'idle');
      setReady(true);
      setLoadError(false);
    }
    void hydrate().catch(() => { if (mounted) setLoadError(true); });
    return () => { mounted = false; };
  }, [changeStatus, loadAttempt, setActiveAccount]);

  const synchronize = useCallback(async (manual = false) => {
    const active = accountRef.current;
    if (!active || operationRef.current || syncRef.current === active.session) return;
    if (statusRef.current === 'expired' || (!manual && ['conflict', 'too-large'].includes(statusRef.current))) return;
    const { session } = active;
    const isCurrent = () => accountRef.current?.session === session && !operationRef.current;
    const adoptRemote = async (remote: RemoteSnapshot) => {
      if (!isCurrent()) return;
      const current = accountRef.current!;
      if (remote.revision < current.snapshot.revision
        || (current.snapshot.dirty && !sameData(current.snapshot.data, remote.data))) {
        setConfirmedEmpty(false);
        changeStatus('conflict');
        return;
      }
      const next = { session, snapshot: fromRemote(remote) };
      if (remote.revision !== current.snapshot.revision || current.snapshot.dirty) {
        setActiveAccount(next);
        await saveAccount(next);
      }
      if (isCurrent()) {
        setConfirmedEmpty(remote.revision === 0 && !accountRef.current!.snapshot.dirty);
        changeStatus(accountRef.current!.snapshot.dirty ? 'pending' : 'synced');
      }
    };
    syncRef.current = session;
    changeStatus('syncing');
    try {
      const remote = await pullSnapshot(session);
      if (!isCurrent()) return;
      const current = accountRef.current!;
      if (!current.snapshot.dirty || remote.revision !== current.snapshot.revision) {
        await adoptRemote(remote);
        return;
      }
      const sent = current.snapshot;
      await saveAccount(current);
      if (!isCurrent()) return;
      const revision = await pushSnapshot(session, sent.revision, sent.data);
      if (!isCurrent()) return;
      const data = accountRef.current!.snapshot.data;
      const saved = { session, snapshot: { revision, data, dirty: data !== sent.data } };
      setActiveAccount(saved);
      await saveAccount(saved);
      if (isCurrent()) {
        setConfirmedEmpty(false);
        changeStatus(accountRef.current!.snapshot.dirty ? 'pending' : 'synced');
      }
    } catch (error) {
      if (!isCurrent()) return;
      if (error instanceof AccountApiError && error.status === 409) {
        try {
          await adoptRemote(await pullSnapshot(session));
        } catch {
          if (isCurrent()) changeStatus('conflict');
        }
      } else if (error instanceof AccountApiError && error.status === 401) {
        changeStatus('expired');
      } else if (error instanceof AccountApiError && error.status === 413) {
        changeStatus('too-large');
      } else {
        changeStatus('offline');
      }
    } finally {
      if (syncRef.current === session) syncRef.current = null;
    }
  }, [changeStatus, saveAccount, setActiveAccount]);

  const session = account?.session;
  useEffect(() => {
    if (!session) return;
    void synchronize();
    const timer = setInterval(() => {
      if (AppState.currentState === 'active' || AppState.currentState === null) void synchronize();
    }, PULL_INTERVAL_MS);
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') void synchronize();
    });
    return () => { clearInterval(timer); listener.remove(); };
  }, [session, synchronize]);

  useEffect(() => {
    if (syncStatus !== 'pending') return;
    const timer = setTimeout(() => { void synchronize(); }, PUSH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [account?.snapshot, syncStatus, synchronize]);

  const accountId = session?.accountId;
  const setData = useCallback((update: (data: AppData) => AppData) => {
    const current = accountRef.current;
    if (accountId !== current?.session.accountId) return;
    if (current) {
      const data = update(current.snapshot.data);
      if (data === current.snapshot.data) return;
      const next = { ...current, snapshot: { ...current.snapshot, data, dirty: true } };
      setActiveAccount(next);
      void saveAccount(next);
      setConfirmedEmpty(false);
      if (!['syncing', 'conflict', 'expired', 'too-large'].includes(statusRef.current)) changeStatus('pending');
    } else if (guestRef.current) {
      const data = update(guestRef.current);
      if (data === guestRef.current) return;
      guestRef.current = data;
      setGuest(data);
      void rememberWrite(saveAppData(data));
    }
  }, [accountId, changeStatus, rememberWrite, saveAccount, setActiveAccount]);

  async function signIn(mode: AuthMode, credentials: Credentials): Promise<void> {
    if (operationRef.current) return;
    operationRef.current = true;
    let nextSession: Session | undefined;
    try {
      nextSession = await authenticate(mode, credentials);
      const current = accountRef.current;
      if (current && current.session.accountId !== nextSession.accountId) throw new Error('Different account');
      await latestWrite.current;
      const cached = current?.snapshot ?? await loadAccountSnapshot(nextSession.origin, nextSession.accountId);
      const initialSnapshot = cached ?? fromRemote(await pullSnapshot(nextSession));
      if (!current) await saveAccount({ session: nextSession, snapshot: initialSnapshot });
      await storeSession(nextSession);
      const snapshot = accountRef.current?.snapshot ?? initialSnapshot;
      setActiveAccount({ session: nextSession, snapshot });
      setConfirmedEmpty(false);
      changeStatus(snapshot.dirty ? 'pending' : 'idle');
    } catch (error) {
      if (nextSession) void revokeSession(nextSession).catch(() => undefined);
      throw error;
    } finally {
      operationRef.current = false;
    }
  }

  async function signOut(): Promise<void> {
    const active = accountRef.current;
    if (!active || operationRef.current) return;
    operationRef.current = true;
    try {
      await saveAccount(active);
      await storeSession(null);
      setActiveAccount(null);
      setConfirmedEmpty(false);
      changeStatus('idle');
      void revokeSession(active.session).catch(() => undefined);
    } finally {
      operationRef.current = false;
    }
  }

  const importGuest = () => {
    const active = accountRef.current;
    if (!confirmedEmpty || !guestRef.current || !active || active.snapshot.revision !== 0 || active.snapshot.dirty) return;
    const data = guestRef.current;
    setData(() => data);
  };

  const retrySave = () => {
    const active = accountRef.current;
    if (active) void saveAccount(active);
    else if (guestRef.current) void rememberWrite(saveAppData(guestRef.current));
  };

  const analyzeFoodPhoto = useCallback(async (imageBase64: string, mode: FoodPhotoMode, signal?: AbortSignal) => {
    const activeSession = accountRef.current?.session;
    if (!activeSession || operationRef.current || statusRef.current === 'expired') {
      throw new AccountApiError(401);
    }
    return requestFoodPhoto(activeSession, imageBase64, mode, signal);
  }, []);

  return {
    data: ready ? account?.snapshot.data ?? guest : null,
    workspaceKey: session?.accountId ?? 'guest',
    setData,
    username: session?.username ?? null,
    serverConfigured: apiOrigin !== null,
    analyzeFoodPhoto,
    syncStatus,
    signIn,
    signOut,
    syncNow: () => { void synchronize(true); },
    canImportGuest: confirmedEmpty && account?.snapshot.revision === 0 && !account.snapshot.dirty,
    importGuest,
    loadError,
    retryLoad: () => { setLoadError(false); setLoadAttempt((attempt) => attempt + 1); },
    saveError,
    retrySave,
  };
}
