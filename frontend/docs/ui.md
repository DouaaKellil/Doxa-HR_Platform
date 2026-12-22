# Écrans et parcours utilisateurs : plateforme de recrutement Doxa

> Source : [spec.md](spec.md). Les identifiants **US** et **F** renvoient à la spec.
> Principe : **peu d'écrans**. Un même écran sert à plusieurs rôles, et son contenu et ses actions s'adaptent au rôle connecté et à l'état du dossier (F1).

---

## 1. Inventaire des écrans

L'application compte **7 écrans**, complétés par 2 panneaux latéraux et quelques fenêtres modales.

| # | Écran | Rôles | Contenu |
|---|---|---|---|
| **E1** | **Connexion** | Tous | Connexion ; activation du compte du candidat (lien d'invitation) ; demande d'un nouveau lien. |
| **E2** | **Accueil** | Tous | Bloc **« À faire »** (les actions qui attendent l'utilisateur, F18) et un **tableau de ses dossiers** avec recherche, filtres, tri et pagination. Le candidat y voit **ses candidatures et ses entretiens** : c'est tout son espace. |
| **E3** | **Demande** | Manager, DRH | Le formulaire de la demande (mode édition) ou son détail (mode lecture) : motif, lignes, missions, compétences indispensables et acquérables, statut, commentaires de la DRH, offres créées. Les actions dépendent du rôle : Soumettre, Compléter, Approuver, Retourner, Refuser, Annuler. |
| **E4** | **Dossier d'offre** | Manager, DRH, Recruteur, Évaluateur interne | L'écran central, organisé en **onglets** : ① Fiche (versions) · ② Grille · ③ Stratégie · ④ Candidatures · ⑤ Entretiens · ⑥ Synthèse et décision · ⑦ Chronologie. Un bandeau d'étape montre où en est le recrutement. Les onglets affichés dépendent du rôle. |
| **E5** | **Dossier candidature** | Recruteur, Évaluateurs, Manager, DRH | Les documents avec leur visionneuse, le statut, la décision de présélection et son motif, l'avis du manager, les entretiens, les évaluations reçues. L'évaluateur opérationnel n'y voit que le CV, la fiche et **ses critères**. |
| **E6** | **Agenda** | Évaluateur interne, Évaluateur opérationnel | Une vue calendrier. **L'évaluateur opérationnel** y saisit ses disponibilités et voit ses entretiens. **L'évaluateur interne** y voit les disponibilités de tous les évaluateurs, filtrées par compétence, et les entretiens à replanifier. |
| **E7** | **Grille d'évaluation** | Évaluateur opérationnel (saisie) ; DRH, Manager, Recruteur (lecture) | Les critères assignés à l'évaluateur, avec leur guide de notation (F24), une note de 1 à 5 et une observation par critère, l'appréciation générale et la recommandation. La version de la fiche et de la grille utilisées est affichée. |

**Panneaux latéraux**, accessibles depuis la barre du haut :
- **P1. Notifications** : la liste des notifications, avec les non-lues, et un lien vers l'élément concerné (F17).
- **P2. Assistant IA** : une conversation avec citations cliquables qui ouvrent E5 au bon passage, et un récapitulatif à confirmer avant toute action (F20, F29). Il est réservé au recruteur, à l'évaluateur interne et à l'évaluateur opérationnel. Le manager et la DRH ont l'IA intégrée dans E3 et E4 ⑥.

**Fenêtres modales réutilisées :**
- **M1. Motif** : un champ de motif obligatoire, avec une liste de motifs et un texte libre (retourner, refuser, écarter, réviser, annuler, se désister).
- **M2. Confirmation** : le récapitulatif d'une action, à confirmer ou annuler.
- **M3. Import** : le dépôt du fichier, puis le rapport d'import (F21).
- **M4. Créneaux** : la proposition de 2 ou 3 créneaux, ou le choix d'un créneau par le candidat (F10).

**États communs à tous les écrans :** chargement, erreur avec bouton « Réessayer », liste vide avec un message adapté, élément sans droit d'accès (page « Accès non autorisé »).

---

## 2. Parcours par rôle

Notation : `E2 → [action] → E3` signifie « depuis l'écran E2, l'action entre crochets mène à l'écran E3 ».
La mention *(V2)* marque un parcours qui ne relève pas des Must de la V1.

### 2.1 Manager

| US | Parcours |
|---|---|
| **US1.1** Se connecter | E1 → [Se connecter] → E2 (ses demandes, et les décisions qui attendent sa validation) |
| **US2.1** Créer une demande | E2 → [Nouvelle demande] → E3 en édition : motif (les champs conditionnels apparaissent), date, lignes (intitulé, site, nombre) → [Enregistrer le brouillon] ou [Soumettre] → E3 en lecture, statut *Soumise* |
| **US2.2** Missions et compétences | Dans E3 en édition, section « Missions », puis section « Compétences » où chaque compétence est classée *Indispensable* ou *Acquérable*. Si aucune compétence indispensable n'est saisie, la soumission est bloquée et le champ est signalé. |
| **US2.3** Aide de l'IA *(V2)* | Dans E3 en édition → [Aide à la rédaction] → des suggestions s'affichent en ligne, chacune avec les boutons Accepter, Modifier ou Rejeter. |
| **US2.4** Suivre ses demandes | E2 (tableau avec le statut de chaque demande) → [ouvrir] → E3 en lecture (statut, historique, offres créées). Si la demande est *À compléter* : bandeau avec le commentaire de la DRH → [Compléter] → E3 en édition → [Soumettre à nouveau]. |
| **US5.1** Rédiger la grille | P1 ou E2 « À faire » (Grille à rédiger) → E4 ② Grille → ajouter des critères (compétence liée, pondération, niveau attendu, guide de notation) → [Soumettre à la DRH] |
| **US8.2** Donner son avis sur un candidat (réponse) | P1 (Avis demandé) → E5 (CV, question du recruteur) → [Répondre] → retour à E2 |
| **US14.1** Donner sa position finale | E2 « À faire » (Décision à valider) → E4 ⑥ Synthèse et décision : tableau comparatif, puis E7 en lecture pour le détail d'une grille → [Retenir…] ou [Ne retenir personne] → M1 Motif → la position est enregistrée. Si les deux positions diffèrent, un bandeau « En attente d'accord avec la DRH » s'affiche. |
| **US14.2** Demander un complément | E4 ⑥ → [Demander un complément] → M1 (objet du complément) → le dossier part chez le recruteur et le statut devient *Complément demandé*. |
| **US15.1** Réviser une décision *(V2)* | E3 ou E4 ⑥ → [Réviser] → M1 → nouvelle décision, avec le badge « Révisée » |
| **F25** Annuler un recrutement *(V2)* | E3 ou E4 → [Demander l'annulation] → M1 → en attente de la DRH |
| **US17.1** Être notifié | Barre du haut → P1 → [notification] → l'écran concerné |

### 2.2 DRH

| US | Parcours |
|---|---|
| **US1.1** Se connecter | E1 → E2 (« À faire » : demandes à examiner, fiches, grilles et stratégies à valider, décisions ; tableau de tous les recrutements, avec alertes de retard en V2) |
| **US3.1** Examiner une demande | E2 « À faire » → E3 en lecture → [Approuver] (choix du recruteur et de l'évaluateur interne) → M2 Confirmation → les offres sont créées. Ou [Retourner pour complément] ou [Refuser] → M1 Motif. |
| **US4.2** Valider une fiche ou une version | E2 « À faire » → E4 ① Fiche (comparaison avec la version précédente en Could) → [Valider] ou [Demander des corrections] → M1 |
| **US5.2** Valider la grille | E2 « À faire » → E4 ② Grille → [Valider] ou [Retourner] → M1 |
| **US6.2** Valider la stratégie | E2 « À faire » → E4 ③ Stratégie → [Valider] ou [Retourner] → M1 |
| **US14.1** Donner sa position finale | E2 « À faire » → E4 ⑥ (tableau comparatif, recommandation du recruteur, position du manager) → E5 ou E7 en lecture si besoin → [Retenir…] ou [Ne retenir personne] → M1 |
| **US14.2** Demander un complément | E4 ⑥ → [Demander un complément] → M1 |
| **US14.3** Synthèse des avis par l'IA *(V2)* | E4 ⑥ → [Synthèse des avis] → un volet affiche, critère par critère, les divergences et les points à vérifier, avec des citations qui ouvrent E7. |
| **US14.4** Enregistrer la décision | E4 ⑥, une fois les deux positions identiques → [Enregistrer la décision] → M2 → l'offre est *Clôturée*, les candidats sont notifiés et les accès retirés. |
| **US15.1** Réviser une décision *(V2)* | E4 ⑥ ou E3 → [Réviser] → M1 → une nouvelle co-validation est demandée. |
| **US18.2** Reconstituer un recrutement | E2 (recherche ou filtre *Clôturée*) → E4 ⑦ Chronologie (filtrable par type d'événement) → [élément] → E3, E5 ou E7 en lecture |
| **F25** Valider une annulation *(V2)* | E2 « À faire » → E3 ou E4 → [Valider l'annulation] → M2 |
| **US16.3** Traiter une demande de suppression *(V2)* | E2 « À faire » → E5 → [Anonymiser] → M2 |
| **US17.1** Être notifiée | P1 → l'écran concerné |

### 2.3 Recruteur interne

| US | Parcours |
|---|---|
| **US1.1** Se connecter | E1 → E2 (« À faire », et tableau de ses offres avec leur étape : il remplace les fichiers Excel d'Inès) |
| **US4.1** Rédiger l'offre | E2 « À faire » (Fiche à rédiger) → E4 ① Fiche, pré-remplie depuis la demande → [Soumettre à la DRH] |
| **US4.3** Modifier une fiche validée | E4 ① → [Nouvelle version] → édition → M1 (motif de la modification) → [Soumettre] → version *v n+1 à valider* |
| **US6.1** Proposer la stratégie | E4 ③ Stratégie → choix des canaux (nom du cabinet si besoin) et justification → [Soumettre à la DRH] |
| **US21.1** Importer des candidatures | E4 ④ Candidatures → [Importer] → M3 (dépôt du fichier, puis rapport : lignes acceptées, rejetées, CV illisibles) → liste mise à jour |
| **US7.1** Consulter une candidature | E4 ④ → [ligne] → E5 (visionneuse de documents) |
| **US7.2** Chercher, filtrer, trier | E4 ④ : barre de recherche, filtres (statut, date, pièces manquantes), tri (date ; score IA en V2), pagination |
| **US8.1** Présélectionner ou écarter | E5 → [Présélectionner] ou [Écarter] → M1 Motif. En lot : E4 ④ → cocher plusieurs lignes → [Écarter la sélection] → M1 avec un motif commun. |
| **US8.2** Demander l'avis du manager *(V2)* | E5 → [Demander l'avis du manager] → M1 (question) → l'avis apparaît dans E5 dès qu'il est donné |
| **US8.3** Recherche en langage naturel (RAG) | Depuis E4 ④ → P2 Assistant : « candidats avec expérience bancaire et Power BI » → liste de candidats, chacun avec les passages cités → [citation] → E5 au bon passage |
| **US13.1** Synthèse comparative | E2 « À faire » (Synthèse à préparer) → E4 ⑥ : tableau comparatif (grilles manquantes listées) → recommandation écrite → [Transmettre à la DRH et au manager] → M2 |
| **US14.2** Traiter un complément | P1 (Complément demandé) → E4 ⑥ (objet du complément) → planifier un entretien (voir l'évaluateur interne) ou joindre une pièce dans E5 → [Transmettre les résultats] |
| **US18.1** Vue d'ensemble | E2 |
| **US20.2** Action en langage naturel | P2 : « écarte les candidatures sans CV de l'offre 12 » → récapitulatif → M2 → l'action est exécutée et tracée « via assistant » |
| **US17.1** Être notifié | P1 → l'écran concerné |

### 2.4 Évaluateur interne (coordinateur)

| US | Parcours |
|---|---|
| **US1.1** Se connecter | E1 → E2 (« À faire » : offres à planifier, entretiens à replanifier, créneaux restés sans réponse) |
| **US9.2** Voir les évaluateurs | E6 Agenda : filtre par compétence, disponibilités de chacun |
| **US10.1** Affecter les évaluateurs | E2 → E4 ⑤ Entretiens : pour chaque candidat présélectionné, choisir les évaluateurs. Un indicateur signale les critères non couverts. |
| **US10.2** Proposer des créneaux | E4 ⑤ → [Proposer des créneaux] → M4 (2 ou 3 créneaux calculés, à ajuster) → [Envoyer au candidat] → statut *Proposé* |
| **US11.2** Replanifier après un désistement | P1 (Désistement) ou E2 « À faire » → E6 (entretiens touchés en rouge) → [Replanifier] → M4 (remplaçant proposé en priorité, sinon nouveaux créneaux) → M2 → tous les participants sont notifiés |
| **US20.3** Orchestration par l'IA | P2 : « organise les entretiens des présélectionnés de l'offre 12 » → l'assistant affiche ses étapes (compétences, évaluateurs, disponibilités, solutions de repli) → planning proposé → M2 → planning appliqué dans E4 ⑤ et E6 → questions d'entretien suggérées à chaque évaluateur (V2) |
| **US20.2** Action en langage naturel | P2 : « reprogramme les entretiens de Mehdi de mardi » → récapitulatif → M2 |
| **US17.1** Être notifié | P1 → l'écran concerné |

### 2.5 Évaluateur opérationnel

| US | Parcours |
|---|---|
| **US1.1** Se connecter | E1 → E2 (« À faire » : entretiens à venir, grilles à remplir) |
| **US9.1** Saisir ses disponibilités | E2 → E6 Agenda → glisser une plage → *Disponible* ou *Indisponible*. Le chevauchement de deux plages est refusé. |
| **Préparer un entretien** (F10) | E2 ou E6 → [entretien] → E5 (CV, fiche dans sa version courante, **critères qui lui sont assignés**, questions suggérées en V2) |
| **US11.1** Se désister | E6 → sélectionner un ou plusieurs entretiens, ou saisir une indisponibilité sur un créneau déjà occupé → [Se désister] → M1 → les entretiens passent *À replanifier*. |
| **US12.1** Remplir la grille | E2 « À faire » (Grille à remplir) → E7 → note et observation pour chaque critère, appréciation générale, recommandation → [Soumettre] → M2. La grille passe en lecture seule. |
| **US12.2** Signaler une absence | E7 → [Candidat absent] → M2 |
| **US20.1** Interroger ses documents (RAG) | P2 : « quelle est l'expérience de ce candidat en bases de données ? » → réponse avec citations, limitée à ses candidats assignés |
| **F26** Conflit d'intérêts *(V2)* | E5 → [Déclarer un conflit d'intérêts] → M1 |
| **Après la clôture** (D12) | E2 → historique → E7 en lecture seule. E5 n'est plus accessible : la page « Accès non autorisé » s'affiche. |

### 2.6 Candidat

| US | Parcours |
|---|---|
| **US1.2** Activer son compte | E-mail d'invitation → E1 (choix du mot de passe) → E2. Si le lien a expiré : E1 → [Recevoir un nouveau lien]. |
| **US16.1** Suivre ses candidatures | E2 : une carte par candidature (intitulé de l'offre, statut simplifié, date de la dernière mise à jour) |
| **US10.3** Confirmer un créneau ou demander un autre | P1 ou e-mail (Entretien proposé) → E2 → [Choisir un créneau] → M4 (2 ou 3 créneaux) → [Confirmer]. Ou [Aucun ne me convient] → préférences (jours, matin ou après-midi) → [Envoyer]. |
| **US16.2** Voir ses entretiens | E2, section « Mes entretiens » : date, heure, lieu ou lien, **type** d'entretien et interlocuteurs. Un entretien replanifié remplace l'ancien, sans qu'il y ait de doublon. |
| **US16.3** Demander la suppression *(V2)* | E2 → menu du compte → [Supprimer mes données] → M2 |
| **US17.1** Être notifié | P1 et e-mail (V2) → E2 |

---

## 3. Correspondance entre écrans et étapes du processus

| Étape | Écran principal |
|---|---|
| 1. Expression du besoin | E3 |
| 2. Examen et lancement | E3 |
| 3. Définition du profil | E4 ① Fiche, E4 ② Grille |
| 4. Stratégie | E4 ③ |
| 5. Réception | E4 ④, M3 |
| 6. Présélection | E4 ④, E5 |
| 7. Évaluation | E4 ⑤, E6, E7, E2 du candidat |
| 8. Synthèse | E4 ⑥ |
| 9. Décision | E4 ⑥, E4 ⑦ |
