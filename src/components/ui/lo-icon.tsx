import type { IconProps } from "@phosphor-icons/react";
import {
  Archive,
  AppleLogo,
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  Bell,
  Broadcast,
  Buildings,
  ChartBar,
  ChatCircle,
  CheckCircle,
  Clock,
  CreditCard,
  CurrencyCircleDollar,
  DiamondsFour,
  Envelope,
  FileText,
  Fire,
  FolderSimple,
  Gear,
  Gift,
  Handshake,
  Headphones,
  Heart,
  House,
  Info,
  Lightning,
  List,
  LockKey,
  MagnifyingGlass,
  MapTrifold,
  Medal,
  Megaphone,
  Note,
  Package,
  PaperPlaneRight,
  Phone,
  Printer,
  Radio,
  Receipt,
  Robot,
  Rocket,
  ShieldCheck,
  ShoppingCart,
  SignOut,
  DeviceMobile,
  Question,
  Star,
  Storefront,
  Tag,
  Target,
  Ticket,
  TrendDown,
  TrendUp,
  Truck,
  User,
  UsersThree,
  WaveSine,
  WhatsappLogo,
  Wrench,
  X,
} from "@phosphor-icons/react";

type LoIconProps = IconProps & { name: string };

export function LoIcon({ name, size = 20, weight = "regular", ...props }: LoIconProps) {
  const iconProps = { size, weight, ...props };

  switch (name) {
    case "menu":
      return <List {...iconProps} />;
    case "🏠":
      return <House {...iconProps} />;
    case "📦":
      return <Package {...iconProps} />;
    case "⭐":
    case "★":
    case "☆":
      return <Star {...iconProps} />;
    case "❤️":
      return <Heart {...iconProps} />;
    case "🛠️":
      return <Wrench {...iconProps} />;
    case "👤":
      return <User {...iconProps} />;
    case "🏪":
    case "🏬":
      return <Storefront {...iconProps} />;
    case "📞":
      return <Phone {...iconProps} />;
    case "✉️":
      return <Envelope {...iconProps} />;
    case "🤝":
      return <Handshake {...iconProps} />;
    case "🔐":
      return <LockKey {...iconProps} />;
    case "🛒":
      return <ShoppingCart {...iconProps} />;
    case "🔍":
    case "🔎":
      return <MagnifyingGlass {...iconProps} />;
    case "🔥":
      return <Fire {...iconProps} />;
    case "⚡":
      return <Lightning {...iconProps} />;
    case "📱":
      return <DeviceMobile {...iconProps} />;
    case "🕒":
      return <Clock {...iconProps} />;
    case "💬":
      return <ChatCircle {...iconProps} />;
    case "🎯":
      return <Target {...iconProps} />;
    case "🏢":
      return <Buildings {...iconProps} />;
    case "🍎":
      return <AppleLogo {...iconProps} />;
    case "🖨️":
      return <Printer {...iconProps} />;
    case "💼":
      return <Archive {...iconProps} />;
    case "📡":
      return <Radio {...iconProps} />;
    case "🚀":
      return <Rocket {...iconProps} />;
    case "🛡️":
      return <ShieldCheck {...iconProps} />;
    case "📜":
      return <FileText {...iconProps} />;
    case "🤖":
      return <Robot {...iconProps} />;
    case "💰":
      return <Ticket {...iconProps} />;
    case "🌊":
      return <WaveSine {...iconProps} />;
    case "🟠":
    case "💵":
      return <CurrencyCircleDollar {...iconProps} />;
    case "💳":
      return <CreditCard {...iconProps} />;
    case "🎁":
      return <Gift {...iconProps} />;
    case "❓":
      return <Question {...iconProps} />;
    case "📝":
      return <Note {...iconProps} />;
    case "🥉":
    case "🥈":
    case "🥇":
      return <Medal {...iconProps} />;
    case "💎":
      return <DiamondsFour {...iconProps} />;
    case "🎫":
      return <Ticket {...iconProps} />;
    case "🚚":
    case "🚛":
      return <Truck {...iconProps} />;
    case "🎧":
      return <Headphones {...iconProps} />;
    case "📊":
      return <ChartBar {...iconProps} />;
    case "👥":
      return <UsersThree {...iconProps} />;
    case "📣":
      return <Megaphone {...iconProps} />;
    case "🏷️":
      return <Tag {...iconProps} />;
    case "🧾":
      return <Receipt {...iconProps} />;
    case "🗺️":
      return <MapTrifold {...iconProps} />;
    case "send":
      return <PaperPlaneRight {...iconProps} />;
    case "whatsapp":
      return <WhatsappLogo {...iconProps} />;
    case "close":
      return <X {...iconProps} />;
    case "ℹ️":
      return <Info {...iconProps} />;
    case "⎋":
      return <SignOut {...iconProps} />;
    case "✔":
      return <CheckCircle {...iconProps} />;
    case "↗":
      return <ArrowSquareOut {...iconProps} />;
    case "←":
      return <ArrowLeft {...iconProps} />;
    case "arrow-right":
      return <ArrowRight {...iconProps} />;
    case "📈":
      return <TrendUp {...iconProps} />;
    case "📉":
      return <TrendDown {...iconProps} />;
    case "🗂️":
      return <FolderSimple {...iconProps} />;
    case "📢":
      return <Broadcast {...iconProps} />;
    case "🔔":
      return <Bell {...iconProps} />;
    case "⚙️":
      return <Gear {...iconProps} />;
    default:
      return null;
  }
}
