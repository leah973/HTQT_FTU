import React, { useMemo, useState } from 'react';
import { ArrowRight, GraduationCap, Search } from 'lucide-react';
import { useFtuData } from '../context/FtuDataContext';
import { getRolePolicy } from '../config/roleAccess';
import { formatDateVN, formatVND } from '../utils/dateAndCsv';
import { Drawer } from '../components/Modal';
import { toVnd } from '../lib/v5Adapter';
import scholarshipBanner from '../assets/images/ftu_scholarship_banner_1798286942556.jpg';

type SourceFilter = 'all' | 'partner' | 'internal';

export const ScholarshipsView: React.FC = () => {
  const {
    db,
    v5Db,
    currentRole,
    getDoiTacName,
    getSinhVienName,
    navigateTo,
    language,
  } = useFtuData();
  const policy = getRolePolicy(currentRole);
  const en = language === 'en';

  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const scholarships = useMemo(() => {
    const list = v5Db.ia_scholarship.map((s) => {
      const partner = s.sponsor_partner_id
        ? v5Db.ia_partner.find((p) => p.partner_id === s.sponsor_partner_id) || null
        : null;
      const awards = v5Db.ia_scholarship_award
        .filter((w) => w.scholarship_id === s.scholarship_id)
        .sort((a, b) => (a.awarded_at < b.awarded_at ? 1 : -1));
      const vndValue = toVnd(s.amount, s.currency);
      return {
        ...s,
        partner,
        awards,
        vndValue,
        isPartner: s.sponsor_partner_id !== null,
      };
    });
    // Sort newest / highest ID first so newly added scholarships appear prominently
    return list.sort((a, b) => b.scholarship_id - a.scholarship_id);
  }, [v5Db.ia_scholarship, v5Db.ia_partner, v5Db.ia_scholarship_award]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scholarships.filter((item) => {
      if (sourceFilter === 'partner' && !item.isPartner) return false;
      if (sourceFilter === 'internal' && item.isPartner) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.partner?.name || '').toLowerCase().includes(q) ||
        (item.partner?.country || '').toLowerCase().includes(q)
      );
    });
  }, [scholarships, sourceFilter, search]);

  const totalBudgetVnd = useMemo(
    () => scholarships.reduce((sum, s) => sum + s.vndValue, 0),
    [scholarships]
  );

  const selectedScholarship = useMemo(
    () =>
      selectedId !== null
        ? scholarships.find((s) => s.scholarship_id === selectedId) || null
        : null,
    [selectedId, scholarships]
  );

  const featured = filtered[0] || null;
  const rest = filtered.slice(1);

  const formatRawAmount = (amount: number, currency: string) => {
    const code = currency.toUpperCase();
    if (code === 'VND') return formatVND(amount);
    return `${amount.toLocaleString('vi-VN')} ${code}`;
  };

  const resolveRecipientName = (personId: number) => {
    const person = v5Db.core_person.find((p) => p.person_id === personId);
    return person?.full_name || getSinhVienName(`P-${personId}`);
  };

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="bg-white border border-[#E6E2E2] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
          <div className="space-y-3.5">
            <div className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[#A61C1C]">
              {en
                ? 'International Opportunities & Grants'
                : 'Cơ hội học bổng & hỗ trợ tài chính quốc tế'}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight leading-[1.18] text-[#1F2428] [text-wrap:balance]">
              {en
                ? 'New Scholarships for Exchange & Global Study'
                : 'Giới thiệu các học bổng mới dành cho sinh viên FTU'}
            </h2>
            <p className="text-[14.5px] leading-[1.68] text-[#475569] max-w-2xl">
              {en
                ? 'Discover merit-based and partner-sponsored scholarships supporting outbound exchange semesters, research mobility, and international integration.'
                : 'Tổng hợp các quỹ học bổng mới nhất do trường đối tác quốc tế và Trường Đại học Ngoại thương tài trợ, hỗ trợ sinh viên tham gia trao đổi học thuật và hội nhập toàn cầu.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 pt-2 border-t border-[#F1EDED] text-[13px] tabular-nums">
            <div>
              <div className="text-2xl font-bold text-[#1F2428]">{scholarships.length}</div>
              <div className="text-[#64748B]">{en ? 'active funds' : 'quỹ học bổng'}</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-[#A61C1C]">{formatVND(totalBudgetVnd)}</div>
              <div className="text-[#64748B]">
                {en ? 'estimated total per slot' : 'tổng mức tài trợ quy đổi'}
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold text-[#1F2428]">{db.NhanHocBong.length}</div>
              <div className="text-[#64748B]">{en ? 'awards granted' : 'lượt đã trao'}</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[240px] bg-[#EFEAEA]">
          {!imgFailed ? (
            <img
              src={scholarshipBanner}
              alt={
                en
                  ? 'FTU students collaborating in the university library'
                  : 'Sinh viên FTU thảo luận học bổng và chương trình trao đổi tại thư viện'
              }
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#F7EFEF] to-[#ECE4E4] text-[#A61C1C]">
              <GraduationCap className="h-12 w-12 opacity-60" />
            </div>
          )}
        </div>
      </section>

      {/* Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#F1EDED] p-1 self-start">
          {[
            { id: 'all', label: en ? `All (${scholarships.length})` : `Tất cả quỹ (${scholarships.length})` },
            {
              id: 'partner',
              label: en
                ? `Partner Sponsored (${scholarships.filter((s) => s.isPartner).length})`
                : `Đối tác tài trợ (${scholarships.filter((s) => s.isPartner).length})`,
            },
            {
              id: 'internal',
              label: en
                ? `FTU Internal (${scholarships.filter((s) => !s.isPartner).length})`
                : `Quỹ nội bộ FTU (${scholarships.filter((s) => !s.isPartner).length})`,
            },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSourceFilter(opt.id as SourceFilter)}
              className={`px-3 py-1.5 text-[13px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                sourceFilter === opt.id
                  ? 'bg-white text-[#A61C1C] shadow-xs'
                  : 'text-[#475569] hover:text-[#111827]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="h-4 w-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={en ? 'Search scholarship or sponsor...' : 'Tìm tên học bổng, đơn vị tài trợ...'}
              className="w-64 rounded-lg border border-[#CBD5E1] bg-white pl-9 pr-3 py-1.5 text-[13px]"
            />
          </div>
          {policy.canManageScholarships && (
            <button
              type="button"
              onClick={() => navigateTo({ screen: 'activities', tab: 'scholarships' })}
              className="rounded-lg border border-[#E2DCDC] bg-white px-3.5 py-1.5 text-[13px] font-medium text-[#1F2428] hover:border-[#A61C1C] hover:text-[#A61C1C] whitespace-nowrap cursor-pointer"
            >
              {en ? 'Manage Scholarships' : 'Quản lý quỹ học bổng'}
            </button>
          )}
        </div>
      </div>

      {/* Empty state */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E6E2E2] rounded-xl px-6 py-12 text-center text-[14px] text-[#64748B]">
          {en
            ? 'No scholarship funds match your current filter.'
            : 'Không tìm thấy học bổng phù hợp với bộ lọc hiện tại.'}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Lead Highlighted Scholarship */}
          {featured && (
            <article className="bg-white border border-[#E6E2E2] rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2.5 max-w-3xl">
                <div className="text-[12.5px] text-[#64748B] flex flex-wrap items-center gap-x-2">
                  <span className="font-semibold text-[#A61C1C]">
                    {en ? 'Featured Scholarship' : 'Học bổng nổi bật mới nhất'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {featured.partner
                      ? `${featured.partner.name} (${featured.partner.country})`
                      : en
                      ? 'Foreign Trade University Fund'
                      : 'Quỹ Trường Đại học Ngoại thương'}
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-[#1F2428] leading-snug">
                  {featured.name}
                </h3>
                <p className="text-[13.5px] text-[#475569] leading-relaxed">
                  {featured.isPartner
                    ? en
                      ? `Sponsored by ${featured.partner?.name} to support outstanding FTU students pursuing international exchange and academic mobility.`
                      : `Học bổng do ${featured.partner?.name} tài trợ nhằm hỗ trợ sinh viên Ngoại thương có thành tích học tập và ngoại ngữ tốt khi tham gia trao đổi quốc tế.`
                    : en
                    ? 'Internal grant funded by Foreign Trade University to encourage students to participate in global academic programs.'
                    : 'Nguồn học bổng nội bộ của Trường Đại học Ngoại thương khuyến khích sinh viên tham gia các chương trình hội nhập và trao đổi học thuật quốc tế.'}
                </p>
              </div>

              <div className="lg:text-right shrink-0 space-y-3 border-t lg:border-t-0 pt-4 lg:pt-0 border-[#F1EDED]">
                <div>
                  <div className="text-[12px] text-[#64748B]">
                    {en ? 'Grant Value' : 'Mức học bổng'}
                  </div>
                  <div className="text-2xl font-bold text-[#A61C1C] tabular-nums">
                    {formatRawAmount(featured.amount, featured.currency)}
                  </div>
                  {featured.currency.toUpperCase() !== 'VND' && (
                    <div className="text-[12px] text-[#64748B] tabular-nums">
                      ≈ {formatVND(featured.vndValue)}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedId(featured.scholarship_id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#A61C1C] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#8A1616] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {en ? 'View Details' : 'Xem chi tiết'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </article>
          )}

          {/* Grid of remaining scholarships */}
          {rest.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {rest.map((item) => (
                <article
                  key={item.scholarship_id}
                  className="bg-white border border-[#E6E2E2] rounded-xl p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-2.5">
                    <div className="text-[12px] text-[#64748B]">
                      {item.partner
                        ? `${item.partner.name} · ${item.partner.country}`
                        : en
                        ? 'Foreign Trade University Fund'
                        : 'Quỹ nội bộ FTU'}
                    </div>
                    <h4 className="text-[16.5px] font-bold text-[#1F2428] leading-snug">
                      {item.name}
                    </h4>
                    <div className="text-[12.5px] text-[#475569] tabular-nums">
                      {item.awards.length}{' '}
                      {en ? 'students awarded' : 'sinh viên đã được trao'}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#F1EDED] flex items-end justify-between gap-3">
                    <div>
                      <div className="text-[11.5px] text-[#64748B]">
                        {en ? 'Value' : 'Giá trị'}
                      </div>
                      <div className="text-[16px] font-bold text-[#A61C1C] tabular-nums">
                        {formatRawAmount(item.amount, item.currency)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedId(item.scholarship_id)}
                      className="text-[13px] font-semibold text-[#1F2428] hover:text-[#A61C1C] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      {en ? 'Details' : 'Xem chi tiết'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Detail Drawer */}
      <Drawer
        open={Boolean(selectedScholarship)}
        onClose={() => setSelectedId(null)}
        title={selectedScholarship?.name || ''}
        subtitle={
          selectedScholarship?.partner
            ? `${selectedScholarship.partner.name} · ${selectedScholarship.partner.country}`
            : en
            ? 'Foreign Trade University Fund'
            : 'Quỹ Trường Đại học Ngoại thương'
        }
      >
        {selectedScholarship && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 rounded-lg border border-[#E6E2E2] bg-[#FCFBFB] p-4 text-[13px]">
              <div>
                <div className="text-[11.5px] text-[#64748B]">
                  {en ? 'Grant Value' : 'Mức tài trợ'}
                </div>
                <div className="font-bold text-[15px] text-[#A61C1C] tabular-nums mt-0.5">
                  {formatRawAmount(selectedScholarship.amount, selectedScholarship.currency)}
                </div>
                {selectedScholarship.currency.toUpperCase() !== 'VND' && (
                  <div className="text-[11.5px] text-[#64748B] tabular-nums">
                    ≈ {formatVND(selectedScholarship.vndValue)}
                  </div>
                )}
              </div>
              <div>
                <div className="text-[11.5px] text-[#64748B]">
                  {en ? 'Sponsor' : 'Đơn vị tài trợ'}
                </div>
                <div className="text-[#1F2428] font-medium mt-0.5">
                  {selectedScholarship.partner
                    ? getDoiTacName(`DT-${String(selectedScholarship.partner.partner_id).padStart(3, '0')}`)
                    : en
                    ? 'FTU Internal Fund'
                    : 'Quỹ nội bộ FTU'}
                </div>
                {selectedScholarship.partner?.contact_email && (
                  <div className="text-[11.5px] text-[#64748B] truncate mt-0.5">
                    {selectedScholarship.partner.contact_email}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-[14px] font-bold text-[#1F2428]">
                {en ? 'How to Apply' : 'Hướng dẫn tham gia xét chọn'}
              </h4>
              <p className="text-[13.5px] text-[#475569] leading-relaxed">
                {en
                  ? 'Submit your exchange application along with your language certificate and scanned PDF dossier in the Student Exchange portal. Eligible candidates are reviewed by the Office of International Affairs.'
                  : 'Sinh viên nộp hồ sơ chương trình trao đổi kèm chứng chỉ ngoại ngữ và tệp PDF hồ sơ tại mục Trao đổi sinh viên. Phòng Hợp tác Quốc tế sẽ tổng hợp và xét chọn theo tiêu chí từng quỹ.'}
              </p>
            </div>

            <div>
              <h4 className="text-[14px] font-bold text-[#1F2428] mb-2">
                {en
                  ? `Recent Recipients (${selectedScholarship.awards.length})`
                  : `Sinh viên đã nhận học bổng (${selectedScholarship.awards.length})`}
              </h4>
              {selectedScholarship.awards.length === 0 ? (
                <p className="text-[13px] text-[#64748B]">
                  {en ? 'No awards recorded yet.' : 'Chưa có lượt trao học bổng nào được ghi nhận.'}
                </p>
              ) : (
                <div className="divide-y divide-[#F1EDED] border-t border-b border-[#F1EDED]">
                  {selectedScholarship.awards.map((w, idx) => (
                    <div
                      key={`${w.person_id}-${w.awarded_at}-${idx}`}
                      className="py-2.5 flex items-center justify-between gap-3 text-[13px]"
                    >
                      <span className="font-medium text-[#1F2428]">
                        {resolveRecipientName(w.person_id)}
                      </span>
                      <span className="font-mono text-[12px] text-[#64748B] tabular-nums">
                        {formatDateVN(w.awarded_at)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedId(null);
                  navigateTo({ screen: 'exchange', tab: 'programs' });
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#A61C1C] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#8A1616] cursor-pointer"
              >
                {en ? 'View Exchange Programs' : 'Xem chương trình trao đổi'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
};
