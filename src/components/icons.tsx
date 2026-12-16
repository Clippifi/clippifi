import { useId, type ComponentProps, type ComponentType, type SVGProps } from "react";
import * as G from "@gravity-ui/icons";
import {
  SealCheck as SealCheckIcon,
  House as PhHouse,
  Megaphone as PhMegaphone,
  ChartPieSlice as PhChartPieSlice,
  Stamp as PhStamp,
  Receipt as PhReceipt,
  Gear as PhGear,
  Compass as PhCompass,
  FilmSlate as PhFilmSlate,
  Wallet as PhWallet,
  UsersThree as PhUsersThree,
  ArrowsLeftRight as PhArrowsLeftRight,
  DropboxLogo,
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
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

// Every icon in the app comes from here: Gravity UI icons, HeroUI's set (DESIGN.md → Icons).
// Screens import by name from "@/components/icons", so the set changes in one file. Sized by CSS
// (size-4, HeroUI's default, unless the screen sets one), coloured by currentColor.
// Outlined at rest, filled when selected: icons with a Gravity "Fill" twin draw both shapes and
// globals.css shows the filled one inside a selected control and in the nav. Brand logos
// (TikTok, Instagram, Google...) stay on Phosphor's logo set: Gravity has none of them.

type GravityIcon = ComponentType<SVGProps<SVGSVGElement>>;
export type IconProps = Omit<SVGProps<SVGSVGElement>, "ref"> & { weight?: "regular" | "fill" | "bold" };
export type IconComponent = (props: IconProps) => React.JSX.Element;

function make(Line: GravityIcon, name: string, Fill?: GravityIcon): IconComponent {
  const Wrapped = ({ weight, className, ...props }: IconProps) => {
    const cls = cn("size-4 shrink-0", className);
    if (weight === "fill" && Fill) return <Fill aria-hidden="true" className={cls} {...props} />;
    if (!Fill || weight) return <Line aria-hidden="true" className={cls} {...props} />;
    return (
      <>
        <Line data-icon="line" aria-hidden="true" className={cls} {...props} />
        <Fill data-icon="fill" aria-hidden="true" className={cls} {...props} />
      </>
    );
  };
  Wrapped.displayName = name;
  return Wrapped;
}

/** Brand logos (Phosphor's logo set), outlined at rest, filled when selected. */
function logo(Icon: PhosphorIcon, name: string): IconComponent {
  const Wrapped = ({ weight, className, ...props }: IconProps) => {
    const cls = cn("size-4 shrink-0", className);
    const rest = props as Omit<ComponentProps<PhosphorIcon>, "ref">;
    if (weight) return <Icon weight={weight === "bold" ? "bold" : weight} aria-hidden="true" className={cls} {...rest} />;
    return (
      <>
        <Icon weight="regular" data-icon="line" aria-hidden="true" className={cls} {...rest} />
        <Icon weight="fill" data-icon="fill" aria-hidden="true" className={cls} {...rest} />
      </>
    );
  };
  Wrapped.displayName = name;
  return Wrapped;
}

// Objects and places.
export const AlertCircle = make(G.CircleExclamation, "AlertCircle", G.CircleExclamationFill);
export const Bank = make(G.CreditCard, "Bank");
export const Banknote = make(G.CircleDollar, "Banknote");
export const Calendar = make(G.Calendar, "Calendar");
export const Analytics = logo(PhChartPieSlice, "Analytics");
export const CheckCircle = make(G.CircleCheck, "CheckCircle", G.CircleCheckFill);
export const SealCheck = make(G.SealCheck, "SealCheck");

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
export const Clapperboard = make(G.Filmstrip, "Clapperboard");
export const Compass = make(G.Compass, "Compass");
export const DollarCircle = make(G.CircleDollar, "DollarCircle");
export const ErrorCircle = make(G.CircleXmark, "ErrorCircle", G.CircleXmarkFill);
export const Eye = make(G.Eye, "Eye");
export const File = make(G.FileText, "File");
export const Filter = make(G.Funnel, "Filter");
export const Grid = make(G.LayoutCellsLarge, "Grid");
export const ListView = make(G.LayoutRows, "ListView");
export const Heart = make(G.Heart, "Heart", G.HeartFill);
export const Home = make(G.House, "Home", G.HouseFill);
export const Info = make(G.CircleInfo, "Info", G.CircleInfoFill);
export const Lightning = make(G.Thunderbolt, "Lightning", G.ThunderboltFill);
export const Link = make(G.Link, "Link");
export const Lock = make(G.Lock, "Lock", G.LockFill);
export const Medal = make(G.Medal, "Medal");
export const LogOut = make(G.ArrowRightFromSquare, "LogOut");
export const Search = make(G.Magnifier, "Search");
export const Megaphone = make(G.Megaphone, "Megaphone");
export const SwitchMode = make(G.ArrowRightArrowLeft, "SwitchMode");
export const Plus = make(G.Plus, "Plus");
export const Monitor = make(G.Display, "Monitor");
export const Moon = make(G.Moon, "Moon");
export const Music = make(G.MusicNote, "Music");
export const PanelLeft = make(G.LayoutSideContentLeft, "PanelLeft");
export const Percent = make(G.Percent, "Percent");
export const Play = make(G.Play, "Play", G.PlayFill);
export const Pause = make(G.Pause, "Pause", G.PauseFill);
export const Pencil = make(G.Pencil, "Pencil");
export const Stop = make(G.CircleStop, "Stop", G.CircleStopFill);
export const Plug = make(G.PlugConnection, "Plug");
export const Receipt = make(G.Receipt, "Receipt");
export const Scissors = make(G.Scissors, "Scissors");
export const Settings = make(G.Gear, "Settings");
export const ShieldCheck = make(G.ShieldCheck, "ShieldCheck");
export const Stamp = make(G.SquareCheck, "Stamp");
export const Sun = make(G.Sun, "Sun");
export const Timer = make(G.Stopwatch, "Timer");
export const TrendDown = make(G.ArrowDownRight, "TrendDown");
export const TrendUp = make(G.ArrowUpRight, "TrendUp");
export const Upload = make(G.ArrowUpFromLine, "Upload");
export const Download = make(G.ArrowDownToLine, "Download");
export const Users = make(G.Persons, "Users");
export const UserMinus = make(G.PersonXmark, "UserMinus");
export const Send = make(G.PaperPlane, "Send");
export const User = make(G.Person, "User", G.PersonFill);
export const Video = make(G.Video, "Video");
export const Crop = make(G.Crop, "Crop");
export const ImageIcon = make(G.Picture, "ImageIcon");
export const Trash = make(G.TrashBin, "Trash");
export const ZoomIn = make(G.MagnifierPlus, "ZoomIn");
export const ZoomOut = make(G.MagnifierMinus, "ZoomOut");
export const Wallet = make(G.Wallet, "Wallet");
export const Warning = make(G.TriangleExclamation, "Warning", G.TriangleExclamationFill);

// Small directional marks.
export const ArrowLeft = make(G.ArrowLeft, "ArrowLeft");
export const ArrowRight = make(G.ArrowRight, "ArrowRight");
export const Check = make(G.Check, "Check");
export const Globe = make(G.Globe, "Globe");
export const ChevronDown = make(G.ChevronDown, "ChevronDown");
export const ChevronLeft = make(G.ChevronLeft, "ChevronLeft");
export const ChevronRight = make(G.ChevronRight, "ChevronRight");
export const ChevronsUpDown = make(G.ChevronsExpandVertical, "ChevronsUpDown");
export const Close = make(G.Xmark, "Close");
export const Menu = make(G.Bars, "Menu");
export const Minus = make(G.Minus, "Minus");
export const MoreHorizontal = make(G.Ellipsis, "MoreHorizontal");
export const Flag = make(G.Flag, "Flag");
export const Block = make(G.Ban, "Block");
export const Copy = make(G.Copy, "Copy");
export const ExternalLink = make(G.ArrowUpRightFromSquare, "ExternalLink");
export const MoreVertical = make(G.EllipsisVertical, "MoreVertical");
export const Sliders = make(G.Sliders, "Sliders");
export const Comment = make(G.Comment, "Comment", G.CommentFill);
export const Share = make(G.ArrowShapeTurnUpRight, "Share");
export const Spinner = make(G.ArrowsRotateRight, "Spinner");

// Campaign categories (src/components/app/category-picker.tsx).
export const Basketball = make(G.Circles4Diamond, "Basketball");
export const Briefcase = make(G.Briefcase, "Briefcase", G.BriefcaseFill);
export const Cpu = make(G.Cpu, "Cpu");
export const CurrencyDollar = make(G.CircleDollar, "CurrencyDollar");
export const DiceFive = make(G.Dice5, "DiceFive");
export const GameController = make(G.Cube, "GameController");
export const GraduationCap = make(G.GraduationCap, "GraduationCap");
export const HandsPraying = make(G.Hand, "HandsPraying");
export const Heartbeat = make(G.HeartPulse, "Heartbeat");
export const Newspaper = make(G.SquareArticle, "Newspaper");
export const PaintBrush = make(G.Brush, "PaintBrush");
export const ShoppingBag = make(G.ShoppingBag, "ShoppingBag");
export const Ticket = make(G.Ticket, "Ticket");
export const UserCircle = make(G.Person, "UserCircle", G.PersonFill);

// Services a link can point to (the link list shows the logo). Outlined, filled when selected.
export const ServiceIcons = {
  drive: logo(GoogleDriveLogo, "GoogleDrive"),
  docs: logo(GoogleLogo, "GoogleDocs"),
  sheets: logo(GoogleLogo, "GoogleSheets"),
  slides: logo(GoogleLogo, "GoogleSlides"),
  photos: logo(GooglePhotosLogo, "GooglePhotos"),
  notion: logo(NotionLogo, "Notion"),
  dropbox: logo(DropboxLogo, "Dropbox"),
  youtube: logo(YoutubeLogo, "YouTube"),
  tiktok: logo(TiktokLogo, "TikTok"),
  instagram: logo(InstagramLogo, "Instagram"),
  x: logo(XLogo, "X"),
  figma: logo(FigmaLogo, "Figma"),
  word: logo(MicrosoftWordLogo, "Word"),
  excel: logo(MicrosoftExcelLogo, "Excel"),
  powerpoint: logo(MicrosoftPowerpointLogo, "PowerPoint"),
  linktree: logo(LinktreeLogo, "Linktree"),
} as const;

// Navigation (sidebar, phone tab bar): every item filled, always. Gravity has filled versions of only
// a few icons, so the nav uses Phosphor's filled set, where every icon has one (user, 2026-12-11).
export const NavIcons = {
  home: logo(PhHouse, "NavHome"),
  campaigns: logo(PhMegaphone, "NavCampaigns"),
  analytics: logo(PhChartPieSlice, "NavAnalytics"),
  submissions: logo(PhStamp, "NavSubmissions"),
  billing: logo(PhReceipt, "NavBilling"),
  settings: logo(PhGear, "NavSettings"),
  discover: logo(PhCompass, "NavDiscover"),
  clips: logo(PhFilmSlate, "NavClips"),
  earnings: logo(PhWallet, "NavEarnings"),
  users: logo(PhUsersThree, "NavUsers"),
  switchMode: logo(PhArrowsLeftRight, "NavSwitchMode"),
} as const;
