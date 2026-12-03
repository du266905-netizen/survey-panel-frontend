import React from 'react';
import * as Radix from '@radix-ui/react-icons';
import {
  CustomBriefcase,
  CustomBuilding,
  CustomCoins,
  CustomCompass,
  CustomCreditCard,
  CustomDatabase,
  CustomDollarCircle,
  CustomFlask,
  CustomGift,
  CustomKey,
  CustomLandmark,
  CustomMapPin,
  CustomMegaphone,
  CustomPaperclip,
  CustomPrinter,
  CustomReceipt,
  CustomShieldAlert,
  CustomShieldCheck,
  CustomShieldQuestion,
  CustomSprout,
  CustomTag,
  CustomTrophy,
  CustomUserPlus,
  CustomUsers,
  CustomWallet,
  CustomWrench,
} from './customRadixIcons';

/* Wraps @radix-ui/react-icons so existing `size` props map cleanly to `width`/`height`
   (Radix icons are designed on a 15x15 pixel grid with crisp 1px strokes). */
function wrapRadix(RadixComponent, displayName) {
  const Wrapped = React.forwardRef(function RadixAdaptedIcon(
    { size = 15, width, height, strokeWidth: _sw, absoluteStrokeWidth: _asw, ...props },
    ref,
  ) {
    return (
      <RadixComponent
        ref={ref}
        width={width ?? size}
        height={height ?? size}
        {...props}
      />
    );
  });
  Wrapped.displayName = displayName || RadixComponent.displayName || 'RadixIcon';
  return Wrapped;
}

// --- Core navigation & directional (Radix native) ---
export const ArrowRight = wrapRadix(Radix.ArrowRightIcon, 'ArrowRight');
export const ArrowLeft = wrapRadix(Radix.ArrowLeftIcon, 'ArrowLeft');
export const ArrowUp = wrapRadix(Radix.ArrowUpIcon, 'ArrowUp');
export const ArrowUpIcon = ArrowUp;
export const ArrowDownIcon = wrapRadix(Radix.ArrowDownIcon, 'ArrowDownIcon');
export const ArrowUpRight = wrapRadix(Radix.ArrowTopRightIcon, 'ArrowUpRight');
export const ArrowDownToLine = wrapRadix(Radix.DownloadIcon, 'ArrowDownToLine');
export const ChevronDown = wrapRadix(Radix.ChevronDownIcon, 'ChevronDown');
export const ChevronDownIcon = ChevronDown;
export const ChevronUp = wrapRadix(Radix.ChevronUpIcon, 'ChevronUp');
export const ChevronLeft = wrapRadix(Radix.ChevronLeftIcon, 'ChevronLeft');
export const ChevronRight = wrapRadix(Radix.ChevronRightIcon, 'ChevronRight');
export const ChevronsUpDownIcon = wrapRadix(Radix.CaretSortIcon, 'ChevronsUpDownIcon');
export const ExternalLink = wrapRadix(Radix.ExternalLinkIcon, 'ExternalLink');
export const Undo2 = wrapRadix(Radix.ResetIcon, 'Undo2');
export const Route = wrapRadix(Radix.Share1Icon, 'Route');

// --- Actions & editing (Radix native) ---
export const X = wrapRadix(Radix.Cross2Icon, 'X');
export const XIcon = X;
export const XCircle = wrapRadix(Radix.CrossCircledIcon, 'XCircle');
export const XCircleIcon = XCircle;
export const Check = wrapRadix(Radix.CheckIcon, 'Check');
export const CheckCheck = wrapRadix(Radix.CheckIcon, 'CheckCheck');
export const CheckCircle2 = wrapRadix(Radix.CheckCircledIcon, 'CheckCircle2');
export const CheckCircleIcon = CheckCircle2;
export const Plus = wrapRadix(Radix.PlusIcon, 'Plus');
export const Search = wrapRadix(Radix.MagnifyingGlassIcon, 'Search');
export const Copy = wrapRadix(Radix.CopyIcon, 'Copy');
export const Download = wrapRadix(Radix.DownloadIcon, 'Download');
export const Upload = wrapRadix(Radix.UploadIcon, 'Upload');
export const Trash2 = wrapRadix(Radix.TrashIcon, 'Trash2');
export const Pencil = wrapRadix(Radix.Pencil1Icon, 'Pencil');
export const Edit3 = wrapRadix(Radix.Pencil2Icon, 'Edit3');
export const FilePenLine = wrapRadix(Radix.Pencil2Icon, 'FilePenLine');
export const Send = wrapRadix(Radix.PaperPlaneIcon, 'Send');
export const RefreshCcw = wrapRadix(Radix.ReloadIcon, 'RefreshCcw');
export const RefreshCw = wrapRadix(Radix.UpdateIcon, 'RefreshCw');
export const RotateCcw = wrapRadix(Radix.ResetIcon, 'RotateCcw');
export const LoaderCircle = wrapRadix(Radix.ReloadIcon, 'LoaderCircle');
export const Loader2Icon = LoaderCircle;
export const Eye = wrapRadix(Radix.EyeOpenIcon, 'Eye');
export const EyeOff = wrapRadix(Radix.EyeClosedIcon, 'EyeOff');
export const Archive = wrapRadix(Radix.ArchiveIcon, 'Archive');
export const Link = wrapRadix(Radix.Link2Icon, 'Link');
export const Link2 = Link;
export const MoreHorizontal = wrapRadix(Radix.DotsHorizontalIcon, 'MoreHorizontal');
export const Menu = wrapRadix(Radix.HamburgerMenuIcon, 'Menu');
export const GripVertical = wrapRadix(Radix.DragHandleDots2Icon, 'GripVertical');
export const Filter = wrapRadix(Radix.MixerHorizontalIcon, 'Filter');
export const ListFilter = Filter;
export const SlidersHorizontal = wrapRadix(Radix.MixerHorizontalIcon, 'SlidersHorizontal');
export const Settings = wrapRadix(Radix.GearIcon, 'Settings');
export const Settings2 = wrapRadix(Radix.MixerHorizontalIcon, 'Settings2');
export const LogOut = wrapRadix(Radix.ExitIcon, 'LogOut');
export const LogIn = wrapRadix(Radix.EnterIcon, 'LogIn');
export const DoorOpen = LogOut;

// --- Status, alerts & feedback (Radix native) ---
export const AlertTriangle = wrapRadix(Radix.ExclamationTriangleIcon, 'AlertTriangle');
export const TriangleAlert = AlertTriangle;
export const AlertCircle = wrapRadix(Radix.ExclamationTriangleIcon, 'AlertCircle');
export const CircleAlert = AlertCircle;
export const Info = wrapRadix(Radix.InfoCircledIcon, 'Info');
export const HelpCircle = wrapRadix(Radix.QuestionMarkCircledIcon, 'HelpCircle');
export const CircleHelp = HelpCircle;
export const LifeBuoy = wrapRadix(Radix.QuestionMarkCircledIcon, 'LifeBuoy');
export const Bell = wrapRadix(Radix.BellIcon, 'Bell');
export const BellRing = Bell;
export const Clock = wrapRadix(Radix.ClockIcon, 'Clock');
export const Clock3 = Clock;
export const ClockIcon = Clock;
export const History = wrapRadix(Radix.CounterClockwiseClockIcon, 'History');
export const Circle = wrapRadix(Radix.CircleIcon, 'Circle');
export const CircleIcon = Circle;
export const SquareIcon = wrapRadix(Radix.SquareIcon, 'SquareIcon');
export const Star = wrapRadix(Radix.StarIcon, 'Star');
export const BadgeCheck = wrapRadix(Radix.CheckCircledIcon, 'BadgeCheck');

// --- Content, docs, layouts & media (Radix native) ---
export const Mail = wrapRadix(Radix.EnvelopeClosedIcon, 'Mail');
export const Inbox = wrapRadix(Radix.EnvelopeOpenIcon, 'Inbox');
export const FileText = wrapRadix(Radix.FileTextIcon, 'FileText');
export const FileTextIcon = FileText;
export const FileImage = wrapRadix(Radix.ImageIcon, 'FileImage');
export const Image = FileImage;
export const Newspaper = wrapRadix(Radix.ReaderIcon, 'Newspaper');
export const Clipboard = wrapRadix(Radix.ClipboardIcon, 'Clipboard');
export const ClipboardList = wrapRadix(Radix.ClipboardIcon, 'ClipboardList');
export const ClipboardCheck = wrapRadix(Radix.ClipboardCopyIcon, 'ClipboardCheck');
export const ClipboardPenLine = wrapRadix(Radix.Pencil2Icon, 'ClipboardPenLine');
export const ListChecks = wrapRadix(Radix.ListBulletIcon, 'ListChecks');
export const BarChart3 = wrapRadix(Radix.BarChartIcon, 'BarChart3');
export const ChartColumn = BarChart3;
export const ChartSpline = wrapRadix(Radix.ActivityLogIcon, 'ChartSpline');
export const Activity = wrapRadix(Radix.ActivityLogIcon, 'Activity');
export const Gauge = wrapRadix(Radix.TimerIcon, 'Gauge');
export const LayoutDashboard = wrapRadix(Radix.DashboardIcon, 'LayoutDashboard');
export const LayoutTemplate = wrapRadix(Radix.LayoutIcon, 'LayoutTemplate');
export const Layers = wrapRadix(Radix.LayersIcon, 'Layers');
export const Table2 = wrapRadix(Radix.TableIcon, 'Table2');
export const FolderKanban = wrapRadix(Radix.ColumnsIcon, 'FolderKanban');
export const FolderPlus = wrapRadix(Radix.FilePlusIcon, 'FolderPlus');
export const Package = wrapRadix(Radix.CubeIcon, 'Package');
export const Palette = wrapRadix(Radix.ColorWheelIcon, 'Palette');
export const Monitor = wrapRadix(Radix.DesktopIcon, 'Monitor');
export const MonitorCheck = Monitor;
export const Globe2 = wrapRadix(Radix.GlobeIcon, 'Globe2');
export const House = wrapRadix(Radix.HomeIcon, 'House');
export const CalendarDays = wrapRadix(Radix.CalendarIcon, 'CalendarDays');
export const CalendarRange = CalendarDays;
export const MessageSquare = wrapRadix(Radix.ChatBubbleIcon, 'MessageSquare');
export const MessageSquareText = MessageSquare;
export const MessageCircle = MessageSquare;
export const MessageCircleMore = MessageSquare;
export const Play = wrapRadix(Radix.PlayIcon, 'Play');
export const PlayCircle = Play;
export const PauseCircle = wrapRadix(Radix.PauseIcon, 'PauseCircle');
export const AudioLines = wrapRadix(Radix.SpeakerLoudIcon, 'AudioLines');
export const Rocket = wrapRadix(Radix.RocketIcon, 'Rocket');
export const Sparkles = wrapRadix(Radix.MagicWandIcon, 'Sparkles');
export const Zap = wrapRadix(Radix.LightningBoltIcon, 'Zap');
export const Lock = wrapRadix(Radix.LockClosedIcon, 'Lock');
export const LockKeyhole = Lock;
export const ToggleLeft = wrapRadix(Radix.SwitchIcon, 'ToggleLeft');
export const ToggleRight = ToggleLeft;

// --- People (Radix native + 15x15 hairline multi-user) ---
export const User = wrapRadix(Radix.PersonIcon, 'User');
export const UserRound = User;
export const CircleUserRound = wrapRadix(Radix.AvatarIcon, 'CircleUserRound');
export const UserCog = wrapRadix(Radix.PersonIcon, 'UserCog');
export const Users = CustomUsers;
export const UsersRound = CustomUsers;
export const UserPlus = CustomUserPlus;
export const HeartHandshake = wrapRadix(Radix.HeartIcon, 'HeartHandshake');
export const GraduationCap = wrapRadix(Radix.BackpackIcon, 'GraduationCap');

// --- Domain & commerce (15x15 1px hairline matching Radix) ---
export const ShieldCheck = CustomShieldCheck;
export const ShieldAlert = CustomShieldAlert;
export const ShieldQuestionIcon = CustomShieldQuestion;
export const Wallet = CustomWallet;
export const WalletCards = CustomWallet;
export const Landmark = CustomLandmark;
export const CreditCard = CustomCreditCard;
export const Coins = CustomCoins;
export const CircleDollarSign = CustomDollarCircle;
export const Receipt = CustomReceipt;
export const ReceiptText = CustomReceipt;
export const Gift = CustomGift;
export const Trophy = CustomTrophy;
export const Database = CustomDatabase;
export const Paperclip = CustomPaperclip;
export const PaperclipIcon = CustomPaperclip;
export const MapPin = CustomMapPin;
export const MapPinned = CustomMapPin;
export const Compass = CustomCompass;
export const BriefcaseBusiness = CustomBriefcase;
export const Building2 = CustomBuilding;
export const Store = CustomBuilding;
export const FlaskConical = CustomFlask;
export const Sprout = CustomSprout;
export const KeyRound = CustomKey;
export const Tag = CustomTag;
export const Printer = CustomPrinter;
export const Megaphone = CustomMegaphone;
export const WrenchIcon = CustomWrench;
