import { useId, type ComponentProps } from "react";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import {
  ArrowLeft as ArrowLeftIcon,
  ArrowRight as ArrowRightIcon,
  Bank as BankIcon,
  CalendarDots,
  ChartLineUp,
  CaretDown,
  CaretLeft,
  CaretRight,
  CaretUpDown,
  Check as CheckIcon,
  CheckCircle as CheckCircleIcon,
  SealCheck as SealCheckIcon,
  CircleNotch,
  Compass as CompassIcon,
  CurrencyCircleDollar,
  DotsThree,
  ChatCircle as ChatCircleIcon,
  ShareFat,
  SlidersHorizontal,
  DotsThreeVertical,
  ArrowSquareOut,
  Copy as CopyIcon,
  Prohibit,
  Flag as FlagIcon,
  Desktop,
  Eye as EyeIcon,
  FileText,
  FunnelSimple,
  FilmSlate,
  Gear,
  Heart as HeartIcon,
  House,
  Info as InfoIcon,
  Lightning as LightningIcon,
  List,
  LinkSimple,
  Lock as LockIcon,
  MagnifyingGlass,
  Medal as MedalIcon,
  Megaphone as MegaphoneIcon,
  ArrowsLeftRight as ArrowsLeftRightIcon,
  Plus as PlusIcon,
  Minus as MinusIcon,
  Money,
  Moon as MoonIcon,
  MusicNotes,
  Percent as PercentIcon,
  Play as PlayIcon,
  Plugs,
  Receipt as ReceiptIcon,
  Scissors as ScissorsIcon,
  ShieldCheck as ShieldCheckIcon,
  SidebarSimple,
  SignOut,
  SquaresFour,
  Stamp as StampIcon,
  Sun as SunIcon,
  Timer as TimerIcon,
  TrendDown as TrendDownIcon,
  TrendUp as TrendUpIcon,
  UploadSimple,
  DownloadSimple,
  UsersThree,
  UserMinus as UserMinusIcon,
  PaperPlaneTilt,
  User as UserIcon,
  VideoCamera,
  Wallet as WalletIcon,
  Warning as WarningIcon,
  WarningCircle,
  X,
  XCircle,
  Basketball as BasketballIcon,
  Briefcase as BriefcaseIcon,
  Cpu as CpuIcon,
  CurrencyDollar as CurrencyDollarIcon,
  DiceFive as DiceFiveIcon,
  GameController as GameControllerIcon,
  GraduationCap as GraduationCapIcon,
  HandsPraying as HandsPrayingIcon,
  Heartbeat as HeartbeatIcon,
  Newspaper as NewspaperIcon,
  PaintBrush as PaintBrushIcon,
  ShoppingBag as ShoppingBagIcon,
  Ticket as TicketIcon,
  UserCircle as UserCircleIcon,
  Crop as CropIcon,
  ImageSquare,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Trash as TrashIcon,
  DropboxLogo,
  Pause as PauseIcon,
  PencilSimple,
  StopCircle,
  FigmaLogo,
  GoogleDriveLogo,
  GoogleLogo,
  GooglePhotosLogo,
  InstagramLogo,
  LinktreeLogo,
  MicrosoftExcelLogo,
  MicrosoftPowerpointLogo,
  MicrosoftWordLogo,
  NotionLogo,
  TiktokLogo,
  XLogo,
  YoutubeLogo,
} from "@phosphor-icons/react/ssr";
import { cn } from "@/lib/utils";

// Every icon in the app comes from here: Phosphor with soft rounded corners (DESIGN.md →
// Icons). Screens import by name from "@/components/icons", so the set can change in one file.
// Sized by CSS (size-5 by default), coloured by currentColor.
// Outlined at rest, filled when selected: each icon draws both shapes and globals.css shows
// the filled one inside a selected control (active tab, pressed toggle, checked item, current
// page) and everywhere in the nav (sidebar, phone tab bar), which stays filled (user, 2026-12-04).
// Small directional marks (carets, arrows, close, check) use the bold weight, always.

export type IconProps = Omit<ComponentProps<PhosphorIcon>, "ref">;
export type IconComponent = (props: IconProps) => React.JSX.Element;
type Weight = NonNullable<IconProps["weight"]>;

function make(Icon: PhosphorIcon, name: string, defaultWeight: Weight = "fill"): IconComponent {
  const Wrapped = ({ weight, className, ...props }: IconProps) => {
    // A weight asked for by the screen, or a bold mark: one shape.
    if (weight || defaultWeight !== "fill") {
      return <Icon weight={weight ?? defaultWeight} aria-hidden="true" className={cn("size-5", className)} {...props} />;
    }
    return (
      <>
        <Icon weight="regular" data-icon="line" aria-hidden="true" className={cn("size-5", className)} {...props} />
        <Icon weight="fill" data-icon="fill" aria-hidden="true" className={cn("size-5", className)} {...props} />
      </>
    );
  };
  Wrapped.displayName = name;
  return Wrapped;
}

// Objects and places: outlined, filled when selected.
export const AlertCircle = make(WarningCircle, "AlertCircle");
export const Bank = make(BankIcon, "Bank");
export const Banknote = make(Money, "Banknote");
export const Calendar = make(CalendarDots, "Calendar");
export const Analytics = make(ChartLineUp, "Analytics");
export const CheckCircle = make(CheckCircleIcon, "CheckCircle");
export const SealCheck = make(SealCheckIcon, "SealCheck");

/**
 * The verified-brand badge: the filled seal with a top-lit gradient from the info token,
 * a white check and a soft shadow, so it reads as a raised badge rather than a flat icon.
 * Size it with className (size-4 by default). Announced as "Verified brand".
 */
export function VerifiedBadge({ className }: { className?: string }) {
  // One gradient per badge: a gradient shared by id stops painting if its first copy sits
  // inside a hidden element.
  const id = `verified-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <span
      role="img"
      aria-label="Verified brand"
      className={cn(
        "relative inline-flex size-4 shrink-0 drop-shadow-[0_1px_1px_rgb(0_0_0/0.28)]",
        className,
      )}
    >
      {/* White disc behind the seal's cut-out, so the check reads white on any background. */}
      <span className="absolute inset-[24%] rounded-full bg-white" aria-hidden="true" />
      <SealCheckIcon weight="fill" aria-hidden="true" color={`url(#${id})`} className="relative size-full">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: "color-mix(in oklab, var(--info) 55%, white)" }} />
            <stop offset="55%" style={{ stopColor: "var(--info)" }} />
            <stop offset="100%" style={{ stopColor: "color-mix(in oklab, var(--info) 80%, black)" }} />
          </linearGradient>
        </defs>
      </SealCheckIcon>
    </span>
  );
}
export const Clapperboard = make(FilmSlate, "Clapperboard");
export const Compass = make(CompassIcon, "Compass");
export const DollarCircle = make(CurrencyCircleDollar, "DollarCircle");
export const ErrorCircle = make(XCircle, "ErrorCircle");
export const Eye = make(EyeIcon, "Eye");
export const File = make(FileText, "File");
export const Filter = make(FunnelSimple, "Filter");
export const Grid = make(SquaresFour, "Grid");
export const Heart = make(HeartIcon, "Heart");
export const Home = make(House, "Home");
export const Info = make(InfoIcon, "Info");
export const Lightning = make(LightningIcon, "Lightning");
export const Link = make(LinkSimple, "Link", "bold");
export const Lock = make(LockIcon, "Lock");
export const Medal = make(MedalIcon, "Medal");
export const LogOut = make(SignOut, "LogOut");
export const Search = make(MagnifyingGlass, "Search", "bold");
export const Megaphone = make(MegaphoneIcon, "Megaphone");
export const SwitchMode = make(ArrowsLeftRightIcon, "SwitchMode", "bold");
export const Plus = make(PlusIcon, "Plus", "bold");
export const Monitor = make(Desktop, "Monitor");
export const Moon = make(MoonIcon, "Moon");
export const Music = make(MusicNotes, "Music");
export const PanelLeft = make(SidebarSimple, "PanelLeft");
export const Percent = make(PercentIcon, "Percent", "bold");
export const Play = make(PlayIcon, "Play");
export const Pause = make(PauseIcon, "Pause");
export const Pencil = make(PencilSimple, "Pencil");
export const Stop = make(StopCircle, "Stop");
export const Plug = make(Plugs, "Plug");
export const Receipt = make(ReceiptIcon, "Receipt");
export const Scissors = make(ScissorsIcon, "Scissors");
export const Settings = make(Gear, "Settings");
export const ShieldCheck = make(ShieldCheckIcon, "ShieldCheck");
export const Stamp = make(StampIcon, "Stamp");
export const Sun = make(SunIcon, "Sun");
export const Timer = make(TimerIcon, "Timer");
export const TrendDown = make(TrendDownIcon, "TrendDown", "bold");
export const TrendUp = make(TrendUpIcon, "TrendUp", "bold");
export const Upload = make(UploadSimple, "Upload", "bold");
export const Download = make(DownloadSimple, "Download", "bold");
export const Users = make(UsersThree, "Users");
export const UserMinus = make(UserMinusIcon, "UserMinus");
export const Send = make(PaperPlaneTilt, "Send");
export const User = make(UserIcon, "User");
export const Video = make(VideoCamera, "Video");
export const Crop = make(CropIcon, "Crop", "bold");
export const ImageIcon = make(ImageSquare, "ImageIcon");
export const Trash = make(TrashIcon, "Trash");
export const ZoomIn = make(MagnifyingGlassPlus, "ZoomIn", "bold");
export const ZoomOut = make(MagnifyingGlassMinus, "ZoomOut", "bold");
export const Wallet = make(WalletIcon, "Wallet");
export const Warning = make(WarningIcon, "Warning");

// Small directional marks: bold line.
export const ArrowLeft = make(ArrowLeftIcon, "ArrowLeft", "bold");
export const ArrowRight = make(ArrowRightIcon, "ArrowRight", "bold");
export const Check = make(CheckIcon, "Check", "bold");
export const ChevronDown = make(CaretDown, "ChevronDown", "bold");
export const ChevronLeft = make(CaretLeft, "ChevronLeft", "bold");
export const ChevronRight = make(CaretRight, "ChevronRight", "bold");
export const ChevronsUpDown = make(CaretUpDown, "ChevronsUpDown", "bold");
export const Close = make(X, "Close", "bold");
export const Menu = make(List, "Menu", "bold");
export const Minus = make(MinusIcon, "Minus", "bold");
export const MoreHorizontal = make(DotsThree, "MoreHorizontal", "bold");
export const Flag = make(FlagIcon, "Flag");
export const Block = make(Prohibit, "Block");
export const Copy = make(CopyIcon, "Copy");
export const ExternalLink = make(ArrowSquareOut, "ExternalLink");
export const MoreVertical = make(DotsThreeVertical, "MoreVertical", "bold");
export const Sliders = make(SlidersHorizontal, "Sliders", "bold");
export const Comment = make(ChatCircleIcon, "Comment");
export const Share = make(ShareFat, "Share");
export const Spinner = make(CircleNotch, "Spinner", "bold");

// Campaign categories (src/components/app/category-picker.tsx).
export const Basketball = make(BasketballIcon, "Basketball");
export const Briefcase = make(BriefcaseIcon, "Briefcase");
export const Cpu = make(CpuIcon, "Cpu");
export const CurrencyDollar = make(CurrencyDollarIcon, "CurrencyDollar");
export const DiceFive = make(DiceFiveIcon, "DiceFive");
export const GameController = make(GameControllerIcon, "GameController");
export const GraduationCap = make(GraduationCapIcon, "GraduationCap");
export const HandsPraying = make(HandsPrayingIcon, "HandsPraying");
export const Heartbeat = make(HeartbeatIcon, "Heartbeat");
export const Newspaper = make(NewspaperIcon, "Newspaper");
export const PaintBrush = make(PaintBrushIcon, "PaintBrush");
export const ShoppingBag = make(ShoppingBagIcon, "ShoppingBag");
export const Ticket = make(TicketIcon, "Ticket");
export const UserCircle = make(UserCircleIcon, "UserCircle");

// Services a link can point to (the link list shows the logo). Outlined, filled when selected.
export const ServiceIcons = {
  drive: make(GoogleDriveLogo, "GoogleDrive"),
  docs: make(GoogleLogo, "GoogleDocs"),
  sheets: make(GoogleLogo, "GoogleSheets"),
  slides: make(GoogleLogo, "GoogleSlides"),
  photos: make(GooglePhotosLogo, "GooglePhotos"),
  notion: make(NotionLogo, "Notion"),
  dropbox: make(DropboxLogo, "Dropbox"),
  youtube: make(YoutubeLogo, "YouTube"),
  tiktok: make(TiktokLogo, "TikTok"),
  instagram: make(InstagramLogo, "Instagram"),
  x: make(XLogo, "X"),
  figma: make(FigmaLogo, "Figma"),
  word: make(MicrosoftWordLogo, "Word"),
  excel: make(MicrosoftExcelLogo, "Excel"),
  powerpoint: make(MicrosoftPowerpointLogo, "PowerPoint"),
  linktree: make(LinktreeLogo, "Linktree"),
} as const;
