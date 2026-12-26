PRAGMA foreign_keys = ON;
-- Migration 009: chỉ THÊM bảng, không sửa bảng cũ.

-- N1: một thỏa thuận do nhiều đơn vị cùng thực hiện (đơn vị đầu mối vẫn ở ia_agreement.managing_unit_id)
CREATE TABLE ia_agreement_unit (
    agreement_id INTEGER NOT NULL REFERENCES ia_agreement(agreement_id),
    unit_id      INTEGER NOT NULL REFERENCES core_unit(unit_id),
    PRIMARY KEY (agreement_id, unit_id)
);
CREATE INDEX ix_ia_agreement_unit_unit ON ia_agreement_unit(unit_id);

-- N2: thành viên dự án
CREATE TABLE ia_project_member (
    project_id INTEGER NOT NULL REFERENCES ia_project(project_id),
    person_id  INTEGER NOT NULL REFERENCES core_person(person_id),
    role       TEXT NOT NULL,
    PRIMARY KEY (project_id, person_id)
);
CREATE INDEX ix_ia_project_member_person ON ia_project_member(person_id);

-- N5: hộ chiếu và bảo hiểm của sinh viên quốc tế (hạn thị thực đã có ở ia_inbound_app)
CREATE TABLE ia_inbound_document (
    inbound_id       INTEGER PRIMARY KEY REFERENCES ia_inbound_app(inbound_id),
    passport_no      TEXT NOT NULL UNIQUE,
    passport_expiry  TEXT NOT NULL,
    insurance_expiry TEXT
);

-- N6: học bổng
CREATE TABLE ia_scholarship (
    scholarship_id     INTEGER PRIMARY KEY,
    name               TEXT NOT NULL,
    sponsor_partner_id INTEGER REFERENCES ia_partner(partner_id),
    amount             REAL NOT NULL CHECK (amount >= 0),
    currency           TEXT NOT NULL DEFAULT 'VND'
);
CREATE INDEX ix_ia_scholarship_sponsor ON ia_scholarship(sponsor_partner_id);
CREATE TABLE ia_scholarship_award (
    scholarship_id INTEGER NOT NULL REFERENCES ia_scholarship(scholarship_id),
    person_id      INTEGER NOT NULL REFERENCES core_person(person_id),
    awarded_at     TEXT NOT NULL,
    PRIMARY KEY (scholarship_id, person_id, awarded_at)
);
CREATE INDEX ix_ia_scholarship_award_person ON ia_scholarship_award(person_id);

-- N7: hộ chiếu công vụ và mượn/trả theo đoàn
CREATE TABLE ia_official_passport (
    passport_no TEXT PRIMARY KEY,
    person_id   INTEGER NOT NULL REFERENCES core_person(person_id),
    expiry_date TEXT NOT NULL
);
CREATE INDEX ix_ia_official_passport_person ON ia_official_passport(person_id);
CREATE TABLE ia_passport_loan (
    loan_id       INTEGER PRIMARY KEY,
    passport_no   TEXT NOT NULL REFERENCES ia_official_passport(passport_no),
    delegation_id INTEGER NOT NULL REFERENCES ia_delegation(delegation_id),
    borrowed_at   TEXT NOT NULL,
    returned_at   TEXT,
    CHECK (returned_at IS NULL OR returned_at >= borrowed_at)
);
CREATE INDEX ix_ia_passport_loan_passport ON ia_passport_loan(passport_no);
CREATE INDEX ix_ia_passport_loan_delegation ON ia_passport_loan(delegation_id);
CREATE UNIQUE INDEX ux_ia_passport_one_open_loan ON ia_passport_loan(passport_no) WHERE returned_at IS NULL;

-- Chỉ thành viên của đoàn mới được mượn hộ chiếu cho đoàn đó; hộ chiếu phải còn hạn đến ngày về
CREATE TRIGGER trg_ia_loan_valid_ins BEFORE INSERT ON ia_passport_loan
WHEN NOT EXISTS (
    SELECT 1 FROM ia_official_passport p
    JOIN ia_delegation_member m ON m.person_id = p.person_id AND m.delegation_id = NEW.delegation_id
    JOIN ia_delegation d ON d.delegation_id = m.delegation_id
    WHERE p.passport_no = NEW.passport_no AND p.expiry_date >= d.end_date)
BEGIN SELECT RAISE(ABORT, 'Ho chieu khong thuoc thanh vien doan hoac het han truoc ngay ve'); END;
CREATE TRIGGER trg_ia_loan_valid_upd BEFORE UPDATE OF passport_no, delegation_id ON ia_passport_loan
WHEN NOT EXISTS (
    SELECT 1 FROM ia_official_passport p
    JOIN ia_delegation_member m ON m.person_id = p.person_id AND m.delegation_id = NEW.delegation_id
    JOIN ia_delegation d ON d.delegation_id = m.delegation_id
    WHERE p.passport_no = NEW.passport_no AND p.expiry_date >= d.end_date)
BEGIN SELECT RAISE(ABORT, 'Ho chieu khong thuoc thanh vien doan hoac het han truoc ngay ve'); END;

-- Dữ liệu mẫu giả lập
INSERT INTO ia_agreement_unit VALUES (1, 2), (1, 5), (2, 5);
INSERT INTO ia_project_member VALUES (1, 103, 'Chủ nhiệm'), (1, 106, 'Điều phối viên'), (2, 106, 'Điều phối viên');
INSERT INTO ia_inbound_document VALUES (1, 'M-DEMO-104', '2029-05-01', '2027-01-31'), (2, 'T-DEMO-105', '2028-09-15', '2027-01-15');
INSERT INTO ia_scholarship VALUES (1, 'Học bổng trao đổi ARES (giả lập)', 5, 2000, 'EUR');
INSERT INTO ia_scholarship_award VALUES (1, 101, '2026-09-25');
INSERT INTO ia_official_passport VALUES ('PV-DEMO-103', 103, '2030-06-30'), ('PV-DEMO-106', 106, '2029-03-31');
INSERT INTO ia_passport_loan VALUES (1, 'PV-DEMO-103', 1, '2026-10-05', '2026-10-20'), (2, 'PV-DEMO-106', 1, '2026-10-05', NULL);

-- Q12 (N1): đơn vị cùng thực hiện thỏa thuận
SELECT a.agreement_no, GROUP_CONCAT(u.unit_name, '; ') AS don_vi_phoi_hop
FROM ia_agreement_unit au JOIN ia_agreement a ON a.agreement_id = au.agreement_id
JOIN core_unit u ON u.unit_id = au.unit_id GROUP BY a.agreement_id, a.agreement_no;
-- Q13 (N2): thành viên dự án
SELECT p.project_code, c.full_name, m.role FROM ia_project_member m
JOIN ia_project p ON p.project_id = m.project_id JOIN core_person c ON c.person_id = m.person_id
ORDER BY p.project_code, c.full_name;
-- Q14 (N5): sinh viên quốc tế có thị thực, hộ chiếu hoặc bảo hiểm hết hạn trong 60 ngày từ 2026-12-25
SELECT c.full_name, i.visa_expiry, d.passport_expiry, d.insurance_expiry
FROM ia_inbound_document d JOIN ia_inbound_app i ON i.inbound_id = d.inbound_id
JOIN fact_request f ON f.request_id = i.request_id JOIN core_person c ON c.person_id = f.person_id
WHERE i.visa_expiry <= date('2026-12-25', '+60 day') OR d.passport_expiry <= date('2026-12-25', '+60 day')
   OR d.insurance_expiry <= date('2026-12-25', '+60 day');
-- Q15 (N6): người nhận học bổng
SELECT s.name, c.full_name, s.amount, s.currency, w.awarded_at FROM ia_scholarship_award w
JOIN ia_scholarship s ON s.scholarship_id = w.scholarship_id JOIN core_person c ON c.person_id = w.person_id;
-- Q16 (N7): hộ chiếu công vụ chưa trả
SELECT c.full_name, l.passport_no, d.title, l.borrowed_at, d.end_date FROM ia_passport_loan l
JOIN ia_official_passport p ON p.passport_no = l.passport_no JOIN core_person c ON c.person_id = p.person_id
JOIN ia_delegation d ON d.delegation_id = l.delegation_id WHERE l.returned_at IS NULL;
