import type { LucideIcon } from "lucide-react";
import {
  Bell,
  BookOpen,
  Building2,
  Calendar,
  FolderKanban,
  LayoutDashboard,
  MessageSquare,
  UserCheck,
  Users,
} from "lucide-react";

export type NavLink = {
  name: string;
  href: string;
  icon: LucideIcon;
  keywords?: string;
};

export const INCUBE_NAV: NavLink[] = [
  { name: "Vue d’ensemble", href: "/incube", icon: LayoutDashboard, keywords: "dashboard accueil cockpit" },
  { name: "Formations", href: "/incube/formations", icon: BookOpen, keywords: "cours modules vidéos pdf quiz" },
  { name: "Mon Projet", href: "/incube/projet", icon: FolderKanban, keywords: "livrables documents upload dépôt" },
  { name: "Mentorat", href: "/incube/mentorat", icon: Calendar, keywords: "rendez-vous mentor agenda réserver session" },
  { name: "Messagerie", href: "/incube/messagerie", icon: MessageSquare, keywords: "chat messages discussion mentor" },
  { name: "Notifications", href: "/incube/notifications", icon: Bell, keywords: "alertes centre activité" },
];

export const ADMIN_NAV: NavLink[] = [
  { name: "Tour de contrôle", href: "/admin", icon: LayoutDashboard, keywords: "dashboard kpi vue globale" },
  { name: "Utilisateurs & KYC", href: "/admin/utilisateurs", icon: Users, keywords: "comptes validation profils dossier candidature" },
  { name: "Matching Incubation", href: "/admin/matching", icon: UserCheck, keywords: "mentor binôme assigner projets" },
  { name: "Suivi des Sessions", href: "/admin/sessions", icon: Calendar, keywords: "rendez-vous visio meet mentorat" },
  { name: "Gestion Formations", href: "/admin/formations", icon: BookOpen, keywords: "catalogue cours vidéo pdf quiz" },
  { name: "Entreprises & Devis", href: "/admin/entreprises", icon: Building2, keywords: "factures facturation devis clients b2b" },
  { name: "Notifications", href: "/admin/notifications", icon: Bell, keywords: "broadcast alertes annonces" },
];
