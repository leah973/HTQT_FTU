import React, { useMemo, useRef, useState } from 'react';
import { Download, History, ZoomIn, ZoomOut } from 'lucide-react';
import { useFtuData } from '../context/FtuDataContext';
import {
  ERD_DOMAINS,
  ERD_V5_EDGES,
  ERD_V5_TABLES,
  type ErdDomainId,
  type ErdTableMeta,
} from '../data/erdV5SchemaMeta';
import type { V5StorageTableName } from '../types/erdV5';

const CARD_W = 248;
const HEADER_H = 44;
const ROW_H = 19;
const FOOTER_PAD = 8;
const COL_GAP = 72;
const ROW_GAP = 22;
const CANVAS_PAD_X = 28;
const CANVAS_PAD_Y = 28;

interface PositionedTable {
  meta: ErdTableMeta;
  x: number;
  y: number;
  w: number;
  h: number;
  colY: Record<string, number>;
}

function getDomainStyle(id: ErdDomainId) {
  return ERD_DOMAINS.find((d) => d.id === id) || ERD_DOMAINS[0];
}

export const V5ErdDiagram: React.FC = () => {
  const { v5Db, language } = useFtuData();
  const en = language === 'en';
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [domainFilter, setDomainFilter] = useState<'all' | ErdDomainId>('all');
  const [selectedTable, setSelectedTable] = useState<V5StorageTableName>('ia_outbound_app');
  const [hoveredTable, setHoveredTable] = useState<V5StorageTableName | null>(null);
  const [zoom, setZoom] = useState(0.8);
  const [showLegacyV1, setShowLegacyV1] = useState(false);

  const activeFocus = hoveredTable || selectedTable;

  const { positions, posMap, canvasW, canvasH } = useMemo(() => {
    const colOffsets = [0, 1, 2, 3, 4].map((c) => CANVAS_PAD_X + c * (CARD_W + COL_GAP));
    const colYCursor = [CANVAS_PAD_Y, CANVAS_PAD_Y, CANVAS_PAD_Y, CANVAS_PAD_Y, CANVAS_PAD_Y];
    const items: PositionedTable[] = [];
    const map = new Map<V5StorageTableName, PositionedTable>();

    const sorted = [...ERD_V5_TABLES].sort((a, b) => a.col - b.col || a.row - b.row);
    for (const meta of sorted) {
      const h = HEADER_H + meta.columns.length * ROW_H + FOOTER_PAD;
      const x = colOffsets[meta.col];
      const y = colYCursor[meta.col];
      const colY: Record<string, number> = {};
      meta.columns.forEach((col, idx) => {
        colY[col.name] = y + HEADER_H + idx * ROW_H + ROW_H / 2;
      });
      const positioned: PositionedTable = { meta, x, y, w: CARD_W, h, colY };
      items.push(positioned);
      map.set(meta.name, positioned);
      colYCursor[meta.col] += h + ROW_GAP;
    }

    const totalW = CANVAS_PAD_X * 2 + 5 * CARD_W + 4 * COL_GAP;
    const totalH = Math.max(...colYCursor) + CANVAS_PAD_Y;
    return { positions: items, posMap: map, canvasW: totalW, canvasH: totalH };
  }, []);

  const relatedSet = useMemo(() => {
    const s = new Set<V5StorageTableName>();
    if (!activeFocus) return s;
    s.add(activeFocus);
    for (const edge of ERD_V5_EDGES) {
      if (edge.fromTable === activeFocus) s.add(edge.toTable);
      if (edge.toTable === activeFocus) s.add(edge.fromTable);
    }
    return s;
  }, [activeFocus]);

  const activeMeta = useMemo(
    () => ERD_V5_TABLES.find((t) => t.name === selectedTable) || ERD_V5_TABLES[0],
    [selectedTable]
  );

  const outgoingEdges = useMemo(
    () => ERD_V5_EDGES.filter((e) => e.fromTable === selectedTable),
    [selectedTable]
  );

  const incomingEdges = useMemo(
    () => ERD_V5_EDGES.filter((e) => e.toTable === selectedTable),
    [selectedTable]
  );

  const isTableVisible = (meta: ErdTableMeta) => {
    if (domainFilter === 'all') return true;
    return meta.domain === domainFilter || relatedSet.has(meta.name);
  };

  const handleDownloadSvg = () => {
    if (!svgRef.current) return;
    const clone = svgRef.current.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const serialized = new XMLSerializer().serializeToString(clone);
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ftu-htqt-erd-v5.svg';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="bg-white rounded-xl border border-[#E6E2E2] overflow-hidden">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 px-5 py-4 border-b border-[#F1EDED]">
        <div>
          <h3 className="text-[15.5px] font-bold text-[#111827]">
            {en
              ? 'Entity Relationship Diagram (ERD)'
              : 'Sơ đồ quan hệ dữ liệu (ERD)'}
          </h3>
          <p className="text-[12.5px] text-[#64748B] mt-0.5 tabular-nums">
            {ERD_V5_TABLES.length} {en ? 'tables' : 'bảng'} · {ERD_V5_EDGES.length}{' '}
            {en ? 'links' : 'liên kết'} ·{' '}
            {en
              ? 'Click any table to highlight relationships and inspect columns.'
              : 'Nhấn vào từng bảng để xem khóa ngoại và chi tiết cột.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowLegacyV1((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium cursor-pointer transition-colors ${
              showLegacyV1
                ? 'border-[#A61C1C] bg-[#FDF2F2] text-[#A61C1C]'
                : 'border-[#E6E2E2] bg-white text-[#475569] hover:bg-[#F8F6F6]'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            {showLegacyV1
              ? en
                ? 'Hide Previous'
                : 'Ẩn bản cũ'
              : en
              ? 'Compare Previous'
              : 'So sánh bản cũ'}
          </button>

          <button
            type="button"
            onClick={handleDownloadSvg}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E2E2] bg-white px-3 py-1.5 text-[12px] font-medium text-[#1F2428] hover:border-[#A61C1C] hover:text-[#A61C1C] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            {en ? 'Download SVG' : 'Tải sơ đồ SVG'}
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.1).toFixed(1))))}
              className="rounded-lg border border-[#E6E2E2] p-1.5 text-[#475569] hover:bg-[#F8F6F6] cursor-pointer"
              aria-label={en ? 'Zoom out' : 'Thu nhỏ sơ đồ'}
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(0.8)}
              className="font-mono text-[12px] text-[#475569] w-12 text-center tabular-nums hover:text-[#A61C1C] cursor-pointer"
              title={en ? 'Reset zoom' : 'Đặt lại tỷ lệ'}
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(1))))}
              className="rounded-lg border border-[#E6E2E2] p-1.5 text-[#475569] hover:bg-[#F8F6F6] cursor-pointer"
              aria-label={en ? 'Zoom in' : 'Phóng to sơ đồ'}
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Domain filter bar */}
      <div className="flex flex-wrap items-center gap-1.5 px-5 py-3 bg-[#FCFBFB] border-b border-[#F1EDED]">
        <button
          type="button"
          onClick={() => setDomainFilter('all')}
          className={`px-2.5 py-1 rounded-md text-[12px] font-medium cursor-pointer transition-colors ${
            domainFilter === 'all'
              ? 'bg-[#A61C1C] text-white'
              : 'text-[#475569] bg-white border border-[#E6E2E2] hover:text-[#111827]'
          }`}
        >
          {en ? 'All Groups (43)' : 'Tất cả nhóm (43)'}
        </button>
        {ERD_DOMAINS.map((d) => {
          const active = domainFilter === d.id;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => setDomainFilter(d.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-medium cursor-pointer transition-colors border ${
                active
                  ? 'text-white border-transparent'
                  : 'text-[#334155] bg-white border-[#E6E2E2] hover:border-[#CBD5E1]'
              }`}
              style={active ? { backgroundColor: d.headerBg } : undefined}
            >
              {!active && (
                <span
                  className="h-2.5 w-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: d.headerBg }}
                  aria-hidden="true"
                />
              )}
              {en ? d.labelEn : d.labelVi}
            </button>
          );
        })}
      </div>

      {/* Main Split: SVG Canvas + Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12">
        <div className="xl:col-span-9 overflow-auto max-h-[680px] bg-[#FAF8F8] border-b xl:border-b-0 xl:border-r border-[#E6E2E2] p-3">
          <svg
            ref={svgRef}
            width={Math.round(canvasW * zoom)}
            height={Math.round(canvasH * zoom)}
            viewBox={`0 0 ${canvasW} ${canvasH}`}
            className="block"
            role="img"
            aria-label={
              en
                ? 'Interactive ERD diagram for FTU Office of International Affairs'
                : 'Sơ đồ ERD tương tác cho Phòng Hợp tác Quốc tế FTU'
            }
          >
            <rect width={canvasW} height={canvasH} fill="#FAF8F8" />

            {/* Subtle grid background */}
            <defs>
              <pattern id="erd-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1" fill="#E5DFDF" />
              </pattern>
              <marker
                id="fk-arrow-active"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#A61C1C" />
              </marker>
            </defs>
            <rect width={canvasW} height={canvasH} fill="url(#erd-dot-grid)" />

            {/* Foreign-key connector paths */}
            <g>
              {ERD_V5_EDGES.map((edge) => {
                const fromPos = posMap.get(edge.fromTable);
                const toPos = posMap.get(edge.toTable);
                if (!fromPos || !toPos) return null;

                const isHighlighted =
                  edge.fromTable === activeFocus || edge.toTable === activeFocus;
                const matchesDomain =
                  domainFilter === 'all' ||
                  isHighlighted ||
                  fromPos.meta.domain === domainFilter ||
                  toPos.meta.domain === domainFilter;

                if (!matchesDomain) return null;

                const y1 = fromPos.colY[edge.fromCol] ?? fromPos.y + HEADER_H / 2;
                const y2 = toPos.colY[edge.toCol] ?? toPos.y + HEADER_H / 2;

                let x1: number;
                let x2: number;
                let c1x: number;
                let c2x: number;

                if (fromPos.x > toPos.x) {
                  x1 = fromPos.x;
                  x2 = toPos.x + toPos.w;
                  const bend = Math.max(40, (x1 - x2) * 0.45);
                  c1x = x1 - bend;
                  c2x = x2 + bend;
                } else if (fromPos.x < toPos.x) {
                  x1 = fromPos.x + fromPos.w;
                  x2 = toPos.x;
                  const bend = Math.max(40, (x2 - x1) * 0.45);
                  c1x = x1 + bend;
                  c2x = x2 - bend;
                } else {
                  // Same column: arc cleanly around the left edge
                  x1 = fromPos.x;
                  x2 = toPos.x;
                  c1x = fromPos.x - 36;
                  c2x = toPos.x - 36;
                }

                const d = `M ${x1} ${y1} C ${c1x} ${y1}, ${c2x} ${y2}, ${x2} ${y2}`;
                return (
                  <path
                    key={edge.id}
                    d={d}
                    fill="none"
                    stroke={isHighlighted ? '#A61C1C' : '#CBD5E1'}
                    strokeWidth={isHighlighted ? 2.2 : 1}
                    strokeOpacity={isHighlighted ? 0.95 : 0.45}
                    markerEnd={isHighlighted ? 'url(#fk-arrow-active)' : undefined}
                  />
                );
              })}
            </g>

            {/* Table nodes */}
            <g>
              {positions.map((pos) => {
                const style = getDomainStyle(pos.meta.domain);
                const isSelected = pos.meta.name === selectedTable;
                const isRelated = relatedSet.has(pos.meta.name);
                const visible = isTableVisible(pos.meta);
                const rowCount = v5Db[pos.meta.name]?.length ?? 0;

                return (
                  <g
                    key={pos.meta.name}
                    opacity={visible ? (isRelated ? 1 : 0.42) : 0.14}
                    onClick={() => setSelectedTable(pos.meta.name)}
                    onMouseEnter={() => setHoveredTable(pos.meta.name)}
                    onMouseLeave={() => setHoveredTable(null)}
                    style={{ cursor: 'pointer' }}
                  >
                    <rect
                      x={pos.x}
                      y={pos.y}
                      width={pos.w}
                      height={pos.h}
                      rx={8}
                      fill="#FFFFFF"
                      stroke={isSelected ? '#A61C1C' : isRelated ? style.headerBg : style.border}
                      strokeWidth={isSelected ? 2.5 : isRelated ? 1.5 : 1}
                    />
                    <path
                      d={`M ${pos.x} ${pos.y + 8} Q ${pos.x} ${pos.y} ${pos.x + 8} ${pos.y} H ${pos.x + pos.w - 8} Q ${pos.x + pos.w} ${pos.y} ${pos.x + pos.w} ${pos.y + 8} V ${pos.y + HEADER_H} H ${pos.x} Z`}
                      fill={style.headerBg}
                    />
                    <text
                      x={pos.x + 10}
                      y={pos.y + 18}
                      fill="#FFFFFF"
                      fontSize="11.5"
                      fontWeight="700"
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    >
                      {pos.meta.name}
                    </text>
                    <text
                      x={pos.x + pos.w - 10}
                      y={pos.y + 18}
                      fill="#FFFFFF"
                      fillOpacity="0.85"
                      fontSize="10"
                      textAnchor="end"
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    >
                      {rowCount}
                    </text>
                    <text
                      x={pos.x + 10}
                      y={pos.y + 34}
                      fill="#FFFFFF"
                      fillOpacity="0.88"
                      fontSize="10"
                      fontFamily="system-ui, -apple-system, sans-serif"
                    >
                      {(en ? pos.meta.labelEn : pos.meta.labelVi).slice(0, 34)}
                    </text>

                    {pos.meta.columns.map((col, idx) => {
                      const cy = pos.y + HEADER_H + idx * ROW_H + 13;
                      const badge = col.pk && col.fk
                        ? 'PF'
                        : col.pk
                        ? 'PK'
                        : col.fk
                        ? 'FK'
                        : col.unique
                        ? 'UQ'
                        : '';
                      const badgeColor = col.pk
                        ? '#A61C1C'
                        : col.fk
                        ? '#1E3A5F'
                        : '#64748B';
                      return (
                        <g key={col.name}>
                          {idx > 0 && (
                            <line
                              x1={pos.x + 8}
                              y1={pos.y + HEADER_H + idx * ROW_H}
                              x2={pos.x + pos.w - 8}
                              y2={pos.y + HEADER_H + idx * ROW_H}
                              stroke="#F3EFEF"
                              strokeWidth="1"
                            />
                          )}
                          <text
                            x={pos.x + 10}
                            y={cy}
                            fill={badgeColor}
                            fontSize="8.5"
                            fontWeight="700"
                            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                          >
                            {badge}
                          </text>
                          <text
                            x={pos.x + 30}
                            y={cy}
                            fill={col.note ? '#A61C1C' : '#1F2428'}
                            fontSize="10.5"
                            fontWeight={col.pk ? '700' : '400'}
                            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                          >
                            {col.name}
                          </text>
                          <text
                            x={pos.x + pos.w - 10}
                            y={cy}
                            fill="#64748B"
                            fontSize="9.5"
                            textAnchor="end"
                            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                          >
                            {col.type}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        {/* Side Schema Inspector */}
        <aside className="xl:col-span-3 p-5 bg-white space-y-5 max-h-[680px] overflow-y-auto">
          <div className="border-b border-[#F1EDED] pb-3 space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
              {activeMeta.sqlSource} · {v5Db[activeMeta.name]?.length ?? 0}{' '}
              {en ? 'rows' : 'bản ghi'}
            </div>
            <h4 className="font-mono text-[15px] font-bold text-[#A61C1C] break-all">
              {activeMeta.name}
            </h4>
            <div className="text-[13px] text-[#334155]">
              {en ? activeMeta.labelEn : activeMeta.labelVi}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[12px] font-semibold text-[#1F2428]">
              {en ? 'Columns' : 'Cấu trúc cột'} ({activeMeta.columns.length})
            </div>
            <div className="divide-y divide-[#F1EDED] border-t border-b border-[#F1EDED]">
              {activeMeta.columns.map((c) => (
                <div key={c.name} className="py-2 text-[12px] space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[#1F2428]">
                      {c.name}
                      {c.pk ? <span className="ml-1.5 text-[10px] text-[#A61C1C]">PK</span> : null}
                      {c.fk ? <span className="ml-1.5 text-[10px] text-[#1E3A5F]">FK</span> : null}
                      {c.unique && !c.pk ? (
                        <span className="ml-1.5 text-[10px] text-[#64748B]">UQ</span>
                      ) : null}
                    </span>
                    <span className="font-mono text-[11px] text-[#64748B]">{c.type}</span>
                  </div>
                  {c.fk && (
                    <button
                      type="button"
                      onClick={() => setSelectedTable(c.fk!.table)}
                      className="text-[11.5px] font-mono text-[#1E3A5F] hover:text-[#A61C1C] hover:underline cursor-pointer text-left"
                    >
                      → {c.fk.table}.{c.fk.column}
                    </button>
                  )}
                  {c.note && <div className="text-[11.5px] text-[#A61C1C]">{c.note}</div>}
                </div>
              ))}
            </div>
          </div>

          {outgoingEdges.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[12px] font-semibold text-[#1F2428]">
                {en ? 'References' : 'Tham chiếu tới'} ({outgoingEdges.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Array.from(new Set(outgoingEdges.map((e) => e.toTable))).map((tbl) => (
                  <button
                    key={tbl}
                    type="button"
                    onClick={() => setSelectedTable(tbl)}
                    className="rounded border border-[#E2DCDC] px-2 py-1 text-[11.5px] font-mono text-[#334155] hover:border-[#A61C1C] hover:text-[#A61C1C] cursor-pointer"
                  >
                    {tbl}
                  </button>
                ))}
              </div>
            </div>
          )}

          {incomingEdges.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[12px] font-semibold text-[#1F2428]">
                {en ? 'Referenced By' : 'Được tham chiếu bởi'} ({incomingEdges.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Array.from(new Set(incomingEdges.map((e) => e.fromTable))).map((tbl) => (
                  <button
                    key={tbl}
                    type="button"
                    onClick={() => setSelectedTable(tbl)}
                    className="rounded border border-[#E2DCDC] px-2 py-1 text-[11.5px] font-mono text-[#334155] hover:border-[#A61C1C] hover:text-[#A61C1C] cursor-pointer"
                  >
                    {tbl}
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Collapsible Legacy v1 Comparison Image */}
      {showLegacyV1 && (
        <div className="border-t border-[#E6E2E2] bg-[#FCFBFB] p-4 space-y-2">
          <div className="text-[12.5px] font-medium text-[#64748B]">
            {en
              ? 'Reference archive: Previous ERD diagram.'
              : 'Bản lưu tham khảo: Sơ đồ ERD phiên bản trước.'}
          </div>
          <div className="overflow-auto max-h-[420px]">
            <img
              src="/assets/aistudio/952516481_1044098248762913_8965498166213670459_n_403792b3.png"
              alt="Sơ đồ ERD phiên bản trước để đối chiếu"
              className="mx-auto max-w-full rounded border border-[#E6E2E2] bg-white opacity-90"
            />
          </div>
        </div>
      )}
    </section>
  );
};
