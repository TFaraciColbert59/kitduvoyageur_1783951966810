/**
 * Icon — Lucide (ISC) uniquement, imports nommés (tree-shaking). Équivalent produit : src/components/ui/Icon/Icon.tsx.
 * Les icônes décoratives sont aria-hidden ; une icône seule dans un bouton exige un libellé sur le bouton.
 */
import {
  Droplet, House, Mountain, Cross, TriangleAlert, Anchor, Ship, CableCar, Triangle, Snowflake, Wrench, Tent, MoonStar, Plane, Leaf,
  Footprints, Layers, SquareParking, Waves, Compass, Backpack, Shield, Flame, Watch, Navigation, LocateFixed, Locate, Route, MapPinned,
  Map as MapIcon, ChevronLeft, ChevronRight, ChevronDown, X, Search, SlidersHorizontal, Bookmark, BookmarkCheck, Heart, MessageCircle, Share2,
  Send, Camera, Image, Plus, Minus, Check, CircleCheck, CircleHelp, Eye, Sparkles, OctagonX, WifiOff, Wifi, CloudOff, RefreshCw, Download,
  Trash2, Pause, Play, Square, Flag, Clock, Ruler, TrendingUp, Users, User, Bell, Settings, Lock, ShieldCheck, CreditCard, ShoppingBag,
  Package, Store, Train, Bus, BedDouble, Wallet, Receipt, Calendar, CalendarDays, Globe, Sun, CloudSun, CloudLightning, Wind, Thermometer,
  Battery, BatteryLow, Signal, SignalLow, Accessibility, Info, CircleAlert, Ellipsis, Pencil, ListChecks, Scale, Shirt, Gauge, Activity,
  Timer, Bike, Dog, Fish, Bird, Star, Trophy, Award, Smartphone, Bluetooth, HeartPulse, Mic, Paperclip, Phone, Video, Hash, Undo2,
  LogOut, KeyRound, Mail, Languages, Type, Contrast, Hand, Volume2, LifeBuoy, MessageSquareWarning, EyeOff, Ban, Copy, Link, QrCode, Filter,
  ArrowUpDown, ArrowRight, ArrowLeft, ScanLine, BookOpen, Telescope, Binoculars, Sprout, TreePine, MountainSnow, Sailboat, Footprints as Steps, GitCompareArrows, MapPinOff, MapPin, Inbox, Ticket, ShoppingCart, Zap, CloudRain, Sunrise, Sunset, CircleX, Lightbulb, Medal,
  UserPlus, UserCheck, Gift, Tag, Car, Fuel, FileText, Upload, Hourglass, Satellite, Target, Pin, Radio, Siren, Mountain as Peak, History, Archive, Newspaper,
  type LucideIcon,
} from 'lucide-react';

export const ICONS = {
  droplet: Droplet, house: House, mountain: Mountain, cross: Cross, 'triangle-alert': TriangleAlert, anchor: Anchor, ship: Ship,
  'cable-car': CableCar, triangle: Triangle, snowflake: Snowflake, wrench: Wrench, tent: Tent, 'moon-star': MoonStar, plane: Plane, leaf: Leaf,
  footprints: Footprints, layers: Layers, 'square-parking': SquareParking, waves: Waves, compass: Compass, backpack: Backpack, shield: Shield,
  flame: Flame, watch: Watch, navigation: Navigation, 'locate-fixed': LocateFixed, locate: Locate, route: Route, 'map-pinned': MapPinned,
  map: MapIcon, 'chevron-left': ChevronLeft, 'chevron-right': ChevronRight, 'chevron-down': ChevronDown, x: X, search: Search,
  sliders: SlidersHorizontal, bookmark: Bookmark, 'bookmark-check': BookmarkCheck, heart: Heart, 'message-circle': MessageCircle, share: Share2,
  send: Send, camera: Camera, image: Image, plus: Plus, minus: Minus, check: Check, 'circle-check': CircleCheck, 'circle-help': CircleHelp,
  eye: Eye, sparkles: Sparkles, 'octagon-x': OctagonX, 'wifi-off': WifiOff, wifi: Wifi, 'cloud-off': CloudOff, refresh: RefreshCw,
  download: Download, trash: Trash2, pause: Pause, play: Play, square: Square, flag: Flag, clock: Clock, ruler: Ruler, 'trending-up': TrendingUp,
  users: Users, user: User, bell: Bell, settings: Settings, lock: Lock, 'shield-check': ShieldCheck, 'credit-card': CreditCard,
  'shopping-bag': ShoppingBag, package: Package, store: Store, train: Train, bus: Bus, bed: BedDouble, wallet: Wallet, receipt: Receipt,
  calendar: Calendar, 'calendar-days': CalendarDays, globe: Globe, sun: Sun, 'cloud-sun': CloudSun, 'cloud-lightning': CloudLightning,
  wind: Wind, thermometer: Thermometer, battery: Battery, 'battery-low': BatteryLow, signal: Signal, 'signal-low': SignalLow,
  accessibility: Accessibility, info: Info, 'circle-alert': CircleAlert, ellipsis: Ellipsis, pencil: Pencil, 'list-checks': ListChecks,
  scale: Scale, shirt: Shirt, gauge: Gauge, activity: Activity, timer: Timer, bike: Bike, dog: Dog, fish: Fish, bird: Bird, star: Star,
  trophy: Trophy, award: Award, smartphone: Smartphone, bluetooth: Bluetooth, 'heart-pulse': HeartPulse, mic: Mic, paperclip: Paperclip,
  phone: Phone, video: Video, hash: Hash, undo: Undo2, 'log-out': LogOut, key: KeyRound, mail: Mail, languages: Languages, type: Type,
  contrast: Contrast, hand: Hand, volume: Volume2, 'life-buoy': LifeBuoy, report: MessageSquareWarning, 'eye-off': EyeOff, ban: Ban,
  copy: Copy, link: Link, qr: QrCode, filter: Filter, sort: ArrowUpDown, 'arrow-right': ArrowRight, 'arrow-left': ArrowLeft, scan: ScanLine,
  book: BookOpen, telescope: Telescope, binoculars: Binoculars, sprout: Sprout, tree: TreePine, 'mountain-snow': MountainSnow,
  sailboat: Sailboat, steps: Steps, 'trending': TrendingUp, 'moon': MoonStar, 'pause-circle': Pause,
  'map-pin': MapPin, 'git-compare': GitCompareArrows, 'map-pin-off': MapPinOff, inbox: Inbox, ticket: Ticket, cart: ShoppingCart, zap: Zap, 'cloud-rain': CloudRain,
  sunrise: Sunrise, sunset: Sunset, 'circle-x': CircleX, lightbulb: Lightbulb, medal: Medal, 'user-plus': UserPlus, 'user-check': UserCheck, gift: Gift,
  tag: Tag, car: Car, fuel: Fuel, 'file-text': FileText, upload: Upload, hourglass: Hourglass, satellite: Satellite, target: Target, pin: Pin,
  radio: Radio, siren: Siren, peak: Peak, history: History, archive: Archive, news: Newspaper,
} satisfies Record<string, LucideIcon>;

/** Randonneur avec bâton (onglet « Partir » des planches) — absent de Lucide, dessiné au même gabarit (24, trait arrondi). */
const Hiker = (({ size = 24, strokeWidth = 2, ...p }: { size?: number; strokeWidth?: number } & React.SVGProps<SVGSVGElement>) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...p}>
    <circle cx="12" cy="4" r="1.6" /><path d="M10.5 8.5 9 13l2.5 2.5L12 21" /><path d="M10.5 8.5l3 1.5 1.5 3" /><path d="M9 13l-2 8" /><path d="M10.5 8.5 8 10l-1 3" /><path d="M17 11l1 10" />
  </svg>
)) as unknown as LucideIcon;
(ICONS as Record<string, LucideIcon>).hiker = Hiker;
/** Deux repères reliés en pointillés (bouton « Voir le parcours » des planches). */
const RoutePins = (({ size = 24, strokeWidth = 2, ...p }: { size?: number; strokeWidth?: number } & React.SVGProps<SVGSVGElement>) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...p}>
    <path d="M6 10.5c-1.9-2-3-3.6-3-5A3 3 0 0 1 9 5.5c0 1.4-1.1 3-3 5Z" /><circle cx="6" cy="5.5" r="0.8" />
    <path d="M18 21c-1.9-2-3-3.6-3-5a3 3 0 0 1 6 0c0 1.4-1.1 3-3 5Z" /><circle cx="18" cy="16" r="0.8" />
    <path d="M6 13.5v1.5a2 2 0 0 0 2 2h1.5M12 17h1" strokeDasharray="1.5 2" />
  </svg>
)) as unknown as LucideIcon;
(ICONS as Record<string, LucideIcon>)['route-pins'] = RoutePins;
/** Barres croissantes (pastille « Difficulté » des planches). */
const Bars = (({ size = 24, strokeWidth = 2, ...p }: { size?: number; strokeWidth?: number } & React.SVGProps<SVGSVGElement>) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" {...p}><path d="M5 20v-3M10 20v-7M15 20v-11M20 20V4" /></svg>
)) as unknown as LucideIcon;
(ICONS as Record<string, LucideIcon>).bars = Bars;
export type IconName = keyof typeof ICONS | 'hiker' | 'route-pins' | 'bars';

export function Icon({ name, size = 20, stroke = 1.9, label, className, style }: { name: IconName | string; size?: number; stroke?: number; label?: string; className?: string; style?: React.CSSProperties }) {
  const C = (ICONS as Record<string, LucideIcon>)[name] ?? CircleHelp;
  return <C size={size} strokeWidth={stroke} aria-hidden={label ? undefined : true} aria-label={label} role={label ? 'img' : undefined} className={className} style={style} />;
}
