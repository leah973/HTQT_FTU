import type { FtuDatabase } from '../types/erd.ts';

export const SEED_DATABASE: FtuDatabase = {
  // 1. DonVi
  DonVi: [
    { MaDonVi: 'HTQT', TenDonVi: 'Phòng Hợp tác Quốc tế', LoaiDonVi: 'Phòng ban' },
    { MaDonVi: 'KTKDQT', TenDonVi: 'Viện Kinh tế và Kinh doanh quốc tế', LoaiDonVi: 'Viện' },
    { MaDonVi: 'TCNH', TenDonVi: 'Khoa Tài chính - Ngân hàng', LoaiDonVi: 'Khoa' },
    { MaDonVi: 'QTKD', TenDonVi: 'Khoa Quản trị kinh doanh', LoaiDonVi: 'Khoa' },
    { MaDonVi: 'TATM', TenDonVi: 'Khoa Tiếng Anh thương mại', LoaiDonVi: 'Khoa' },
    { MaDonVi: 'LUAT', TenDonVi: 'Khoa Luật', LoaiDonVi: 'Khoa' },
    { MaDonVi: 'QLDT', TenDonVi: 'Phòng Quản lý đào tạo', LoaiDonVi: 'Phòng ban' },
  ],

  // 2. CanBo
  CanBo: [
    { MaCB: 'CB001', HoTen: 'PGS.TS. Nguyễn Thu Hằng', Email: 'hang.nt@ftu.edu.vn', ChucVu: 'Trưởng phòng HTQT', MaDonVi: 'HTQT' },
    { MaCB: 'CB002', HoTen: 'ThS. Trần Minh Đức', Email: 'duc.tm@ftu.edu.vn', ChucVu: 'Chuyên viên HTQT (Châu Á)', MaDonVi: 'HTQT' },
    { MaCB: 'CB003', HoTen: 'ThS. Lê Hoàng Yến', Email: 'yen.lh@ftu.edu.vn', ChucVu: 'Chuyên viên HTQT (Châu Âu & Học bổng)', MaDonVi: 'HTQT' },
    { MaCB: 'CB004', HoTen: 'TS. Phạm Quốc Anh', Email: 'anh.pq@ftu.edu.vn', ChucVu: 'Phó Viện trưởng', MaDonVi: 'KTKDQT' },
    { MaCB: 'CB005', HoTen: 'TS. Vũ Minh Anh', Email: 'anh.vm@ftu.edu.vn', ChucVu: 'Giảng viên chính', MaDonVi: 'TCNH' },
    { MaCB: 'CB006', HoTen: 'ThS. Đỗ Lan Phương', Email: 'phuong.dl@ftu.edu.vn', ChucVu: 'Giảng viên biên phiên dịch', MaDonVi: 'TATM' },
    { MaCB: 'CB007', HoTen: 'PGS.TS. Bùi Văn Hùng', Email: 'hung.bv@ftu.edu.vn', ChucVu: 'Trưởng khoa Luật', MaDonVi: 'LUAT' },
    { MaCB: 'CB008', HoTen: 'ThS. Ngô Gia Huy', Email: 'huy.ng@ftu.edu.vn', ChucVu: 'Chuyên viên Quản lý đào tạo', MaDonVi: 'QLDT' },
  ],

  // 3. SinhVien
  SinhVien: [
    { MaSV: '2311510042', HoTen: 'Nguyễn Thảo Vy', Email: '2311510042@ftu.edu.vn', GPA: 3.74, MaDonVi: 'KTKDQT' },
    { MaSV: '2211210085', HoTen: 'Trần Gia Bảo', Email: '2211210085@ftu.edu.vn', GPA: 3.58, MaDonVi: 'TCNH' },
    { MaSV: '2311310119', HoTen: 'Lê Minh Khôi', Email: '2311310119@ftu.edu.vn', GPA: 3.82, MaDonVi: 'QTKD' },
    { MaSV: '2211110037', HoTen: 'Phạm Ngọc Linh', Email: '2211110037@ftu.edu.vn', GPA: 3.65, MaDonVi: 'KTKDQT' },
    { MaSV: '2311610018', HoTen: 'Hoàng Thanh Mai', Email: '2311610018@ftu.edu.vn', GPA: 3.49, MaDonVi: 'TATM' },
    { MaSV: '2211710064', HoTen: 'Đặng Tuấn Kiệt', Email: '2211710064@ftu.edu.vn', GPA: 3.31, MaDonVi: 'LUAT' },
  ],

  // 4. TaiKhoan (đúng 1 trong 2 MaCB / MaSV có giá trị)
  TaiKhoan: [
    { TenDangNhap: 'admin.htqt', MatKhauHash: 'hash_demo_01', VaiTro: 'Quản trị hệ thống', MaCB: 'CB002', MaSV: null },
    { TenDangNhap: 'truongphong.htqt', MatKhauHash: 'hash_demo_02', VaiTro: 'Lãnh đạo Phòng', MaCB: 'CB001', MaSV: null },
    { TenDangNhap: 'chuyenvien.htqt', MatKhauHash: 'hash_demo_03', VaiTro: 'Chuyên viên HTQT', MaCB: 'CB003', MaSV: null },
    { TenDangNhap: 'daumoi.ktkdqt', MatKhauHash: 'hash_demo_04', VaiTro: 'Đầu mối đơn vị', MaCB: 'CB004', MaSV: null },
    { TenDangNhap: 'gv.minhanh', MatKhauHash: 'hash_demo_05', VaiTro: 'Cán bộ, giảng viên', MaCB: 'CB005', MaSV: null },
    { TenDangNhap: 'sv.2311510042', MatKhauHash: 'hash_demo_06', VaiTro: 'Sinh viên', MaCB: null, MaSV: '2311510042' },
  ],

  // 5. DoiTac
  DoiTac: [
    { MaDoiTac: 'DT001', TenDoiTac: 'Waseda University', QuocGia: 'Nhật Bản', LoaiDoiTac: 'Đại học', EmailLienHe: 'international@waseda.jp' },
    { MaDoiTac: 'DT002', TenDoiTac: 'Université Paris-Saclay', QuocGia: 'Pháp', LoaiDoiTac: 'Đại học', EmailLienHe: 'relations.intl@universite-paris-saclay.fr' },
    { MaDoiTac: 'DT003', TenDoiTac: 'University of Leeds', QuocGia: 'Vương quốc Anh', LoaiDoiTac: 'Đại học', EmailLienHe: 'partnerships@leeds.ac.uk' },
    { MaDoiTac: 'DT004', TenDoiTac: 'National University of Singapore', QuocGia: 'Singapore', LoaiDoiTac: 'Đại học', EmailLienHe: 'gro@nus.edu.sg' },
    { MaDoiTac: 'DT005', TenDoiTac: 'Chung-Ang University', QuocGia: 'Hàn Quốc', LoaiDoiTac: 'Đại học', EmailLienHe: 'oia@cau.ac.kr' },
    { MaDoiTac: 'DT006', TenDoiTac: 'Hochschule Bremen', QuocGia: 'Đức', LoaiDoiTac: 'Đại học', EmailLienHe: 'io@hs-bremen.de' },
    { MaDoiTac: 'DT007', TenDoiTac: 'University of Queensland', QuocGia: 'Úc', LoaiDoiTac: 'Đại học', EmailLienHe: 'global.partners@uq.edu.au' },
    { MaDoiTac: 'DT008', TenDoiTac: 'Tổ chức Thương mại Quốc tế (WTO Chairs)', QuocGia: 'Thụy Sĩ', LoaiDoiTac: 'Tổ chức quốc tế', EmailLienHe: 'chairs@wto-program.org' },
  ],

  // 6. ThoaThuan
  ThoaThuan: [
    { MaTT: 'TT-2024-001', MaDoiTac: 'DT001', Loai: 'MOA', NgayKy: '2024-03-15', NgayHetHan: '2028-03-15', TrangThai: 'Còn hiệu lực', MaCB: 'CB002' },
    { MaTT: 'TT-2022-014', MaDoiTac: 'DT002', Loai: 'MOU', NgayKy: '2022-01-20', NgayHetHan: '2027-01-20', TrangThai: 'Sắp hết hạn', MaCB: 'CB003' },
    { MaTT: 'TT-2023-008', MaDoiTac: 'DT003', Loai: 'MOA', NgayKy: '2023-06-10', NgayHetHan: '2027-06-10', TrangThai: 'Còn hiệu lực', MaCB: 'CB003' },
    { MaTT: 'TT-2022-021', MaDoiTac: 'DT004', Loai: 'MOA', NgayKy: '2022-02-12', NgayHetHan: '2027-02-12', TrangThai: 'Sắp hết hạn', MaCB: 'CB002' },
    { MaTT: 'TT-2024-019', MaDoiTac: 'DT005', Loai: 'MOU', NgayKy: '2024-09-01', NgayHetHan: '2029-09-01', TrangThai: 'Còn hiệu lực', MaCB: 'CB002' },
    { MaTT: 'TT-2021-009', MaDoiTac: 'DT006', Loai: 'MOA', NgayKy: '2021-11-30', NgayHetHan: '2026-11-30', TrangThai: 'Hết hạn', MaCB: 'CB003' },
    { MaTT: 'TT-2025-005', MaDoiTac: 'DT007', Loai: 'MOA', NgayKy: '2025-04-18', NgayHetHan: '2029-04-18', TrangThai: 'Còn hiệu lực', MaCB: 'CB003' },
    { MaTT: 'TT-2025-011', MaDoiTac: 'DT008', Loai: 'MOU', NgayKy: '2025-08-10', NgayHetHan: '2028-08-10', TrangThai: 'Còn hiệu lực', MaCB: 'CB001' },
  ],

  // 7. ThoaThuan_DonVi
  ThoaThuan_DonVi: [
    { MaTT: 'TT-2024-001', MaDonVi: 'KTKDQT' },
    { MaTT: 'TT-2024-001', MaDonVi: 'QTKD' },
    { MaTT: 'TT-2022-014', MaDonVi: 'TCNH' },
    { MaTT: 'TT-2022-014', MaDonVi: 'KTKDQT' },
    { MaTT: 'TT-2023-008', MaDonVi: 'TCNH' },
    { MaTT: 'TT-2023-008', MaDonVi: 'TATM' },
    { MaTT: 'TT-2022-021', MaDonVi: 'KTKDQT' },
    { MaTT: 'TT-2024-019', MaDonVi: 'QTKD' },
    { MaTT: 'TT-2025-005', MaDonVi: 'KTKDQT' },
    { MaTT: 'TT-2025-011', MaDonVi: 'LUAT' },
  ],

  // 8. ChuongTrinh (chỉ mở từ thỏa thuận còn hiệu lực)
  ChuongTrinh: [
    { MaCT: 'CT-JP-27S', TenCT: 'Trao đổi sinh viên học kỳ Xuân — Waseda', LoaiCT: 'Trao đổi sinh viên', MaTT: 'TT-2024-001', HocKy: 'HK2 2026-2027', ChiTieu: 12, HanNop: '2027-01-15' },
    { MaCT: 'CT-UK-27S', TenCT: 'Trao đổi chuyên ngành Tài chính — Leeds', LoaiCT: 'Trao đổi sinh viên', MaTT: 'TT-2023-008', HocKy: 'HK2 2026-2027', ChiTieu: 8, HanNop: '2027-01-25' },
    { MaCT: 'CT-KR-27A', TenCT: 'Học kỳ quốc tế Quản trị & Marketing — Chung-Ang', LoaiCT: 'Chuyển tiếp tín chỉ', MaTT: 'TT-2024-019', HocKy: 'HK1 2027-2028', ChiTieu: 15, HanNop: '2027-03-10' },
    { MaCT: 'CT-AU-27W', TenCT: 'Trường hè Kinh tế xanh & ESG — Queensland', LoaiCT: 'Trại hè quốc tế', MaTT: 'TT-2025-005', HocKy: 'Hè 2027', ChiTieu: 20, HanNop: '2027-02-28' },
  ],

  // 9. HoSoDangKy
  HoSoDangKy: [
    { MaHS: 'HS-2026-001', MaSV: '2211210085', MaCT: 'CT-UK-27S', NgayNop: '2026-12-10', ChungChiNN: 'IELTS 7.5', DiemXet: 8.6, TrangThai: 'Trúng tuyển', SoQuyetDinh: '1428/QĐ-ĐHNT' },
    { MaHS: 'HS-2026-002', MaSV: '2311310119', MaCT: 'CT-JP-27S', NgayNop: '2026-12-14', ChungChiNN: 'TOEFL iBT 98', DiemXet: 8.4, TrangThai: 'Đang xét duyệt', SoQuyetDinh: null },
    { MaHS: 'HS-2026-003', MaSV: '2211110037', MaCT: 'CT-KR-27A', NgayNop: '2026-12-18', ChungChiNN: 'IELTS 7.0', DiemXet: null, TrangThai: 'Đang kiểm tra', SoQuyetDinh: null },
    { MaHS: 'HS-2026-004', MaSV: '2311610018', MaCT: 'CT-AU-27W', NgayNop: '2026-12-22', ChungChiNN: 'IELTS 6.5', DiemXet: null, TrangThai: 'Đã nộp', SoQuyetDinh: null },
    { MaHS: 'HS-2026-005', MaSV: '2211710064', MaCT: 'CT-UK-27S', NgayNop: '2026-12-05', ChungChiNN: 'IELTS 6.0', DiemXet: 6.2, TrangThai: 'Từ chối', SoQuyetDinh: null },
  ],

  // 10. HocPhan
  HocPhan: [
    { MaHP: 'KTE301', TenHP: 'Kinh tế quốc tế', SoTinChi: 3 },
    { MaHP: 'TCN305', TenHP: 'Tài chính doanh nghiệp nâng cao', SoTinChi: 3 },
    { MaHP: 'QTK312', TenHP: 'Quản trị chuỗi cung ứng toàn cầu', SoTinChi: 3 },
    { MaHP: 'MAR304', TenHP: 'Marketing quốc tế', SoTinChi: 3 },
    { MaHP: 'TCN402', TenHP: 'Đầu tư và quản lý danh mục', SoTinChi: 3 },
    { MaHP: 'KTE418', TenHP: 'Phát triển bền vững và ESG', SoTinChi: 2 },
  ],

  // 11. HocPhanTuongDuong
  HocPhanTuongDuong: [
    { MaTD: 'TD-WS-01', MaDoiTac: 'DT001', TenHPDoiTac: 'International Trade Theory & Policy', MaHP: 'KTE301', NgayDuyet: '2025-02-10', HanHieuLuc: '2028-02-10' },
    { MaTD: 'TD-WS-02', MaDoiTac: 'DT001', TenHPDoiTac: 'Global Supply Chain Strategy', MaHP: 'QTK312', NgayDuyet: '2025-02-10', HanHieuLuc: '2028-02-10' },
    { MaTD: 'TD-LD-01', MaDoiTac: 'DT003', TenHPDoiTac: 'Advanced Corporate Finance', MaHP: 'TCN305', NgayDuyet: '2024-09-15', HanHieuLuc: '2027-09-15' },
    { MaTD: 'TD-LD-02', MaDoiTac: 'DT003', TenHPDoiTac: 'Portfolio Management & Risk', MaHP: 'TCN402', NgayDuyet: '2024-09-15', HanHieuLuc: '2027-09-15' },
    { MaTD: 'TD-CA-01', MaDoiTac: 'DT005', TenHPDoiTac: 'Global Marketing Analytics', MaHP: 'MAR304', NgayDuyet: '2025-05-20', HanHieuLuc: '2028-05-20' },
    { MaTD: 'TD-UQ-01', MaDoiTac: 'DT007', TenHPDoiTac: 'Sustainable Business & ESG', MaHP: 'KTE418', NgayDuyet: '2025-08-01', HanHieuLuc: '2029-08-01' },
    { MaTD: 'TD-HB-01', MaDoiTac: 'DT006', TenHPDoiTac: 'European Trade Law', MaHP: 'KTE301', NgayDuyet: '2022-05-01', HanHieuLuc: '2026-05-01' },
  ],

  // 12. CongNhanDiem
  CongNhanDiem: [
    { MaHS: 'HS-2026-001', MaTD: 'TD-LD-01', DiemGoc: 8.6, DiemQuyDoi: 4.0, TrangThai: 'Đã duyệt' },
    { MaHS: 'HS-2026-001', MaTD: 'TD-LD-02', DiemGoc: 7.8, DiemQuyDoi: 3.0, TrangThai: 'Chờ duyệt' },
  ],

  // 13. HocBong
  HocBong: [
    { MaHB: 'HB-001', TenHB: 'Học bổng Giao lưu Văn hóa Waseda', NguonTaiTro: 'Waseda University & Quỹ JASSO', GiaTri: 65000000, MaDoiTac: 'DT001' },
    { MaHB: 'HB-002', TenHB: 'Học bổng Khuyến khích Trao đổi Châu Âu', NguonTaiTro: 'University of Leeds', GiaTri: 95000000, MaDoiTac: 'DT003' },
    { MaHB: 'HB-003', TenHB: 'Học bổng Hội nhập Quốc tế FTU', NguonTaiTro: 'Quỹ phát triển FTU', GiaTri: 30000000, MaDoiTac: null },
    { MaHB: 'HB-004', TenHB: 'Học bổng Mùa hè Xanh Queensland', NguonTaiTro: 'University of Queensland', GiaTri: 48000000, MaDoiTac: 'DT007' },
  ],

  // 14. NhanHocBong
  NhanHocBong: [
    { MaHB: 'HB-002', MaSV: '2211210085', NgayCap: '2026-12-18' },
    { MaHB: 'HB-003', MaSV: '2311510042', NgayCap: '2026-11-25' },
    { MaHB: 'HB-001', MaSV: '2311310119', NgayCap: '2026-12-20' },
  ],

  // 15. SinhVienQuocTe
  SinhVienQuocTe: [
    {
      MaSVQT: 'SVQT-001',
      HoTen: 'Haruto Sato',
      QuocTich: 'Nhật Bản',
      SoHoChieu: 'TK8842103',
      HanHoChieu: '2029-05-12',
      HanVisa: '2027-01-12',
      HanBaoHiem: '2027-02-28',
      DienHoc: 'Trao đổi',
      MaDoiTac: 'DT001',
      MaCB: 'CB002',
      MaDonVi: 'KTKDQT',
      MaCT: 'CT-JP-27S',
    },
    {
      MaSVQT: 'SVQT-002',
      HoTen: 'Claire Moreau',
      QuocTich: 'Pháp',
      SoHoChieu: '21FR49318',
      HanHoChieu: '2028-09-20',
      HanVisa: '2027-06-30',
      HanBaoHiem: '2027-01-08',
      DienHoc: 'Trao đổi',
      MaDoiTac: 'DT002',
      MaCB: 'CB003',
      MaDonVi: 'TCNH',
      MaCT: null,
    },
    {
      MaSVQT: 'SVQT-003',
      HoTen: 'Min-ji Park',
      QuocTich: 'Hàn Quốc',
      SoHoChieu: 'M59102847',
      HanHoChieu: '2027-03-04',
      HanVisa: '2027-05-15',
      HanBaoHiem: '2027-08-30',
      DienHoc: 'Chính quy',
      MaDoiTac: 'DT005',
      MaCB: 'CB002',
      MaDonVi: 'QTKD',
      MaCT: 'CT-KR-27A',
    },
  ],

  // 16. DoanCongTac
  DoanCongTac: [
    {
      MaDoan: 'DC-2026-01',
      TenDoan: 'Đoàn công tác tái ký MOU & mở rộng học bổng tại Singapore',
      LoaiDoan: 'Đoàn ra',
      MaDoiTac: 'DT004',
      MaDonVi: 'HTQT',
      NgayDi: '2026-12-10',
      NgayVe: '2026-12-16',
      KinhPhi: 145000000,
      TrangThai: 'Đã hoàn thành',
    },
    {
      MaDoan: 'DC-2027-02',
      TenDoan: 'Đoàn giảng viên tham dự Hội nghị Tài chính Leeds',
      LoaiDoan: 'Đoàn ra',
      MaDoiTac: 'DT003',
      MaDonVi: 'TCNH',
      NgayDi: '2027-01-18',
      NgayVe: '2027-01-26',
      KinhPhi: 210000000,
      TrangThai: 'Đã phê duyệt',
    },
    {
      MaDoan: 'DC-2027-03',
      TenDoan: 'Đoàn chuyên gia Waseda làm việc về chương trình liên kết',
      LoaiDoan: 'Đoàn vào',
      MaDoiTac: 'DT001',
      MaDonVi: 'KTKDQT',
      NgayDi: '2027-01-06',
      NgayVe: '2027-01-09',
      KinhPhi: 42000000,
      TrangThai: 'Đã phê duyệt',
    },
    {
      MaDoan: 'DC-2027-04',
      TenDoan: 'Đoàn khảo sát đàm phán gia hạn tại Paris-Saclay',
      LoaiDoan: 'Đoàn ra',
      MaDoiTac: 'DT002',
      MaDonVi: 'HTQT',
      NgayDi: '2027-02-05',
      NgayVe: '2027-02-12',
      KinhPhi: 185000000,
      TrangThai: 'Đề xuất',
    },
  ],

  // 17. DoanCongTac_CanBo
  DoanCongTac_CanBo: [
    { MaDoan: 'DC-2026-01', MaCB: 'CB001', VaiTro: 'Trưởng đoàn' },
    { MaDoan: 'DC-2026-01', MaCB: 'CB002', VaiTro: 'Thư ký đoàn' },
    { MaDoan: 'DC-2027-02', MaCB: 'CB005', VaiTro: 'Trưởng đoàn' },
    { MaDoan: 'DC-2027-02', MaCB: 'CB003', VaiTro: 'Thành viên' },
    { MaDoan: 'DC-2027-03', MaCB: 'CB004', VaiTro: 'Trưởng đoàn' },
    { MaDoan: 'DC-2027-03', MaCB: 'CB006', VaiTro: 'Thư ký đoàn' },
    { MaDoan: 'DC-2027-04', MaCB: 'CB001', VaiTro: 'Trưởng đoàn' },
    { MaDoan: 'DC-2027-04', MaCB: 'CB007', VaiTro: 'Thành viên' },
  ],

  // 18. HoChieuCongVu
  HoChieuCongVu: [
    { SoHoChieu: 'C0194821', MaCB: 'CB001', NgayHetHan: '2029-08-15' },
    { SoHoChieu: 'C0215044', MaCB: 'CB002', NgayHetHan: '2028-11-22' },
    { SoHoChieu: 'C0249910', MaCB: 'CB003', NgayHetHan: '2030-03-10' },
    { SoHoChieu: 'C0183329', MaCB: 'CB004', NgayHetHan: '2027-04-28' },
    { SoHoChieu: 'C0231187', MaCB: 'CB005', NgayHetHan: '2027-06-05' },
    { SoHoChieu: 'C0267402', MaCB: 'CB007', NgayHetHan: '2031-01-19' },
  ],

  // 19. MuonHoChieu (C0215044 đang quá hạn chưa trả để trình diễn cảnh báo + chặn mượn trùng!)
  MuonHoChieu: [
    { MaMuon: 'MHC-001', SoHoChieu: 'C0194821', MaDoan: 'DC-2026-01', NgayMuon: '2026-12-08', NgayTra: '2026-12-19' },
    { MaMuon: 'MHC-002', SoHoChieu: 'C0215044', MaDoan: 'DC-2026-01', NgayMuon: '2026-12-08', NgayTra: null },
  ],

  // 20. DuAn
  DuAn: [
    {
      MaDA: 'DA-2025-01',
      TenDA: 'Tăng cường năng lực giảng dạy Thương mại Xanh (ERASMUS+)',
      NhaTaiTro: 'Ủy ban Châu Âu (EU)',
      KinhPhi: 3200000000,
      NgayBatDau: '2025-03-01',
      NgayKetThuc: '2027-09-30',
      TrangThai: 'Đang triển khai',
      MaDonVi: 'KTKDQT',
      MaCB: 'CB004',
    },
    {
      MaDA: 'DA-2026-02',
      TenDA: 'Chương trình WTO Chairs giai đoạn mở rộng tại FTU',
      NhaTaiTro: 'Tổ chức Thương mại Thế giới (WTO)',
      KinhPhi: 1450000000,
      NgayBatDau: '2026-01-15',
      NgayKetThuc: '2028-12-31',
      TrangThai: 'Đang triển khai',
      MaDonVi: 'LUAT',
      MaCB: 'CB007',
    },
    {
      MaDA: 'DA-2026-03',
      TenDA: 'Nghiên cứu chuỗi cung ứng bán dẫn Việt Nam - Nhật Bản',
      NhaTaiTro: 'Quỹ Japan Foundation',
      KinhPhi: 680000000,
      NgayBatDau: '2026-06-01',
      NgayKetThuc: '2027-03-31',
      TrangThai: 'Đang triển khai',
      MaDonVi: 'KTKDQT',
      MaCB: 'CB002',
    },
  ],

  // 21. DuAn_ThanhVien
  DuAn_ThanhVien: [
    { MaDA: 'DA-2025-01', MaCB: 'CB004', VaiTro: 'Chủ nhiệm đề án' },
    { MaDA: 'DA-2025-01', MaCB: 'CB003', VaiTro: 'Điều phối quốc tế' },
    { MaDA: 'DA-2026-02', MaCB: 'CB007', VaiTro: 'Chủ nhiệm' },
    { MaDA: 'DA-2026-02', MaCB: 'CB001', VaiTro: 'Cố vấn cấp cao' },
    { MaDA: 'DA-2026-03', MaCB: 'CB002', VaiTro: 'Điều phối viên' },
    { MaDA: 'DA-2026-03', MaCB: 'CB005', VaiTro: 'Nghiên cứu viên chính' },
  ],

  // 22. DuAn_DoiTac
  DuAn_DoiTac: [
    { MaDA: 'DA-2025-01', MaDoiTac: 'DT002' },
    { MaDA: 'DA-2025-01', MaDoiTac: 'DT003' },
    { MaDA: 'DA-2026-02', MaDoiTac: 'DT008' },
    { MaDA: 'DA-2026-03', MaDoiTac: 'DT001' },
  ],

  // 23. HoiThao
  HoiThao: [
    { MaHT: 'HT-2027-01', TenHT: 'Hội thảo Quốc tế Kinh tế tuần hoàn & Thương mại bền vững', NgayToChuc: '2027-01-22', MaDonVi: 'KTKDQT' },
    { MaHT: 'HT-2027-02', TenHT: 'Diễn đàn Pháp luật Thương mại Số ASEAN - EU', NgayToChuc: '2027-03-14', MaDonVi: 'LUAT' },
    { MaHT: 'HT-2027-03', TenHT: 'Tọa đàm Hợp tác Đại học Việt Nam - Nhật Bản 2027', NgayToChuc: '2027-04-08', MaDonVi: 'HTQT' },
  ],

  // 24. HoiThao_DoiTac (bảng bổ sung để liên thông đối tác đồng tổ chức)
  HoiThao_DoiTac: [
    { MaHT: 'HT-2027-01', MaDoiTac: 'DT003' },
    { MaHT: 'HT-2027-01', MaDoiTac: 'DT007' },
    { MaHT: 'HT-2027-02', MaDoiTac: 'DT008' },
    { MaHT: 'HT-2027-02', MaDoiTac: 'DT002' },
    { MaHT: 'HT-2027-03', MaDoiTac: 'DT001' },
  ],

  // 25. YeuCauDichThuat (MaHT nullable, MaCB nullable thay NguoiDich)
  YeuCauDichThuat: [
    {
      MaYC: 'YC-2026-01',
      MaDonVi: 'KTKDQT',
      MaHT: 'HT-2027-01',
      LoaiYC: 'Phiên dịch hội thảo',
      TieuDe: 'Phiên dịch song ngữ Anh - Việt cho phiên toàn thể hội thảo',
      MaCB: 'CB006',
      HanHoanThanh: '2027-01-10',
      TrangThai: 'Đang dịch',
    },
    {
      MaYC: 'YC-2026-02',
      MaDonVi: 'HTQT',
      MaHT: null,
      LoaiYC: 'Dịch thỏa thuận',
      TieuDe: 'Rà soát & dịch dự thảo gia hạn MOU Paris-Saclay',
      MaCB: null,
      HanHoanThanh: '2027-01-03',
      TrangThai: 'Chờ phân công',
    },
    {
      MaYC: 'YC-2026-03',
      MaDonVi: 'LUAT',
      MaHT: 'HT-2027-02',
      LoaiYC: 'Biên dịch tài liệu',
      TieuDe: 'Biên dịch kỷ yếu tóm tắt Diễn đàn WTO Chairs',
      MaCB: null,
      HanHoanThanh: '2027-02-20',
      TrangThai: 'Chờ phân công',
    },
    {
      MaYC: 'YC-2026-04',
      MaDonVi: 'QLDT',
      MaHT: null,
      LoaiYC: 'Dịch công chứng',
      TieuDe: 'Dịch bảng điểm đối sánh sinh viên trao đổi kỳ Xuân',
      MaCB: 'CB003',
      HanHoanThanh: '2026-12-20',
      TrangThai: 'Hoàn thành',
    },
  ],

  NhatKy: [
    {
      id: 'NK-001',
      thoiGian: '2026-12-22 14:20',
      nguoiThucHien: 'Hoàng Thanh Mai',
      vaiTro: 'Sinh viên',
      bang: 'HoSoDangKy',
      hanhDong: 'Nộp hồ sơ',
      moTa: 'Nộp hồ sơ HS-2026-004 vào chương trình CT-AU-27W (Queensland).',
    },
    {
      id: 'NK-002',
      thoiGian: '2026-12-19 09:45',
      nguoiThucHien: 'ThS. Trần Minh Đức',
      vaiTro: 'Chuyên viên HTQT',
      bang: 'MuonHoChieu',
      hanhDong: 'Ghi nhận trả',
      moTa: 'Hoàn trả hộ chiếu công vụ C0194821 sau đoàn DC-2026-01.',
    },
    {
      id: 'NK-003',
      thoiGian: '2026-12-18 16:05',
      nguoiThucHien: 'PGS.TS. Nguyễn Thu Hằng',
      vaiTro: 'Lãnh đạo Phòng',
      bang: 'HoSoDangKy',
      hanhDong: 'Phê duyệt',
      moTa: 'Cấp quyết định 1428/QĐ-ĐHNT trúng tuyển cho HS-2026-001 (Trần Gia Bảo).',
    },
  ],
};
