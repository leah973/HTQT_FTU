import React, { useState } from 'react';
import { ArrowRight, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { useFtuData } from '../context/FtuDataContext';
import { computeEffectiveAgreementStatus } from '../utils/dateAndCsv';
import campusBanner from '../assets/images/ftu_campus_about_1798286943948.jpg';

export const AboutUsView: React.FC = () => {
  const { db, v5Db, language, navigateTo } = useFtuData();
  const [imgFailed, setImgFailed] = useState(false);
  const en = language === 'en';

  const activeAgreementsCount = db.ThoaThuan.filter((t) => {
    const eff = computeEffectiveAgreementStatus(t.NgayHetHan, t.TrangThai);
    return eff === 'Còn hiệu lực' || eff === 'Sắp hết hạn';
  }).length;

  const uniqueCountries = new Set(db.DoiTac.map((p) => p.QuocGia.trim()).filter(Boolean)).size;
  const openProgramsCount = v5Db.ia_exchange_program.filter((p) => p.status === 'open').length;

  const mandates = en
    ? [
        {
          index: '01',
          title: 'Global Partnership Network',
          desc: 'Building, renewing, and coordinating bilateral MOU/MOA agreements with leading universities, international organizations, and enterprises across Asia, Europe, and beyond.',
        },
        {
          index: '02',
          title: 'Student Mobility & Scholarships',
          desc: 'Administering outbound and inbound exchange programs, dual-degree tracks, credit recognition, and competitive scholarship funds for FTU and visiting students.',
        },
        {
          index: '03',
          title: 'Projects, Delegations & Conferences',
          desc: 'Coordinating international capacity-building projects, diplomatic and academic delegations, official passport management, and international symposia.',
        },
      ]
    : [
        {
          index: '01',
          title: 'Phát triển mạng lưới đối tác quốc tế',
          desc: 'Thiết lập, gia hạn và điều phối các thỏa thuận MOU/MOA song phương với các trường đại học, tổ chức quốc tế và doanh nghiệp uy tín trên toàn cầu.',
        },
        {
          index: '02',
          title: 'Trao đổi sinh viên & học bổng quốc tế',
          desc: 'Tổ chức các chương trình trao đổi đi – đến, chương trình song bằng, công nhận tín chỉ và kết nối các quỹ học bổng dành cho sinh viên FTU và sinh viên quốc tế.',
        },
        {
          index: '03',
          title: 'Dự án, đoàn công tác & hội thảo quốc tế',
          desc: 'Điều phối dự án hợp tác quốc tế, quản lý đoàn ra – đoàn vào, hộ chiếu công vụ và tổ chức hội nghị, hội thảo học thuật đa quốc gia.',
        },
      ];

  return (
    <div className="space-y-8">
      {/* Editorial Hero Split */}
      <section className="bg-white border border-[#E6E2E2] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[#A61C1C]">
              {en
                ? 'Office of International Affairs · Foreign Trade University'
                : 'Phòng Hợp tác Quốc tế · Trường Đại học Ngoại thương'}
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-tight leading-[1.18] text-[#1F2428] [text-wrap:balance]">
              {en
                ? 'Connecting FTU with the global academic community'
                : 'Kết nối Ngoại thương với mạng lưới học thuật toàn cầu'}
            </h2>
            <p className="text-[14.5px] sm:text-[15px] leading-[1.7] text-[#475569] max-w-prose">
              {en
                ? 'The Office of International Affairs serves as Foreign Trade University’s focal unit for international integration. We advise University leadership on global strategy, facilitate academic exchange, steward international agreements, and support every student and faculty member participating in cross-border education and research.'
                : 'Phòng Hợp tác Quốc tế là đơn vị đầu mối tham mưu và triển khai chiến lược hội nhập quốc tế của Trường Đại học Ngoại thương. Phòng phụ trách phát triển mạng lưới đối tác, điều phối trao đổi sinh viên – giảng viên, quản lý học bổng, dự án hợp tác và các sự kiện học thuật quốc tế.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigateTo({ screen: 'scholarships' })}
              className="inline-flex items-center gap-2 rounded-lg bg-[#A61C1C] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#8A1616] transition-colors whitespace-nowrap cursor-pointer"
            >
              {en ? 'Explore New Scholarships' : 'Xem học bổng mới'}
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigateTo({ screen: 'exchange', tab: 'status' })}
              className="inline-flex items-center gap-2 rounded-lg border border-[#D8D2D2] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#1F2428] hover:border-[#A61C1C] hover:text-[#A61C1C] transition-colors whitespace-nowrap cursor-pointer"
            >
              {en ? 'Exchange Student Status' : 'Tình trạng SV đi trao đổi'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 relative min-h-[260px] bg-[#EFEAEA]">
          {!imgFailed ? (
            <img
              src={campusBanner}
              alt={
                en
                  ? 'Foreign Trade University campus courtyard in Hanoi'
                  : 'Khuôn viên Trường Đại học Ngoại thương tại Hà Nội'
              }
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#F7EFEF] to-[#ECE4E4] text-[#64748B]">
              <div className="text-lg font-semibold text-[#A61C1C]">
                {en ? 'Foreign Trade University' : 'Trường Đại học Ngoại thương'}
              </div>
              <div className="text-[13px] mt-1">
                {en ? '91 Chua Lang, Hanoi' : '91 Chùa Láng, Hà Nội'}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Live Institutional Numbers Strip */}
      <section
        aria-label={en ? 'Key figures' : 'Số liệu nổi bật'}
        className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E6E2E2] rounded-xl divide-y lg:divide-y-0 divide-x divide-[#F1EDED]"
      >
        {[
          {
            value: db.DoiTac.length,
            label: en ? 'International Partners' : 'Đối tác quốc tế',
            sub: `${uniqueCountries} ${en ? 'countries & territories' : 'quốc gia & vùng lãnh thổ'}`,
          },
          {
            value: activeAgreementsCount,
            label: en ? 'Active MOU / MOA' : 'Thỏa thuận còn hiệu lực',
            sub: `${db.ThoaThuan.length} ${en ? 'total agreements' : 'tổng thỏa thuận'}`,
          },
          {
            value: openProgramsCount,
            label: en ? 'Open Exchange Tracks' : 'Chương trình đang mở',
            sub: `${db.HoSoDangKy.length} ${en ? 'submitted applications' : 'hồ sơ trao đổi'}`,
          },
          {
            value: db.HocBong.length,
            label: en ? 'Scholarship Funds' : 'Quỹ học bổng đang triển khai',
            sub: `${db.NhanHocBong.length} ${en ? 'awards granted' : 'lượt sinh viên nhận'}`,
          },
        ].map((stat) => (
          <div key={stat.label} className="p-5 sm:p-6">
            <div className="text-3xl font-bold tracking-tight text-[#A61C1C] tabular-nums">
              {stat.value}
            </div>
            <div className="mt-1.5 text-[13.5px] font-semibold text-[#1F2428]">{stat.label}</div>
            <div className="mt-0.5 text-[12px] text-[#64748B] tabular-nums">{stat.sub}</div>
          </div>
        ))}
      </section>

      {/* Core Mandates */}
      <section className="space-y-4">
        <div className="border-b border-[#E6E2E2] pb-3">
          <h3 className="text-lg font-bold text-[#1F2428]">
            {en ? 'Core Functions & Responsibilities' : 'Chức năng và nhiệm vụ trọng tâm'}
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {mandates.map((item) => (
            <div
              key={item.index}
              className="bg-white border border-[#E6E2E2] rounded-xl p-6 space-y-2.5"
            >
              <div className="text-[12.5px] font-mono font-semibold text-[#A61C1C] tabular-nums">
                {item.index}.
              </div>
              <h4 className="text-[15.5px] font-bold text-[#1F2428] leading-snug">{item.title}</h4>
              <p className="text-[13.5px] leading-relaxed text-[#475569]">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Coordinating Units + Contact */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-[#E6E2E2] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#F1EDED]">
            <h3 className="text-[15.5px] font-bold text-[#1F2428]">
              {en ? 'Coordinating Faculties & Units' : 'Các đơn vị phối hợp trong Trường'}
            </h3>
            <p className="text-[12.5px] text-[#64748B] mt-0.5">
              {en
                ? 'Academic faculties, institutes, and administrative offices working alongside OIA.'
                : 'Danh sách khoa, viện và phòng ban phối hợp triển khai hoạt động hợp tác quốc tế.'}
            </p>
          </div>
          <div className="divide-y divide-[#F1EDED]">
            {db.DonVi.map((dv) => (
              <div
                key={dv.MaDonVi}
                className="px-6 py-3.5 flex items-center justify-between gap-4"
              >
                <span className="text-[13.5px] font-medium text-[#1F2428]">{dv.TenDonVi}</span>
                <span className="text-[12.5px] text-[#64748B] whitespace-nowrap">
                  {en
                    ? dv.LoaiDonVi === 'Khoa'
                      ? 'Faculty'
                      : dv.LoaiDonVi === 'Viện'
                      ? 'Institute'
                      : dv.LoaiDonVi === 'Trung tâm'
                      ? 'Center'
                      : 'Office'
                    : dv.LoaiDonVi}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-[#E6E2E2] rounded-xl p-6 space-y-5">
          <div className="border-b border-[#F1EDED] pb-3">
            <h3 className="text-[15.5px] font-bold text-[#1F2428]">
              {en ? 'Contact Information' : 'Thông tin liên hệ'}
            </h3>
          </div>
          <dl className="space-y-4 text-[13.5px]">
            <div className="flex items-start gap-3">
              <MapPin className="h-4 w-4 text-[#A61C1C] mt-1 shrink-0" />
              <div>
                <dt className="font-semibold text-[#1F2428]">{en ? 'Address' : 'Địa chỉ'}</dt>
                <dd className="text-[#475569] mt-0.5">
                  {en
                    ? '91 Chua Lang Street, Lang Ward, Hanoi, Vietnam'
                    : '91 Chùa Láng, Phường Láng, Hà Nội, Việt Nam'}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="h-4 w-4 text-[#A61C1C] mt-1 shrink-0" />
              <div>
                <dt className="font-semibold text-[#1F2428]">{en ? 'Telephone' : 'Điện thoại'}</dt>
                <dd className="text-[#475569] font-mono text-[13px] mt-0.5">
                  (+84) 24 3259 5161 ext. 6200
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="h-4 w-4 text-[#A61C1C] mt-1 shrink-0" />
              <div>
                <dt className="font-semibold text-[#1F2428]">Email</dt>
                <dd className="text-[#475569] mt-0.5">htqt@ftu.edu.vn</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="h-4 w-4 text-[#A61C1C] mt-1 shrink-0" />
              <div>
                <dt className="font-semibold text-[#1F2428]">
                  {en ? 'Office Hours' : 'Giờ tiếp sinh viên & đối tác'}
                </dt>
                <dd className="text-[#475569] mt-0.5">
                  {en
                    ? 'Monday – Friday · 08:00–11:30 & 13:30–17:00'
                    : 'Thứ 2 – Thứ 6 · 08:00–11:30 và 13:30–17:00'}
                </dd>
              </div>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
};
