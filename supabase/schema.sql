-- ============================================================================
-- CSDL Số hóa Phòng Hợp tác Quốc tế FTU (Supabase / PostgreSQL)
-- Bao gồm toàn bộ 25 bảng nghiệp vụ theo ERD + bảng NhatKy hệ thống.
-- Cách dùng: Mở Supabase Dashboard -> SQL Editor -> dán toàn bộ file này -> Run.
-- ============================================================================

-- 1. DonVi
CREATE TABLE IF NOT EXISTS public."DonVi" (
  "MaDonVi" TEXT PRIMARY KEY,
  "TenDonVi" TEXT NOT NULL,
  "LoaiDonVi" TEXT NOT NULL CHECK ("LoaiDonVi" IN ('Khoa', 'Viện', 'Phòng ban', 'Trung tâm'))
);

-- 2. CanBo
CREATE TABLE IF NOT EXISTS public."CanBo" (
  "MaCB" TEXT PRIMARY KEY,
  "HoTen" TEXT NOT NULL,
  "Email" TEXT NOT NULL UNIQUE,
  "ChucVu" TEXT NOT NULL,
  "MaDonVi" TEXT NOT NULL REFERENCES public."DonVi"("MaDonVi") ON UPDATE CASCADE
);

-- 3. SinhVien
CREATE TABLE IF NOT EXISTS public."SinhVien" (
  "MaSV" TEXT PRIMARY KEY,
  "HoTen" TEXT NOT NULL,
  "Email" TEXT NOT NULL UNIQUE,
  "GPA" NUMERIC(3,2) NOT NULL CHECK ("GPA" >= 0 AND "GPA" <= 4),
  "MaDonVi" TEXT NOT NULL REFERENCES public."DonVi"("MaDonVi") ON UPDATE CASCADE
);

-- 4. TaiKhoan (Ràng buộc đúng 1 trong 2 MaCB hoặc MaSV có giá trị)
CREATE TABLE IF NOT EXISTS public."TaiKhoan" (
  "TenDangNhap" TEXT PRIMARY KEY,
  "MatKhauHash" TEXT NOT NULL,
  "VaiTro" TEXT NOT NULL CHECK ("VaiTro" IN (
    'Quản trị hệ thống',
    'Lãnh đạo Phòng',
    'Chuyên viên HTQT',
    'Đầu mối đơn vị',
    'Cán bộ, giảng viên',
    'Sinh viên'
  )),
  "MaCB" TEXT UNIQUE REFERENCES public."CanBo"("MaCB") ON UPDATE CASCADE,
  "MaSV" TEXT UNIQUE REFERENCES public."SinhVien"("MaSV") ON UPDATE CASCADE,
  CONSTRAINT chk_taikhoan_owner CHECK ((("MaCB" IS NOT NULL)::int + ("MaSV" IS NOT NULL)::int) = 1)
);

-- 5. DoiTac
CREATE TABLE IF NOT EXISTS public."DoiTac" (
  "MaDoiTac" TEXT PRIMARY KEY,
  "TenDoiTac" TEXT NOT NULL,
  "QuocGia" TEXT NOT NULL,
  "LoaiDoiTac" TEXT NOT NULL CHECK ("LoaiDoiTac" IN ('Đại học', 'Tổ chức quốc tế', 'Doanh nghiệp', 'Viện nghiên cứu')),
  "EmailLienHe" TEXT NOT NULL
);

-- 6. ThoaThuan
CREATE TABLE IF NOT EXISTS public."ThoaThuan" (
  "MaTT" TEXT PRIMARY KEY,
  "MaDoiTac" TEXT NOT NULL REFERENCES public."DoiTac"("MaDoiTac") ON UPDATE CASCADE,
  "Loai" TEXT NOT NULL CHECK ("Loai" IN ('MOU', 'MOA')),
  "NgayKy" DATE NOT NULL,
  "NgayHetHan" DATE NOT NULL CHECK ("NgayHetHan" >= "NgayKy"),
  "TrangThai" TEXT NOT NULL CHECK ("TrangThai" IN ('Còn hiệu lực', 'Sắp hết hạn', 'Hết hạn', 'Đang đàm phán')),
  "MaCB" TEXT NOT NULL REFERENCES public."CanBo"("MaCB") ON UPDATE CASCADE
);

-- 7. ThoaThuan_DonVi
CREATE TABLE IF NOT EXISTS public."ThoaThuan_DonVi" (
  "MaTT" TEXT NOT NULL REFERENCES public."ThoaThuan"("MaTT") ON DELETE CASCADE ON UPDATE CASCADE,
  "MaDonVi" TEXT NOT NULL REFERENCES public."DonVi"("MaDonVi") ON UPDATE CASCADE,
  PRIMARY KEY ("MaTT", "MaDonVi")
);

-- 8. ChuongTrinh
CREATE TABLE IF NOT EXISTS public."ChuongTrinh" (
  "MaCT" TEXT PRIMARY KEY,
  "TenCT" TEXT NOT NULL,
  "LoaiCT" TEXT NOT NULL CHECK ("LoaiCT" IN ('Trao đổi sinh viên', 'Chuyển tiếp tín chỉ', 'Trại hè quốc tế', 'Liên kết ngắn hạn')),
  "MaTT" TEXT NOT NULL REFERENCES public."ThoaThuan"("MaTT") ON UPDATE CASCADE,
  "HocKy" TEXT NOT NULL,
  "ChiTieu" INTEGER NOT NULL CHECK ("ChiTieu" > 0),
  "HanNop" DATE NOT NULL
);

-- 9. HoSoDangKy (Chặn 1 sinh viên nộp trùng 1 chương trình)
CREATE TABLE IF NOT EXISTS public."HoSoDangKy" (
  "MaHS" TEXT PRIMARY KEY,
  "MaSV" TEXT NOT NULL REFERENCES public."SinhVien"("MaSV") ON UPDATE CASCADE,
  "MaCT" TEXT NOT NULL REFERENCES public."ChuongTrinh"("MaCT") ON UPDATE CASCADE,
  "NgayNop" DATE NOT NULL,
  "ChungChiNN" TEXT NOT NULL,
  "DiemXet" NUMERIC(4,2) CHECK ("DiemXet" IS NULL OR ("DiemXet" >= 0 AND "DiemXet" <= 10)),
  "TrangThai" TEXT NOT NULL CHECK ("TrangThai" IN ('Đã nộp', 'Đang kiểm tra', 'Đang xét duyệt', 'Trúng tuyển', 'Từ chối')),
  "SoQuyetDinh" TEXT,
  CONSTRAINT uq_hosodangky_sv_ct UNIQUE ("MaSV", "MaCT")
);

-- 10. HocPhan
CREATE TABLE IF NOT EXISTS public."HocPhan" (
  "MaHP" TEXT PRIMARY KEY,
  "TenHP" TEXT NOT NULL,
  "SoTinChi" INTEGER NOT NULL CHECK ("SoTinChi" > 0)
);

-- 11. HocPhanTuongDuong
CREATE TABLE IF NOT EXISTS public."HocPhanTuongDuong" (
  "MaTD" TEXT PRIMARY KEY,
  "MaDoiTac" TEXT NOT NULL REFERENCES public."DoiTac"("MaDoiTac") ON UPDATE CASCADE,
  "TenHPDoiTac" TEXT NOT NULL,
  "MaHP" TEXT NOT NULL REFERENCES public."HocPhan"("MaHP") ON UPDATE CASCADE,
  "NgayDuyet" DATE NOT NULL,
  "HanHieuLuc" DATE NOT NULL CHECK ("HanHieuLuc" >= "NgayDuyet")
);

-- 12. CongNhanDiem
CREATE TABLE IF NOT EXISTS public."CongNhanDiem" (
  "MaHS" TEXT NOT NULL REFERENCES public."HoSoDangKy"("MaHS") ON DELETE CASCADE ON UPDATE CASCADE,
  "MaTD" TEXT NOT NULL REFERENCES public."HocPhanTuongDuong"("MaTD") ON UPDATE CASCADE,
  "DiemGoc" NUMERIC(4,2) NOT NULL CHECK ("DiemGoc" >= 0 AND "DiemGoc" <= 10),
  "DiemQuyDoi" NUMERIC(3,2) NOT NULL CHECK ("DiemQuyDoi" >= 0 AND "DiemQuyDoi" <= 4),
  "TrangThai" TEXT NOT NULL CHECK ("TrangThai" IN ('Chờ duyệt', 'Đã duyệt', 'Yêu cầu bổ sung')),
  PRIMARY KEY ("MaHS", "MaTD")
);

-- 13. HocBong
CREATE TABLE IF NOT EXISTS public."HocBong" (
  "MaHB" TEXT PRIMARY KEY,
  "TenHB" TEXT NOT NULL,
  "NguonTaiTro" TEXT NOT NULL,
  "GiaTri" BIGINT NOT NULL CHECK ("GiaTri" > 0),
  "MaDoiTac" TEXT REFERENCES public."DoiTac"("MaDoiTac") ON UPDATE CASCADE
);

-- 14. NhanHocBong
CREATE TABLE IF NOT EXISTS public."NhanHocBong" (
  "MaHB" TEXT NOT NULL REFERENCES public."HocBong"("MaHB") ON DELETE CASCADE ON UPDATE CASCADE,
  "MaSV" TEXT NOT NULL REFERENCES public."SinhVien"("MaSV") ON UPDATE CASCADE,
  "NgayCap" DATE NOT NULL,
  PRIMARY KEY ("MaHB", "MaSV", "NgayCap")
);

-- 15. SinhVienQuocTe
CREATE TABLE IF NOT EXISTS public."SinhVienQuocTe" (
  "MaSVQT" TEXT PRIMARY KEY,
  "HoTen" TEXT NOT NULL,
  "QuocTich" TEXT NOT NULL,
  "SoHoChieu" TEXT NOT NULL,
  "HanHoChieu" DATE NOT NULL,
  "HanVisa" DATE NOT NULL,
  "HanBaoHiem" DATE NOT NULL,
  "DienHoc" TEXT NOT NULL CHECK ("DienHoc" IN ('Trao đổi', 'Chính quy', 'Thực tập', 'Học bổng Chính phủ')),
  "MaDoiTac" TEXT NOT NULL REFERENCES public."DoiTac"("MaDoiTac") ON UPDATE CASCADE,
  "MaCB" TEXT NOT NULL REFERENCES public."CanBo"("MaCB") ON UPDATE CASCADE,
  "MaDonVi" TEXT NOT NULL REFERENCES public."DonVi"("MaDonVi") ON UPDATE CASCADE,
  "MaCT" TEXT REFERENCES public."ChuongTrinh"("MaCT") ON UPDATE CASCADE
);

-- 16. DoanCongTac
CREATE TABLE IF NOT EXISTS public."DoanCongTac" (
  "MaDoan" TEXT PRIMARY KEY,
  "TenDoan" TEXT NOT NULL,
  "LoaiDoan" TEXT NOT NULL CHECK ("LoaiDoan" IN ('Đoàn ra', 'Đoàn vào')),
  "MaDoiTac" TEXT NOT NULL REFERENCES public."DoiTac"("MaDoiTac") ON UPDATE CASCADE,
  "MaDonVi" TEXT NOT NULL REFERENCES public."DonVi"("MaDonVi") ON UPDATE CASCADE,
  "NgayDi" DATE NOT NULL,
  "NgayVe" DATE NOT NULL CHECK ("NgayVe" >= "NgayDi"),
  "KinhPhi" BIGINT NOT NULL CHECK ("KinhPhi" >= 0),
  "TrangThai" TEXT NOT NULL CHECK ("TrangThai" IN ('Đề xuất', 'Đã phê duyệt', 'Đang diễn ra', 'Đã hoàn thành'))
);

-- 17. DoanCongTac_CanBo
CREATE TABLE IF NOT EXISTS public."DoanCongTac_CanBo" (
  "MaDoan" TEXT NOT NULL REFERENCES public."DoanCongTac"("MaDoan") ON DELETE CASCADE ON UPDATE CASCADE,
  "MaCB" TEXT NOT NULL REFERENCES public."CanBo"("MaCB") ON UPDATE CASCADE,
  "VaiTro" TEXT NOT NULL CHECK ("VaiTro" IN ('Trưởng đoàn', 'Thành viên', 'Thư ký đoàn')),
  PRIMARY KEY ("MaDoan", "MaCB")
);

-- 18. HoChieuCongVu
CREATE TABLE IF NOT EXISTS public."HoChieuCongVu" (
  "SoHoChieu" TEXT PRIMARY KEY,
  "MaCB" TEXT NOT NULL REFERENCES public."CanBo"("MaCB") ON UPDATE CASCADE,
  "NgayHetHan" DATE NOT NULL
);

-- 19. MuonHoChieu (Mỗi hộ chiếu chỉ có tối đa 1 lượt mượn chưa trả)
CREATE TABLE IF NOT EXISTS public."MuonHoChieu" (
  "MaMuon" TEXT PRIMARY KEY,
  "SoHoChieu" TEXT NOT NULL REFERENCES public."HoChieuCongVu"("SoHoChieu") ON UPDATE CASCADE,
  "MaDoan" TEXT NOT NULL REFERENCES public."DoanCongTac"("MaDoan") ON UPDATE CASCADE,
  "NgayMuon" DATE NOT NULL,
  "NgayTra" DATE CHECK ("NgayTra" IS NULL OR "NgayTra" >= "NgayMuon")
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_muonhochieu_active_passport
  ON public."MuonHoChieu" ("SoHoChieu")
  WHERE "NgayTra" IS NULL;

-- 20. DuAn
CREATE TABLE IF NOT EXISTS public."DuAn" (
  "MaDA" TEXT PRIMARY KEY,
  "TenDA" TEXT NOT NULL,
  "NhaTaiTro" TEXT NOT NULL,
  "KinhPhi" BIGINT NOT NULL CHECK ("KinhPhi" >= 0),
  "NgayBatDau" DATE NOT NULL,
  "NgayKetThuc" DATE NOT NULL CHECK ("NgayKetThuc" >= "NgayBatDau"),
  "TrangThai" TEXT NOT NULL CHECK ("TrangThai" IN ('Đang triển khai', 'Tạm dừng', 'Hoàn thành', 'Đề xuất')),
  "MaDonVi" TEXT NOT NULL REFERENCES public."DonVi"("MaDonVi") ON UPDATE CASCADE,
  "MaCB" TEXT NOT NULL REFERENCES public."CanBo"("MaCB") ON UPDATE CASCADE
);

-- 21. DuAn_ThanhVien
CREATE TABLE IF NOT EXISTS public."DuAn_ThanhVien" (
  "MaDA" TEXT NOT NULL REFERENCES public."DuAn"("MaDA") ON DELETE CASCADE ON UPDATE CASCADE,
  "MaCB" TEXT NOT NULL REFERENCES public."CanBo"("MaCB") ON UPDATE CASCADE,
  "VaiTro" TEXT NOT NULL,
  PRIMARY KEY ("MaDA", "MaCB")
);

-- 22. DuAn_DoiTac
CREATE TABLE IF NOT EXISTS public."DuAn_DoiTac" (
  "MaDA" TEXT NOT NULL REFERENCES public."DuAn"("MaDA") ON DELETE CASCADE ON UPDATE CASCADE,
  "MaDoiTac" TEXT NOT NULL REFERENCES public."DoiTac"("MaDoiTac") ON UPDATE CASCADE,
  PRIMARY KEY ("MaDA", "MaDoiTac")
);

-- 23. HoiThao
CREATE TABLE IF NOT EXISTS public."HoiThao" (
  "MaHT" TEXT PRIMARY KEY,
  "TenHT" TEXT NOT NULL,
  "NgayToChuc" DATE NOT NULL,
  "MaDonVi" TEXT NOT NULL REFERENCES public."DonVi"("MaDonVi") ON UPDATE CASCADE
);

-- 24. HoiThao_DoiTac
CREATE TABLE IF NOT EXISTS public."HoiThao_DoiTac" (
  "MaHT" TEXT NOT NULL REFERENCES public."HoiThao"("MaHT") ON DELETE CASCADE ON UPDATE CASCADE,
  "MaDoiTac" TEXT NOT NULL REFERENCES public."DoiTac"("MaDoiTac") ON UPDATE CASCADE,
  PRIMARY KEY ("MaHT", "MaDoiTac")
);

-- 25. YeuCauDichThuat
CREATE TABLE IF NOT EXISTS public."YeuCauDichThuat" (
  "MaYC" TEXT PRIMARY KEY,
  "MaDonVi" TEXT NOT NULL REFERENCES public."DonVi"("MaDonVi") ON UPDATE CASCADE,
  "MaHT" TEXT REFERENCES public."HoiThao"("MaHT") ON UPDATE CASCADE,
  "LoaiYC" TEXT NOT NULL CHECK ("LoaiYC" IN ('Biên dịch tài liệu', 'Phiên dịch hội thảo', 'Dịch công chứng', 'Dịch thỏa thuận')),
  "TieuDe" TEXT NOT NULL,
  "MaCB" TEXT REFERENCES public."CanBo"("MaCB") ON UPDATE CASCADE,
  "HanHoanThanh" DATE NOT NULL,
  "TrangThai" TEXT NOT NULL CHECK ("TrangThai" IN ('Chờ phân công', 'Đang dịch', 'Hoàn thành'))
);

-- 26. NhatKy hệ thống
CREATE TABLE IF NOT EXISTS public."NhatKy" (
  "id" TEXT PRIMARY KEY,
  "thoiGian" TEXT NOT NULL,
  "nguoiThucHien" TEXT NOT NULL,
  "vaiTro" TEXT NOT NULL,
  "bang" TEXT NOT NULL,
  "hanhDong" TEXT NOT NULL,
  "moTa" TEXT NOT NULL
);

-- Bật Row Level Security trên toàn bộ bảng để chặn truy cập trực tiếp từ khóa anon công khai.
-- Ứng dụng kết nối qua server-side API (server.ts) bằng SUPABASE_SERVICE_ROLE_KEY.
ALTER TABLE public."DonVi" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."CanBo" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."SinhVien" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."TaiKhoan" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."DoiTac" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ThoaThuan" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ThoaThuan_DonVi" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ChuongTrinh" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."HoSoDangKy" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."HocPhan" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."HocPhanTuongDuong" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."CongNhanDiem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."HocBong" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."NhanHocBong" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."SinhVienQuocTe" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."DoanCongTac" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."DoanCongTac_CanBo" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."HoChieuCongVu" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."MuonHoChieu" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."DuAn" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."DuAn_ThanhVien" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."DuAn_DoiTac" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."HoiThao" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."HoiThao_DoiTac" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."YeuCauDichThuat" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."NhatKy" ENABLE ROW LEVEL SECURITY;
