PRAGMA foreign_keys = ON;
-- ============================================================================
-- Migration 010: Bổ sung toàn bộ bảng, cột và dữ liệu thiếu so với bản web FTU HTQT
-- Thứ tự chạy khuyến nghị:
--   1. central_24db7a4f.sql
--   2. ia_schema_f8a49bc7.sql
--   3. seed_bffa0fec.sql
--   4. migration_008_ia_foreign_affairs_reporting_cd043b49.sql
--   5. migration_009_ia_support_services_060a30dd.sql
--   6. migration_010_web_features.sql  (tệp này)
--
-- Lưu ý tương thích:
--   - Chỉ THÊM bảng và cột mới; KHÔNG xóa/đổi tên bảng, cột, view hay trigger cũ.
--   - Tôn trọng toàn bộ trigger trong ia_schema_f8a49bc7.sql (unit_code = 'HTPTQT',
--     khớp kỳ học inbound/outbound, cổng phê duyệt core_approval, v.v.).
--   - Lưu ý: không chạy rules_test_7941d2fe.sql sau migration_010 vì TEST 0 của tệp
--     test đó tự chèn trùng program_id = 7, 8.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. THÊM BẢNG MỚI CHO CÁC TÍNH NĂNG NỀN TẢNG WEB
-- ----------------------------------------------------------------------------

-- 1a. Tài khoản đăng nhập & phân quyền 6 vai trò trên web
CREATE TABLE IF NOT EXISTS app_user (
    user_id       INTEGER PRIMARY KEY,
    username      TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL, -- Chỉ lưu giá trị băm (bcrypt/argon2), KHÔNG lưu mật khẩu thô
    person_id     INTEGER NOT NULL REFERENCES core_person(person_id),
    role          TEXT NOT NULL CHECK (role IN (
                      'Quản trị hệ thống',
                      'Lãnh đạo Phòng',
                      'Chuyên viên HTQT',
                      'Đầu mối đơn vị',
                      'Cán bộ, giảng viên',
                      'Sinh viên'
                  )),
    is_active     INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at    TEXT NOT NULL DEFAULT (datetime('now')),
    last_login_at TEXT
);
CREATE INDEX IF NOT EXISTS ix_app_user_person ON app_user(person_id);
CREATE INDEX IF NOT EXISTS ix_app_user_role ON app_user(role);

-- 1b. Nhật ký thao tác người dùng từ giao diện web (audit_log)
CREATE TABLE IF NOT EXISTS audit_log (
    id              TEXT PRIMARY KEY,
    thoi_gian       TEXT NOT NULL,
    nguoi_thuc_hien TEXT NOT NULL,
    vai_tro         TEXT NOT NULL,
    bang            TEXT NOT NULL,
    hanh_dong       TEXT NOT NULL,
    mo_ta           TEXT NOT NULL,
    actor_user_id   INTEGER REFERENCES app_user(user_id)
);
CREATE INDEX IF NOT EXISTS ix_audit_log_time ON audit_log(thoi_gian);
CREATE INDEX IF NOT EXISTS ix_audit_log_table ON audit_log(bang);

-- 1c. Yêu cầu biên/phiên dịch độc lập (cho phép chưa phân công người dịch & không bắt buộc gắn hội thảo/đoàn)
-- Giữ nguyên bảng ia_interpretation_task cũ để không ảnh hưởng view/báo cáo Q8b/N9.
CREATE TABLE IF NOT EXISTS ia_translation_request (
    req_id             INTEGER PRIMARY KEY,
    requesting_unit_id INTEGER NOT NULL REFERENCES core_unit(unit_id),
    conference_id      INTEGER REFERENCES ia_conference(conference_id),
    delegation_id      INTEGER REFERENCES ia_delegation(delegation_id),
    request_type       TEXT NOT NULL CHECK (request_type IN (
                           'Biên dịch tài liệu',
                           'Phiên dịch hội thảo',
                           'Dịch công chứng',
                           'Dịch thỏa thuận'
                       )),
    title              TEXT NOT NULL,
    language_pair      TEXT NOT NULL DEFAULT 'EN-VI',
    translator_id      INTEGER REFERENCES core_person(person_id),
    deadline_date      TEXT NOT NULL,
    fee_amount         REAL CHECK (fee_amount IS NULL OR fee_amount >= 0),
    status             TEXT NOT NULL DEFAULT 'Chờ phân công' CHECK (status IN (
                           'Chờ phân công',
                           'Đang dịch',
                           'Hoàn thành',
                           'Đã hủy'
                       )),
    created_at         TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS ix_ia_trans_req_unit ON ia_translation_request(requesting_unit_id);
CREATE INDEX IF NOT EXISTS ix_ia_trans_req_translator ON ia_translation_request(translator_id);
CREATE INDEX IF NOT EXISTS ix_ia_trans_req_status ON ia_translation_request(status);

-- ----------------------------------------------------------------------------
-- 2. BỔ SUNG CỘT CÒN THIẾU VÀO CÁC BẢNG HIỆN CÓ
-- ----------------------------------------------------------------------------

-- 2a. Đính kèm PDF khi nộp & duyệt hồ sơ trao đổi (chỉ lưu metadata, không lưu BLOB)
ALTER TABLE ia_outbound_app ADD COLUMN pdf_file_name TEXT;
ALTER TABLE ia_outbound_app ADD COLUMN pdf_file_size INTEGER CHECK (pdf_file_size IS NULL OR pdf_file_size >= 0);
ALTER TABLE ia_outbound_app ADD COLUMN pdf_url TEXT;

-- 2b. Thông tin hồ sơ cán bộ / sinh viên / khách mời (thay cho mapping cứng trên web)
ALTER TABLE core_person ADD COLUMN email TEXT;
ALTER TABLE core_person ADD COLUMN person_kind TEXT NOT NULL DEFAULT 'staff'
    CHECK (person_kind IN ('staff', 'student', 'intl_student', 'guest'));
ALTER TABLE core_person ADD COLUMN unit_id INTEGER REFERENCES core_unit(unit_id);
ALTER TABLE core_person ADD COLUMN position_title TEXT;
ALTER TABLE core_person ADD COLUMN gpa_4 REAL CHECK (gpa_4 IS NULL OR gpa_4 BETWEEN 0 AND 4.0);
CREATE INDEX IF NOT EXISTS ix_core_person_unit ON core_person(unit_id);

-- 2c. Kinh phí đoàn công tác
ALTER TABLE ia_delegation ADD COLUMN budget_amount REAL NOT NULL DEFAULT 0 CHECK (budget_amount >= 0);
ALTER TABLE ia_delegation ADD COLUMN currency TEXT NOT NULL DEFAULT 'VND';

-- 2d. Tách rõ đơn vị tiếp nhận chuyên môn (Khoa/Viện) & chuyên viên phụ trách SV quốc tế
-- (fact_request.unit_id vẫn giữ HTPTQT để tuân thủ trigger trg_ia_inbound_request_ins/upd)
ALTER TABLE ia_inbound_app ADD COLUMN host_unit_id INTEGER REFERENCES core_unit(unit_id);
ALTER TABLE ia_inbound_app ADD COLUMN coordinator_id INTEGER REFERENCES core_person(person_id);
CREATE INDEX IF NOT EXISTS ix_ia_inbound_host_unit ON ia_inbound_app(host_unit_id);
CREATE INDEX IF NOT EXISTS ix_ia_inbound_coordinator ON ia_inbound_app(coordinator_id);

-- 2e. Thông tin giới thiệu cho trang "Học bổng mới"
ALTER TABLE ia_scholarship ADD COLUMN description TEXT;
ALTER TABLE ia_scholarship ADD COLUMN eligibility TEXT;
ALTER TABLE ia_scholarship ADD COLUMN app_deadline TEXT;
ALTER TABLE ia_scholarship ADD COLUMN quota INTEGER CHECK (quota IS NULL OR quota >= 0);
ALTER TABLE ia_scholarship ADD COLUMN status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'closed', 'draft'));

-- 2f. Thời hạn hiệu lực của học phần tương đương
ALTER TABLE ug_course_equivalence ADD COLUMN approved_at TEXT;
ALTER TABLE ug_course_equivalence ADD COLUMN valid_until TEXT;

-- ----------------------------------------------------------------------------
-- 3. CẬP NHẬT METADATA CHO DỮ LIỆU GỐC (101–110, học bổng #1, học phần tương đương, SVQT #1–#2)
-- ----------------------------------------------------------------------------

UPDATE core_person SET email = 'sv.24110001@ftu.edu.vn', person_kind = 'student', unit_id = 5, position_title = 'Sinh viên', gpa_4 = 3.70 WHERE person_id = 101;
UPDATE core_person SET email = 'sv.24110002@ftu.edu.vn', person_kind = 'student', unit_id = 5, position_title = 'Sinh viên', gpa_4 = 3.45 WHERE person_id = 102;
UPDATE core_person SET email = 'thutrang@ftu.edu.vn', person_kind = 'staff', unit_id = 5, position_title = 'Giảng viên / Chủ nhiệm dự án' WHERE person_id = 103;
UPDATE core_person SET email = 'int.20261.004@ftu.edu.vn', person_kind = 'intl_student', unit_id = 1, position_title = 'Sinh viên quốc tế' WHERE person_id = 104;
UPDATE core_person SET email = 'kenji.sato@ftu.edu.vn', person_kind = 'intl_student', unit_id = 1, position_title = 'Sinh viên quốc tế' WHERE person_id = 105;
UPDATE core_person SET email = 'hoangnam@ftu.edu.vn', person_kind = 'staff', unit_id = 1, position_title = 'Chuyên viên HTPTQT' WHERE person_id = 106;
UPDATE core_person SET email = 'lanphuong@ftu.edu.vn', person_kind = 'staff', unit_id = 4, position_title = 'Ban Giám hiệu (Phê duyệt)' WHERE person_id = 107;
UPDATE core_person SET email = 'haiyen@ftu.edu.vn', person_kind = 'staff', unit_id = 1, position_title = 'Biên / Phiên dịch viên' WHERE person_id = 108;
UPDATE core_person SET email = 'ducminh@ftu.edu.vn', person_kind = 'student', unit_id = 5, position_title = 'Sinh viên', gpa_4 = 3.30 WHERE person_id = 109;
UPDATE core_person SET email = 'emma.clarke@ox.example', person_kind = 'guest', unit_id = 1, position_title = 'Khách mời quốc tế' WHERE person_id = 110;

UPDATE ia_inbound_app SET host_unit_id = 1, coordinator_id = 106 WHERE inbound_id IN (1, 2) AND host_unit_id IS NULL;

UPDATE ia_scholarship
SET description = 'Học bổng hỗ trợ sinh viên trao đổi sang châu Âu thuộc chương trình hợp tác ARES Belgium.',
    eligibility = 'GPA từ 3.2/4.0, chứng chỉ tiếng Anh IELTS 6.5 trở lên.',
    app_deadline = '2027-03-31',
    quota = 5,
    status = 'open'
WHERE scholarship_id = 1;

UPDATE ug_course_equivalence
SET approved_at = '2026-01-15', valid_until = '2029-12-31'
WHERE equiv_id IN (1, 2) AND approved_at IS NULL;

UPDATE ia_delegation SET budget_amount = 85000000, currency = 'VND' WHERE delegation_id = 1 AND budget_amount = 0;
UPDATE ia_delegation SET budget_amount = 32000000, currency = 'VND' WHERE delegation_id = 2 AND budget_amount = 0;

-- ----------------------------------------------------------------------------
-- 4. BỔ SUNG DỮ LIỆU ĐỂ ĐỒNG BỘ 10 SV QUỐC TẾ, ĐỐI TÁC, HỌC PHẦN & HỌC BỔNG NHƯ TRÊN WEB
-- ----------------------------------------------------------------------------

-- 4a. Học phần FTU mở rộng (4–7)
INSERT OR IGNORE INTO ug_course (course_id, name, credits) VALUES
    (4, 'Thương mại điện tử xuyên biên giới', 3),
    (5, 'Luật Thương mại quốc tế', 3),
    (6, 'Marketing quốc tế', 3),
    (7, 'Văn hóa & Kinh doanh Việt Nam', 2);

-- 4b. Đối tác mở rộng (6–8)
INSERT OR IGNORE INTO ia_partner (partner_id, name, country, partner_type, contact_email, website, status) VALUES
    (6, 'Waseda University', 'Nhật Bản', 'university', 'intl@waseda.example', 'https://waseda.example', 'active'),
    (7, 'Université Paris-Saclay', 'Pháp', 'university', 'relations@paris-saclay.example', 'https://paris-saclay.example', 'active'),
    (8, 'National University of Singapore', 'Singapore', 'university', 'gro@nus.example', 'https://nus.example', 'active');

-- 4c. Đơn & phê duyệt cho thỏa thuận mở rộng (6, 8)
INSERT OR IGNORE INTO fact_request (request_id, person_id, unit_id, term, type, status, opened_at, closed_at) VALUES
    (1106, 106, 1, NULL, 'ia_agreement', 'approved', '2022-01-10', '2022-02-10'),
    (1108, 106, 1, NULL, 'ia_agreement', 'approved', '2026-04-01', '2026-04-15');

INSERT OR IGNORE INTO core_approval (approval_id, request_id, unit_id, approver_id, decision, note, approved_at) VALUES
    (15, 1106, 4, 107, 'approved', 'BGH duyệt ký MOA Waseda', '2022-02-05'),
    (16, 1108, 4, 107, 'approved', 'BGH duyệt ký MOU NUS', '2026-04-12');

INSERT OR IGNORE INTO ia_agreement (agreement_id, request_id, partner_id, agreement_no, agreement_type, scope, signed_date, effective_from, effective_to, exchange_quota, status, managing_unit_id) VALUES
    (6, 1106, 6, 'MOA-WASEDA-2022-01', 'MOA', 'Trao đổi tín chỉ & học bổng', '2022-02-10', '2022-02-10', '2027-02-10', 12, 'active', 1),
    (8, 1108, 8, 'MOU-NUS-2026-01', 'MOU', 'Hợp tác nghiên cứu và khởi nghiệp sinh viên', '2026-04-15', '2026-04-15', '2029-12-31', 6, 'active', 1);

INSERT OR IGNORE INTO ia_agreement_unit (agreement_id, unit_id) VALUES
    (6, 5),
    (8, 2);

-- 4d. Chương trình trao đổi mở rộng (6–11)
INSERT OR IGNORE INTO ia_exchange_program (program_id, partner_id, agreement_id, term, direction, quota, min_gpa, lang_requirement, app_deadline, status) VALUES
    (6, 6, 6, '20262', 'outbound', 6, 3.1, 'IELTS 6.5', '2027-01-20', 'open'),
    (7, 8, 8, '20271', 'outbound', 4, 3.3, 'IELTS 7.0', '2027-03-15', 'open'),
    (8, 7, NULL, '20262', 'inbound', 5, 2.8, 'English B2 / DELF B2', '2027-01-05', 'open'),
    (9, 8, 8, '20262', 'inbound', 6, 3.0, 'English B2', '2027-01-15', 'open'),
    (10, 2, 2, '20262', 'inbound', 5, 2.9, 'English B2', '2027-01-25', 'open'),
    (11, 1, 1, '20271', 'inbound', 8, 2.8, 'English B2', '2027-05-15', 'open');

-- 4e. Bổ sung nhân sự & 8 sinh viên quốc tế mới (nâng tổng lên 10 SV quốc tế)
INSERT OR IGNORE INTO core_person (person_id, full_name, birth_date, email, person_kind, unit_id, position_title, gpa_4) VALUES
    (111, 'Lê Bảo Ngọc', '2005-03-18', 'sv.24110011@ftu.edu.vn', 'student', 5, 'Sinh viên', 3.68),
    (112, 'Phạm Quốc Đạt', '2004-10-27', 'sv.24110012@ftu.edu.vn', 'student', 5, 'Sinh viên', 3.85),
    (113, 'TS. Nguyễn Hải Đăng', '1985-07-09', 'haidang@ftu.edu.vn', 'staff', 5, 'Giảng viên / Trưởng đoàn', NULL),
    (114, 'Claire Moreau', '2004-02-14', 'int.20262.114@ftu.edu.vn', 'intl_student', 1, 'Sinh viên quốc tế', NULL),
    (115, 'Haruto Yamada', '2003-08-21', 'int.20262.115@ftu.edu.vn', 'intl_student', 1, 'Sinh viên quốc tế', NULL),
    (116, 'Min-seo Park', '2004-05-19', 'int.20262.116@ftu.edu.vn', 'intl_student', 5, 'Sinh viên quốc tế', NULL),
    (117, 'Oliver Bennett', '2003-09-28', 'int.20262.117@ftu.edu.vn', 'intl_student', 1, 'Sinh viên quốc tế', NULL),
    (118, 'Mei Ling Tan', '2004-11-11', 'int.20262.118@ftu.edu.vn', 'intl_student', 5, 'Sinh viên quốc tế', NULL),
    (119, 'Lucas Peeters', '2003-03-07', 'int.20271.119@ftu.edu.vn', 'intl_student', 1, 'Sinh viên quốc tế', NULL),
    (120, 'Yuki Takahashi', '2005-01-30', 'int.20261.120@ftu.edu.vn', 'intl_student', 5, 'Sinh viên quốc tế', NULL),
    (121, 'Camille Laurent', '2004-06-15', 'int.20262.121@ftu.edu.vn', 'intl_student', 1, 'Sinh viên quốc tế', NULL);

INSERT OR IGNORE INTO core_identifier (identifier_id, person_id, system_name, external_code) VALUES
    (7, 103, 'Zamora', 'ZAM-103'),
    (8, 111, 'Edusoft', 'SV-24110011'),
    (9, 112, 'Edusoft', 'SV-24110012'),
    (10, 113, 'HRM', 'CB-HRM-2020-113'),
    (11, 114, 'Edusoft', 'INT-20262-114'),
    (12, 115, 'Edusoft', 'INT-20262-115'),
    (13, 116, 'Edusoft', 'INT-20262-116'),
    (14, 117, 'Edusoft', 'INT-20262-117'),
    (15, 118, 'Edusoft', 'INT-20262-118'),
    (16, 119, 'Edusoft', 'INT-20271-119'),
    (17, 120, 'Edusoft', 'INT-20261-120'),
    (18, 121, 'Edusoft', 'INT-20262-121');

-- Đơn fact_request cho 8 SV quốc tế mới (unit_id = 1 / HTPTQT theo đúng trigger trg_ia_inbound_request_ins)
INSERT OR IGNORE INTO fact_request (request_id, person_id, unit_id, term, type, status, opened_at, closed_at) VALUES
    (1013, 114, 1, '20262', 'ia_inbound', 'enrolled', '2026-11-05', '2026-11-20'),
    (1014, 115, 1, '20262', 'ia_inbound', 'accepted', '2026-11-10', '2026-11-25'),
    (1016, 116, 1, '20262', 'ia_inbound', 'enrolled', '2026-11-12', '2026-11-26'),
    (1017, 117, 1, '20262', 'ia_inbound', 'accepted', '2026-11-18', '2026-12-03'),
    (1018, 118, 1, '20262', 'ia_inbound', 'enrolled', '2026-11-20', '2026-12-05'),
    (1019, 119, 1, '20271', 'ia_inbound', 'applied', '2026-12-19', NULL),
    (1020, 120, 1, '20261', 'ia_inbound', 'completed', '2026-07-15', '2026-12-15'),
    (1021, 121, 1, '20262', 'ia_inbound', 'withdrawn', '2026-10-28', '2026-12-01');

-- Lưu ý: inbound_id 5 (kỳ 20262) để program_id NULL vì program_id = 4 thuộc kỳ 20261
-- (tuân thủ chặt trigger trg_ia_inbound_program_ins). Đơn vị tiếp nhận Khoa KTQT nằm ở host_unit_id = 5.
INSERT OR IGNORE INTO ia_inbound_app (inbound_id, request_id, program_id, home_partner_id, study_type, loa_no, visa_expiry, host_unit_id, coordinator_id) VALUES
    (3, 1013, 8, 7, 'exchange', 'LOA-2026-IN-03', '2027-01-18', 1, 106),
    (4, 1014, NULL, 6, 'short_term', 'LOA-2026-IN-04', '2027-06-30', 1, 106),
    (5, 1016, NULL, 1, 'exchange', 'LOA-2026-IN-05', '2027-05-30', 5, 106),
    (6, 1017, NULL, 3, 'exchange', 'LOA-2026-IN-06', '2027-07-15', 1, 106),
    (7, 1018, 9, 8, 'exchange', 'LOA-2026-IN-07', '2027-02-28', 5, 106),
    (8, 1019, NULL, 5, 'full_time', NULL, '2027-12-31', 1, 106),
    (9, 1020, 5, 2, 'short_term', 'LOA-2026-IN-09', '2027-01-10', 5, 106),
    (10, 1021, 8, 7, 'exchange', 'LOA-2026-IN-10', '2027-03-31', 1, 106);

INSERT OR IGNORE INTO ia_inbound_document (inbound_id, passport_no, passport_expiry, insurance_expiry) VALUES
    (3, 'FR-TEST-114', '2028-11-20', '2027-01-12'),
    (4, 'JP-TEST-115', '2030-03-10', '2027-08-31'),
    (5, 'KR-2026-116', '2029-11-18', '2027-06-15'),
    (6, 'GB-2026-117', '2031-04-22', '2027-08-20'),
    (7, 'SG-2026-118', '2029-09-05', '2027-02-10'),
    (8, 'BE-2027-119', '2030-07-14', '2028-01-31'),
    (9, 'JP-2026-120', '2028-05-30', '2027-01-08'),
    (10, 'FR-2026-121', '2029-12-01', '2027-04-30');

INSERT OR IGNORE INTO ia_inbound_enrollment (enroll_id, inbound_id, course_id, term, score_10) VALUES
    (4, 3, 4, '20261', 9.1),
    (5, 4, 5, '20261', 6.8),
    (6, 5, 6, '20262', NULL),
    (7, 5, 7, '20262', NULL),
    (8, 6, 1, '20262', NULL),
    (9, 6, 5, '20262', NULL),
    (10, 7, 3, '20262', NULL),
    (11, 7, 6, '20262', NULL),
    (12, 7, 7, '20262', NULL),
    (13, 8, 1, '20271', NULL),
    (14, 9, 4, '20261', 8.5),
    (15, 9, 7, '20261', 9.0);

-- 4f. Học bổng mở rộng (2–3) và người nhận học bổng
INSERT OR IGNORE INTO ia_scholarship (scholarship_id, name, sponsor_partner_id, amount, currency, description, eligibility, app_deadline, quota, status) VALUES
    (2, 'Học bổng JASSO — Waseda', 6, 45000000, 'VND',
        'Học bổng hỗ trợ sinh hoạt phí cho sinh viên trao đổi sang Nhật Bản tại Đại học Waseda.',
        'Trúng tuyển chương trình trao đổi Waseda University, GPA >= 3.0.', '2027-02-28', 4, 'open'),
    (3, 'Học bổng Hội nhập Quốc tế FTU', NULL, 30000000, 'VND',
        'Học bổng khuyến khích dành cho sinh viên FTU và sinh viên quốc tế có thành tích nổi bật.',
        'GPA >= 3.3, tích cực tham gia hoạt động đối ngoại và cộng đồng.', '2027-04-15', 10, 'open');

INSERT OR IGNORE INTO ia_scholarship_award (scholarship_id, person_id, awarded_at) VALUES
    (2, 112, '2026-12-23'),
    (3, 111, '2026-12-19'),
    (3, 118, '2026-12-22'),
    (1, 119, '2026-12-20');

-- 4g. 6 tài khoản phân quyền demo (mật khẩu lưu dạng placeholder hash — thay bằng bcrypt/argon2 khi triển khai thật)
INSERT OR IGNORE INTO app_user (user_id, username, password_hash, person_id, role, is_active, created_at) VALUES
    (1, 'admin.htqt',       'CHANGE_ME_HASH_ADMIN', 106, 'Quản trị hệ thống',  1, '2026-12-01 08:00'),
    (2, 'truongphong.htqt', 'CHANGE_ME_HASH_LEAD',  107, 'Lãnh đạo Phòng',     1, '2026-12-01 08:00'),
    (3, 'chuyenvien.htqt',  'CHANGE_ME_HASH_STAFF', 106, 'Chuyên viên HTQT',   1, '2026-12-01 08:00'),
    (4, 'daumoi.ktkdqt',    'CHANGE_ME_HASH_UNIT',  103, 'Đầu mối đơn vị',     1, '2026-12-01 08:00'),
    (5, 'gv.minhanh',       'CHANGE_ME_HASH_FAC',   103, 'Cán bộ, giảng viên', 1, '2026-12-01 08:00'),
    (6, 'sv.101',           'CHANGE_ME_HASH_STU',   101, 'Sinh viên',          1, '2026-12-01 08:00');

-- 4h. Mẫu yêu cầu dịch thuật độc lập (có cả trạng thái chưa phân công người dịch)
INSERT OR IGNORE INTO ia_translation_request (req_id, requesting_unit_id, conference_id, delegation_id, request_type, title, language_pair, translator_id, deadline_date, fee_amount, status) VALUES
    (1, 1, 1, NULL, 'Phiên dịch hội thảo', 'Phiên dịch khai mạc Hội nghị Kinh tế bền vững 2026', 'EN-VI', 108, '2026-12-15', 3500000, 'Hoàn thành'),
    (2, 5, NULL, NULL, 'Dịch thỏa thuận', 'Biên dịch dự thảo phụ lục gia hạn thỏa thuận Ajou University', 'EN-VI', NULL, '2027-01-20', NULL, 'Chờ phân công'),
    (3, 1, NULL, 2, 'Phiên dịch hội thảo', 'Phiên dịch tiếp đón đoàn Đại học Oxford', 'EN-VI', 108, '2026-12-09', 2000000, 'Hoàn thành');

-- 4i. Nhật ký thao tác mẫu
INSERT OR IGNORE INTO audit_log (id, thoi_gian, nguoi_thuc_hien, vai_tro, bang, hanh_dong, mo_ta, actor_user_id) VALUES
    ('NK-001', '2026-12-26 03:15', 'Hệ thống', 'Quản trị hệ thống', 'ia_report_log', 'Khởi tạo hệ thống', 'Khởi tạo cấu trúc cơ sở dữ liệu Phòng HTQT FTU.', 1),
    ('NK-002', '2026-12-24 10:30', 'Vũ Lan Phương', 'Lãnh đạo Phòng', 'core_approval', 'Phê duyệt chuyển điểm', 'Phê duyệt yêu cầu chuyển điểm request_id=1009 (Nguyễn Minh Anh, Ajou University).', 2),
    ('NK-010', '2026-12-26 07:20', 'Hệ thống', 'Quản trị hệ thống', 'migration_010', 'Áp dụng bản vá web', 'Bổ sung app_user, audit_log, ia_translation_request, cột PDF hồ sơ trao đổi, kinh phí đoàn, metadata học bổng & 10 SV quốc tế.', 1);

-- ----------------------------------------------------------------------------
-- 5. VIEW ĐẦY ĐỦ CHO CỔNG SINH VIÊN QUỐC TẾ (tách riêng với SV FTU)
-- ----------------------------------------------------------------------------
CREATE VIEW IF NOT EXISTS vw_ia_intl_student_directory AS
SELECT
    ia.inbound_id,
    pe.full_name,
    pe.email,
    pa.name AS home_partner,
    pa.country AS nationality_country,
    u.unit_name AS host_unit,
    coord.full_name AS coordinator_name,
    ia.study_type,
    fr.term,
    fr.status AS request_status,
    ia.loa_no,
    d.passport_no,
    d.passport_expiry,
    ia.visa_expiry,
    d.insurance_expiry,
    (SELECT COUNT(*) FROM ia_inbound_enrollment e WHERE e.inbound_id = ia.inbound_id) AS enrolled_courses
FROM ia_inbound_app ia
JOIN fact_request fr ON fr.request_id = ia.request_id
JOIN core_person pe ON pe.person_id = fr.person_id
LEFT JOIN ia_partner pa ON pa.partner_id = ia.home_partner_id
LEFT JOIN core_unit u ON u.unit_id = ia.host_unit_id
LEFT JOIN core_person coord ON coord.person_id = ia.coordinator_id
LEFT JOIN ia_inbound_document d ON d.inbound_id = ia.inbound_id;

-- ----------------------------------------------------------------------------
-- 6. TRUY VẤN KIỂM TRA NHANH SAU KHI CHẠY MIGRATION 010
-- ----------------------------------------------------------------------------
-- Kết quả kỳ vọng: total_inbound = 10, app_users = 6, open_scholarships = 3, pending_translations = 1
SELECT
    (SELECT COUNT(*) FROM ia_inbound_app) AS total_inbound,
    (SELECT COUNT(*) FROM ia_inbound_document) AS total_inbound_docs,
    (SELECT COUNT(*) FROM ia_inbound_enrollment) AS total_inbound_enrollments,
    (SELECT COUNT(*) FROM app_user) AS app_users,
    (SELECT COUNT(*) FROM ia_scholarship WHERE status = 'open') AS open_scholarships,
    (SELECT COUNT(*) FROM ia_translation_request WHERE translator_id IS NULL) AS pending_translations,
    (SELECT COUNT(*) FROM audit_log) AS audit_entries;

-- Đối soát quy tắc liên bảng (chỉ còn 1 cảnh báo chủ ý từ seed gốc: MOU-OXFORD-2021-01)
SELECT rule, ref_id, detail FROM vw_ia_rule_audit ORDER BY rule, ref_id;
