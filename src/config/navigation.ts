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
  { label: "Dashboard", href: "/student" },
  { label: "Profile", href: "/student/profile" },
  { label: "Opportunities", href: "/student/opportunities" },
  { label: "Applications", href: "/student/applications" },
  { label: "Trust Score", href: "/student/trust-score" },
  { label: "Attendance", href: "/student/attendance" },
];

export const ADMIN_NAV_ITEMS: NavItem[] = [
  { label: "Placement Management", href: "/admin/placements" },
  { label: "Student Success", href: "/admin/student-success" },
  { label: "Faculty", href: "/admin/faculty" },
  { label: "Governance", href: "/admin/governance" },
  { label: "Administration", href: "/admin/system" },
];
