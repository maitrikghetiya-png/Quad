export interface NavItem {
  label: string;
  href: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const PUBLIC_NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Campuses", href: "/campuses" },
  { label: "Recruiters", href: "/recruiters" },
  { label: "Opportunities", href: "/opportunities" },
  { label: "Placements", href: "/placements" },
  { label: "Achievements", href: "/achievements" },
  { label: "Policy", href: "/policy" },
  { label: "Contact", href: "/contact" },
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
];

export const HEADER_PRIMARY_NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Campuses", href: "/campuses" },
  { label: "Recruiters", href: "/recruiters" },
  { label: "Opportunities", href: "/opportunities" },
  { label: "Placements", href: "/placements" },
  { label: "Contact", href: "/contact" },
];

export const AUTH_NAV_ITEMS: NavItem[] = [
  { label: "Login", href: "/login" },
  { label: "Register", href: "/register" },
];

export const FOOTER_NAV_GROUPS: NavGroup[] = [
  {
    title: "Platform",
    items: [
      { label: "About", href: "/about" },
      { label: "Campuses", href: "/campuses" },
      { label: "Recruiters", href: "/recruiters" },
      { label: "Opportunities", href: "/opportunities" },
    ],
  },
  {
    title: "Governance & Legal",
    items: [
      { label: "Policy", href: "/policy" },
      { label: "Contact", href: "/contact" },
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
    ],
  },
  {
    title: "Portal Access",
    items: [
      { label: "Login", href: "/login" },
      { label: "Register", href: "/register" },
    ],
  },
];

export const STUDENT_NAV_ITEMS: NavItem[] = [
  { label: "Overview", href: "/dashboard" },
  { label: "My Profile", href: "/student/profile" },
  { label: "Documents", href: "/student/documents" },
  { label: "Trust Score", href: "/student/trust-score" },
  { label: "Opportunities", href: "/student/opportunities" },
  { label: "Applications", href: "/student/applications" },
  { label: "Events & Attendance", href: "/student/attendance" },
  { label: "Achievements", href: "/student/achievements" },
  { label: "Offers & Placements", href: "/student/offers" },
  { label: "Concerns & Disputes", href: "/student/concerns" },
  { label: "Policy Centre", href: "/student/policy" },
  { label: "Settings", href: "/student/settings" },
];

export const ADMIN_NAV_ITEMS: NavItem[] = [
  { label: "Placement Management", href: "/admin/placements" },
  { label: "Student Success", href: "/admin/student-success" },
  { label: "Faculty", href: "/admin/faculty" },
  { label: "Governance", href: "/admin/governance" },
  { label: "Administration", href: "/admin/system" },
];
