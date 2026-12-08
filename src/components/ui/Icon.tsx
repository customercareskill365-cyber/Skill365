import React from "react";
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleAlert,
  ClipboardCheck,
  CloudOff,
  Copy,
  Download,
  Eye,
  EyeOff,
  ExternalLink,
  FileText,
  Folder,
  House,
  Info,
  KeyRound,
  LayoutGrid,
  Layers,
  Link as LinkIcon,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Menu,
  Monitor,
  Moon,
  Package,
  Palette,
  Presentation,
  Printer,
  Receipt,
  Save,
  Search,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Star,
  Sun,
  Table,
  Terminal,
  Trash2,
  TriangleAlert,
  User,
  UserCog,
  Users,
  Video,
  X,
  type LucideIcon,
} from "lucide-react";

/** Material Symbols names used in the app, drawn as Lucide SVG icons. */
const ICONS: Record<string, LucideIcon> = {
  admin_panel_settings: ShieldCheck,
  arrow_back: ArrowLeft,
  check: Check,
  check_circle: CheckCircle2,
  chevron_left: ChevronLeft,
  chevron_right: ChevronRight,
  close: X,
  cloud_off: CloudOff,
  co_present: Presentation,
  content_copy: Copy,
  dark_mode: Moon,
  dashboard_customize: LayoutGrid,
  delete: Trash2,
  delete_sweep: Trash2,
  description: FileText,
  download: Download,
  download_for_offline: Download,
  error: CircleAlert,
  expand_more: ChevronDown,
  fact_check: ClipboardCheck,
  folder_open: Folder,
  group: Users,
  home: House,
  info: Info,
  install_mobile: Smartphone,
  inventory_2: Package,
  layers: Layers,
  light_mode: Sun,
  link: LinkIcon,
  lock: Lock,
  lock_reset: KeyRound,
  login: LogIn,
  logout: LogOut,
  mail: Mail,
  manage_accounts: UserCog,
  menu: Menu,
  menu_book: BookOpen,
  monitoring: Monitor,
  offline_pin: CheckCircle2,
  open_in_new: ExternalLink,
  palette: Palette,
  person: User,
  play_circle: Video,
  print: Printer,
  psychology: Sparkles,
  radio_button_unchecked: Circle,
  receipt_long: Receipt,
  save: Save,
  search: Search,
  share: Share2,
  shopping_cart: ShoppingCart,
  star: Star,
  table_chart: Table,
  terminal: Terminal,
  verified_user: ShieldCheck,
  video_camera_front: Video,
  videocam: Video,
  visibility: Eye,
  visibility_off: EyeOff,
  warning: TriangleAlert,
};

/**
 * Renders an icon by its Material Symbols name. Names without a Lucide match
 * (for example icons picked in Admin) fall back to the Material Symbols font.
 * Size follows the font size, so `text-[18px]` sizes it as before.
 */
export function Icon({ name, className = "" }: { name: string; className?: string }) {
  const Svg = ICONS[name];
  if (Svg) {
    return (
      <Svg
        aria-hidden="true"
        focusable="false"
        strokeWidth={1.75}
        className={`inline-block w-[1em] h-[1em] shrink-0 align-middle ${className}`}
      />
    );
  }
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden="true">
      {name}
    </span>
  );
}
