PRAGMA foreign_keys = ON;
-- Bảng danh mục dùng chung
CREATE TABLE core_unit (
    unit_id INTEGER PRIMARY KEY,
    unit_name TEXT NOT NULL,
    unit_code TEXT UNIQUE
);
CREATE TABLE core_person (
    person_id INTEGER PRIMARY KEY,
    full_name TEXT NOT NULL,
    birth_date TEXT
);
CREATE TABLE core_term (
    term TEXT PRIMARY KEY,
    year INTEGER NOT NULL,
    semester INTEGER NOT NULL CHECK (semester IN (1, 2, 3))
);
-- Ánh xạ mã từ các hệ thống hiện có về cùng 1 person_id
CREATE TABLE core_identifier (
    identifier_id INTEGER PRIMARY KEY,
    person_id INTEGER NOT NULL REFERENCES core_person(person_id),
    system_name TEXT NOT NULL CHECK (system_name IN ('Edusoft', 'HRM', 'AIS', 'Zamora')),
    external_code TEXT NOT NULL,
    UNIQUE (system_name, external_code),
    UNIQUE (person_id, system_name)
);
-- Bảng fact trung tâm (theo central.sql của đề bài)
CREATE TABLE fact_request (
    request_id INTEGER PRIMARY KEY,
    person_id INTEGER NOT NULL REFERENCES core_person(person_id),
    unit_id INTEGER NOT NULL REFERENCES core_unit(unit_id),
    term TEXT REFERENCES core_term(term),
    type TEXT NOT NULL,
    status TEXT NOT NULL,
    opened_at TEXT,
    closed_at TEXT
);
-- Bảng phê duyệt 1-n gắn với fact_request
CREATE TABLE core_approval (
    approval_id INTEGER PRIMARY KEY,
    request_id INTEGER NOT NULL REFERENCES fact_request(request_id),
    unit_id INTEGER NOT NULL REFERENCES core_unit(unit_id),
    approver_id INTEGER NOT NULL REFERENCES core_person(person_id),
    decision TEXT NOT NULL CHECK (decision IN ('approved', 'rejected', 'returned')),
    note TEXT,
    approved_at TEXT NOT NULL
);
-- Bảng của Phòng Quản lý Đào tạo (chỉ ia_* tham chiếu sang; ug_* KHÔNG tham chiếu ia_*)
CREATE TABLE ug_course (
    course_id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    credits INTEGER NOT NULL CHECK (credits > 0)
);
-- Danh mục môn tương đương do P. QLĐT quản lý: môn của đối tác <-> môn của FTU.
-- Môn của đối tác lưu dạng văn bản, KHÔNG chèn vào ug_course (chỉ chứa môn của FTU)
-- và KHÔNG tham chiếu ia_partner (để ug_* không phụ thuộc bảng của HTPTQT).
CREATE TABLE ug_course_equivalence (
    equiv_id INTEGER PRIMARY KEY,
    course_id INTEGER NOT NULL REFERENCES ug_course(course_id),
    partner_course_code TEXT NOT NULL,
    partner_course_name TEXT,
    partner_name TEXT NOT NULL,
    decision_no TEXT NOT NULL,
    UNIQUE (course_id, partner_course_code, partner_name),
    UNIQUE (equiv_id, course_id)
);
-- Đúng mô hình đề bài: ug_transfer_request(request_id PK, person_id FK, term FK, status)
CREATE TABLE ug_transfer_request (
    request_id INTEGER PRIMARY KEY REFERENCES fact_request(request_id),
    person_id INTEGER NOT NULL REFERENCES core_person(person_id),
    term TEXT NOT NULL REFERENCES core_term(term),
    status TEXT NOT NULL
);
-- Đúng mô hình đề bài: ug_transfer_item(item_id PK, request_id FK, course_id FK, grade),
-- thêm equiv_id để thực hiện quy tắc "chỉ chuyển điểm giữa hai môn tương đương":
-- khóa ngoại ghép (equiv_id, course_id) buộc môn được công nhận đúng là môn FTU của dòng tương đương.
CREATE TABLE ug_transfer_item (
    item_id INTEGER PRIMARY KEY,
    request_id INTEGER NOT NULL REFERENCES ug_transfer_request(request_id),
    course_id INTEGER NOT NULL REFERENCES ug_course(course_id),
    equiv_id INTEGER NOT NULL,
    grade REAL CHECK (grade BETWEEN 0 AND 10),
    FOREIGN KEY (equiv_id, course_id) REFERENCES ug_course_equivalence(equiv_id, course_id)
);
-- ug_transfer_request giữ các cột theo mô hình mẫu của đề; fact_request là bản gốc
CREATE TRIGGER trg_ug_transfer_match_ins BEFORE INSERT ON ug_transfer_request
WHEN NOT EXISTS (SELECT 1 FROM fact_request f WHERE f.request_id = NEW.request_id
    AND f.person_id = NEW.person_id AND f.term IS NEW.term AND f.status = NEW.status)
BEGIN SELECT RAISE(ABORT, 'ug_transfer_request khong khop fact_request'); END;
CREATE TRIGGER trg_ug_transfer_match_upd BEFORE UPDATE ON ug_transfer_request
WHEN NOT EXISTS (SELECT 1 FROM fact_request f WHERE f.request_id = NEW.request_id
    AND f.person_id = NEW.person_id AND f.term IS NEW.term AND f.status = NEW.status)
BEGIN SELECT RAISE(ABORT, 'ug_transfer_request khong khop fact_request'); END;
CREATE TRIGGER trg_ug_transfer_sync AFTER UPDATE OF person_id, term, status ON fact_request
BEGIN
    UPDATE ug_transfer_request SET person_id = NEW.person_id, term = NEW.term, status = NEW.status
    WHERE request_id = NEW.request_id;
END;
