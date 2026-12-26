import 'dotenv/config';
import crypto from 'crypto';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SEED_DATABASE } from './src/data/seedData.ts';
import type { FtuDatabase } from './src/types/erd.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.resolve(__dirname, 'uploads', 'applications');
const MAX_PDF_BYTES = 10 * 1024 * 1024;
const PDF_FILE_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/i;
const BASE64_RE = /^[A-Za-z0-9+/]*={0,2}$/;

function sanitizePdfDisplayName(raw: string): string {
  const base = path.basename(raw).replace(/[\r\n\t"'\\<>:|?*]/g, '').replace(/[^\x20-\x7E\u00C0-\u024F\u1E00-\u1EFF]/g, '').trim();
  const safe = base || 'ho-so-xet-duyet.pdf';
  const withExt = safe.toLowerCase().endsWith('.pdf') ? safe : `${safe}.pdf`;
  return withExt.slice(0, 120);
}

type TableName = keyof FtuDatabase;

// Ordered parent -> child for foreign-key-safe seeding and deletion
const TABLE_ORDER: TableName[] = [
  'DonVi',
  'CanBo',
  'SinhVien',
  'TaiKhoan',
  'DoiTac',
  'ThoaThuan',
  'ThoaThuan_DonVi',
  'ChuongTrinh',
  'HoSoDangKy',
  'HocPhan',
  'HocPhanTuongDuong',
  'CongNhanDiem',
  'HocBong',
  'NhanHocBong',
  'SinhVienQuocTe',
  'DoanCongTac',
  'DoanCongTac_CanBo',
  'HoChieuCongVu',
  'MuonHoChieu',
  'DuAn',
  'DuAn_ThanhVien',
  'DuAn_DoiTac',
  'HoiThao',
  'HoiThao_DoiTac',
  'YeuCauDichThuat',
  'NhatKy',
];

const ALLOWED_TABLES = new Set<string>(TABLE_ORDER);

// Primary key columns used for safe upserts and diff-deletes on junction tables
const TABLE_PRIMARY_KEYS: Record<TableName, string[]> = {
  DonVi: ['MaDonVi'],
  CanBo: ['MaCB'],
  SinhVien: ['MaSV'],
  TaiKhoan: ['TenDangNhap'],
  DoiTac: ['MaDoiTac'],
  ThoaThuan: ['MaTT'],
  ThoaThuan_DonVi: ['MaTT', 'MaDonVi'],
  ChuongTrinh: ['MaCT'],
  HoSoDangKy: ['MaHS'],
  HocPhan: ['MaHP'],
  HocPhanTuongDuong: ['MaTD'],
  CongNhanDiem: ['MaHS', 'MaTD'],
  HocBong: ['MaHB'],
  NhanHocBong: ['MaHB', 'MaSV', 'NgayCap'],
  SinhVienQuocTe: ['MaSVQT'],
  DoanCongTac: ['MaDoan'],
  DoanCongTac_CanBo: ['MaDoan', 'MaCB'],
  HoChieuCongVu: ['SoHoChieu'],
  MuonHoChieu: ['MaMuon'],
  DuAn: ['MaDA'],
  DuAn_ThanhVien: ['MaDA', 'MaCB'],
  DuAn_DoiTac: ['MaDA', 'MaDoiTac'],
  HoiThao: ['MaHT'],
  HoiThao_DoiTac: ['MaHT', 'MaDoiTac'],
  YeuCauDichThuat: ['MaYC'],
  NhatKy: ['id'],
};

const JUNCTION_TABLES = new Set<TableName>([
  'ThoaThuan_DonVi',
  'CongNhanDiem',
  'NhanHocBong',
  'DoanCongTac_CanBo',
  'DuAn_ThanhVien',
  'DuAn_DoiTac',
  'HoiThao_DoiTac',
]);

// Columns returned as string by PostgreSQL NUMERIC/BIGINT that the UI expects as number
const NUMERIC_FIELDS: Partial<Record<TableName, string[]>> = {
  SinhVien: ['GPA'],
  ChuongTrinh: ['ChiTieu'],
  HoSoDangKy: ['DiemXet'],
  HocPhan: ['SoTinChi'],
  CongNhanDiem: ['DiemGoc', 'DiemQuyDoi'],
  HocBong: ['GiaTri'],
  DoanCongTac: ['KinhPhi'],
  DuAn: ['KinhPhi'],
};

function coerceRows(table: TableName, rows: Record<string, unknown>[]): Record<string, unknown>[] {
  const numCols = NUMERIC_FIELDS[table];
  if (!numCols || numCols.length === 0) return rows;
  return rows.map((row) => {
    const copy: Record<string, unknown> = { ...row };
    for (const col of numCols) {
      const val = copy[col];
      if (val !== null && val !== undefined && typeof val === 'string') {
        const parsed = Number(val);
        if (!Number.isNaN(parsed)) copy[col] = parsed;
      }
    }
    return copy;
  });
}

function rowKey(row: Record<string, unknown>, pkCols: string[]): string {
  return pkCols.map((col) => String(row[col] ?? '')).join('\u0001');
}

function getSupabaseClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL?.trim();
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_ANON_KEY?.trim()
  );
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function fetchFullDatabase(supabase: SupabaseClient): Promise<FtuDatabase> {
  const entries = await Promise.all(
    TABLE_ORDER.map(async (table) => {
      const { data, error } = await supabase.from(table).select('*');
      if (error) {
        console.error(`[Supabase] Failed to read ${table}:`, error.message);
        throw new Error(`Không thể đọc dữ liệu từ bảng ${table}.`);
      }
      return [table, coerceRows(table, (data ?? []) as Record<string, unknown>[])] as const;
    })
  );
  return Object.fromEntries(entries) as unknown as FtuDatabase;
}

async function seedDatabase(supabase: SupabaseClient, overwrite: boolean): Promise<void> {
  if (overwrite) {
    // Delete child -> parent to satisfy foreign key constraints
    for (const table of [...TABLE_ORDER].reverse()) {
      const pk = TABLE_PRIMARY_KEYS[table][0];
      const { error } = await supabase.from(table).delete().not(pk, 'is', null);
      if (error) {
        console.error(`[Supabase] Failed to clear ${table}:`, error.message);
        throw new Error('Không thể làm mới dữ liệu mẫu trên Supabase.');
      }
    }
  }

  for (const table of TABLE_ORDER) {
    const rows = SEED_DATABASE[table] as unknown as Record<string, unknown>[];
    if (!rows.length) continue;
    const onConflict = TABLE_PRIMARY_KEYS[table].join(',');
    const { error } = await supabase.from(table).upsert(rows, { onConflict });
    if (error) {
      console.error(`[Supabase] Failed to seed ${table}:`, error.message);
      throw new Error(`Không thể nạp dữ liệu mẫu cho bảng ${table}.`);
    }
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/db/status', (_req: Request, res: Response) => {
    res.json({ configured: getSupabaseClient() !== null });
  });

  app.get('/api/db', async (_req: Request, res: Response) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return res.json({ configured: false, db: null });
    }
    try {
      const db = await fetchFullDatabase(supabase);
      const isEmpty = TABLE_ORDER.every((t) => db[t].length === 0);
      if (isEmpty) {
        await seedDatabase(supabase, false);
        const seeded = await fetchFullDatabase(supabase);
        return res.json({ configured: true, db: seeded });
      }
      return res.json({ configured: true, db });
    } catch (err) {
      console.error('[API /api/db] Error:', err);
      return res.status(503).json({
        configured: true,
        error: 'Không thể kết nối cơ sở dữ liệu Supabase. Vui lòng kiểm tra cấu hình và schema SQL.',
      });
    }
  });

  app.post('/api/db/tables', async (req: Request, res: Response) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return res.json({ configured: false, ok: true });
    }
    const body = req.body as unknown;
    if (!isPlainObject(body) || !isPlainObject(body.changes)) {
      return res.status(400).json({ ok: false, error: 'Dữ liệu đồng bộ không hợp lệ.' });
    }
    const changes = body.changes;
    const requestedTables = Object.keys(changes).filter((name) => ALLOWED_TABLES.has(name)) as TableName[];
    if (requestedTables.length === 0) {
      return res.status(400).json({ ok: false, error: 'Không có bảng hợp lệ để đồng bộ.' });
    }

    // Apply in parent -> child dependency order
    const orderedTables = TABLE_ORDER.filter((t) => requestedTables.includes(t));

    try {
      for (const table of orderedTables) {
        const rows = changes[table];
        if (!Array.isArray(rows) || !rows.every((r) => isPlainObject(r))) {
          return res.status(400).json({ ok: false, error: `Dữ liệu bảng ${table} không hợp lệ.` });
        }
        const pkCols = TABLE_PRIMARY_KEYS[table];
        const onConflict = pkCols.join(',');

        if (rows.length > 0) {
          const { error: upsertErr } = await supabase
            .from(table)
            .upsert(rows as Record<string, unknown>[], { onConflict });
          if (upsertErr) {
            console.error(`[Supabase] Upsert ${table} failed:`, upsertErr.message);
            return res.status(500).json({
              ok: false,
              error: `Không thể lưu thay đổi ở bảng ${table}.`,
            });
          }
        }

        // Remove unlinked rows for junction tables so deletions sync accurately
        if (JUNCTION_TABLES.has(table)) {
          const { data: existingRows, error: selectErr } = await supabase
            .from(table)
            .select(pkCols.join(','));
          if (selectErr) {
            console.error(`[Supabase] Read ${table} keys failed:`, selectErr.message);
            return res.status(500).json({
              ok: false,
              error: `Không thể đồng bộ liên kết ở bảng ${table}.`,
            });
          }
          const incomingKeys = new Set(rows.map((r) => rowKey(r as Record<string, unknown>, pkCols)));
          for (const existing of (existingRows ?? []) as unknown as Record<string, unknown>[]) {
            if (!incomingKeys.has(rowKey(existing, pkCols))) {
              let query = supabase.from(table).delete();
              for (const col of pkCols) {
                query = query.eq(col, existing[col] as string);
              }
              const { error: delErr } = await query;
              if (delErr) {
                console.error(`[Supabase] Delete stale ${table} row failed:`, delErr.message);
                return res.status(500).json({
                  ok: false,
                  error: `Không thể cập nhật liên kết ở bảng ${table}.`,
                });
              }
            }
          }
        }
      }

      return res.json({ configured: true, ok: true });
    } catch (err) {
      console.error('[API /api/db/tables] Error:', err);
      return res.status(500).json({
        ok: false,
        error: 'Đã xảy ra lỗi khi đồng bộ dữ liệu lên Supabase.',
      });
    }
  });

  app.post('/api/db/seed', async (req: Request, res: Response) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return res.json({ configured: false, ok: true });
    }
    const overwrite = Boolean(isPlainObject(req.body) && req.body.overwrite);
    try {
      await seedDatabase(supabase, overwrite);
      const db = await fetchFullDatabase(supabase);
      return res.json({ configured: true, ok: true, db });
    } catch (err) {
      console.error('[API /api/db/seed] Error:', err);
      return res.status(500).json({
        ok: false,
        error: 'Không thể khôi phục dữ liệu mẫu trên Supabase.',
      });
    }
  });

  app.post(
    '/api/uploads/pdf',
    express.json({ limit: '15mb' }),
    (req: Request, res: Response) => {
      const body = req.body as unknown;
      if (!isPlainObject(body)) {
        return res.status(400).json({ ok: false, error: 'Dữ liệu tải lên không hợp lệ.' });
      }
      const rawName = typeof body.fileName === 'string' ? body.fileName : '';
      const rawContent = typeof body.contentBase64 === 'string' ? body.contentBase64 : '';

      if (!rawName.trim().toLowerCase().endsWith('.pdf')) {
        return res.status(400).json({ ok: false, error: 'Chỉ chấp nhận tệp định dạng PDF (.pdf).' });
      }

      const cleanedBase64 = rawContent
        .replace(/^data:application\/pdf;base64,/i, '')
        .replace(/\s+/g, '');

      if (!cleanedBase64 || !BASE64_RE.test(cleanedBase64)) {
        return res.status(400).json({ ok: false, error: 'Nội dung tệp PDF không hợp lệ.' });
      }

      const fileBuffer = Buffer.from(cleanedBase64, 'base64');
      if (fileBuffer.length === 0) {
        return res.status(400).json({ ok: false, error: 'Tệp PDF rỗng.' });
      }
      if (fileBuffer.length > MAX_PDF_BYTES) {
        return res.status(413).json({ ok: false, error: 'Dung lượng tệp PDF vượt quá giới hạn 10 MB.' });
      }

      // Verify real PDF magic header (%PDF-)
      if (fileBuffer.length < 5 || fileBuffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
        return res.status(400).json({ ok: false, error: 'Tệp tải lên không đúng định dạng PDF.' });
      }

      try {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
        const storedFileName = `${crypto.randomUUID()}.pdf`;
        const targetPath = path.resolve(UPLOADS_DIR, storedFileName);
        if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
          return res.status(400).json({ ok: false, error: 'Đường dẫn lưu trữ không hợp lệ.' });
        }
        fs.writeFileSync(targetPath, fileBuffer);
        const displayName = sanitizePdfDisplayName(rawName);
        return res.status(201).json({
          ok: true,
          fileName: displayName,
          sizeBytes: fileBuffer.length,
          url: `/api/uploads/pdf/${storedFileName}`,
        });
      } catch (err) {
        console.error('[API /api/uploads/pdf] Error:', err);
        return res.status(500).json({ ok: false, error: 'Không thể lưu tệp PDF trên máy chủ.' });
      }
    }
  );

  app.get('/api/uploads/pdf/:fileId', (req: Request, res: Response) => {
    const fileId = String(req.params.fileId || '');
    if (!PDF_FILE_ID_RE.test(fileId)) {
      return res.status(400).json({ ok: false, error: 'Mã tệp PDF không hợp lệ.' });
    }
    const targetPath = path.resolve(UPLOADS_DIR, fileId);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      return res.status(400).json({ ok: false, error: 'Đường dẫn tệp không hợp lệ.' });
    }
    if (!fs.existsSync(targetPath)) {
      return res.status(404).json({ ok: false, error: 'Không tìm thấy tệp PDF.' });
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', 'inline; filename="ho-so-xet-duyet.pdf"');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    return res.sendFile(targetPath);
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`FTU HTQT server listening on port ${port}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
