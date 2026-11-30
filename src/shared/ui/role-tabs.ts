import {
  Compass,
  Home,
  LayoutDashboard,
  MessageCircle,
  MessagesSquare,
  Package,
  UserRound,
} from 'lucide-react-native';

import type { PillBarItem } from './floating-pill-bar';

/**
 * Tab definitions per role. `key` must match the route file name inside
 * `src/app/client/` or `src/app/seller/`.
 */
export const clientTabs = [
  { key: 'home', label: 'Inicio', icon: Home, accessibilityLabel: 'Inicio' },
  { key: 'explore', label: 'Explorar', icon: Compass, accessibilityLabel: 'Explorar fragancias' },
  { key: 'chats', label: 'Chats', icon: MessageCircle, accessibilityLabel: 'Mis conversaciones' },
  { key: 'profile', label: 'Perfil', icon: UserRound, accessibilityLabel: 'Mi perfil' },
] as const satisfies readonly PillBarItem[];

export const sellerTabs = [
  { key: 'dashboard', label: 'Panel', icon: LayoutDashboard, accessibilityLabel: 'Panel del vendedor' },
  { key: 'products', label: 'Productos', icon: Package, accessibilityLabel: 'Mis productos' },
  { key: 'inquiries', label: 'Consultas', icon: MessagesSquare, accessibilityLabel: 'Consultas de clientes' },
  { key: 'profile', label: 'Perfil', icon: UserRound, accessibilityLabel: 'Mi perfil' },
] as const satisfies readonly PillBarItem[];
