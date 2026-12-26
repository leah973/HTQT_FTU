-- Dữ liệu mẫu khởi tạo cho 25 bảng ERD FTU + NhatKy (chạy sau schema.sql)

-- DonVi
INSERT INTO public."DonVi" ("MaDonVi", "TenDonVi", "LoaiDonVi") VALUES ('HTQT', 'Phòng Hợp tác Quốc tế', 'Phòng ban') ON CONFLICT DO NOTHING;
INSERT INTO public."DonVi" ("MaDonVi", "TenDonVi", "LoaiDonVi") VALUES ('KTKDQT', 'Viện Kinh tế và Kinh doanh quốc tế', 'Viện') ON CONFLICT DO NOTHING;
INSERT INTO public."DonVi" ("MaDonVi", "TenDonVi", "LoaiDonVi") VALUES ('TCNH', 'Khoa Tài chính - Ngân hàng', 'Khoa') ON CONFLICT DO NOTHING;
INSERT INTO public."DonVi" ("MaDonVi", "TenDonVi", "LoaiDonVi") VALUES ('QTKD', 'Khoa Quản trị kinh doanh', 'Khoa') ON CONFLICT DO NOTHING;
INSERT INTO public."DonVi" ("MaDonVi", "TenDonVi", "LoaiDonVi") VALUES ('TATM', 'Khoa Tiếng Anh thương mại', 'Khoa') ON CONFLICT DO NOTHING;
INSERT INTO public."DonVi" ("MaDonVi", "TenDonVi", "LoaiDonVi") VALUES ('LUAT', 'Khoa Luật', 'Khoa') ON CONFLICT DO NOTHING;
INSERT INTO public."DonVi" ("MaDonVi", "TenDonVi", "LoaiDonVi") VALUES ('QLDT', 'Phòng Quản lý đào tạo', 'Phòng ban') ON CONFLICT DO NOTHING;

-- CanBo
INSERT INTO public."CanBo" ("MaCB", "HoTen", "Email", "ChucVu", "MaDonVi") VALUES ('CB001', 'PGS.TS. Nguyễn Thu Hằng', 'hang.nt@ftu.edu.vn', 'Trưởng phòng HTQT', 'HTQT') ON CONFLICT DO NOTHING;
INSERT INTO public."CanBo" ("MaCB", "HoTen", "Email", "ChucVu", "MaDonVi") VALUES ('CB002', 'ThS. Trần Minh Đức', 'duc.tm@ftu.edu.vn', 'Chuyên viên HTQT (Châu Á)', 'HTQT') ON CONFLICT DO NOTHING;
INSERT INTO public."CanBo" ("MaCB", "HoTen", "Email", "ChucVu", "MaDonVi") VALUES ('CB003', 'ThS. Lê Hoàng Yến', 'yen.lh@ftu.edu.vn', 'Chuyên viên HTQT (Châu Âu & Học bổng)', 'HTQT') ON CONFLICT DO NOTHING;
INSERT INTO public."CanBo" ("MaCB", "HoTen", "Email", "ChucVu", "MaDonVi") VALUES ('CB004', 'TS. Phạm Quốc Anh', 'anh.pq@ftu.edu.vn', 'Phó Viện trưởng', 'KTKDQT') ON CONFLICT DO NOTHING;
INSERT INTO public."CanBo" ("MaCB", "HoTen", "Email", "ChucVu", "MaDonVi") VALUES ('CB005', 'TS. Vũ Minh Anh', 'anh.vm@ftu.edu.vn', 'Giảng viên chính', 'TCNH') ON CONFLICT DO NOTHING;
INSERT INTO public."CanBo" ("MaCB", "HoTen", "Email", "ChucVu", "MaDonVi") VALUES ('CB006', 'ThS. Đỗ Lan Phương', 'phuong.dl@ftu.edu.vn', 'Giảng viên biên phiên dịch', 'TATM') ON CONFLICT DO NOTHING;
INSERT INTO public."CanBo" ("MaCB", "HoTen", "Email", "ChucVu", "MaDonVi") VALUES ('CB007', 'PGS.TS. Bùi Văn Hùng', 'hung.bv@ftu.edu.vn', 'Trưởng khoa Luật', 'LUAT') ON CONFLICT DO NOTHING;
INSERT INTO public."CanBo" ("MaCB", "HoTen", "Email", "ChucVu", "MaDonVi") VALUES ('CB008', 'ThS. Ngô Gia Huy', 'huy.ng@ftu.edu.vn', 'Chuyên viên Quản lý đào tạo', 'QLDT') ON CONFLICT DO NOTHING;

-- SinhVien
INSERT INTO public."SinhVien" ("MaSV", "HoTen", "Email", "GPA", "MaDonVi") VALUES ('2311510042', 'Nguyễn Thảo Vy', '2311510042@ftu.edu.vn', 3.74, 'KTKDQT') ON CONFLICT DO NOTHING;
INSERT INTO public."SinhVien" ("MaSV", "HoTen", "Email", "GPA", "MaDonVi") VALUES ('2211210085', 'Trần Gia Bảo', '2211210085@ftu.edu.vn', 3.58, 'TCNH') ON CONFLICT DO NOTHING;
INSERT INTO public."SinhVien" ("MaSV", "HoTen", "Email", "GPA", "MaDonVi") VALUES ('2311310119', 'Lê Minh Khôi', '2311310119@ftu.edu.vn', 3.82, 'QTKD') ON CONFLICT DO NOTHING;
INSERT INTO public."SinhVien" ("MaSV", "HoTen", "Email", "GPA", "MaDonVi") VALUES ('2211110037', 'Phạm Ngọc Linh', '2211110037@ftu.edu.vn', 3.65, 'KTKDQT') ON CONFLICT DO NOTHING;
INSERT INTO public."SinhVien" ("MaSV", "HoTen", "Email", "GPA", "MaDonVi") VALUES ('2311610018', 'Hoàng Thanh Mai', '2311610018@ftu.edu.vn', 3.49, 'TATM') ON CONFLICT DO NOTHING;
INSERT INTO public."SinhVien" ("MaSV", "HoTen", "Email", "GPA", "MaDonVi") VALUES ('2211710064', 'Đặng Tuấn Kiệt', '2211710064@ftu.edu.vn', 3.31, 'LUAT') ON CONFLICT DO NOTHING;

-- TaiKhoan
INSERT INTO public."TaiKhoan" ("TenDangNhap", "MatKhauHash", "VaiTro", "MaCB", "MaSV") VALUES ('admin.htqt', 'hash_demo_01', 'Quản trị hệ thống', 'CB002', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public."TaiKhoan" ("TenDangNhap", "MatKhauHash", "VaiTro", "MaCB", "MaSV") VALUES ('truongphong.htqt', 'hash_demo_02', 'Lãnh đạo Phòng', 'CB001', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public."TaiKhoan" ("TenDangNhap", "MatKhauHash", "VaiTro", "MaCB", "MaSV") VALUES ('chuyenvien.htqt', 'hash_demo_03', 'Chuyên viên HTQT', 'CB003', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public."TaiKhoan" ("TenDangNhap", "MatKhauHash", "VaiTro", "MaCB", "MaSV") VALUES ('daumoi.ktkdqt', 'hash_demo_04', 'Đầu mối đơn vị', 'CB004', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public."TaiKhoan" ("TenDangNhap", "MatKhauHash", "VaiTro", "MaCB", "MaSV") VALUES ('gv.minhanh', 'hash_demo_05', 'Cán bộ, giảng viên', 'CB005', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public."TaiKhoan" ("TenDangNhap", "MatKhauHash", "VaiTro", "MaCB", "MaSV") VALUES ('sv.2311510042', 'hash_demo_06', 'Sinh viên', NULL, '2311510042') ON CONFLICT DO NOTHING;

-- DoiTac
INSERT INTO public."DoiTac" ("MaDoiTac", "TenDoiTac", "QuocGia", "LoaiDoiTac", "EmailLienHe") VALUES ('DT001', 'Waseda University', 'Nhật Bản', 'Đại học', 'international@waseda.jp') ON CONFLICT DO NOTHING;
INSERT INTO public."DoiTac" ("MaDoiTac", "TenDoiTac", "QuocGia", "LoaiDoiTac", "EmailLienHe") VALUES ('DT002', 'Université Paris-Saclay', 'Pháp', 'Đại học', 'relations.intl@universite-paris-saclay.fr') ON CONFLICT DO NOTHING;
INSERT INTO public."DoiTac" ("MaDoiTac", "TenDoiTac", "QuocGia", "LoaiDoiTac", "EmailLienHe") VALUES ('DT003', 'University of Leeds', 'Vương quốc Anh', 'Đại học', 'partnerships@leeds.ac.uk') ON CONFLICT DO NOTHING;
INSERT INTO public."DoiTac" ("MaDoiTac", "TenDoiTac", "QuocGia", "LoaiDoiTac", "EmailLienHe") VALUES ('DT004', 'National University of Singapore', 'Singapore', 'Đại học', 'gro@nus.edu.sg') ON CONFLICT DO NOTHING;
INSERT INTO public."DoiTac" ("MaDoiTac", "TenDoiTac", "QuocGia", "LoaiDoiTac", "EmailLienHe") VALUES ('DT005', 'Chung-Ang University', 'Hàn Quốc', 'Đại học', 'oia@cau.ac.kr') ON CONFLICT DO NOTHING;
INSERT INTO public."DoiTac" ("MaDoiTac", "TenDoiTac", "QuocGia", "LoaiDoiTac", "EmailLienHe") VALUES ('DT006', 'Hochschule Bremen', 'Đức', 'Đại học', 'io@hs-bremen.de') ON CONFLICT DO NOTHING;
INSERT INTO public."DoiTac" ("MaDoiTac", "TenDoiTac", "QuocGia", "LoaiDoiTac", "EmailLienHe") VALUES ('DT007', 'University of Queensland', 'Úc', 'Đại học', 'global.partners@uq.edu.au') ON CONFLICT DO NOTHING;
INSERT INTO public."DoiTac" ("MaDoiTac", "TenDoiTac", "QuocGia", "LoaiDoiTac", "EmailLienHe") VALUES ('DT008', 'Tổ chức Thương mại Quốc tế (WTO Chairs)', 'Thụy Sĩ', 'Tổ chức quốc tế', 'chairs@wto-program.org') ON CONFLICT DO NOTHING;

-- ThoaThuan
INSERT INTO public."ThoaThuan" ("MaTT", "MaDoiTac", "Loai", "NgayKy", "NgayHetHan", "TrangThai", "MaCB") VALUES ('TT-2024-001', 'DT001', 'MOA', '2024-03-15', '2028-03-15', 'Còn hiệu lực', 'CB002') ON CONFLICT DO NOTHING;
INSERT INTO public."ThoaThuan" ("MaTT", "MaDoiTac", "Loai", "NgayKy", "NgayHetHan", "TrangThai", "MaCB") VALUES ('TT-2022-014', 'DT002', 'MOU', '2022-01-20', '2027-01-20', 'Sắp hết hạn', 'CB003') ON CONFLICT DO NOTHING;
INSERT INTO public."ThoaThuan" ("MaTT", "MaDoiTac", "Loai", "NgayKy", "NgayHetHan", "TrangThai", "MaCB") VALUES ('TT-2023-008', 'DT003', 'MOA', '2023-06-10', '2027-06-10', 'Còn hiệu lực', 'CB003') ON CONFLICT DO NOTHING;
INSERT INTO public."ThoaThuan" ("MaTT", "MaDoiTac", "Loai", "NgayKy", "NgayHetHan", "TrangThai", "MaCB") VALUES ('TT-2022-021', 'DT004', 'MOA', '2022-02-12', '2027-02-12', 'Sắp hết hạn', 'CB002') ON CONFLICT DO NOTHING;
INSERT INTO public."ThoaThuan" ("MaTT", "MaDoiTac", "Loai", "NgayKy", "NgayHetHan", "TrangThai", "MaCB") VALUES ('TT-2024-019', 'DT005', 'MOU', '2024-09-01', '2029-09-01', 'Còn hiệu lực', 'CB002') ON CONFLICT DO NOTHING;
INSERT INTO public."ThoaThuan" ("MaTT", "MaDoiTac", "Loai", "NgayKy", "NgayHetHan", "TrangThai", "MaCB") VALUES ('TT-2021-009', 'DT006', 'MOA', '2021-11-30', '2026-11-30', 'Hết hạn', 'CB003') ON CONFLICT DO NOTHING;
INSERT INTO public."ThoaThuan" ("MaTT", "MaDoiTac", "Loai", "NgayKy", "NgayHetHan", "TrangThai", "MaCB") VALUES ('TT-2025-005', 'DT007', 'MOA', '2025-04-18', '2029-04-18', 'Còn hiệu lực', 'CB003') ON CONFLICT DO NOTHING;
INSERT INTO public."ThoaThuan" ("MaTT", "MaDoiTac", "Loai", "NgayKy", "NgayHetHan", "TrangThai", "MaCB") VALUES ('TT-2025-011', 'DT008', 'MOU', '2025-08-10', '2028-08-10', 'Còn hiệu lực', 'CB001') ON CONFLICT DO NOTHING;

-- ThoaThuan_DonVi
INSERT INTO public."ThoaThuan_DonVi" ("MaTT", "MaDonVi") VALUES ('TT-2024-001', 'KTKDQT') ON CONFLICT DO NOTHING;
INSERT INTO public."ThoaThuan_DonVi" ("MaTT", "MaDonVi") VALUES ('TT-2024-001', 'QTKD') ON CONFLICT DO NOTHING;
INSERT INTO public."ThoaThuan_DonVi" ("MaTT", "MaDonVi") VALUES ('TT-2022-014', 'TCNH') ON CONFLICT DO NOTHING;
INSERT INTO public."ThoaThuan_DonVi" ("MaTT", "MaDonVi") VALUES ('TT-2022-014', 'KTKDQT') ON CONFLICT DO NOTHING;
INSERT INTO public."ThoaThuan_DonVi" ("MaTT", "MaDonVi") VALUES ('TT-2023-008', 'TCNH') ON CONFLICT DO NOTHING;
INSERT INTO public."ThoaThuan_DonVi" ("MaTT", "MaDonVi") VALUES ('TT-2023-008', 'TATM') ON CONFLICT DO NOTHING;
INSERT INTO public."ThoaThuan_DonVi" ("MaTT", "MaDonVi") VALUES ('TT-2022-021', 'KTKDQT') ON CONFLICT DO NOTHING;
INSERT INTO public."ThoaThuan_DonVi" ("MaTT", "MaDonVi") VALUES ('TT-2024-019', 'QTKD') ON CONFLICT DO NOTHING;
INSERT INTO public."ThoaThuan_DonVi" ("MaTT", "MaDonVi") VALUES ('TT-2025-005', 'KTKDQT') ON CONFLICT DO NOTHING;
INSERT INTO public."ThoaThuan_DonVi" ("MaTT", "MaDonVi") VALUES ('TT-2025-011', 'LUAT') ON CONFLICT DO NOTHING;

-- ChuongTrinh
INSERT INTO public."ChuongTrinh" ("MaCT", "TenCT", "LoaiCT", "MaTT", "HocKy", "ChiTieu", "HanNop") VALUES ('CT-JP-27S', 'Trao đổi sinh viên học kỳ Xuân — Waseda', 'Trao đổi sinh viên', 'TT-2024-001', 'HK2 2026-2027', 12, '2027-01-15') ON CONFLICT DO NOTHING;
INSERT INTO public."ChuongTrinh" ("MaCT", "TenCT", "LoaiCT", "MaTT", "HocKy", "ChiTieu", "HanNop") VALUES ('CT-UK-27S', 'Trao đổi chuyên ngành Tài chính — Leeds', 'Trao đổi sinh viên', 'TT-2023-008', 'HK2 2026-2027', 8, '2027-01-25') ON CONFLICT DO NOTHING;
INSERT INTO public."ChuongTrinh" ("MaCT", "TenCT", "LoaiCT", "MaTT", "HocKy", "ChiTieu", "HanNop") VALUES ('CT-KR-27A', 'Học kỳ quốc tế Quản trị & Marketing — Chung-Ang', 'Chuyển tiếp tín chỉ', 'TT-2024-019', 'HK1 2027-2028', 15, '2027-03-10') ON CONFLICT DO NOTHING;
INSERT INTO public."ChuongTrinh" ("MaCT", "TenCT", "LoaiCT", "MaTT", "HocKy", "ChiTieu", "HanNop") VALUES ('CT-AU-27W', 'Trường hè Kinh tế xanh & ESG — Queensland', 'Trại hè quốc tế', 'TT-2025-005', 'Hè 2027', 20, '2027-02-28') ON CONFLICT DO NOTHING;

-- HoSoDangKy
INSERT INTO public."HoSoDangKy" ("MaHS", "MaSV", "MaCT", "NgayNop", "ChungChiNN", "DiemXet", "TrangThai", "SoQuyetDinh") VALUES ('HS-2026-001', '2211210085', 'CT-UK-27S', '2026-12-10', 'IELTS 7.5', 8.6, 'Trúng tuyển', '1428/QĐ-ĐHNT') ON CONFLICT DO NOTHING;
INSERT INTO public."HoSoDangKy" ("MaHS", "MaSV", "MaCT", "NgayNop", "ChungChiNN", "DiemXet", "TrangThai", "SoQuyetDinh") VALUES ('HS-2026-002', '2311310119', 'CT-JP-27S', '2026-12-14', 'TOEFL iBT 98', 8.4, 'Đang xét duyệt', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public."HoSoDangKy" ("MaHS", "MaSV", "MaCT", "NgayNop", "ChungChiNN", "DiemXet", "TrangThai", "SoQuyetDinh") VALUES ('HS-2026-003', '2211110037', 'CT-KR-27A', '2026-12-18', 'IELTS 7.0', NULL, 'Đang kiểm tra', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public."HoSoDangKy" ("MaHS", "MaSV", "MaCT", "NgayNop", "ChungChiNN", "DiemXet", "TrangThai", "SoQuyetDinh") VALUES ('HS-2026-004', '2311610018', 'CT-AU-27W', '2026-12-22', 'IELTS 6.5', NULL, 'Đã nộp', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public."HoSoDangKy" ("MaHS", "MaSV", "MaCT", "NgayNop", "ChungChiNN", "DiemXet", "TrangThai", "SoQuyetDinh") VALUES ('HS-2026-005', '2211710064', 'CT-UK-27S', '2026-12-05', 'IELTS 6.0', 6.2, 'Từ chối', NULL) ON CONFLICT DO NOTHING;

-- HocPhan
INSERT INTO public."HocPhan" ("MaHP", "TenHP", "SoTinChi") VALUES ('KTE301', 'Kinh tế quốc tế', 3) ON CONFLICT DO NOTHING;
INSERT INTO public."HocPhan" ("MaHP", "TenHP", "SoTinChi") VALUES ('TCN305', 'Tài chính doanh nghiệp nâng cao', 3) ON CONFLICT DO NOTHING;
INSERT INTO public."HocPhan" ("MaHP", "TenHP", "SoTinChi") VALUES ('QTK312', 'Quản trị chuỗi cung ứng toàn cầu', 3) ON CONFLICT DO NOTHING;
INSERT INTO public."HocPhan" ("MaHP", "TenHP", "SoTinChi") VALUES ('MAR304', 'Marketing quốc tế', 3) ON CONFLICT DO NOTHING;
INSERT INTO public."HocPhan" ("MaHP", "TenHP", "SoTinChi") VALUES ('TCN402', 'Đầu tư và quản lý danh mục', 3) ON CONFLICT DO NOTHING;
INSERT INTO public."HocPhan" ("MaHP", "TenHP", "SoTinChi") VALUES ('KTE418', 'Phát triển bền vững và ESG', 2) ON CONFLICT DO NOTHING;

-- HocPhanTuongDuong
INSERT INTO public."HocPhanTuongDuong" ("MaTD", "MaDoiTac", "TenHPDoiTac", "MaHP", "NgayDuyet", "HanHieuLuc") VALUES ('TD-WS-01', 'DT001', 'International Trade Theory & Policy', 'KTE301', '2025-02-10', '2028-02-10') ON CONFLICT DO NOTHING;
INSERT INTO public."HocPhanTuongDuong" ("MaTD", "MaDoiTac", "TenHPDoiTac", "MaHP", "NgayDuyet", "HanHieuLuc") VALUES ('TD-WS-02', 'DT001', 'Global Supply Chain Strategy', 'QTK312', '2025-02-10', '2028-02-10') ON CONFLICT DO NOTHING;
INSERT INTO public."HocPhanTuongDuong" ("MaTD", "MaDoiTac", "TenHPDoiTac", "MaHP", "NgayDuyet", "HanHieuLuc") VALUES ('TD-LD-01', 'DT003', 'Advanced Corporate Finance', 'TCN305', '2024-09-15', '2027-09-15') ON CONFLICT DO NOTHING;
INSERT INTO public."HocPhanTuongDuong" ("MaTD", "MaDoiTac", "TenHPDoiTac", "MaHP", "NgayDuyet", "HanHieuLuc") VALUES ('TD-LD-02', 'DT003', 'Portfolio Management & Risk', 'TCN402', '2024-09-15', '2027-09-15') ON CONFLICT DO NOTHING;
INSERT INTO public."HocPhanTuongDuong" ("MaTD", "MaDoiTac", "TenHPDoiTac", "MaHP", "NgayDuyet", "HanHieuLuc") VALUES ('TD-CA-01', 'DT005', 'Global Marketing Analytics', 'MAR304', '2025-05-20', '2028-05-20') ON CONFLICT DO NOTHING;
INSERT INTO public."HocPhanTuongDuong" ("MaTD", "MaDoiTac", "TenHPDoiTac", "MaHP", "NgayDuyet", "HanHieuLuc") VALUES ('TD-UQ-01', 'DT007', 'Sustainable Business & ESG', 'KTE418', '2025-08-01', '2029-08-01') ON CONFLICT DO NOTHING;
INSERT INTO public."HocPhanTuongDuong" ("MaTD", "MaDoiTac", "TenHPDoiTac", "MaHP", "NgayDuyet", "HanHieuLuc") VALUES ('TD-HB-01', 'DT006', 'European Trade Law', 'KTE301', '2022-05-01', '2026-05-01') ON CONFLICT DO NOTHING;

-- CongNhanDiem
INSERT INTO public."CongNhanDiem" ("MaHS", "MaTD", "DiemGoc", "DiemQuyDoi", "TrangThai") VALUES ('HS-2026-001', 'TD-LD-01', 8.6, 4, 'Đã duyệt') ON CONFLICT DO NOTHING;
INSERT INTO public."CongNhanDiem" ("MaHS", "MaTD", "DiemGoc", "DiemQuyDoi", "TrangThai") VALUES ('HS-2026-001', 'TD-LD-02', 7.8, 3, 'Chờ duyệt') ON CONFLICT DO NOTHING;

-- HocBong
INSERT INTO public."HocBong" ("MaHB", "TenHB", "NguonTaiTro", "GiaTri", "MaDoiTac") VALUES ('HB-001', 'Học bổng Giao lưu Văn hóa Waseda', 'Waseda University & Quỹ JASSO', 65000000, 'DT001') ON CONFLICT DO NOTHING;
INSERT INTO public."HocBong" ("MaHB", "TenHB", "NguonTaiTro", "GiaTri", "MaDoiTac") VALUES ('HB-002', 'Học bổng Khuyến khích Trao đổi Châu Âu', 'University of Leeds', 95000000, 'DT003') ON CONFLICT DO NOTHING;
INSERT INTO public."HocBong" ("MaHB", "TenHB", "NguonTaiTro", "GiaTri", "MaDoiTac") VALUES ('HB-003', 'Học bổng Hội nhập Quốc tế FTU', 'Quỹ phát triển FTU', 30000000, NULL) ON CONFLICT DO NOTHING;
INSERT INTO public."HocBong" ("MaHB", "TenHB", "NguonTaiTro", "GiaTri", "MaDoiTac") VALUES ('HB-004', 'Học bổng Mùa hè Xanh Queensland', 'University of Queensland', 48000000, 'DT007') ON CONFLICT DO NOTHING;

-- NhanHocBong
INSERT INTO public."NhanHocBong" ("MaHB", "MaSV", "NgayCap") VALUES ('HB-002', '2211210085', '2026-12-18') ON CONFLICT DO NOTHING;
INSERT INTO public."NhanHocBong" ("MaHB", "MaSV", "NgayCap") VALUES ('HB-003', '2311510042', '2026-11-25') ON CONFLICT DO NOTHING;
INSERT INTO public."NhanHocBong" ("MaHB", "MaSV", "NgayCap") VALUES ('HB-001', '2311310119', '2026-12-20') ON CONFLICT DO NOTHING;

-- SinhVienQuocTe
INSERT INTO public."SinhVienQuocTe" ("MaSVQT", "HoTen", "QuocTich", "SoHoChieu", "HanHoChieu", "HanVisa", "HanBaoHiem", "DienHoc", "MaDoiTac", "MaCB", "MaDonVi", "MaCT") VALUES ('SVQT-001', 'Haruto Sato', 'Nhật Bản', 'TK8842103', '2029-05-12', '2027-01-12', '2027-02-28', 'Trao đổi', 'DT001', 'CB002', 'KTKDQT', 'CT-JP-27S') ON CONFLICT DO NOTHING;
INSERT INTO public."SinhVienQuocTe" ("MaSVQT", "HoTen", "QuocTich", "SoHoChieu", "HanHoChieu", "HanVisa", "HanBaoHiem", "DienHoc", "MaDoiTac", "MaCB", "MaDonVi", "MaCT") VALUES ('SVQT-002', 'Claire Moreau', 'Pháp', '21FR49318', '2028-09-20', '2027-06-30', '2027-01-08', 'Trao đổi', 'DT002', 'CB003', 'TCNH', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public."SinhVienQuocTe" ("MaSVQT", "HoTen", "QuocTich", "SoHoChieu", "HanHoChieu", "HanVisa", "HanBaoHiem", "DienHoc", "MaDoiTac", "MaCB", "MaDonVi", "MaCT") VALUES ('SVQT-003', 'Min-ji Park', 'Hàn Quốc', 'M59102847', '2027-03-04', '2027-05-15', '2027-08-30', 'Chính quy', 'DT005', 'CB002', 'QTKD', 'CT-KR-27A') ON CONFLICT DO NOTHING;

-- DoanCongTac
INSERT INTO public."DoanCongTac" ("MaDoan", "TenDoan", "LoaiDoan", "MaDoiTac", "MaDonVi", "NgayDi", "NgayVe", "KinhPhi", "TrangThai") VALUES ('DC-2026-01', 'Đoàn công tác tái ký MOU & mở rộng học bổng tại Singapore', 'Đoàn ra', 'DT004', 'HTQT', '2026-12-10', '2026-12-16', 145000000, 'Đã hoàn thành') ON CONFLICT DO NOTHING;
INSERT INTO public."DoanCongTac" ("MaDoan", "TenDoan", "LoaiDoan", "MaDoiTac", "MaDonVi", "NgayDi", "NgayVe", "KinhPhi", "TrangThai") VALUES ('DC-2027-02', 'Đoàn giảng viên tham dự Hội nghị Tài chính Leeds', 'Đoàn ra', 'DT003', 'TCNH', '2027-01-18', '2027-01-26', 210000000, 'Đã phê duyệt') ON CONFLICT DO NOTHING;
INSERT INTO public."DoanCongTac" ("MaDoan", "TenDoan", "LoaiDoan", "MaDoiTac", "MaDonVi", "NgayDi", "NgayVe", "KinhPhi", "TrangThai") VALUES ('DC-2027-03', 'Đoàn chuyên gia Waseda làm việc về chương trình liên kết', 'Đoàn vào', 'DT001', 'KTKDQT', '2027-01-06', '2027-01-09', 42000000, 'Đã phê duyệt') ON CONFLICT DO NOTHING;
INSERT INTO public."DoanCongTac" ("MaDoan", "TenDoan", "LoaiDoan", "MaDoiTac", "MaDonVi", "NgayDi", "NgayVe", "KinhPhi", "TrangThai") VALUES ('DC-2027-04', 'Đoàn khảo sát đàm phán gia hạn tại Paris-Saclay', 'Đoàn ra', 'DT002', 'HTQT', '2027-02-05', '2027-02-12', 185000000, 'Đề xuất') ON CONFLICT DO NOTHING;

-- DoanCongTac_CanBo
INSERT INTO public."DoanCongTac_CanBo" ("MaDoan", "MaCB", "VaiTro") VALUES ('DC-2026-01', 'CB001', 'Trưởng đoàn') ON CONFLICT DO NOTHING;
INSERT INTO public."DoanCongTac_CanBo" ("MaDoan", "MaCB", "VaiTro") VALUES ('DC-2026-01', 'CB002', 'Thư ký đoàn') ON CONFLICT DO NOTHING;
INSERT INTO public."DoanCongTac_CanBo" ("MaDoan", "MaCB", "VaiTro") VALUES ('DC-2027-02', 'CB005', 'Trưởng đoàn') ON CONFLICT DO NOTHING;
INSERT INTO public."DoanCongTac_CanBo" ("MaDoan", "MaCB", "VaiTro") VALUES ('DC-2027-02', 'CB003', 'Thành viên') ON CONFLICT DO NOTHING;
INSERT INTO public."DoanCongTac_CanBo" ("MaDoan", "MaCB", "VaiTro") VALUES ('DC-2027-03', 'CB004', 'Trưởng đoàn') ON CONFLICT DO NOTHING;
INSERT INTO public."DoanCongTac_CanBo" ("MaDoan", "MaCB", "VaiTro") VALUES ('DC-2027-03', 'CB006', 'Thư ký đoàn') ON CONFLICT DO NOTHING;
INSERT INTO public."DoanCongTac_CanBo" ("MaDoan", "MaCB", "VaiTro") VALUES ('DC-2027-04', 'CB001', 'Trưởng đoàn') ON CONFLICT DO NOTHING;
INSERT INTO public."DoanCongTac_CanBo" ("MaDoan", "MaCB", "VaiTro") VALUES ('DC-2027-04', 'CB007', 'Thành viên') ON CONFLICT DO NOTHING;

-- HoChieuCongVu
INSERT INTO public."HoChieuCongVu" ("SoHoChieu", "MaCB", "NgayHetHan") VALUES ('C0194821', 'CB001', '2029-08-15') ON CONFLICT DO NOTHING;
INSERT INTO public."HoChieuCongVu" ("SoHoChieu", "MaCB", "NgayHetHan") VALUES ('C0215044', 'CB002', '2028-11-22') ON CONFLICT DO NOTHING;
INSERT INTO public."HoChieuCongVu" ("SoHoChieu", "MaCB", "NgayHetHan") VALUES ('C0249910', 'CB003', '2030-03-10') ON CONFLICT DO NOTHING;
INSERT INTO public."HoChieuCongVu" ("SoHoChieu", "MaCB", "NgayHetHan") VALUES ('C0183329', 'CB004', '2027-04-28') ON CONFLICT DO NOTHING;
INSERT INTO public."HoChieuCongVu" ("SoHoChieu", "MaCB", "NgayHetHan") VALUES ('C0231187', 'CB005', '2027-06-05') ON CONFLICT DO NOTHING;
INSERT INTO public."HoChieuCongVu" ("SoHoChieu", "MaCB", "NgayHetHan") VALUES ('C0267402', 'CB007', '2031-01-19') ON CONFLICT DO NOTHING;

-- MuonHoChieu
INSERT INTO public."MuonHoChieu" ("MaMuon", "SoHoChieu", "MaDoan", "NgayMuon", "NgayTra") VALUES ('MHC-001', 'C0194821', 'DC-2026-01', '2026-12-08', '2026-12-19') ON CONFLICT DO NOTHING;
INSERT INTO public."MuonHoChieu" ("MaMuon", "SoHoChieu", "MaDoan", "NgayMuon", "NgayTra") VALUES ('MHC-002', 'C0215044', 'DC-2026-01', '2026-12-08', NULL) ON CONFLICT DO NOTHING;

-- DuAn
INSERT INTO public."DuAn" ("MaDA", "TenDA", "NhaTaiTro", "KinhPhi", "NgayBatDau", "NgayKetThuc", "TrangThai", "MaDonVi", "MaCB") VALUES ('DA-2025-01', 'Tăng cường năng lực giảng dạy Thương mại Xanh (ERASMUS+)', 'Ủy ban Châu Âu (EU)', 3200000000, '2025-03-01', '2027-09-30', 'Đang triển khai', 'KTKDQT', 'CB004') ON CONFLICT DO NOTHING;
INSERT INTO public."DuAn" ("MaDA", "TenDA", "NhaTaiTro", "KinhPhi", "NgayBatDau", "NgayKetThuc", "TrangThai", "MaDonVi", "MaCB") VALUES ('DA-2026-02', 'Chương trình WTO Chairs giai đoạn mở rộng tại FTU', 'Tổ chức Thương mại Thế giới (WTO)', 1450000000, '2026-01-15', '2028-12-31', 'Đang triển khai', 'LUAT', 'CB007') ON CONFLICT DO NOTHING;
INSERT INTO public."DuAn" ("MaDA", "TenDA", "NhaTaiTro", "KinhPhi", "NgayBatDau", "NgayKetThuc", "TrangThai", "MaDonVi", "MaCB") VALUES ('DA-2026-03', 'Nghiên cứu chuỗi cung ứng bán dẫn Việt Nam - Nhật Bản', 'Quỹ Japan Foundation', 680000000, '2026-06-01', '2027-03-31', 'Đang triển khai', 'KTKDQT', 'CB002') ON CONFLICT DO NOTHING;

-- DuAn_ThanhVien
INSERT INTO public."DuAn_ThanhVien" ("MaDA", "MaCB", "VaiTro") VALUES ('DA-2025-01', 'CB004', 'Chủ nhiệm đề án') ON CONFLICT DO NOTHING;
INSERT INTO public."DuAn_ThanhVien" ("MaDA", "MaCB", "VaiTro") VALUES ('DA-2025-01', 'CB003', 'Điều phối quốc tế') ON CONFLICT DO NOTHING;
INSERT INTO public."DuAn_ThanhVien" ("MaDA", "MaCB", "VaiTro") VALUES ('DA-2026-02', 'CB007', 'Chủ nhiệm') ON CONFLICT DO NOTHING;
INSERT INTO public."DuAn_ThanhVien" ("MaDA", "MaCB", "VaiTro") VALUES ('DA-2026-02', 'CB001', 'Cố vấn cấp cao') ON CONFLICT DO NOTHING;
INSERT INTO public."DuAn_ThanhVien" ("MaDA", "MaCB", "VaiTro") VALUES ('DA-2026-03', 'CB002', 'Điều phối viên') ON CONFLICT DO NOTHING;
INSERT INTO public."DuAn_ThanhVien" ("MaDA", "MaCB", "VaiTro") VALUES ('DA-2026-03', 'CB005', 'Nghiên cứu viên chính') ON CONFLICT DO NOTHING;

-- DuAn_DoiTac
INSERT INTO public."DuAn_DoiTac" ("MaDA", "MaDoiTac") VALUES ('DA-2025-01', 'DT002') ON CONFLICT DO NOTHING;
INSERT INTO public."DuAn_DoiTac" ("MaDA", "MaDoiTac") VALUES ('DA-2025-01', 'DT003') ON CONFLICT DO NOTHING;
INSERT INTO public."DuAn_DoiTac" ("MaDA", "MaDoiTac") VALUES ('DA-2026-02', 'DT008') ON CONFLICT DO NOTHING;
INSERT INTO public."DuAn_DoiTac" ("MaDA", "MaDoiTac") VALUES ('DA-2026-03', 'DT001') ON CONFLICT DO NOTHING;

-- HoiThao
INSERT INTO public."HoiThao" ("MaHT", "TenHT", "NgayToChuc", "MaDonVi") VALUES ('HT-2027-01', 'Hội thảo Quốc tế Kinh tế tuần hoàn & Thương mại bền vững', '2027-01-22', 'KTKDQT') ON CONFLICT DO NOTHING;
INSERT INTO public."HoiThao" ("MaHT", "TenHT", "NgayToChuc", "MaDonVi") VALUES ('HT-2027-02', 'Diễn đàn Pháp luật Thương mại Số ASEAN - EU', '2027-03-14', 'LUAT') ON CONFLICT DO NOTHING;
INSERT INTO public."HoiThao" ("MaHT", "TenHT", "NgayToChuc", "MaDonVi") VALUES ('HT-2027-03', 'Tọa đàm Hợp tác Đại học Việt Nam - Nhật Bản 2027', '2027-04-08', 'HTQT') ON CONFLICT DO NOTHING;

-- HoiThao_DoiTac
INSERT INTO public."HoiThao_DoiTac" ("MaHT", "MaDoiTac") VALUES ('HT-2027-01', 'DT003') ON CONFLICT DO NOTHING;
INSERT INTO public."HoiThao_DoiTac" ("MaHT", "MaDoiTac") VALUES ('HT-2027-01', 'DT007') ON CONFLICT DO NOTHING;
INSERT INTO public."HoiThao_DoiTac" ("MaHT", "MaDoiTac") VALUES ('HT-2027-02', 'DT008') ON CONFLICT DO NOTHING;
INSERT INTO public."HoiThao_DoiTac" ("MaHT", "MaDoiTac") VALUES ('HT-2027-02', 'DT002') ON CONFLICT DO NOTHING;
INSERT INTO public."HoiThao_DoiTac" ("MaHT", "MaDoiTac") VALUES ('HT-2027-03', 'DT001') ON CONFLICT DO NOTHING;

-- YeuCauDichThuat
INSERT INTO public."YeuCauDichThuat" ("MaYC", "MaDonVi", "MaHT", "LoaiYC", "TieuDe", "MaCB", "HanHoanThanh", "TrangThai") VALUES ('YC-2026-01', 'KTKDQT', 'HT-2027-01', 'Phiên dịch hội thảo', 'Phiên dịch song ngữ Anh - Việt cho phiên toàn thể hội thảo', 'CB006', '2027-01-10', 'Đang dịch') ON CONFLICT DO NOTHING;
INSERT INTO public."YeuCauDichThuat" ("MaYC", "MaDonVi", "MaHT", "LoaiYC", "TieuDe", "MaCB", "HanHoanThanh", "TrangThai") VALUES ('YC-2026-02', 'HTQT', NULL, 'Dịch thỏa thuận', 'Rà soát & dịch dự thảo gia hạn MOU Paris-Saclay', NULL, '2027-01-03', 'Chờ phân công') ON CONFLICT DO NOTHING;
INSERT INTO public."YeuCauDichThuat" ("MaYC", "MaDonVi", "MaHT", "LoaiYC", "TieuDe", "MaCB", "HanHoanThanh", "TrangThai") VALUES ('YC-2026-03', 'LUAT', 'HT-2027-02', 'Biên dịch tài liệu', 'Biên dịch kỷ yếu tóm tắt Diễn đàn WTO Chairs', NULL, '2027-02-20', 'Chờ phân công') ON CONFLICT DO NOTHING;
INSERT INTO public."YeuCauDichThuat" ("MaYC", "MaDonVi", "MaHT", "LoaiYC", "TieuDe", "MaCB", "HanHoanThanh", "TrangThai") VALUES ('YC-2026-04', 'QLDT', NULL, 'Dịch công chứng', 'Dịch bảng điểm đối sánh sinh viên trao đổi kỳ Xuân', 'CB003', '2026-12-20', 'Hoàn thành') ON CONFLICT DO NOTHING;

-- NhatKy
INSERT INTO public."NhatKy" ("id", "thoiGian", "nguoiThucHien", "vaiTro", "bang", "hanhDong", "moTa") VALUES ('NK-001', '2026-12-22 14:20', 'Hoàng Thanh Mai', 'Sinh viên', 'HoSoDangKy', 'Nộp hồ sơ', 'Nộp hồ sơ HS-2026-004 vào chương trình CT-AU-27W (Queensland).') ON CONFLICT DO NOTHING;
INSERT INTO public."NhatKy" ("id", "thoiGian", "nguoiThucHien", "vaiTro", "bang", "hanhDong", "moTa") VALUES ('NK-002', '2026-12-19 09:45', 'ThS. Trần Minh Đức', 'Chuyên viên HTQT', 'MuonHoChieu', 'Ghi nhận trả', 'Hoàn trả hộ chiếu công vụ C0194821 sau đoàn DC-2026-01.') ON CONFLICT DO NOTHING;
INSERT INTO public."NhatKy" ("id", "thoiGian", "nguoiThucHien", "vaiTro", "bang", "hanhDong", "moTa") VALUES ('NK-003', '2026-12-18 16:05', 'PGS.TS. Nguyễn Thu Hằng', 'Lãnh đạo Phòng', 'HoSoDangKy', 'Phê duyệt', 'Cấp quyết định 1428/QĐ-ĐHNT trúng tuyển cho HS-2026-001 (Trần Gia Bảo).') ON CONFLICT DO NOTHING;

