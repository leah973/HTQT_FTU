import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ALLOWED_ROLES,
  ALLOWED_TABLES,
  db,
  handleFirestoreError,
  ID_PATTERN,
  MAX_ID_LENGTH,
  MAX_TABLE_ROWS,
  OperationType,
  SCHEMA_VERSION,
} from './firebase';
import { SEED_V5_DATABASE } from '../data/seedV5';
import type { VaiTroHeThong } from '../types/erd';
import { LEGACY_V1_TABLES, type FtuV5Database, type V5StorageTableName } from '../types/erdV5';

function sanitizeRows(rows: readonly unknown[]): unknown[] {
  const bounded = rows.slice(0, MAX_TABLE_ROWS);
  return JSON.parse(JSON.stringify(bounded)) as unknown[];
}

function assertValidUid(uid: string): void {
  if (!uid || uid.length > MAX_ID_LENGTH || !ID_PATTERN.test(uid)) {
    throw new Error('Mã người dùng Firebase không hợp lệ.');
  }
}

export interface LoadedV5Workspace {
  v5Db: FtuV5Database;
  activeRole: VaiTroHeThong;
  migratedFromV1: boolean;
}

// Dọn các tài liệu v1 (PascalCase) cũ sau khi đã chuyển sang v2 (42 bảng v5 + audit_log)
async function cleanupLegacyV1Docs(uid: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const legacyName of LEGACY_V1_TABLES) {
      batch.delete(doc(db, 'users', uid, 'tables', legacyName));
    }
    await batch.commit();
  } catch (err) {
    console.warn('Legacy v1 cleanup skipped:', err);
  }
}

export async function loadOrCreateWorkspace(
  uid: string,
  fallbackRole: VaiTroHeThong
): Promise<LoadedV5Workspace> {
  assertValidUid(uid);
  const safeRole: VaiTroHeThong = ALLOWED_ROLES.includes(fallbackRole)
    ? fallbackRole
    : 'Chuyên viên HTQT';

  const userDocPath = `users/${uid}`;
  const tablesColPath = `users/${uid}/tables`;
  const userRef = doc(db, 'users', uid);

  let userSnap;
  try {
    userSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userDocPath);
  }

  // Trường hợp 1: Tài khoản mới -> khởi tạo nguyên tử 1 workspace doc + 43 bảng v5 (1 writeBatch)
  if (!userSnap.exists()) {
    try {
      const batch = writeBatch(db);
      batch.set(userRef, {
        ownerId: uid,
        activeRole: safeRole,
        schemaVersion: SCHEMA_VERSION,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      for (const tableName of ALLOWED_TABLES) {
        const cleanRows = sanitizeRows(SEED_V5_DATABASE[tableName]);
        batch.set(doc(db, 'users', uid, 'tables', tableName), {
          ownerId: uid,
          tableName,
          rows: cleanRows,
          rowCount: cleanRows.length,
          schemaVersion: SCHEMA_VERSION,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      return { v5Db: SEED_V5_DATABASE, activeRole: safeRole, migratedFromV1: false };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userDocPath);
    }
  }

  const userData = userSnap.data() as {
    activeRole?: VaiTroHeThong;
    schemaVersion?: number;
  };
  const activeRole: VaiTroHeThong =
    userData.activeRole && ALLOWED_ROLES.includes(userData.activeRole)
      ? userData.activeRole
      : safeRole;

  // Trường hợp 2: Tài khoản đang ở schema v1 -> nâng cấp 1 lần sang v2 (42 bảng v5 + audit_log) & dọn 26 doc cũ
  if ((userData.schemaVersion ?? 1) < SCHEMA_VERSION) {
    try {
      const batch = writeBatch(db);
      batch.update(userRef, {
        schemaVersion: SCHEMA_VERSION,
        updatedAt: serverTimestamp(),
      });
      for (const tableName of ALLOWED_TABLES) {
        const cleanRows = sanitizeRows(SEED_V5_DATABASE[tableName]);
        batch.set(doc(db, 'users', uid, 'tables', tableName), {
          ownerId: uid,
          tableName,
          rows: cleanRows,
          rowCount: cleanRows.length,
          schemaVersion: SCHEMA_VERSION,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userDocPath);
    }
    await cleanupLegacyV1Docs(uid);
    return { v5Db: SEED_V5_DATABASE, activeRole, migratedFromV1: true };
  }

  // Trường hợp 3: Đọc chỉ các bảng schemaVersion == 2 (tối đa 50 docs, thực tế 43 docs)
  let tablesSnap;
  try {
    const q = query(
      collection(db, 'users', uid, 'tables'),
      where('ownerId', '==', uid),
      where('schemaVersion', '==', SCHEMA_VERSION),
      limit(50)
    );
    tablesSnap = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, tablesColPath);
  }

  const merged: Record<string, unknown[]> = {};
  tablesSnap.forEach((docSnap) => {
    const data = docSnap.data() as { tableName?: string; rows?: unknown[] };
    if (data.tableName && Array.isArray(data.rows)) {
      merged[data.tableName] = data.rows;
    }
  });

  // Bù nguyên tử nếu thiếu bất kỳ bảng nào trong 43 tài liệu v5
  const missingTables = ALLOWED_TABLES.filter((t) => !Array.isArray(merged[t]));
  if (missingTables.length > 0) {
    try {
      const batch = writeBatch(db);
      for (const tableName of missingTables) {
        const cleanRows = sanitizeRows(SEED_V5_DATABASE[tableName]);
        merged[tableName] = cleanRows;
        batch.set(doc(db, 'users', uid, 'tables', tableName), {
          ownerId: uid,
          tableName,
          rows: cleanRows,
          rowCount: cleanRows.length,
          schemaVersion: SCHEMA_VERSION,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, tablesColPath);
    }
  }

  return {
    v5Db: merged as unknown as FtuV5Database,
    activeRole,
    migratedFromV1: false,
  };
}

// Chỉ ghi các bảng thực sự thay đổi (diff writeBatch) để tối ưu write units Firestore
export async function saveChangedTables(
  uid: string,
  changes: Partial<FtuV5Database>
): Promise<void> {
  assertValidUid(uid);
  const tableNames = (Object.keys(changes) as V5StorageTableName[]).filter((t) =>
    ALLOWED_TABLES.includes(t)
  );
  if (tableNames.length === 0) return;

  const batch = writeBatch(db);
  for (const tableName of tableNames) {
    const rows = changes[tableName];
    if (!Array.isArray(rows)) continue;
    const cleanRows = sanitizeRows(rows);
    batch.set(doc(db, 'users', uid, 'tables', tableName), {
      ownerId: uid,
      tableName,
      rows: cleanRows,
      rowCount: cleanRows.length,
      schemaVersion: SCHEMA_VERSION,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/tables`);
  }
}

export async function saveWorkspaceRole(
  uid: string,
  role: VaiTroHeThong
): Promise<void> {
  assertValidUid(uid);
  if (!ALLOWED_ROLES.includes(role)) return;
  const userDocPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      activeRole: role,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userDocPath);
  }
}

export async function resetWorkspaceToSeed(uid: string): Promise<FtuV5Database> {
  assertValidUid(uid);
  const batch = writeBatch(db);
  for (const tableName of ALLOWED_TABLES) {
    const cleanRows = sanitizeRows(SEED_V5_DATABASE[tableName]);
    batch.update(doc(db, 'users', uid, 'tables', tableName), {
      rows: cleanRows,
      rowCount: cleanRows.length,
      schemaVersion: SCHEMA_VERSION,
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/tables`);
  }
  return SEED_V5_DATABASE;
}
