// Toàn bộ 25 bảng theo ERD và các điều chỉnh được đề xuất cho Phòng HTQT FTU
// (24 bảng gốc + HoiThao_DoiTac + bổ sung các khóa ngoại liên thông + bảng NhatKy)

export type AppScreen =
  | 'overview'
  | 'about'
  | 'scholarships'
  | 'partners'
  | 'exchange'
  | 'international'
  | 'delegations'
  | 'activities';

export type VaiTroHeThong =
  | 'Quản trị hệ thống'
  | 'Lãnh đạo Phòng'
  | 'Chuyên viên HTQT'
  | 'Đầu mối đơn vị'
  | 'Cán bộ, giảng viên'
  | 'Sinh viên';

// 1. DonVi
export interface DonVi {
  MaDonVi: string;
  TenDonVi: string;
  LoaiDonVi: 'Khoa' | 'Viện' | 'Phòng ban' | 'Trung tâm';
}

// 2. CanBo
export interface CanBo {
  MaCB: string;
  HoTen: string;
  Email: string;
  ChucVu: string;
  MaDonVi: string;
}

// 3. SinhVien
export interface SinhVien {
  MaSV: string;
  HoTen: string;
  Email: string;
  GPA: number; // thang 4.0
  MaDonVi: string;
}

// 4. TaiKhoan (Ràng buộc: chỉ 1 trong 2 MaCB hoặc MaSV có giá trị)
export interface TaiKhoan {
  TenDangNhap: string;
  MatKhauHash: string;
  VaiTro: VaiTroHeThong;
  MaCB: string | null;
  MaSV: string | null;
}

// 5. DoiTac
export interface DoiTac {
  MaDoiTac: string;
  TenDoiTac: string;
  QuocGia: string;
  LoaiDoiTac: 'Đại học' | 'Tổ chức quốc tế' | 'Doanh nghiệp' | 'Viện nghiên cứu';
  EmailLienHe: string;
}

// 6. ThoaThuan
export type TrangThaiThoaThuan = 'Còn hiệu lực' | 'Sắp hết hạn' | 'Hết hạn' | 'Đang đàm phán';

export interface ThoaThuan {
  MaTT: string;
  MaDoiTac: string;
  Loai: 'MOU' | 'MOA';
  NgayKy: string; // YYYY-MM-DD
  NgayHetHan: string; // YYYY-MM-DD
  TrangThai: TrangThaiThoaThuan;
  MaCB: string; // cán bộ phụ trách
}

// 7. ThoaThuan_DonVi
export interface ThoaThuan_DonVi {
  MaTT: string;
  MaDonVi: string;
}

// 8. ChuongTrinh
export interface ChuongTrinh {
  MaCT: string;
  TenCT: string;
  LoaiCT: 'Trao đổi sinh viên' | 'Chuyển tiếp tín chỉ' | 'Trại hè quốc tế' | 'Liên kết ngắn hạn';
  MaTT: string;
  HocKy: string;
  ChiTieu: number;
  HanNop: string; // YYYY-MM-DD
}

// 9. HoSoDangKy
export type TrangThaiHoSo =
  | 'Đã nộp'
  | 'Đang kiểm tra'
  | 'Đang xét duyệt'
  | 'Trúng tuyển'
  | 'Từ chối';

export interface HoSoDangKy {
  MaHS: string;
  MaSV: string;
  MaCT: string;
  NgayNop: string;
  ChungChiNN: string;
  DiemXet: number | null;
  TrangThai: TrangThaiHoSo;
  SoQuyetDinh: string | null;
  PdfFileName?: string | null;
  PdfFileSize?: number | null;
  PdfUrl?: string | null;
}

// 10. HocPhan
export interface HocPhan {
  MaHP: string;
  TenHP: string;
  SoTinChi: number;
}

// 11. HocPhanTuongDuong
export interface HocPhanTuongDuong {
  MaTD: string;
  MaDoiTac: string;
  TenHPDoiTac: string;
  MaHP: string;
  NgayDuyet: string;
  HanHieuLuc: string;
}

// 12. CongNhanDiem
export type TrangThaiCongNhan = 'Chờ duyệt' | 'Đã duyệt' | 'Yêu cầu bổ sung';

export interface CongNhanDiem {
  MaHS: string;
  MaTD: string;
  DiemGoc: number; // thang 10 tại trường đối tác (quy chuẩn demo)
  DiemQuyDoi: number; // thang 4.0 FTU
  TrangThai: TrangThaiCongNhan;
}

// 13. HocBong (bổ sung MaDoiTac có thể trống)
export interface HocBong {
  MaHB: string;
  TenHB: string;
  NguonTaiTro: string;
  GiaTri: number; // VND
  MaDoiTac: string | null;
}

// 14. NhanHocBong
export interface NhanHocBong {
  MaHB: string;
  MaSV: string;
  NgayCap: string;
}

// 15. SinhVienQuocTe (bổ sung MaDonVi và MaCT có thể trống)
export interface SinhVienQuocTe {
  MaSVQT: string;
  HoTen: string;
  QuocTich: string;
  SoHoChieu: string;
  HanHoChieu: string;
  HanVisa: string;
  HanBaoHiem: string;
  DienHoc: 'Trao đổi' | 'Chính quy' | 'Thực tập' | 'Học bổng Chính phủ';
  MaDoiTac: string;
  MaCB: string; // chuyên viên tiếp nhận
  MaDonVi: string; // khoa/viện tiếp nhận
  MaCT: string | null; // chương trình đến (có thể trống)
}

// 16. DoanCongTac
export type TrangThaiDoan = 'Đề xuất' | 'Đã phê duyệt' | 'Đang diễn ra' | 'Đã hoàn thành';

export interface DoanCongTac {
  MaDoan: string;
  TenDoan: string;
  LoaiDoan: 'Đoàn ra' | 'Đoàn vào';
  MaDoiTac: string;
  MaDonVi: string;
  NgayDi: string;
  NgayVe: string;
  KinhPhi: number; // VND
  TrangThai: TrangThaiDoan;
}

// 17. DoanCongTac_CanBo
export interface DoanCongTac_CanBo {
  MaDoan: string;
  MaCB: string;
  VaiTro: 'Trưởng đoàn' | 'Thành viên' | 'Thư ký đoàn';
}

// 18. HoChieuCongVu
export interface HoChieuCongVu {
  SoHoChieu: string;
  MaCB: string;
  NgayHetHan: string;
}

// 19. MuonHoChieu (ràng buộc mỗi SoHoChieu chỉ 1 lượt chưa có NgayTra)
export interface MuonHoChieu {
  MaMuon: string;
  SoHoChieu: string;
  MaDoan: string;
  NgayMuon: string;
  NgayTra: string | null;
}

// 20. DuAn
export type TrangThaiDuAn = 'Đang triển khai' | 'Tạm dừng' | 'Hoàn thành' | 'Đề xuất';

export interface DuAn {
  MaDA: string;
  TenDA: string;
  NhaTaiTro: string;
  KinhPhi: number; // VND
  NgayBatDau: string;
  NgayKetThuc: string;
  TrangThai: TrangThaiDuAn;
  MaDonVi: string;
  MaCB: string; // chủ nhiệm / phụ trách
}

// 21. DuAn_ThanhVien
export interface DuAn_ThanhVien {
  MaDA: string;
  MaCB: string;
  VaiTro: string;
}

// 22. DuAn_DoiTac
export interface DuAn_DoiTac {
  MaDA: string;
  MaDoiTac: string;
}

// 23. HoiThao
export interface HoiThao {
  MaHT: string;
  TenHT: string;
  NgayToChuc: string;
  MaDonVi: string;
}

// 24. HoiThao_DoiTac (bảng mới bổ sung nâng tổng lên 25 bảng)
export interface HoiThao_DoiTac {
  MaHT: string;
  MaDoiTac: string;
}

// 25. YeuCauDichThuat (MaHT nullable, thay NguoiDich bằng MaCB nullable)
export type TrangThaiDichThuat = 'Chờ phân công' | 'Đang dịch' | 'Hoàn thành';

export interface YeuCauDichThuat {
  MaYC: string;
  MaDonVi: string;
  MaHT: string | null;
  LoaiYC: 'Biên dịch tài liệu' | 'Phiên dịch hội thảo' | 'Dịch công chứng' | 'Dịch thỏa thuận';
  TieuDe: string;
  MaCB: string | null; // cán bộ dịch được phân công
  HanHoanThanh: string;
  TrangThai: TrangThaiDichThuat;
}

// Bảng phụ nhật ký thay đổi (đề xuất bổ sung trong mục 5)
export interface NhatKy {
  id: string;
  thoiGian: string; // ISO string hoặc YYYY-MM-DD HH:mm
  nguoiThucHien: string;
  vaiTro: VaiTroHeThong;
  bang: string;
  hanhDong: string;
  moTa: string;
}

export interface FtuDatabase {
  DonVi: DonVi[];
  CanBo: CanBo[];
  SinhVien: SinhVien[];
  TaiKhoan: TaiKhoan[];
  DoiTac: DoiTac[];
  ThoaThuan: ThoaThuan[];
  ThoaThuan_DonVi: ThoaThuan_DonVi[];
  ChuongTrinh: ChuongTrinh[];
  HoSoDangKy: HoSoDangKy[];
  HocPhan: HocPhan[];
  HocPhanTuongDuong: HocPhanTuongDuong[];
  CongNhanDiem: CongNhanDiem[];
  HocBong: HocBong[];
  NhanHocBong: NhanHocBong[];
  SinhVienQuocTe: SinhVienQuocTe[];
  DoanCongTac: DoanCongTac[];
  DoanCongTac_CanBo: DoanCongTac_CanBo[];
  HoChieuCongVu: HoChieuCongVu[];
  MuonHoChieu: MuonHoChieu[];
  DuAn: DuAn[];
  DuAn_ThanhVien: DuAn_ThanhVien[];
  DuAn_DoiTac: DuAn_DoiTac[];
  HoiThao: HoiThao[];
  HoiThao_DoiTac: HoiThao_DoiTac[];
  YeuCauDichThuat: YeuCauDichThuat[];
  NhatKy: NhatKy[];
}

export const ROLE_OPTIONS: {
  role: VaiTroHeThong;
  shortDesc: string;
  demoAccount: string;
}[] = [
  {
    role: 'Quản trị hệ thống',
    shortDesc: 'Toàn quyền danh mục, tài khoản, nhật ký',
    demoAccount: 'admin.htqt',
  },
  {
    role: 'Lãnh đạo Phòng',
    shortDesc: 'Xem toàn bộ, phê duyệt, xuất báo cáo',
    demoAccount: 'truongphong.htqt',
  },
  {
    role: 'Chuyên viên HTQT',
    shortDesc: 'Thêm, sửa đối tác, hồ sơ, hộ chiếu, SVQT',
    demoAccount: 'chuyenvien.htqt',
  },
  {
    role: 'Đầu mối đơn vị',
    shortDesc: 'Dữ liệu đơn vị, gửi dịch thuật, đề xuất đoàn',
    demoAccount: 'daumoi.ktkdqt',
  },
  {
    role: 'Cán bộ, giảng viên',
    shortDesc: 'Xem đoàn, dự án, hộ chiếu của mình',
    demoAccount: 'gv.minhanh',
  },
  {
    role: 'Sinh viên',
    shortDesc: 'Xem chương trình, nộp hồ sơ, kết quả điểm',
    demoAccount: 'sv.101',
  },
];

export const ERD_TABLE_GROUPS: { group: string; tables: (keyof Omit<FtuDatabase, 'NhatKy'>)[] }[] = [
  { group: 'Danh mục & tài khoản', tables: ['DonVi', 'CanBo', 'SinhVien', 'TaiKhoan'] },
  { group: 'Đối tác & thỏa thuận', tables: ['DoiTac', 'ThoaThuan', 'ThoaThuan_DonVi'] },
  { group: 'Trao đổi & tín chỉ', tables: ['ChuongTrinh', 'HoSoDangKy', 'HocPhan', 'HocPhanTuongDuong', 'CongNhanDiem'] },
  { group: 'Học bổng & SV quốc tế', tables: ['HocBong', 'NhanHocBong', 'SinhVienQuocTe'] },
  { group: 'Đoàn công tác & hộ chiếu', tables: ['DoanCongTac', 'DoanCongTac_CanBo', 'HoChieuCongVu', 'MuonHoChieu'] },
  { group: 'Dự án, hội thảo & dịch', tables: ['DuAn', 'DuAn_ThanhVien', 'DuAn_DoiTac', 'HoiThao', 'HoiThao_DoiTac', 'YeuCauDichThuat'] },
];
