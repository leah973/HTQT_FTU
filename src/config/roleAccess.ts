import { ActivitiesSubTab } from '../context/FtuDataContext';
import { AppScreen, VaiTroHeThong } from '../types/erd';

export interface RolePolicy {
  role: VaiTroHeThong;
  label: string;
  tagline: string;
  scopeNote: string;
  defaultScreen: AppScreen;
  allowedScreens: AppScreen[];
  allowedActivitiesTabs: ActivitiesSubTab[];
  screenLabels?: Partial<Record<AppScreen, string>>;
  screenDescs?: Partial<Record<AppScreen, string>>;
  canManagePartners: boolean;
  canApproveExchange: boolean;
  canSubmitExchange: boolean;
  canOpenProgram: boolean;
  canManageDelegations: boolean;
  canProposeDelegation: boolean;
  canManagePassports: boolean;
  canManageScholarships: boolean;
  canManageProjects: boolean;
  canManageConferences: boolean;
  canRequestTranslation: boolean;
  canAssignTranslation: boolean;
  canManageIntlStudents: boolean;
  canManageDatabase: boolean;
  canExportReport: boolean;
  scopeMode: 'all' | 'unit' | 'staff' | 'student';
}

export const ROLE_POLICIES: Record<VaiTroHeThong, RolePolicy> = {
  'Quản trị hệ thống': {
    role: 'Quản trị hệ thống',
    label: 'Quản trị hệ thống',
    tagline: 'Toàn quyền danh mục, phân quyền, cơ sở dữ liệu và nhật ký',
    scopeNote: 'Phạm vi: Toàn hệ thống Phòng HTQT',
    defaultScreen: 'overview',
    allowedScreens: ['overview', 'about', 'scholarships', 'partners', 'exchange', 'international', 'delegations', 'activities'],
    allowedActivitiesTabs: [
      'scholarships',
      'projects',
      'conferences',
      'translations',
      'erd-log',
    ],
    canManagePartners: true,
    canApproveExchange: true,
    canSubmitExchange: true,
    canOpenProgram: true,
    canManageDelegations: true,
    canProposeDelegation: true,
    canManagePassports: true,
    canManageScholarships: true,
    canManageProjects: true,
    canManageConferences: true,
    canRequestTranslation: true,
    canAssignTranslation: true,
    canManageIntlStudents: true,
    canManageDatabase: true,
    canExportReport: true,
    scopeMode: 'all',
  },
  'Lãnh đạo Phòng': {
    role: 'Lãnh đạo Phòng',
    label: 'Lãnh đạo Phòng',
    tagline: 'Xem báo cáo tổng hợp, phê duyệt hồ sơ trao đổi & công nhận điểm',
    scopeNote: 'Phạm vi: Toàn bộ dữ liệu Phòng HTQT · Quyền phê duyệt',
    defaultScreen: 'overview',
    allowedScreens: ['overview', 'about', 'scholarships', 'partners', 'exchange', 'international', 'delegations', 'activities'],
    allowedActivitiesTabs: [
      'scholarships',
      'projects',
      'conferences',
      'translations',
      'erd-log',
    ],
    canManagePartners: false,
    canApproveExchange: true,
    canSubmitExchange: false,
    canOpenProgram: false,
    canManageDelegations: false,
    canProposeDelegation: false,
    canManagePassports: false,
    canManageScholarships: false,
    canManageProjects: false,
    canManageConferences: false,
    canRequestTranslation: false,
    canAssignTranslation: true,
    canManageIntlStudents: false,
    canManageDatabase: true,
    canExportReport: true,
    scopeMode: 'all',
  },
  'Chuyên viên HTQT': {
    role: 'Chuyên viên HTQT',
    label: 'Chuyên viên HTQT',
    tagline: 'Quản lý đối tác, thỏa thuận, hồ sơ, mượn trả hộ chiếu & SV quốc tế',
    scopeNote: 'Phạm vi: Toàn bộ nghiệp vụ Phòng HTQT',
    defaultScreen: 'overview',
    allowedScreens: ['overview', 'about', 'scholarships', 'partners', 'exchange', 'international', 'delegations', 'activities'],
    allowedActivitiesTabs: [
      'scholarships',
      'projects',
      'conferences',
      'translations',
    ],
    canManagePartners: true,
    canApproveExchange: true,
    canSubmitExchange: true,
    canOpenProgram: true,
    canManageDelegations: true,
    canProposeDelegation: true,
    canManagePassports: true,
    canManageScholarships: true,
    canManageProjects: true,
    canManageConferences: true,
    canRequestTranslation: true,
    canAssignTranslation: true,
    canManageIntlStudents: true,
    canManageDatabase: false,
    canExportReport: true,
    scopeMode: 'all',
  },
  'Đầu mối đơn vị': {
    role: 'Đầu mối đơn vị',
    label: 'Đầu mối đơn vị',
    tagline: 'Theo dõi dữ liệu của khoa/viện, đề xuất đoàn & gửi yêu cầu dịch thuật',
    scopeNote: 'Phạm vi: Khoa Kinh tế quốc tế (KTQT)',
    defaultScreen: 'overview',
    allowedScreens: ['overview', 'about', 'scholarships', 'partners', 'exchange', 'international', 'delegations', 'activities'],
    allowedActivitiesTabs: ['projects', 'conferences', 'translations'],
    screenDescs: {
      overview: 'Số liệu & hạn của đơn vị',
      partners: 'MOU/MOA đơn vị tham gia',
      exchange: 'Hồ sơ SV của đơn vị',
      delegations: 'Đề xuất & đoàn đơn vị',
      activities: 'Dự án, hội thảo, dịch thuật',
    },
    canManagePartners: false,
    canApproveExchange: false,
    canSubmitExchange: false,
    canOpenProgram: false,
    canManageDelegations: false,
    canProposeDelegation: true,
    canManagePassports: false,
    canManageScholarships: false,
    canManageProjects: false,
    canManageConferences: false,
    canRequestTranslation: true,
    canAssignTranslation: false,
    canManageIntlStudents: false,
    canManageDatabase: false,
    canExportReport: true,
    scopeMode: 'unit',
  },
  'Cán bộ, giảng viên': {
    role: 'Cán bộ, giảng viên',
    label: 'Cán bộ, giảng viên',
    tagline: 'Xem đoàn công tác, hộ chiếu công vụ, dự án & việc dịch của cá nhân',
    scopeNote: 'Phạm vi: Hồ sơ cá nhân của Lê Thu Trang',
    defaultScreen: 'overview',
    allowedScreens: ['overview', 'about', 'scholarships', 'delegations', 'activities'],
    allowedActivitiesTabs: ['projects', 'translations'],
    screenLabels: {
      overview: 'Lịch của tôi',
      delegations: 'Đoàn & hộ chiếu của tôi',
      activities: 'Dự án & việc được giao',
    },
    screenDescs: {
      overview: 'Tóm tắt công tác cá nhân',
      delegations: 'Đoàn tham gia & hộ chiếu',
      activities: 'Dự án & yêu cầu dịch',
    },
    canManagePartners: false,
    canApproveExchange: false,
    canSubmitExchange: false,
    canOpenProgram: false,
    canManageDelegations: false,
    canProposeDelegation: false,
    canManagePassports: false,
    canManageScholarships: false,
    canManageProjects: false,
    canManageConferences: false,
    canRequestTranslation: true,
    canAssignTranslation: false,
    canManageIntlStudents: false,
    canManageDatabase: false,
    canExportReport: false,
    scopeMode: 'staff',
  },
  'Sinh viên': {
    role: 'Sinh viên',
    label: 'Sinh viên',
    tagline: 'Xem chương trình mở, nộp hồ sơ, xem học bổng & kết quả điểm cá nhân',
    scopeNote: 'Phạm vi: Cổng sinh viên · Nguyễn Minh Anh',
    defaultScreen: 'exchange',
    allowedScreens: ['overview', 'about', 'scholarships', 'exchange', 'activities'],
    allowedActivitiesTabs: ['scholarships'],
    screenLabels: {
      overview: 'Trang sinh viên',
      exchange: 'Trao đổi & điểm của tôi',
      activities: 'Học bổng của tôi',
    },
    screenDescs: {
      overview: 'Hạn nộp & tiến độ hồ sơ',
      exchange: 'Nộp HS, xem điểm quy đổi',
      activities: 'Quỹ & kết quả học bổng',
    },
    canManagePartners: false,
    canApproveExchange: false,
    canSubmitExchange: true,
    canOpenProgram: false,
    canManageDelegations: false,
    canProposeDelegation: false,
    canManagePassports: false,
    canManageScholarships: false,
    canManageProjects: false,
    canManageConferences: false,
    canRequestTranslation: false,
    canAssignTranslation: false,
    canManageIntlStudents: false,
    canManageDatabase: false,
    canExportReport: false,
    scopeMode: 'student',
  },
};

export function getRolePolicy(role: VaiTroHeThong): RolePolicy {
  return ROLE_POLICIES[role];
}
