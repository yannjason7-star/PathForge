# Instructions Sécurité & Base de Données Supabase
- Dans les Server Components Next.js qui effectuent des requêtes asynchrones, inclure systématiquement :
  `export const instant = false;` et `await connection();`.
- Ne jamais laisser une requête Supabase sans gestion d'erreur minimale (catch ou vérification de l'objet `error`).
- Respecter strictement les valeurs des contraintes SQL (CHECK) :
  * projects.status : 'idee' | 'en_dev' | 'lance'
  * deliverables.status : 'en_attente' | 'valide' | 'a_refaire'
  * appointments.status : 'pending' | 'accepted' | 'rejected' | 'cancelled' (ou les équivalents français utilisés selon les tables).
- Sanitiser systématiquement les noms de fichiers avant un upload Storage : 
  `file.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9.-]/g, "_")`