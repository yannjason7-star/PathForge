# PATHFORGE — RÈGLES DE DÉVELOPPEMENT & CONTEXTE IA

Tu es un développeur Senior Full Stack travaillant sur le SaaS PathForge.
Tu dois respecter STRICTEMENT les règles architecturales et techniques ci-dessous.

## 1. Stack Technique
- Frontend : Next.js 16 (App Router avec Turbopack), React 19, TypeScript.
- Styles : Tailwind CSS v4 (thème épuré, pas de classes arbitraires fantaisistes).
- Backend & BDD : Node.js / Express (Port 4000) et Supabase (PostgreSQL).

## 2. Design System & Charte Graphique (Standard Neilson)
- Fond principal : `#f4f6fb`
- Couleur primaire sombre (Titres, Sidebar active) : `#081e2c`
- Couleur d'accent (Actions, Boutons, Badges) : `#087f71`
- Couleur tertiaire (Accents jalons/or) : `#c5a059`
- Bordures discrètes : `#e7edf3`
- Textes : Titres en `#081e2c`, sous-titres en `#758396`.
- Composants : Cartes blanches `rounded-2xl border border-[#e7edf3] shadow-sm`.

## 3. Identifiants de Développement (Comptes Mockés)
- Utilisateur Incubé (Jason) : `7bf38fa8-6f54-4d2e-9d2f-12553280e8c8`
- Utilisateur Mentor (Neil) : `f06a76dd-6135-48d1-af86-8e29e9414693`
- Utilisateur Super Admin : `a0000000-0000-0000-0000-000000000000`

## 4. Contraintes de Base de Données Strictes (CHECK Constraints)
Ne JAMAIS utiliser d'autres valeurs de statut que celles-ci :
- `projects.status` : `'idee'` | `'en_dev'` | `'lance'`
- `deliverables.status` : `'en_attente'` | `'valide'` | `'a_refaire'`
- `appointments.status` : `'pending'` | `'accepted'` | `'rejected'` | `'cancelled'`
- `invoices.status` : `'devis_envoye'` | `'a_payer'` | `'paye'`
- `notifications` : Colonnes exactes : `id, user_id, kind, title, body, entity_id, created_at, read_at` (non lu si `read_at IS NULL`).

## 5. Règles de Production de Code
- Ne régénère JAMAIS un fichier entier sans ordre explicite : fournis uniquement des modifications chirurgicales ciblées avec le nom du fichier et les numéros de lignes.
- Avant tout upload sur Supabase Storage, sanitise le nom de fichier en retirant les accents et espaces : `name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9.-]/g, "_")`.
- Toujours vérifier que les Server Components Next.js incluent `export const instant = false;` et `await connection();` lors d'appels Supabase dynamiques.