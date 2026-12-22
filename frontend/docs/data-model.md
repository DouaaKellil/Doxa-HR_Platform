# Modèle de données : plateforme de recrutement Doxa

> Source : [spec.md](spec.md) (§3 Cycles de vie, §5 Données, §7 Ajouts, §9 MoSCoW).
> Modèle **conceptuel et logique** : entités, attributs, relations, contraintes et règles. Il n'impose aucun SGBD ni ORM.
> Une entité marquée *(V2)* sert à une fonctionnalité Should ou Could. On peut la créer en V1 sans l'exploiter.

---

## 1. Conventions

- Chaque entité a un identifiant `id` (UUID) ainsi que `cree_le` et `modifie_le` (horodatage UTC). Ces champs ne sont pas répétés dans les tableaux.
- `→ Entité` désigne une clé étrangère. `?` signale un champ facultatif.
- Les types utilisés sont `texte`, `texte long`, `entier`, `décimal`, `booléen`, `date`, `horodatage`, `énum`, `json` et `vecteur`.
- **Immuable** veut dire qu'après validation ou soumission, l'enregistrement n'est plus jamais modifié. Un changement passe par une nouvelle version ou une révision liée (D3, D6).
- **Pas de suppression physique** des objets métier : on annule, on clôture ou on anonymise (F19, D13).

---

## 2. Vue d'ensemble

```mermaid
erDiagram
    UTILISATEUR ||--o{ DEMANDE : "crée (manager)"
    DEMANDE ||--|{ LIGNE_DEMANDE : contient
    LIGNE_DEMANDE ||--o{ MISSION : décrit
    LIGNE_DEMANDE ||--o{ COMPETENCE_DEMANDEE : exige
    COMPETENCE ||--o{ COMPETENCE_DEMANDEE : référence
    LIGNE_DEMANDE ||--|| OFFRE : "donne lieu à"
    OFFRE ||--|{ VERSION_FICHE : versionne
    OFFRE ||--|{ GRILLE : versionne
    GRILLE ||--|{ CRITERE : contient
    COMPETENCE ||--o{ CRITERE : évalue
    OFFRE ||--o{ STRATEGIE : propose
    OFFRE ||--o{ CANDIDATURE : reçoit
    CANDIDAT ||--o{ CANDIDATURE : dépose
    CANDIDATURE ||--o{ DOCUMENT : joint
    DOCUMENT ||--o{ SEGMENT_DOCUMENT : "indexé en"
    CANDIDATURE ||--o{ AFFECTATION : "évaluée par"
    AFFECTATION }o--|{ CRITERE : couvre
    CANDIDATURE ||--o{ ENTRETIEN : planifie
    ENTRETIEN ||--o{ PARTICIPANT_ENTRETIEN : réunit
    ENTRETIEN ||--o{ CRENEAU_PROPOSE : propose
    ENTRETIEN ||--o{ EVALUATION : produit
    EVALUATION ||--|{ NOTE_CRITERE : contient
    EVALUATION }o--|| VERSION_FICHE : "basée sur"
    EVALUATION }o--|| GRILLE : "basée sur"
    OFFRE ||--o{ SYNTHESE : résume
    OFFRE ||--o{ POSITION_FINALE : "reçoit (DRH, manager)"
    OFFRE ||--o{ DECISION_FINALE : enregistre
    UTILISATEUR ||--o{ DISPONIBILITE : déclare
    UTILISATEUR ||--o{ COMPETENCE_EVALUATEUR : possède
    COMPETENCE ||--o{ COMPETENCE_EVALUATEUR : référence
    DECISION }o--o| DECISION : révise
```

---

## 3. Énumérations

| Énum | Valeurs |
|---|---|
| `role` | `MANAGER`, `DRH`, `RECRUTEUR`, `EVALUATEUR_INTERNE`, `EVALUATEUR`, `CANDIDAT` |
| `statut_compte` | `INVITE`, `ACTIF`, `DESACTIVE`, `ANONYMISE` |
| `motif_demande` | `DEPART`, `CREATION_POSTE`, `HAUSSE_ACTIVITE` |
| `statut_demande` | `BROUILLON`, `SOUMISE`, `A_COMPLETER`, `APPROUVEE`, `REFUSEE`, `ANNULEE` |
| `categorie_competence` | `INDISPENSABLE`, `ACQUERABLE` |
| `statut_offre` | `FICHE_EN_REDACTION`, `FICHE_A_VALIDER`, `FICHE_VALIDEE`, `STRATEGIE_A_VALIDER`, `EN_COURS`, `PRESELECTION`, `EVALUATION`, `SYNTHESE`, `DECISION`, `CLOTUREE`, `ANNULEE` |
| `statut_validation` | `BROUILLON`, `A_VALIDER`, `VALIDEE`, `RETOURNEE`, `REMPLACEE` |
| `canal` | `INTERNE`, `PLATEFORME_EMPLOI`, `RESEAU_PRO`, `CABINET` |
| `statut_candidature` | `RECUE`, `EN_PRESELECTION`, `ECARTEE`, `PRESELECTIONNEE`, `EN_EVALUATION`, `EVALUEE`, `RETENUE`, `NON_RETENUE` |
| `statut_candidat_visible` | `RECUE`, `EN_COURS_EXAMEN`, `ENTRETIEN_PLANIFIE`, `NON_RETENUE`, `RETENUE` (valeur **calculée**, voir §6.2) |
| `type_document` | `CV`, `LETTRE`, `DIPLOME`, `AUTRE` |
| `statut_extraction` | `EN_ATTENTE`, `OK`, `ILLISIBLE` |
| `type_entretien` | `RH`, `TECHNIQUE`, `TEST`, `MISE_EN_SITUATION`, `MANAGER` |
| `statut_entretien` | `PROPOSE`, `REPORT_DEMANDE`, `CONFIRME`, `A_REPLANIFIER`, `REALISE`, `ANNULE`, `ABSENT`, `REMPLACE` |
| `type_disponibilite` | `DISPONIBLE`, `INDISPONIBLE` |
| `recommandation` | `FAVORABLE`, `RESERVE`, `DEFAVORABLE` |
| `statut_evaluation` | `BROUILLON`, `SOUMISE`, `CANDIDAT_ABSENT` |
| `type_decision` | `LANCEMENT`, `FICHE`, `GRILLE`, `STRATEGIE`, `SAUT_STRATEGIE`, `PRESELECTION`, `ANNULATION` |
| `resultat_decision` | `APPROUVE`, `RETOURNE`, `REFUSE`, `PRESELECTIONNE`, `ECARTE`, `VALIDE` |
| `resultat_final` | `RETENIR`, `AUCUN` |
| `statut_decision_finale` | `EN_ATTENTE`, `COMPLEMENT_DEMANDE`, `CO_VALIDEE`, `ENREGISTREE`, `REVISEE` |
| `canal_notification` | `IN_APP`, `EMAIL` |

---

## 4. Entités

### 4.1 Utilisateurs et accès

**UTILISATEUR**
| Attribut | Type | Contraintes |
|---|---|---|
| nom, prenom | texte | obligatoires |
| email | texte | unique, obligatoire |
| mot_de_passe_hash | texte? | nul tant que le compte est `INVITE` |
| statut | `statut_compte` | défaut `INVITE` pour un candidat, `ACTIF` pour un compte interne (H4) |
| active_le | horodatage? | |

**ROLE_UTILISATEUR** : un utilisateur peut avoir plusieurs rôles internes, par exemple manager et évaluateur.
| Attribut | Type | Contraintes |
|---|---|---|
| utilisateur | → UTILISATEUR | |
| role | `role` | unique (utilisateur, role). `CANDIDAT` n'est jamais combiné à un rôle interne. |

**INVITATION** (F1, F21)
| Attribut | Type | Contraintes |
|---|---|---|
| utilisateur | → UTILISATEUR | |
| jeton_hash | texte | unique ; le jeton en clair n'est jamais stocké |
| expire_le | horodatage | création + 7 jours |
| utilise_le | horodatage? | non nul = consommé. Usage unique. |

**COMPETENCE** : référentiel partagé. Il permet de rapprocher les compétences demandées, les critères et les compétences des évaluateurs, ce dont dépend l'orchestration de l'IA.
| Attribut | Type | Contraintes |
|---|---|---|
| libelle | texte | unique (normalisé, insensible à la casse) |
| domaine | texte? | ex. « Technique », « Commercial » |

**COMPETENCE_EVALUATEUR** (F9)
| Attribut | Type | Contraintes |
|---|---|---|
| evaluateur | → UTILISATEUR | rôle `EVALUATEUR` |
| competence | → COMPETENCE | unique (evaluateur, competence) |
| niveau | entier 1–5 | |

**DISPONIBILITE** (F9)
| Attribut | Type | Contraintes |
|---|---|---|
| evaluateur | → UTILISATEUR | |
| debut, fin | horodatage | fin > debut |
| type | `type_disponibilite` | deux plages du même évaluateur ne peuvent pas se chevaucher |

**SUPPLEANCE** *(V2, F27)*
| Attribut | Type | Contraintes |
|---|---|---|
| titulaire, suppleant | → UTILISATEUR | rôles compatibles |
| debut, fin | date | |

### 4.2 Demande (étapes 1 et 2)

**DEMANDE**
| Attribut | Type | Contraintes |
|---|---|---|
| manager | → UTILISATEUR | rôle `MANAGER` |
| motif | `motif_demande` | obligatoire à la soumission |
| poste_remplace | texte? | obligatoire si `DEPART` |
| justification | texte long? | obligatoire si `CREATION_POSTE` |
| date_souhaitee | date? | |
| statut | `statut_demande` | |
| soumise_le | horodatage? | date de la **dernière** soumission |
| commentaire_drh | texte long? | dernier commentaire de retour ou de refus. L'historique complet est dans DECISION. |

**LIGNE_DEMANDE** (D4)
| Attribut | Type | Contraintes |
|---|---|---|
| demande | → DEMANDE | au moins une ligne pour soumettre |
| intitule | texte | |
| site | texte | ex. « Oran » |
| nb_postes | entier ≥ 1 | |

**MISSION**
| Attribut | Type | Contraintes |
|---|---|---|
| ligne | → LIGNE_DEMANDE | au moins une mission pour soumettre |
| libelle | texte long | |
| ordre | entier | |

**COMPETENCE_DEMANDEE**
| Attribut | Type | Contraintes |
|---|---|---|
| ligne | → LIGNE_DEMANDE | |
| competence | → COMPETENCE | unique (ligne, competence) |
| categorie | `categorie_competence` | au moins une `INDISPENSABLE` par ligne pour soumettre |
| suggeree_par_ia | booléen | *(V2, F2-IA)* sert à la traçabilité |

### 4.3 Offre, fiche, grille et stratégie (étapes 3 et 4)

**OFFRE** : une offre par ligne de demande. Elle est créée quand la demande est approuvée.
| Attribut | Type | Contraintes |
|---|---|---|
| ligne | → LIGNE_DEMANDE | unique (relation 1–1) |
| recruteur | → UTILISATEUR | rôle `RECRUTEUR`, désigné par la DRH |
| evaluateur_interne | → UTILISATEUR | rôle `EVALUATEUR_INTERNE` |
| statut | `statut_offre` | transitions selon §6.1 |
| version_fiche_courante | → VERSION_FICHE? | la dernière version `VALIDEE` |
| grille_courante | → GRILLE? | la dernière grille `VALIDEE` |
| cloturee_le | horodatage? | déclenche la fin des accès (D12) |
| verrou_version | entier | verrou optimiste (R6) |

**VERSION_FICHE** (F4, D3)
| Attribut | Type | Contraintes |
|---|---|---|
| offre | → OFFRE | |
| numero | entier | unique (offre, numero), croissant |
| intitule, lieu | texte | obligatoires |
| missions, qualifications, conditions | texte long | obligatoires |
| motif_modification | texte? | obligatoire si numero > 1 |
| auteur | → UTILISATEUR | |
| statut | `statut_validation` | **immuable** une fois `VALIDEE`. L'ancienne version passe `REMPLACEE`. |
| validee_par / validee_le | → UTILISATEUR? / horodatage? | DRH |

**GRILLE** (F5, D2)
| Attribut | Type | Contraintes |
|---|---|---|
| offre | → OFFRE | |
| numero | entier | unique (offre, numero) |
| auteur | → UTILISATEUR | le manager de la demande |
| statut | `statut_validation` | **immuable** une fois `VALIDEE` |
| validee_par / validee_le | → UTILISATEUR? / horodatage? | DRH |

**CRITERE**
| Attribut | Type | Contraintes |
|---|---|---|
| grille | → GRILLE | |
| competence | → COMPETENCE | doit être une compétence demandée sur la ligne de l'offre |
| libelle | texte | |
| ponderation | décimal (%) | la somme fait 100 dans une grille |
| niveau_attendu | entier 1–5 | |
| guide_n1, guide_n3, guide_n5 | texte? | *(V2, F24)* guide de notation |

**STRATEGIE** (F6)
| Attribut | Type | Contraintes |
|---|---|---|
| offre | → OFFRE | |
| justification | texte long | |
| statut | `statut_validation` | |
| auteur | → UTILISATEUR | recruteur |

**CANAL_STRATEGIE**
| Attribut | Type | Contraintes |
|---|---|---|
| strategie | → STRATEGIE | au moins un canal |
| canal | `canal` | |
| nom_cabinet | texte? | obligatoire si `CABINET` |

### 4.4 Candidats et candidatures (étapes 5 et 6)

**CANDIDAT**
| Attribut | Type | Contraintes |
|---|---|---|
| utilisateur | → UTILISATEUR | unique ; compte créé à l'import (D7) |
| nom, prenom, telephone | texte? | effacés à l'anonymisation |
| email | texte | unique ; clé de dédoublonnage (F22) |
| anonymise_le | horodatage? | |
| suppression_demandee_le | horodatage? | *(V2, F16)* |
| doublon_potentiel_de | → CANDIDAT? | *(V2, F22)* même nom et téléphone, e-mail différent |

**IMPORT** (F21)
| Attribut | Type | Contraintes |
|---|---|---|
| offre | → OFFRE | |
| auteur | → UTILISATEUR | recruteur |
| nb_lignes, nb_acceptees, nb_rejetees | entier | |
| rapport | json | lignes rejetées avec leur motif, CV illisibles |

**CANDIDATURE**
| Attribut | Type | Contraintes |
|---|---|---|
| candidat | → CANDIDAT | |
| offre | → OFFRE | unique (candidat, offre) |
| import | → IMPORT? | |
| recue_le | horodatage | |
| statut | `statut_candidature` | |
| score_ia | décimal? | *(V2, F8-score)* suggestion seulement |
| explication_ia | json? | *(V2)* passages cités, compétence par compétence |
| verrou_version | entier | |

**DOCUMENT**
| Attribut | Type | Contraintes |
|---|---|---|
| candidature | → CANDIDATURE | |
| type | `type_document` | un `CV` obligatoire par candidature |
| nom_fichier, type_mime, taille | texte / entier | |
| emplacement | texte | référence de stockage, pas d'URL publique |
| texte_extrait | texte long? | |
| statut_extraction | `statut_extraction` | `ILLISIBLE` est signalé (R5) |

**SEGMENT_DOCUMENT** : l'index utilisé par le RAG (F20-RAG).
| Attribut | Type | Contraintes |
|---|---|---|
| document | → DOCUMENT | |
| position | entier | ordre dans le document |
| texte | texte long | le passage cité dans les réponses |
| page | entier? | |
| embedding | vecteur | |
| offre, candidature | → OFFRE, → CANDIDATURE | dénormalisés pour **filtrer les droits à la recherche** (F29, R4) |

**DEMANDE_AVIS** *(V2, F8-avis)*
| Attribut | Type | Contraintes |
|---|---|---|
| candidature | → CANDIDATURE | |
| demandeur, manager | → UTILISATEUR | |
| question, reponse | texte long / texte long? | |
| repondu_le | horodatage? | |

### 4.5 Entretiens et évaluations (étape 7)

**AFFECTATION** (F10)
| Attribut | Type | Contraintes |
|---|---|---|
| candidature | → CANDIDATURE | statut `PRESELECTIONNEE` ou ultérieur |
| evaluateur | → UTILISATEUR | unique (candidature, evaluateur) |
| debut_acces | horodatage | |
| fin_acces | horodatage? | fixée à la clôture de l'offre (D12) |
| conflit_declare | booléen | *(V2, F26)* |

**AFFECTATION_CRITERE**
| Attribut | Type | Contraintes |
|---|---|---|
| affectation | → AFFECTATION | |
| critere | → CRITERE | chaque critère de la grille courante est couvert au moins une fois par candidature |

**ENTRETIEN**
| Attribut | Type | Contraintes |
|---|---|---|
| candidature | → CANDIDATURE | |
| type | `type_entretien` | affiché au candidat |
| debut, fin | horodatage? | nuls tant qu'aucun créneau n'est confirmé |
| lieu_ou_lien | texte? | |
| statut | `statut_entretien` | |
| preferences_candidat | texte? | ex. « jeudi matin » |
| remplace | → ENTRETIEN? | l'entretien d'origine après une replanification. L'ancien passe `REMPLACE`. |
| verrou_version | entier | refuse les replanifications simultanées (R6) |

**PARTICIPANT_ENTRETIEN**
| Attribut | Type | Contraintes |
|---|---|---|
| entretien | → ENTRETIEN | |
| evaluateur | → UTILISATEUR | doit avoir une AFFECTATION sur la candidature |

**CRENEAU_PROPOSE** (D9)
| Attribut | Type | Contraintes |
|---|---|---|
| entretien | → ENTRETIEN | 2 ou 3 par proposition |
| debut, fin | horodatage | au moins 24 h après la proposition (H7) |
| choisi | booléen | un seul `vrai` par entretien |

**DESISTEMENT** (F11)
| Attribut | Type | Contraintes |
|---|---|---|
| evaluateur | → UTILISATEUR | |
| motif | texte | |
| declare_le | horodatage | |

**DESISTEMENT_ENTRETIEN**
| Attribut | Type | Contraintes |
|---|---|---|
| desistement | → DESISTEMENT | |
| entretien | → ENTRETIEN | passe `A_REPLANIFIER` |

**EVALUATION** (F12)
| Attribut | Type | Contraintes |
|---|---|---|
| entretien | → ENTRETIEN | |
| evaluateur | → UTILISATEUR | unique (entretien, evaluateur) |
| version_fiche | → VERSION_FICHE | la version courante au moment de la soumission (D3) |
| grille | → GRILLE | la grille courante au moment de la soumission |
| appreciation_generale | texte long? | obligatoire si `SOUMISE` |
| recommandation | `recommandation`? | obligatoire si `SOUMISE` |
| statut | `statut_evaluation` | **immuable** une fois `SOUMISE` |
| soumise_le | horodatage? | |
| revise | → EVALUATION? | *(V2)* une révision motivée crée une nouvelle évaluation |

**NOTE_CRITERE**
| Attribut | Type | Contraintes |
|---|---|---|
| evaluation | → EVALUATION | |
| critere | → CRITERE | unique (evaluation, critere) ; uniquement les critères assignés à l'évaluateur |
| note | entier 1–5 | |
| observation | texte long | obligatoire |

### 4.6 Synthèse et décision (étapes 8 et 9)

**SYNTHESE** (F13)
| Attribut | Type | Contraintes |
|---|---|---|
| offre | → OFFRE | une nouvelle synthèse est créée après chaque complément |
| recruteur | → UTILISATEUR | |
| recommandation | texte long | |
| transmise_le | horodatage | impossible tant qu'il manque une évaluation attendue |

**SYNTHESE_CANDIDATURE**
| Attribut | Type | Contraintes |
|---|---|---|
| synthese | → SYNTHESE | |
| candidature | → CANDIDATURE | candidature transmise à la DRH et au manager |
| score_pondere | décimal | calculé et figé à la transmission |

**DECISION_FINALE** : le dossier de décision d'une offre (D5).
| Attribut | Type | Contraintes |
|---|---|---|
| offre | → OFFRE | |
| synthese | → SYNTHESE | |
| statut | `statut_decision_finale` | |
| enregistree_par / enregistree_le | → UTILISATEUR? / horodatage? | DRH uniquement, et seulement si `CO_VALIDEE` |
| revise | → DECISION_FINALE? | *(V2, D6)* |

**POSITION_FINALE**
| Attribut | Type | Contraintes |
|---|---|---|
| decision_finale | → DECISION_FINALE | |
| acteur | → UTILISATEUR | |
| role_acteur | `role` | `DRH` ou `MANAGER` |
| tour | entier | s'incrémente à chaque complément. La position du tour courant fait foi. |
| resultat | `resultat_final` | |
| motif | texte long | obligatoire |
| donnee_le | horodatage | |

**POSITION_CANDIDATURE**
| Attribut | Type | Contraintes |
|---|---|---|
| position | → POSITION_FINALE | vide si `AUCUN` |
| candidature | → CANDIDATURE | nombre ≤ `nb_postes` de la ligne |

**DEMANDE_COMPLEMENT**
| Attribut | Type | Contraintes |
|---|---|---|
| decision_finale | → DECISION_FINALE | |
| candidature | → CANDIDATURE? | |
| demandeur | → UTILISATEUR | DRH ou manager |
| objet | texte long | |
| resultat | texte long? | renseigné par le recruteur |
| traite_le | horodatage? | |

**DECISION** : le journal générique des décisions qui ne sont pas finales (lancement, validations, présélection, annulation).
| Attribut | Type | Contraintes |
|---|---|---|
| type | `type_decision` | |
| objet_type, objet_id | texte, UUID | ex. (`DEMANDE`, id). Lien polymorphe. |
| resultat | `resultat_decision` | |
| auteur | → UTILISATEUR | |
| pour_le_compte_de | → UTILISATEUR? | *(V2, F27)* |
| motif_code | → MOTIF? | obligatoire pour `ECARTE`, `RETOURNE` et `REFUSE` |
| motif_texte | texte long? | |
| decidee_le | horodatage | |
| revise | → DECISION? | *(V2, D6)* l'ancienne décision n'est jamais modifiée |

**MOTIF** : la liste paramétrable des motifs (H2).
| Attribut | Type | Contraintes |
|---|---|---|
| contexte | texte | ex. `ECART_PRESELECTION`, `RETOUR_DEMANDE` |
| libelle | texte | |
| actif | booléen | |

### 4.7 Transverse

**NOTIFICATION** (F17)
| Attribut | Type | Contraintes |
|---|---|---|
| destinataire | → UTILISATEUR | |
| type | texte | ex. `ENTRETIEN_REPLANIFIE` |
| objet_type, objet_id | texte, UUID | sert au lien vers l'écran concerné |
| message | texte | |
| canal | `canal_notification` | `EMAIL` *(V2)* |
| lue_le | horodatage? | |
| envoyee_le | horodatage | |

**EVENEMENT_AUDIT** (F18) : un journal **en ajout seul**, alimenté par chaque transition et chaque écriture.
| Attribut | Type | Contraintes |
|---|---|---|
| acteur | → UTILISATEUR | |
| pour_le_compte_de | → UTILISATEUR? | *(V2)* |
| via_assistant | booléen | F20-act |
| action | texte | ex. `OFFRE.STATUT_CHANGE` |
| objet_type, objet_id | texte, UUID | |
| offre | → OFFRE? | dénormalisé pour afficher la chronologie d'une offre (E4 ⑦) |
| avant, apres | json? | |
| survenu_le | horodatage | |

**JOURNAL_ACCES** *(V2, F19-log)*
| Attribut | Type | Contraintes |
|---|---|---|
| utilisateur | → UTILISATEUR | |
| objet_type, objet_id | texte, UUID | |
| action | texte | `CONSULTATION`, `TELECHARGEMENT` |
| autorise | booléen | |
| survenu_le | horodatage | |

**CONVERSATION_IA**, **MESSAGE_IA**, **ACTION_IA** (F20, F29)
| Entité | Attributs |
|---|---|
| CONVERSATION_IA | utilisateur → UTILISATEUR, role_actif `role`, offre → OFFRE? |
| MESSAGE_IA | conversation → CONVERSATION_IA, auteur (`UTILISATEUR` ou `ASSISTANT`), contenu texte long, sources json (identifiants des segments cités), outils_appeles json |
| ACTION_IA | message → MESSAGE_IA, outil texte, parametres json, statut (`PROPOSEE`, `CONFIRMEE`, `REJETEE`, `EXECUTEE`, `ECHEC`), confirmee_le horodatage?, evenement_audit → EVENEMENT_AUDIT? |

**PARAMETRE**
| Attribut | Type | Contraintes |
|---|---|---|
| cle | texte | unique : `duree_conservation_mois` (24), `delai_relance_jours` (3), `delai_reponse_creneau_heures` (48), `delai_min_creneau_heures` (24), `duree_invitation_jours` (7) |
| valeur | texte | |
| modifie_par | → UTILISATEUR | DRH |

---

## 5. Règles d'intégrité inter-entités

| # | Règle | Source |
|---|---|---|
| I1 | Une demande ne peut passer `SOUMISE` que si elle a un motif, au moins une ligne, et pour chaque ligne au moins une mission et une compétence `INDISPENSABLE`. | F2 |
| I2 | Passer une demande `APPROUVEE` crée une OFFRE par LIGNE_DEMANDE, dans la même transaction. | F3, D4 |
| I3 | Une seule VERSION_FICHE `A_VALIDER` à la fois par offre. À la validation d'une version, la précédente passe `REMPLACEE` et `offre.version_fiche_courante` est mise à jour. | F4 |
| I4 | La somme des `ponderation` d'une GRILLE fait 100. Chaque CRITERE porte sur une COMPETENCE_DEMANDEE de la ligne de l'offre. | F5 |
| I5 | Aucun ENTRETIEN ne peut être créé tant que `offre.grille_courante` est nulle. | F5 |
| I6 | Il est impossible de passer une candidature `ECARTEE` sans DECISION portant un `motif_code`. | F8, H2 |
| I7 | Les entretiens `CONFIRME` d'un même évaluateur, ou d'un même candidat, ne se chevauchent pas. Un créneau confirmé doit tomber dans une DISPONIBILITE `DISPONIBLE` de chaque participant. | F10 |
| I8 | Une NOTE_CRITERE n'est acceptée que si son critère figure dans l'AFFECTATION_CRITERE de l'évaluateur. | F12 |
| I9 | Une EVALUATION soumise fige `version_fiche` et `grille`. Si `offre.version_fiche_courante` change ensuite, l'évaluation est signalée « basée sur v*n* ». Cette valeur est calculée et non stockée. | D3, R12 |
| I10 | Une SYNTHESE ne peut être transmise que si chaque AFFECTATION des candidatures transmises a une EVALUATION `SOUMISE` ou `CANDIDAT_ABSENT`. | F13 |
| I11 | Une DECISION_FINALE passe `CO_VALIDEE` seulement si, au tour courant, la position DRH et la position manager ont le même `resultat` **et** le même ensemble de candidatures. | D5 |
| I12 | Le nombre de POSITION_CANDIDATURE d'une position est inférieur ou égal à `ligne.nb_postes`. | F14 |
| I13 | L'enregistrement d'une décision finale fait, en une seule transaction : passer les candidatures `RETENUE` ou `NON_RETENUE`, passer l'offre `CLOTUREE`, fixer `AFFECTATION.fin_acces`, et créer les NOTIFICATIONs. | F14, D12 |
| I14 | Une révision crée un nouvel enregistrement lié par `revise`. L'ancien n'est jamais modifié. Une DECISION_FINALE révisée repart à `EN_ATTENTE`. | D6 |
| I15 | Toute écriture sur un objet porteur de `verrou_version` doit fournir la version lue. Sinon, l'écriture est refusée avec un conflit. | R6 |

---

## 6. Règles calculées

### 6.1 Transitions de l'offre
| De | Vers | Déclencheur |
|---|---|---|
| — | `FICHE_EN_REDACTION` | demande approuvée (I2) |
| `FICHE_EN_REDACTION` | `FICHE_A_VALIDER` | le recruteur soumet la version 1 |
| `FICHE_A_VALIDER` | `FICHE_VALIDEE` ou `FICHE_EN_REDACTION` | la DRH valide ou retourne |
| `FICHE_VALIDEE` | `STRATEGIE_A_VALIDER` | le recruteur soumet la stratégie |
| `FICHE_VALIDEE` | `PRESELECTION` | *(Could, H1)* saut de la stratégie, tracé par une DECISION `SAUT_STRATEGIE` |
| `STRATEGIE_A_VALIDER` | `EN_COURS` ou `FICHE_VALIDEE` | la DRH valide ou retourne |
| `EN_COURS` | `PRESELECTION` | le recruteur démarre la présélection |
| `PRESELECTION` | `EVALUATION` | au moins une candidature présélectionnée **et** grille validée |
| `EVALUATION` | `SYNTHESE` | toutes les évaluations attendues sont reçues |
| `SYNTHESE` | `DECISION` | synthèse transmise |
| `DECISION` | `SYNTHESE` | complément demandé |
| `DECISION` | `CLOTUREE` | décision finale enregistrée (I13) |
| tout état sauf `CLOTUREE` | `ANNULEE` | *(V2, F25)* annulation validée par la DRH |

Les modifications de fiche (nouvelle version) et de grille restent possibles en parallèle, sans changer le statut de l'offre.

### 6.2 Statut visible par le candidat (D8)
| `statut_candidature` | Condition supplémentaire | `statut_candidat_visible` |
|---|---|---|
| `RECUE` | | `RECUE` |
| `EN_PRESELECTION`, `PRESELECTIONNEE`, `EVALUEE` | | `EN_COURS_EXAMEN` |
| `EN_EVALUATION` | un entretien `PROPOSE` ou `CONFIRME` existe | `ENTRETIEN_PLANIFIE` |
| `EN_EVALUATION` | aucun entretien actif | `EN_COURS_EXAMEN` |
| `ECARTEE`, `NON_RETENUE` | | `NON_RETENUE` |
| `RETENUE` | | `RETENUE` |

### 6.3 Score pondéré (F13)
Pour chaque critère, on fait la moyenne des notes reçues. Le score pondéré est la somme de ces moyennes multipliées par la pondération du critère, divisée par 100. Il est affiché sur 5 et figé dans SYNTHESE_CANDIDATURE à la transmission.

---

## 7. Droits d'accès sur les données (F19)

Ces droits sont vérifiés **côté serveur** à chaque lecture et à chaque écriture. Le RAG applique le même filtre aux SEGMENT_DOCUMENT avant d'interroger le modèle.

| Rôle | Périmètre de lecture |
|---|---|
| DRH | Tout. |
| MANAGER | Les DEMANDEs dont il est l'auteur, et leurs OFFREs. Les CANDIDATUREs d'une SYNTHESE transmise, ou visées par une DEMANDE_AVIS qui lui est adressée. |
| RECRUTEUR | Les OFFREs où `offre.recruteur` = lui, et tout ce qui en dépend. |
| EVALUATEUR_INTERNE | Les OFFREs où `offre.evaluateur_interne` = lui, les candidatures `PRESELECTIONNEE` ou ultérieures, toutes les DISPONIBILITEs et toutes les COMPETENCE_EVALUATEURs. |
| EVALUATEUR | Les CANDIDATUREs où il a une AFFECTATION avec `now` entre `debut_acces` et `fin_acces`, la VERSION_FICHE courante, ses critères, ses DISPONIBILITEs et ses EVALUATIONs (en lecture seule après la fin de l'accès). |
| CANDIDAT | Son CANDIDAT, ses CANDIDATUREs (avec le statut visible seulement), ses ENTRETIENs (type, date, lieu, noms des participants) et ses CRENEAU_PROPOSEs. **Jamais** les NOTE_CRITERE, EVALUATION, DECISION, motifs ou scores. |

---

## 8. Conservation et anonymisation *(V2, F19-rét, D13)*

- Le traitement s'applique aux candidats dont toutes les candidatures sont `NON_RETENUE` ou `ECARTEE` depuis plus de `duree_conservation_mois`, ou qui ont demandé la suppression de leurs données.
- **Données effacées :** dans CANDIDAT, `nom`, `prenom`, `telephone` et `email` (remplacé par une valeur unique non nominative) ; DOCUMENT (fichier et `texte_extrait`) ; SEGMENT_DOCUMENT ; les passages cités dans `explication_ia` et `MESSAGE_IA.sources`. Le compte UTILISATEUR passe `ANONYMISE`.
- **Données conservées :** CANDIDATURE (statut, dates), DECISION, EVALUATION et NOTE_CRITERE (les observations sont conservées, il faut donc éviter d'y écrire des données identifiantes), EVENEMENT_AUDIT. La chronologie reste consultable sans données personnelles.
- L'anonymisation elle-même est tracée dans EVENEMENT_AUDIT.

---

## 9. Index utiles

| Entité | Index | Usage |
|---|---|---|
| CANDIDATURE | (offre, statut), (candidat) | listes E4 ④ et E2 du candidat |
| ENTRETIEN | (statut, debut), PARTICIPANT_ENTRETIEN (evaluateur) | agenda E6, détection des conflits |
| DISPONIBILITE | (evaluateur, debut, fin) | recherche de créneaux, orchestration |
| EVENEMENT_AUDIT | (offre, survenu_le), (objet_type, objet_id) | chronologie E4 ⑦ |
| NOTIFICATION | (destinataire, lue_le) | panneau P1 |
| SEGMENT_DOCUMENT | index vectoriel sur `embedding`, et (offre, candidature) | RAG filtré par droits |
| DOCUMENT | plein texte sur `texte_extrait` | recherche E4 ④ |
| DECISION | (objet_type, objet_id, decidee_le) | historique d'un objet |
