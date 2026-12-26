import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  Edit3,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';
import { useFtuData } from '../context/FtuDataContext';
import { getRolePolicy } from '../config/roleAccess';
import { I18N } from '../lib/i18n';
import {
  V5_ERD_TABLES,
  V5_STORAGE_TABLES,
  V5_TABLE_GROUPS,
  V5_TABLE_LABELS,
  type V5StorageTableName,
} from '../types/erdV5';
import { exportToCsv } from '../utils/dateAndCsv';

type ExplorerMode = 'tables' | 'views';

export const V5DatabaseExplorer: React.FC = () => {
  const {
    v5Db,
    v5Views,
    currentRole,
    language,
    insertV5Row,
    updateV5Row,
    deleteV5Row,
    importV5Database,
    firebaseUser,
    isSyncingAuth,
    loginWithGoogle,
    resetDemoData,
  } = useFtuData();
  const t = I18N[language];
  const canManageDatabase = getRolePolicy(currentRole).canManageDatabase;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [mode, setMode] = useState<ExplorerMode>('tables');
  const [selectedTable, setSelectedTable] = useState<V5StorageTableName>('ia_partner');
  const [tableSearch, setTableSearch] = useState('');
  const [rowSearch, setRowSearch] = useState('');
  const [jsonDraft, setJsonDraft] = useState('');
  const [showAddBox, setShowAddBox] = useState(false);
  const [editingPk, setEditingPk] = useState<Record<string, unknown> | null>(null);
  const [formError, setFormError] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [confirmSeedReset, setConfirmSeedReset] = useState(false);

  const totalRows = useMemo(
    () => V5_ERD_TABLES.reduce((sum, tbl) => sum + v5Db[tbl].length, 0),
    [v5Db]
  );

  const selectedRows = useMemo(
    () => v5Db[selectedTable] as unknown as Record<string, unknown>[],
    [v5Db, selectedTable]
  );

  const columns = useMemo(() => {
    const keys = new Set<string>();
    selectedRows.slice(0, 50).forEach((r) => Object.keys(r).forEach((k) => keys.add(k)));
    return Array.from(keys);
  }, [selectedRows]);

  const filteredRows = useMemo(() => {
    const q = rowSearch.trim().toLowerCase();
    if (!q) return selectedRows;
    return selectedRows.filter((r) =>
      Object.values(r).some((v) => String(v ?? '').toLowerCase().includes(q))
    );
  }, [selectedRows, rowSearch]);

  const extractPk = (row: Record<string, unknown>): Record<string, unknown> => {
    const pk: Record<string, unknown> = {};
    V5_TABLE_LABELS[selectedTable].pk.forEach((col) => {
      pk[col] = row[col];
    });
    return pk;
  };

  const handleGrantAccess = async () => {
    setAuthError('');
    setAuthLoading(true);
    const res = await loginWithGoogle();
    setAuthLoading(false);
    if (!res.ok) {
      setAuthError(res.error || 'Không thể xác thực tài khoản quản trị Firestore.');
    }
  };

  const handleOpenAdd = () => {
    setFormError('');
    setEditingPk(null);
    const template = selectedRows[0]
      ? JSON.stringify(selectedRows[0], null, 2)
      : '{\n  \n}';
    setJsonDraft(template);
    setShowAddBox(true);
  };

  const handleOpenEdit = (row: Record<string, unknown>) => {
    setFormError('');
    setEditingPk(extractPk(row));
    setJsonDraft(JSON.stringify(row, null, 2));
    setShowAddBox(true);
  };

  const handleAddSubmit = () => {
    setFormError('');
    try {
      const parsed = JSON.parse(jsonDraft) as Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setFormError('Dữ liệu phải là một đối tượng JSON hợp lệ.');
        return;
      }
      const res = editingPk
        ? updateV5Row(selectedTable, editingPk, parsed)
        : insertV5Row(selectedTable, parsed);
      if (!res.ok) {
        setFormError(res.error || (editingPk ? 'Không thể cập nhật bản ghi.' : 'Không thể thêm bản ghi.'));
        return;
      }
      setShowAddBox(false);
      setEditingPk(null);
    } catch {
      setFormError('Cú pháp JSON không hợp lệ.');
    }
  };

  const handleDeleteRow = (row: Record<string, unknown>) => {
    deleteV5Row(selectedTable, extractPk(row));
  };

  const handleExportCsv = () => {
    exportToCsv(
      `ftu_v5_${selectedTable}.csv`,
      columns,
      filteredRows.map((r) => columns.map((c) => (r[c] === null || r[c] === undefined ? '' : String(r[c]))))
    );
  };

  const handleDownloadFullJson = () => {
    const payload = {
      schemaVersion: 2,
      source: 'SQL_TINE313_v5',
      exportedAt: new Date().toISOString(),
      tableCount: V5_STORAGE_TABLES.length,
      totalErdRows: totalRows,
      tables: v5Db,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ftu_htqt_v5_firebase_mock.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAuthError('');
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const res = importV5Database(parsed);
      if (!res.ok) {
        setAuthError(res.error || 'Không thể nhập tệp JSON.');
      }
    } catch {
      setAuthError('Tệp JSON không đúng định dạng.');
    }
  };

  const normQuery = tableSearch.trim().toLowerCase();

  return (
    <div className="space-y-5">
      {/* Compact Optimization & Sync Summary */}
      <section className="bg-white rounded-xl border border-[#E6E2E2] p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-[#FDF2F2] p-2.5 text-[#B81D24] shrink-0">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-[15.5px] font-semibold text-[#111827]">
                {t.dbTitle}
              </h3>
              <p className="text-[12.5px] text-[#64748B] mt-0.5">
                {t.dbDesc}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {canManageDatabase && (
              <a
                href={`https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E2E2] bg-white px-3 py-2 text-[12.5px] font-semibold text-[#334155] hover:border-[#A61C1C] hover:text-[#A61C1C] transition-colors"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Firebase Console
              </a>
            )}
            <button
              type="button"
              onClick={() => setMode('tables')}
              className={`rounded-lg px-3.5 py-2 text-[12.5px] font-semibold cursor-pointer transition-colors ${
                mode === 'tables'
                  ? 'bg-[#A61C1C] text-white'
                  : 'border border-[#E6E2E2] bg-white text-[#334155] hover:bg-[#F8F6F6]'
              }`}
            >
              {t.dbTabTables} ({totalRows})
            </button>
            <button
              type="button"
              onClick={() => setMode('views')}
              className={`rounded-lg px-3.5 py-2 text-[12.5px] font-semibold cursor-pointer transition-colors flex items-center gap-1.5 ${
                mode === 'views'
                  ? 'bg-[#A61C1C] text-white'
                  : 'border border-[#E6E2E2] bg-white text-[#334155] hover:bg-[#F8F6F6]'
              }`}
            >
              {t.dbTabViews}
              {v5Views.ruleAudit.length > 0 && (
                <span
                  className={`font-mono text-[11px] px-1.5 py-0.5 rounded ${
                    mode === 'views'
                      ? 'bg-white/20 text-white'
                      : 'bg-[#FEF3C7] text-[#92400E]'
                  }`}
                >
                  {v5Views.ruleAudit.length}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="mt-4 pt-3.5 border-t border-[#F1EDED] grid grid-cols-2 sm:grid-cols-4 gap-4 text-[12px]">
          <div>
            <div className="text-[#64748B]">{t.dbSchemaLabel}</div>
            <div className="font-medium text-[#111827] mt-0.5">
              {firebaseUser ? 'Firebase Firestore' : language === 'en' ? 'Local Browser' : 'Lưu cục bộ'}
            </div>
          </div>
          <div>
            <div className="text-[#64748B]">{t.dbPermissionLabel}</div>
            {firebaseUser ? (
              <div className="font-medium mt-0.5 flex items-center gap-1.5 text-[#15803D]">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate" title={firebaseUser.email || ''}>
                  {firebaseUser.email || t.dbVerifiedFallback}
                </span>
              </div>
            ) : (
              <div className="font-medium mt-0.5 flex items-center gap-1.5 text-[#B45309]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{t.dbNotGranted}</span>
              </div>
            )}
          </div>
          <div>
            <div className="text-[#64748B]">{t.dbAuditLabel}</div>
            <div
              className={`font-mono font-semibold mt-0.5 ${
                v5Views.ruleAudit.length > 0 ? 'text-[#B45309]' : 'text-[#15803D]'
              }`}
            >
              {v5Views.ruleAudit.length} {t.dbWarnings}
            </div>
          </div>
          <div>
            <div className="text-[#64748B]">{t.dbQueryLabel}</div>
            <div className="font-medium text-[#111827] mt-0.5">
              {language === 'en' ? 'Auto-save' : 'Tự động lưu'}
            </div>
          </div>
        </div>

        {/* Firestore Write Authorization Bar (strictly Quản trị hệ thống & Lãnh đạo Phòng) */}
        <div className="mt-4 pt-3.5 border-t border-[#F1EDED] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {!canManageDatabase ? (
            <div className="text-[12.5px] text-[#B45309] font-medium">
              {t.dbRestrictedNote}
            </div>
          ) : (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleImportJsonFile}
              />
              <div className="space-y-0.5 min-w-0">
                <div className="text-[12.5px] text-[#334155]">
                  {firebaseUser ? (
                    <>
                      {t.dbConnectedPrefix}{' '}
                      <span className="font-mono text-[#15803D]">{firebaseUser.email}</span>.
                    </>
                  ) : (
                    t.dbLocalModeNote
                  )}
                </div>
                {authError && (
                  <div className="text-[12px] text-[#B91C1C] font-medium">{authError}</div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleDownloadFullJson}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E2E2] bg-white px-3 py-1.5 text-[12px] font-medium text-[#334155] hover:bg-[#F8F6F6] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  {language === 'en' ? 'Export JSON' : 'Xuất JSON'}
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E2E2] bg-white px-3 py-1.5 text-[12px] font-medium text-[#334155] hover:bg-[#F8F6F6] cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {language === 'en' ? 'Import JSON' : 'Nhập JSON'}
                </button>

                {firebaseUser ? (
                  confirmSeedReset ? (
                    <>
                      <span className="text-[12px] text-[#B45309] font-medium">
                        {t.dbSeedConfirm}
                      </span>
                      <button
                        type="button"
                        onClick={() => setConfirmSeedReset(false)}
                        className="rounded-lg border border-[#E6E2E2] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#334155] cursor-pointer"
                      >
                        {t.dbCancel}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmSeedReset(false);
                          resetDemoData();
                        }}
                        className="rounded-lg bg-[#A61C1C] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#8A1414] cursor-pointer"
                      >
                        {t.dbSeedConfirmYes}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmSeedReset(true)}
                      disabled={isSyncingAuth}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E2E2] bg-white px-3 py-1.5 text-[12px] font-medium text-[#334155] hover:bg-[#F8F6F6] disabled:opacity-60 cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      {t.dbSeedBtn}
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={handleGrantAccess}
                    disabled={authLoading || isSyncingAuth}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#A61C1C] px-3.5 py-1.5 text-[12px] font-semibold text-white hover:bg-[#8A1414] disabled:opacity-60 cursor-pointer"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {authLoading || isSyncingAuth ? t.dbAuthenticating : t.dbGrantBtn}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      {mode === 'tables' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Grouped list of all 42 tables + audit_log */}
          <aside className="lg:col-span-4 bg-white rounded-xl border border-[#E6E2E2] p-4 max-h-[680px] overflow-y-auto">
            <div className="relative mb-3">
              <Search className="h-4 w-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder={t.dbFindTablePlaceholder}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white pl-9 pr-3 py-1.5 text-[12.5px] text-[#111827] placeholder:text-[#94A3B8]"
              />
            </div>

            <div className="space-y-4">
              {V5_TABLE_GROUPS.map((grp) => {
                const matched = grp.tables.filter(
                  (t) =>
                    !normQuery ||
                    t.toLowerCase().includes(normQuery) ||
                    V5_TABLE_LABELS[t].title.toLowerCase().includes(normQuery)
                );
                if (matched.length === 0) return null;
                return (
                  <div key={grp.id}>
                    <div className="text-[11.5px] font-semibold text-[#B81D24] pb-1 border-b border-[#F1EDED] flex items-center justify-between">
                      <span>{grp.label}</span>
                      <span className="font-mono text-[10.5px] text-[#94A3B8] font-normal">
                        {grp.sqlFile}
                      </span>
                    </div>
                    <ul className="mt-1 space-y-0.5">
                      {matched.map((tbl) => {
                        const active = selectedTable === tbl;
                        return (
                          <li key={tbl}>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTable(tbl);
                                setShowAddBox(false);
                                setEditingPk(null);
                                setRowSearch('');
                              }}
                              className={`w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#FDF2F2] text-[#B81D24] font-semibold'
                                  : 'text-[#334155] hover:bg-[#F8F6F6]'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="font-mono text-[12px] truncate">{tbl}</div>
                                <div className="text-[11px] text-[#64748B] truncate font-normal">
                                  {V5_TABLE_LABELS[tbl].title}
                                </div>
                              </div>
                              <span className="font-mono tabular-nums text-[11.5px] text-[#64748B] shrink-0">
                                {v5Db[tbl].length}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}

              {/* App Audit Log */}
              <div>
                <div className="text-[11.5px] font-semibold text-[#475569] pb-1 border-b border-[#F1EDED]">
                  Nhật ký ứng dụng (1)
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTable('audit_log');
                    setShowAddBox(false);
                    setEditingPk(null);
                    setRowSearch('');
                  }}
                  className={`mt-1 w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left cursor-pointer ${
                    selectedTable === 'audit_log'
                      ? 'bg-[#FDF2F2] text-[#B81D24] font-semibold'
                      : 'text-[#334155] hover:bg-[#F8F6F6]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[12px]">audit_log</div>
                    <div className="text-[11px] text-[#64748B] font-normal">
                      {V5_TABLE_LABELS.audit_log.title}
                    </div>
                  </div>
                  <span className="font-mono tabular-nums text-[11.5px] text-[#64748B]">
                    {v5Db.audit_log.length}
                  </span>
                </button>
              </div>
            </div>
          </aside>

          {/* Right: Live table rows + validated JSON add/delete */}
          <section className="lg:col-span-8 bg-white rounded-xl border border-[#E6E2E2] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#F1EDED] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[14.5px] font-semibold text-[#B81D24]">
                    {selectedTable}
                  </span>
                  <span className="text-[12px] text-[#64748B] font-mono tabular-nums">
                    ({filteredRows.length}/{selectedRows.length} dòng)
                  </span>
                </div>
                <div className="text-[12px] text-[#64748B] mt-0.5">
                  {V5_TABLE_LABELS[selectedTable].title} · PK:{' '}
                  <span className="font-mono text-[#334155]">
                    {V5_TABLE_LABELS[selectedTable].pk.join(', ')}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={rowSearch}
                    onChange={(e) => setRowSearch(e.target.value)}
                    placeholder="Lọc dòng..."
                    className="w-36 sm:w-44 rounded-lg border border-[#CBD5E1] pl-8 pr-2.5 py-1.5 text-[12px]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E6E2E2] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#334155] hover:bg-[#F8F6F6] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  CSV
                </button>
                {canManageDatabase && (
                  <button
                    type="button"
                    onClick={handleOpenAdd}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#A61C1C] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#8A1414] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {t.dbAddRow}
                  </button>
                )}
              </div>
            </div>

            {showAddBox && canManageDatabase && (
              <div className="p-4 border-b border-[#E6E2E2] bg-[#FCF8F8] space-y-2.5">
                <div className="text-[12.5px] font-semibold text-[#111827]">
                  {editingPk ? 'Chỉnh sửa bản ghi trong ' : 'Thêm bản ghi vào '}
                  <span className="font-mono text-[#B81D24]">{selectedTable}</span>
                </div>
                {formError && (
                  <div className="text-[12px] text-[#B91C1C] bg-[#FEF2F2] border border-[#FCA5A5] rounded-lg px-3 py-2">
                    {formError}
                  </div>
                )}
                <textarea
                  rows={6}
                  value={jsonDraft}
                  onChange={(e) => setJsonDraft(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white p-3 font-mono text-[12px] text-[#111827]"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddBox(false);
                      setEditingPk(null);
                    }}
                    className="rounded-lg border border-[#E6E2E2] bg-white px-3 py-1.5 text-[12px] font-medium text-[#334155] cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={handleAddSubmit}
                    className="rounded-lg bg-[#B81D24] px-3.5 py-1.5 text-[12px] font-semibold text-white hover:bg-[#96151B] cursor-pointer"
                  >
                    {firebaseUser
                      ? editingPk
                        ? 'Cập nhật lên Firestore'
                        : 'Kiểm tra & Lưu lên Firestore'
                      : editingPk
                        ? 'Cập nhật (trình duyệt)'
                        : 'Kiểm tra & Lưu (trình duyệt)'}
                  </button>
                </div>
              </div>
            )}

            <div className="overflow-x-auto max-h-[540px]">
              {filteredRows.length === 0 ? (
                <div className="p-8 text-center text-[13px] text-[#64748B]">
                  Không có bản ghi phù hợp.
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-[#FCFBFB] border-b border-[#E6E2E2]">
                    <tr className="text-[11.5px] font-medium text-[#64748B]">
                      {columns.map((col) => (
                        <th key={col} className="py-2.5 px-3 font-mono whitespace-nowrap">
                          {col}
                        </th>
                      ))}
                      {canManageDatabase && (
                        <th className="py-2.5 px-3 text-right whitespace-nowrap">{t.dbActionsCol}</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EDED] text-[12px]">
                    {filteredRows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-[#FCF8F8]">
                        {columns.map((col) => {
                          const val = row[col];
                          const text = val === null || val === undefined ? 'NULL' : String(val);
                          return (
                            <td
                              key={col}
                              className={`py-2 px-3 whitespace-nowrap max-w-[260px] truncate ${
                                val === null || val === undefined
                                  ? 'font-mono text-[#94A3B8] italic'
                                  : 'text-[#111827]'
                              }`}
                              title={text}
                            >
                              {text}
                            </td>
                          );
                        })}
                        {canManageDatabase && (
                          <td className="py-2 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(row)}
                                className="text-[#64748B] hover:text-[#A61C1C] cursor-pointer"
                                aria-label={t.dbEditRow}
                                title={t.dbEditRow}
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteRow(row)}
                                className="text-[#94A3B8] hover:text-[#B91C1C] cursor-pointer"
                                aria-label={t.dbDeleteRow}
                                title={t.dbDeleteRow}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        </div>
      ) : (
        /* 4 Computed SQL Views */
        <div className="space-y-5">
          {/* 1. vw_ia_rule_audit */}
          <section className="bg-white rounded-xl border border-[#E6E2E2] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#F1EDED] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle
                  className={`h-4 w-4 ${
                    v5Views.ruleAudit.length > 0 ? 'text-[#D97706]' : 'text-[#15803D]'
                  }`}
                />
                <h4 className="font-mono text-[13.5px] font-semibold text-[#111827]">
                  vw_ia_rule_audit
                </h4>
              </div>
              <span className="text-[12px] text-[#64748B]">
                Đối soát tự động các quy tắc liên bảng
              </span>
            </div>
            <div className="overflow-x-auto">
              {v5Views.ruleAudit.length === 0 ? (
                <div className="p-6 text-center text-[13px] text-[#15803D]">
                  Không có vi phạm quy tắc nào (0 dòng).
                </div>
              ) : (
                <table className="w-full text-left text-[12.5px]">
                  <thead className="bg-[#FCFBFB] border-b border-[#E6E2E2] text-[#64748B]">
                    <tr>
                      <th className="py-2.5 px-4 font-mono">rule</th>
                      <th className="py-2.5 px-4 font-mono">ref_id</th>
                      <th className="py-2.5 px-4 font-mono">detail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EDED]">
                    {v5Views.ruleAudit.map((r, i) => (
                      <tr key={i} className="bg-[#FFFBEB]/60">
                        <td className="py-2.5 px-4 font-mono text-[#B45309]">{r.rule}</td>
                        <td className="py-2.5 px-4 font-mono">{r.ref_id}</td>
                        <td className="py-2.5 px-4 text-[#111827]">{r.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          {/* 2. vw_ia_outbound_ranking */}
          <section className="bg-white rounded-xl border border-[#E6E2E2] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#F1EDED]">
              <h4 className="font-mono text-[13.5px] font-semibold text-[#111827]">
                vw_ia_outbound_ranking
              </h4>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12.5px]">
                <thead className="bg-[#FCFBFB] border-b border-[#E6E2E2] text-[#64748B]">
                  <tr>
                    <th className="py-2.5 px-4 font-mono">app_id</th>
                    <th className="py-2.5 px-4">Người nộp</th>
                    <th className="py-2.5 px-4 font-mono">term</th>
                    <th className="py-2.5 px-4 font-mono">gpa_4</th>
                    <th className="py-2.5 px-4 font-mono">effective_score</th>
                    <th className="py-2.5 px-4">Đối tác trúng tuyển</th>
                    <th className="py-2.5 px-4 font-mono">status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EDED]">
                  {v5Views.outboundRanking.map((r) => (
                    <tr key={r.app_id}>
                      <td className="py-2.5 px-4 font-mono">{r.app_id}</td>
                      <td className="py-2.5 px-4 font-medium">{r.full_name}</td>
                      <td className="py-2.5 px-4 font-mono">{r.term ?? '—'}</td>
                      <td className="py-2.5 px-4 font-mono">{r.gpa_4 ?? '—'}</td>
                      <td className="py-2.5 px-4 font-mono font-semibold text-[#B81D24]">
                        {r.effective_score ?? '—'}
                      </td>
                      <td className="py-2.5 px-4">{r.matched_partner ?? '—'}</td>
                      <td className="py-2.5 px-4 font-mono">{r.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 3. vw_ia_inbound_transcript */}
          <section className="bg-white rounded-xl border border-[#E6E2E2] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#F1EDED]">
              <h4 className="font-mono text-[13.5px] font-semibold text-[#111827]">
                vw_ia_inbound_transcript
              </h4>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12.5px]">
                <thead className="bg-[#FCFBFB] border-b border-[#E6E2E2] text-[#64748B]">
                  <tr>
                    <th className="py-2.5 px-4">Sinh viên QT</th>
                    <th className="py-2.5 px-4">Học phần FTU</th>
                    <th className="py-2.5 px-4 font-mono">term</th>
                    <th className="py-2.5 px-4 font-mono">score_10</th>
                    <th className="py-2.5 px-4 font-mono">letter_grade</th>
                    <th className="py-2.5 px-4 font-mono">gpa_4</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EDED]">
                  {v5Views.inboundTranscript.map((r) => (
                    <tr key={r.enroll_id}>
                      <td className="py-2.5 px-4 font-medium">{r.full_name}</td>
                      <td className="py-2.5 px-4">{r.course_name}</td>
                      <td className="py-2.5 px-4 font-mono">{r.term}</td>
                      <td className="py-2.5 px-4 font-mono">{r.score_10 ?? '—'}</td>
                      <td className="py-2.5 px-4 font-mono font-semibold text-[#B81D24]">
                        {r.letter_grade ?? '—'}
                      </td>
                      <td className="py-2.5 px-4 font-mono">{r.gpa_4 ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 4. vw_ia_foreign_affairs_stats */}
          <section className="bg-white rounded-xl border border-[#E6E2E2] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#F1EDED]">
              <h4 className="font-mono text-[13.5px] font-semibold text-[#111827]">
                vw_ia_foreign_affairs_stats
              </h4>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12.5px]">
                <thead className="bg-[#FCFBFB] border-b border-[#E6E2E2] text-[#64748B]">
                  <tr>
                    <th className="py-2.5 px-3 font-mono">term</th>
                    <th className="py-2.5 px-3 font-mono">MOU signed/yr</th>
                    <th className="py-2.5 px-3 font-mono">MOU active/yr</th>
                    <th className="py-2.5 px-3 font-mono">projects/yr</th>
                    <th className="py-2.5 px-3 font-mono">out_sv</th>
                    <th className="py-2.5 px-3 font-mono">out_gv</th>
                    <th className="py-2.5 px-3 font-mono">in_sv</th>
                    <th className="py-2.5 px-3 font-mono">special</th>
                    <th className="py-2.5 px-3 font-mono">delegations</th>
                    <th className="py-2.5 px-3 font-mono">conferences</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EDED]">
                  {v5Views.foreignAffairsStats.map((s) => (
                    <tr key={s.term}>
                      <td className="py-2.5 px-3 font-mono font-semibold text-[#B81D24]">{s.term}</td>
                      <td className="py-2.5 px-3 font-mono">{s.agreements_signed_in_year}</td>
                      <td className="py-2.5 px-3 font-mono">{s.agreements_active_in_year}</td>
                      <td className="py-2.5 px-3 font-mono">{s.projects_in_year}</td>
                      <td className="py-2.5 px-3 font-mono">{s.outbound_students}</td>
                      <td className="py-2.5 px-3 font-mono">{s.outbound_lecturers}</td>
                      <td className="py-2.5 px-3 font-mono">{s.inbound_students}</td>
                      <td className="py-2.5 px-3 font-mono">{s.special_participants}</td>
                      <td className="py-2.5 px-3 font-mono">{s.delegations}</td>
                      <td className="py-2.5 px-3 font-mono">{s.conferences}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
