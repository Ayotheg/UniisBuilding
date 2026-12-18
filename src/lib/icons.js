import {
  Compass,
  Buildings,
  PlusSquare,
  ChartBar,
  UserCircle,
  ArrowFatUp,
  Wallet,
  GraduationCap,
  MapPin,
  Storefront,
  Wrench,
  UsersThree,
  Shapes,
  ArrowUpRight,
  Users,
} from "@phosphor-icons/react/dist/ssr";

export const CATEGORY_ICONS = {
  finance: Wallet,
  education: GraduationCap,
  navigation: MapPin,
  commerce: Storefront,
  utilities: Wrench,
  social: UsersThree,
  others: Shapes,
};

export const NAV_ITEMS = [
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/campuses", label: "Campuses", icon: Buildings },
  { href: "/discover#builders", label: "Builders", icon: Users },
  { href: "/discover#leaderboard", label: "Leaderboard", icon: ChartBar },
];

export const DOCK_ITEMS = [
  { href: "/discover", label: "Discover", icon: Compass, key: "discover" },
  { href: "/campuses", label: "Campuses", icon: Buildings, key: "campuses" },
  {
    href: "/submit",
    label: "Submit",
    icon: PlusSquare,
    key: "submit",
    emphasized: true,
  },
  {
    href: "/discover#leaderboard",
    label: "Ranks",
    icon: ChartBar,
    key: "leaderboard",
  },
  {
    href: "/discover#builders",
    label: "Profile",
    icon: UserCircle,
    key: "profile",
  },
];

export {
  Compass,
  Buildings,
  PlusSquare,
  ChartBar,
  UserCircle,
  ArrowFatUp,
  ArrowUpRight,
  Users,
};
