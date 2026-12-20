# AUTH & ONBOARDING — MASTER PLAN (PathForge)

> Référence unique d'implémentation pour l'authentification enterprise-grade,
> l'onboarding par rôle (dossier KYC) et la landing page animée.
> Stack : Next.js 16 (App Router, Turbopack, `cacheComponents`), React 19,
> Tailwind v4, Supabase (`@supabase/ssr`), Express 4000 (hors périmètre ici).
>
> Statut d’exécution : **Étape 0 + Missions 1 à 5 livrées** (Task 6 « OTP » implémentée puis retirée le 2026-12-12 : authentification **Email + Password directe**, confirmation e-mail désactivée). MVP authentification & onboarding finalisé le 2026-12-12.

---

## 1. Architecture cible

```
frontend/
  proxy.ts                            -> délègue à lib/supabase/proxy.ts (refresh session + garde de routes)      [M5]
  app/
    page.tsx                          -> landing publique animée (SERVER)                                        [M1]
    layout.tsx                        -> metadata produit + fonts
    auth/
      callback/route.ts               -> échange PKCE `code` / `token_hash` (Route Handler, seul endroit
                                         autorisé à écrire les cookies de session)                              [M2]
    (auth)/
      login/page.tsx                  -> connexion + redirection dynamique par rôle/statut                      [M2]
      forgot-password/page.tsx        -> demande de réinitialisation (anti-énumération de comptes)               [M2]
      reset-password/page.tsx         -> SERVER : vérifie la session de recovery, monte le formulaire           [M2]
      pending/page.tsx                -> écran d'attente « compte en cours d'analyse »                          [M2]
      register/page.tsx               -> wizard multi-étapes + brouillon persistant                            [M3]
    (dashboards)/
      ...                             -> dashboards protégés, plus aucun ID mock                               [M5]
  components/
    auth/
      AuthShell.tsx                   -> coquille visuelle partagée (canvas + glows + carte + aside)
      SignOutButton.tsx               -> `supabase.auth.signOut()` + `router.replace("/login")`                 [M2]
      PasswordField.tsx               -> champ mot de passe (œil, force, focus ring teal)                       [M2]
  lib/
    validation.ts                     -> regex email, politique MDP, sanitisation XSS, scoring                     [M2]
    auth/routing.ts                   -> source de vérité de la redirection post-login par rôle/statut            [M2]
    constants.ts                      -> statuts CHECK (ajout PROFILE_STATUS.REJECTED)                             [M2]
    supabase/{client,server,proxy,env}.ts
```

### Flux d'authentification

1. **Inscription** (`/register`) : `supabase.auth.signUp()` (confirmation e-mail désactivée → session immédiate, aucun code) → RPC `complete_onboarding` (`pending` pour incube, `active` pour mentor/entreprise, `projects.status='idee'`) → carte de succès → redirection automatique (3 s) vers `/pending` ou le dashboard du rôle.
2. **Connexion** (`/login`) : `signInWithPassword()` → `SELECT role,status FROM profiles WHERE id=auth.uid()` → table de routage → `router.replace(destination)`.
3. **Recovery** (`/forgot-password`) : `resetPasswordForEmail({ redirectTo: `${origin}/auth/callback?next=/reset-password` })` → email → `/auth/callback` échange le code et pose la session → `/reset-password` → `updateUser({ password })` → `signOut()` → `/login?message=...`.
4. **Garde** (`proxy.ts`) : `getClaims()` (jamais `getSession()` côté proxy) → si non authentifié et route protégée → `/login` ; si authentifié, profil lu puis contrôle rôle + statut.

### Table de redirection (`lib/auth/routing.ts`)

| role        | status              | destination                        |
| ----------- | ------------------- | ---------------------------------- |
| `admin`     | quelconque          | `/admin`                           |
| `mentor`    | `active`            | `/mentor`                          |
| `mentor`    | autre               | `/pending`                         |
| `entreprise`| `active`            | `/entreprise`                      |
| `entreprise`| autre               | `/pending`                         |
| `incube`    | `active`            | `/incube`                          |
| `incube`    | `pending`           | `/pending` (« en cours d'analyse »)|
| `incube`    | `rejected`/`inactive` | `/login?error=account_rejected` |
| inconnu     | —                   | `/login?error=unsupported_role`    |

---

## 2. Mapping base de données (Supabase / PostgreSQL)

### `public.profiles`

| colonne      | type          | usage onboarding                                        |
| ------------ | ------------- | ------------------------------------------------------- |
| `id`         | `uuid` PK     | = `auth.users.id`                                       |
| `email`      | `text`        | dupliqué depuis `auth.users` pour l'admin               |
| `first_name` | `text`        | étape 1 du wizard                                       |
| `last_name`  | `text`        | étape 1 du wizard                                       |
| `role`       | `text` NOT NULL | `incube` \| `mentor` \| `entreprise` \| `admin`       |
| `status`     | `text`        | `pending` \| `active` \| `inactive` \| `rejected` (M4)  |
| `created_at` | `timestamptz` | tri du tableau admin                                    |

Contrainte existante : RPC `admin_update_profile(p_profile_id, p_role, p_status)`
n'accepte que `('active','pending','inactive')` → **migration requise en M4**
pour autoriser `rejected` (voir §6).

### `public.projects`

| colonne       | type          | usage onboarding                                  |
| ------------- | ------------- | ------------------------------------------------- |
| `id`          | `uuid` PK     | généré                                            |
| `title`       | `text` NOT NULL | titre de la startup (étape 2, rôle `incube`)    |
| `description` | `text`        | pitch / description                               |
| `incube_id`   | `uuid` FK → profiles.id | `auth.uid()`                             |
| `mentor_id`   | `uuid` FK → profiles.id | `null` à la création                     |
| `status`      | `text`        | **`'idee'` uniquement** (CHECK strict)            |

Colonnes manquantes pour le dossier KYC (`sector`, `needs`) → **migration M3**
(`alter table public.projects add column sector text, add column needs text`),
puis régénération de `frontend/lib/database.types.ts`.

### Statuts autorisés (CHECK — ne jamais inventer de valeur)

- `projects.status` : `'idee'` | `'en_dev'` | `'lance'`
- `deliverables.status` : `'en_attente'` | `'valide'` | `'a_refaire'`
- `appointments.status` : `'pending'` | `'accepted'` | `'rejected'` | `'cancelled'`
- `invoices.status` : `'devis_envoye'` | `'a_payer'` | `'paye'`
- `profiles.status` : `'pending'` | `'active'` | `'inactive'` | `'rejected'` (M4)

### Stockage brouillon (Mission 3)

`localStorage` clé `pf.onboarding.draft.v1` — versionnée, TTL 14 jours,
jamais de mot de passe ni de token dans le brouillon :

```ts
type OnboardingDraft = {
  version: 1;
  step: 1 | 2;
  role: "incube" | "mentor" | "entreprise";
  firstName: string; lastName: string; email: string;
  startupTitle: string; pitch: string; sector: string; needs: string;
  updatedAt: string; // ISO
};
```

---

## 3. Règles de validation (source unique : `lib/validation.ts`)

```ts
EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
PASSWORD_RULES = ≥8 caractères, ≥1 majuscule, ≥1 minuscule, ≥1 chiffre, ≥1 spécial
TEXT: trim → collapse whitespace → strip < > " ' ` → max length par champ
```

- Noms / titres : 2–80 caractères après sanitisation.
- Pitch : 40–1200 caractères.
- Toute chaîne affichée provient de React (échappement automatique) ; la
  sanitisation protège en plus les inserts SQL et les emails transactionnels.
- Aucune validation « côté client uniquement » : M4/M5 revalident côté serveur.

---

## 4. Design system & motion (rappel contractuel)

| Rôle                     | Valeur    | Classes                                   |
| ------------------------ | --------- | ----------------------------------------- |
| Canvas                   | `#f4f6fb` | `bg-[#f4f6fb]`                            |
| Primaire sombre          | `#081e2c` | `text-[#081e2c]` / `bg-[#081e2c]`         |
| Accent teal              | `#087f71` | `bg-[#087f71]` / `text-[#087f71]`         |
| Accent or                | `#c5a059` | `text-[#c5a059]` (pills, jalons)           |
| Bordure                  | `#e7edf3` | `border-[#e7edf3]`                        |
| Texte secondaire         | `#758396` | `text-[#758396]`                          |

- Cartes : `bg-white rounded-2xl border border-[#e7edf3] shadow-sm`.
- Entrées : `animate-in fade-in slide-in-from-bottom-3 duration-300`.
- Focus input : `focus:border-[#087f71] focus:ring-2 focus:ring-[#087f71]/15 transition-all`.
- Boutons : `active:scale-[0.98] transition-transform duration-100`.
- Cartes interactives : `hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200`.
- Barre de progression wizard : `transition-all duration-500 ease-out`.
- **Zéro emoji** (UI, badges, emails) : uniquement `lucide-react`.
- `prefers-reduced-motion` déjà neutralisé dans `globals.css`.

---

## 5. Checklist séquentielle

### [x] Task 1 — Landing page animée (`frontend/app/page.tsx`)
- [x] Remplacer la redirection `/login` par une landing publique.
- [x] Header sticky : marque, ancres, `Connexion` → `/login`, CTA `Postuler à l'incubation` → `/register`.
- [x] Hero : badge or, titre, sous-titre, 2 CTA, preuve sociale.
- [x] Ambiance : glows `blur-3xl opacity-15` teal/navy + grille discrète.
- [x] Piliers de valeur (Mentorat individuel, Formations interactives, Synergies B2B) avec hover lift.
- [x] Parcours en 4 jalons gold + bande CTA finale + footer minimal.
- [x] Responsive mobile/tablette/desktop, zéro emoji, metadata produit.

### [x] Task 2 — Login + recovery
- [x] `lib/validation.ts` (email, politique MDP, sanitisation) + `lib/auth/routing.ts`.
- [x] `components/auth/AuthShell.tsx`, `SignOutButton.tsx`, `PasswordField.tsx`.
- [x] `/login` : `signInWithPassword`, fetch `profiles.role/status`, redirection dynamique, erreurs claires, spinner animé.
- [x] `/forgot-password` : `resetPasswordForEmail`, message neutre (anti-énumération), cooldown.
- [x] `/auth/callback` : échange PKCE / `verifyOtp`, garde anti open-redirect sur `next`.
- [x] `/reset-password` : session vérifiée côté serveur, politique MDP appliquée, `updateUser`, `signOut`, retour `/login`.
- [x] `/pending` : écran d'analyse + déconnexion.
- [x] Vérification `tsc --noEmit` + `eslint` + `next build`.

### [x] Task 3 — Inscription 3 rôles + dossier brouillon (`/register`)
- [x] Migration `20261212130000_onboarding_registration.sql` : `projects.sector/needs`, `profiles.expertise/years_experience/company_name/position/bio`, RPC `complete_onboarding`, `rejected` autorisé.
- [x] Étape 1 : pills de rôle, identité, email, mot de passe (jauge de solidité, confirmation).
- [x] Étape 2 : dossier conditionnel par rôle (incube : titre, pitch, secteur, besoins ; mentor : expertise, expérience, présentation ; entreprise : société, fonction, secteur, objectifs).
- [x] Autosave `localStorage` (`pf.onboarding.draft.v1`, TTL 14 j, jamais de mot de passe) + restauration + bandeau « brouillon restauré ».
- [x] Soumission atomique : `signUp` → RPC `complete_onboarding` (`pending` pour incube, `active` pour mentor/entreprise) → `projects` (`status='idee'`).
- [x] Aucun rollback nécessaire : la RPC est transactionnelle (profil + projet ou rien).
- [x] Carte de confirmation « dossier transmis » + récapitulatif + redirection vers `/pending`, `/mentor` ou `/entreprise`.
- [x] Cas e-mail à confirmer géré (brouillon conservé, reprise après confirmation) et garde « dossier déjà existant ».

### [x] Task 4 — Admin KYC (`/admin/utilisateurs`)
- [x] Statut `rejected` autorisé côté RPC + policy `admin_update_profiles` déjà en place pour les updates directs.
- [x] Filtre par défaut sur la file `pending` + bandeau d’action avec compteur.
- [x] Lignes en attente surlignées (or) et badge « À examiner ».
- [x] Modal « dossier de candidature » : identité, projet (titre, pitch, secteur, besoins, statut, date), métadonnées mentor/entreprise.
- [x] `Activer le compte` → `status='active'` + notification (`notifications`, best-effort).
- [x] `Rejeter` → `status='rejected'` avec motif optionnel transmis dans la notification.
- [x] Mise à jour optimiste, erreurs inline (plus d’`alert`), `router.refresh()`, dates déterministes (`Intl` UTC).

### [x] Task 5 — Protection des routes & purge des IDs mock
- [x] `proxy.ts` / `lib/supabase/proxy.ts` : redirection `/login` si non authentifié sur `/incube|/mentor|/admin|/entreprise`.
- [x] Contrôle croisé des rôles (redirection vers le dashboard légitime du rôle).
- [x] `incube` non `active` → `/pending` ; `rejected|inactive` → `/login?error=…` ; admin non actif → `/login?error=account_inactive`.
- [x] Suppression des constantes mock (`7bf38fa8-…`, `f06a76dd-…`, `a0000000-…`) : plus aucune occurrence dans `app/`, `components/`, `lib/`.
- [x] Sessions lues via `requireUser()` (`lib/auth/server.ts`, basé sur `auth.getUser()` serveur) ; navigateur via `createClient()`.
- [x] `Déconnexion` câblé : `SignOutButton` dans les sidebars incubé et admin, `signOut()` existants conservés pour mentor et entreprise.
- [x] `export const instant = false;` + `await connection();` conservés sur chaque Server Component dynamique.
- [x] Cookie refresh préservé lors des redirections (`redirectWithSession` recopie les cookies du proxy).
- [x] Profil absent (onboarding inachevé) → `/register` ; erreur de lecture du profil → `/login` (fail-closed).

### [~] Task 6 — Vérification par code à 7 chiffres (OTP e-mail) — **retirée le 2026-12-12**

Implémentée puis annulée : la confirmation e-mail est **désactivée** côté Supabase, on
veut une authentification **Email + Password directe**, sans code à saisir.

- [x] Fichiers OTP supprimés : `lib/auth/otp.ts`, `components/auth/OtpCodeField.tsx`,
  `components/auth/OtpVerificationPanel.tsx` (aucune référence restante dans
  `app/`, `components/`, `lib/`).
- [x] `/login` : `signInWithPassword({ email, password })` → `profiles.role/status` →
  `resolvePostAuthDestination()` → `router.replace()` (`/admin`, `/mentor`,
  `/entreprise`, `/incube`, ou `/pending` si `status='pending'`).
- [x] `/register` : `signUp()` (session immédiate) → RPC `complete_onboarding(...)`
  avec la session retournée → carte de succès → redirection automatique (3 s) vers
  `/pending` (incube) ou `/mentor` / `/entreprise`.
- [x] Plus aucun `signInWithOtp`, `verifyOtp` ni `auth.resend` dans le parcours
  (seul `/auth/callback` conserve `verifyOtp` pour les liens de recovery).
- [x] `signUp` sans session (confirmation e-mail réactivée par erreur) → message
  explicite, aucun provisioning tenté, brouillon conservé.
- [x] Brouillon `pf.onboarding.draft.v1`, validations regex (`lib/validation.ts`) et
  animations `animate-in` / `slide-in-from-*` inchangés.
- [x] Garde « compte déjà enregistré » conservée (`data.user.identities.length === 0`).
- [x] `tsc --noEmit`, `npm run lint` et `npm run build` verts après retrait.

> **Prérequis projet Supabase** : Authentication → Providers → Email →
> **Confirm email = OFF**. Aucune vérification de token ne doit être réintroduite
> dans `/login` ou `/register` sans décision produit explicite.

---

## 6. Migration SQL onboarding (appliquée)

Fichier : `backend/supabase/migrations/20261212130000_onboarding_registration.sql`

1. Colonnes dossier :
   - `projects.sector`, `projects.needs`
   - `profiles.expertise`, `profiles.years_experience`, `profiles.company_name`, `profiles."position"`, `profiles.bio`
2. `admin_update_profile(uuid, text, text)` accepte désormais `'rejected'`.
3. RPC `complete_onboarding(...)` en `SECURITY DEFINER` :
   - vérifie `auth.uid()` et refuse un second dossier (`23505`) ;
   - force `incube → 'pending'`, `mentor|entreprise → 'active'` (impossible de s’auto-activer) ;
   - insère profil + projet (`status='idee'`) **dans la même transaction** ;
   - retourne `{ profile, project }` en `jsonb`.

> Aucun `GRANT INSERT` n’est ouvert sur `profiles` / `projects` : la RPC est le seul
> chemin d’écriture, ce qui protège des insertions forgées (rôle/statut arbitraires).

Politiques RLS à vérifier avant M5 : ligne `incube` en attente → `is_active_incube()`
reste faux, donc `/incube` doit être bloqué côté proxy (déjà prévu).

---

## 7. Risques & parades

| Risque                                             | Parade                                                        |
| -------------------------------------------------- | ------------------------------------------------------------- |
| Session non propagée après `signInWithPassword`    | `@supabase/ssr` (cookies) + refresh `proxy.ts`                 |
| Boucle de redirection login/pending                | `/pending` et routes `(auth)` exclues de la garde rôle         |
| Open redirect sur `?next=`                         | whitelist `startsWith('/')` + refus de `//` et `/\`            |
| Énumération de comptes via recovery                | message neutre identique succès/échec                          |
| Code OTP deviné ou rejoué                          | non applicable : parcours OTP retiré (auth Email + Password directe) |
| Mot de passe dans un brouillon `localStorage`      | jamais persisté (seuls les champs dossier le sont)             |
| Statut hors CHECK                                  | `lib/constants.ts` comme unique source de vérité               |
| XSS stocké dans titre/pitch                        | sanitisation à l'entrée + échappement React                    |

---

## 8. Journal d'exécution

| Date       | Élément | Détail |
| ---------- | ------- | ------ |
| 2026-12-12 | Étape 0 | Création du présent plan. |
| 2026-12-12 | M1      | Landing publique animée livrée (`app/page.tsx`), footer statique compatible Cache Components. |
| 2026-12-12 | M2      | Login, recovery, callback, écran pending, helpers auth livrés. |
| 2026-12-12 | Vérif   | `tsc --noEmit` OK · `eslint` OK sur les fichiers livrés · `next build` OK. Routes statiques : `/`, `/login`, `/forgot-password`, `/register`. Routes dynamiques : `/pending`, `/reset-password`, `/auth/callback`, `/admin/utilisateurs`. |
| 2026-12-12 | M3      | Wizard 2 étapes + brouillon persistant + RPC `complete_onboarding` livrés. `/register` est statique (brouillon côté client, session vérifiée au montage). |
| 2026-12-12 | M4      | Panneau KYC admin : file en attente par défaut, modal dossier, activation/rejet + notification, dates déterministes, palette alignée sur la charte. |
| 2026-12-12 | M5      | Garde proxy (auth + rôle + statut), purge des IDs mock, `requireUser()`, `SignOutButton` dans les sidebars, apostrophes JSX des dashboards corrigées. |
| 2026-12-12 | Vérif 2 | `tsc` OK · `eslint` OK sur `app/(dashboards)` + fichiers M5 · `next build` OK. Test runtime `curl` : `/`, `/login`, `/register`, `/forgot-password` → 200 ; `/admin`, `/incube`, `/mentor`, `/entreprise`, `/pending`, `/admin/utilisateurs` → 307 vers `/login` sans session. |
| 2026-12-12 | Lint  | Nettoyage complet de `components/**` : `any` → `unknown` + `getErrorMessage()`, imports morts supprimés, filtres `as const`, apostrophes JSX. `npm run lint` → **0 problème, exit 0**. `tsc` OK, `next build` OK. |
| 2026-12-12 | M6      | OTP e-mail 7 chiffres : `lib/auth/otp.ts`, `OtpCodeField`, `OtpVerificationPanel` ; `/login` en 2 étapes (mot de passe → code, session locale fermée entre les deux) ; `/register` confirmé par code puis RPC `complete_onboarding`. `tsc --noEmit` OK · `npm run lint` 0 problème. |
| 2026-12-12 | M7      | Confirmation e-mail désactivée : `signUp` → session immédiate → provisioning → `SuccessCard` avec redirection automatique 3 s vers `/pending`/dashboard ; garde `email_confirmed_at` pour ne jamais demander un code inexistant. |
| 2026-12-12 | M8      | **Retrait de la Task 6 (OTP)** : `/login` revient à `signInWithPassword` + `resolvePostAuthDestination` ; `/register` provisionne immédiatement via la session de `signUp` puis redirige vers `/pending` ou le dashboard du rôle ; `OtpCodeField`, `OtpVerificationPanel` et `lib/auth/otp.ts` supprimés. `tsc --noEmit` OK · `npm run lint` 0 problème · `next build` OK. |

### Observations de revue (dette préexistante, hors périmètre Missions 1–2)

- **Résolu le 2026-12-12** : plus aucun `no-explicit-any`, `no-unused-vars` ni
  `react/no-unescaped-entities` dans `frontend/app`, `frontend/components` et `frontend/lib`.
  Les `catch` utilisent `getErrorMessage()` (`lib/errors.ts`, gère les erreurs Supabase
  qui ne sont pas des `Error`), les filtres sont typés via `as const`, et les apostrophes
  JSX sont typographiques (`’`). `npm run lint` sort désormais avec le code 0.
- `frontend/lib/supabase.ts` (singleton navigateur) reste importé par certains composants
  legacy ; une migration progressive vers `createClient()` de `@/lib/supabase/client`
  reste possible mais n’est pas bloquante.

---

## 9. Mobile-first, PWA & Motion (Mission 9 — 2026-12-20)

> Transformation responsive mobile-first, installabilité PWA et micro-animations
> premium (`motion` ^12) sur l’ensemble de la plateforme, sans rupture des contrats
> backend / RPC Supabase. Palette et zéro-emoji inchangés (Lucide SVG only).

### [x] Pilier 1 — Responsive mobile-first (tous les dashboards)
- [x] Drawer mobile off-canvas (slide-in + backdrop blur) dans `IncubeSidebar` et `AdminSidebar` via un composant partagé, déclenché par le bouton hamburger des headers (< `md:`).
- [x] Cibles tactiles ≥ 44×44 px, fermeture par Échap / clic backdrop / clic lien, verrouillage du scroll.
- [x] Barres latérales desktop partagées avec indicateur actif animé (`layoutId` motion), `aria-current`.
- [x] Layouts `incube` et `admin` : padding fluide, largeur `max-w-7xl`, en-tête glass sticky, fond ambiant animé.
- [x] Tableaux admin (`UserTableClient`, `SessionsManagerClient`, `InvoiceManagerClient`, `MatchingClient`) : vue cartes mobile (`md:hidden`) + tableau scrollable desktop avec en-têtes sticky.
- [x] Grilles KPI repliées sans débordement horizontal ; filtres et pagination autorisant le retour à la ligne / scroll horizontal.
- [x] Dashboard Mentor : navigation mobile conservée et renforcée, grilles fluides.
- [x] Dashboard Entreprise refondu sur le design system (responsive + navigation mobile).

### [x] Pilier 2 — Installabilité PWA
- [x] `frontend/app/manifest.ts` : name, short_name, `start_url: "/"`, `display: "standalone"`, `theme_color: "#081e2c"`, `background_color: "#f4f6fb"`, orientation, icônes 192/512 + maskable + SVG, shortcuts.
- [x] Icônes PNG générées (`public/icons/*` + `app/icon.png`) via `frontend/scripts/generate-pwa-icons.ps1`.
- [x] `frontend/public/sw.js` : précache de l’app shell `/offline` + icônes, network-first pour la navigation (fallback offline), stale-while-revalidate pour `/_next/static` et assets, bypass Supabase/API/RSC.
- [x] `PwaProvider` : enregistrement du Service Worker (production), capture de `beforeinstallprompt`, bannière glassmorphism discrète et dismissible (localStorage), instructions iOS (Partager → Sur l’écran d’accueil).
- [x] `InstallAppButton` dans les headers des dashboards lorsque l’installation est disponible.
- [x] `app/layout.tsx` : `viewport` (themeColor, viewportFit cover), `appleWebApp`, icônes Apple, `mobile-web-app-capable`.
- [x] Page `/offline` autonome (hors garde rôle).

### [x] Pilier 3 — Motion & micro-interactions (`motion` ^12)
- [x] Installation de `motion@^12` ; `MotionConfig reducedMotion="user"`.
- [x] `PageTransition` (fondu + translation Y, `cubic-bezier(0.22, 1, 0.36, 1)`, rejoué à chaque route) autour des pages dashboard.
- [x] Stagger CSS `pf-stagger` + utilitaires `pf-card` (lift -6px + ombre profonde), `pf-press`, `pf-live-ring`, `pf-glass`, `pf-drift` orbes ambiants.
- [x] Fond ambiant `AmbientGlow` (orbes teal / gold / navy `blur-3xl`, opacité 15 %, dérive lente) dans les dashboards.
- [x] Badges dynamiques pulsés (notifications non lues, sessions en direct / en attente).
- [x] `ToastProvider` + `useToast()` : toasts glassmorphism animés (AnimatePresence, barre de progression, auto-dismiss).
- [x] `useConfirm()` : dialogue de confirmation animé (remplace `window.confirm`).
- [x] Remplacement de tous les `alert()` / `confirm()` natifs restants dans les composants client.

### [x] Pilier 4 — Agenda Mentor (calendrier hebdomadaire)
- [x] `AvailabilityCalendar` : grille Lundi → Vendredi × blocs horaires 08:00–19:00, fuseau du mentor.
- [x] Séances réservées affichées dans la grille avec le nom de l’incubé (confirmé / en attente).
- [x] Clic sur un bloc libre → ouverture de la disponibilité (POST `/availability`, fusion des plages adjacentes) ; clic sur un bloc disponible → fermeture / découpage (DELETE + POST des plages restantes).
- [x] Liste des plages publiées conservée avec suppression ; ancien formulaire brut retiré.
- [x] Contrats API inchangés (`POST/DELETE /api/mentor/availability`, validation Zod `HH:MM`).

### [x] Pilier 5 — Fonctionnalités additionnelles
- [x] `lib/calendar.ts` : génération `.ics` (RFC 5545, CRLF, échappement) + URL Google Calendar.
- [x] `AddToCalendarButton` sur les sessions confirmées (espace incubé `MentoratClient` + agenda mentor).
- [x] Spotlight `Cmd+K` / `Ctrl+K` (`CommandPalette`) dans les headers incubé, admin et mentor : navigation instantanée filtrée, clavier ↑ ↓ ↵ Échap, portail au-dessus des headers.
- [x] Bouton de recherche visible sur mobile (icône) et desktop (pilule avec raccourci).

### Journal
| Date       | Élément | Détail |
| ---------- | ------- | ------ |
| 2026-12-20 | M9      | PWA installable (manifest, SW, offline, install prompt), drawers mobiles, tableaux responsives, toasts/confirm animés, `PageTransition`, calendrier d’agenda mentor interactif, export `.ics` + Google Calendar, palette `Cmd+K`. `tsc --noEmit` et `eslint` vérifiés. |

