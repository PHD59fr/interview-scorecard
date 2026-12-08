/* Lightweight UI translation layer.

   English source strings are the keys: t('Settings') returns the French
   translation when the UI language is French, and the English text itself
   otherwise. A missing translation therefore always falls back to readable
   English instead of an internal key. Questionnaire content is never
   translated: only the application chrome goes through t(). */

const I18N_TRANSLATIONS = {
  fr: {
    /* Header and preferences */
    'Skip to content': 'Aller au contenu',
    'Open questionnaire editor': 'Ouvrir l’éditeur de questionnaire',
    'Back to questionnaire': 'Retour au questionnaire',
    'Saved interviews': 'Entretiens enregistrés',
    'Settings': 'Paramètres',
    'Examples': 'Exemples',
    'Accountant': 'Comptable',
    'Customer service': 'Service client',
    'Data analyst': 'Analyste de données',
    'DevOps / SRE': 'DevOps / SRE',
    'Project manager': 'Chef de projet',
    'Software QA': 'Test logiciel',
    'Theme': 'Thème',
    'Dark': 'Sombre',
    'Light': 'Clair',
    'Language': 'Langue',
    'Date format in exports': 'Format de date dans les exports',
    'CSV separator': 'Séparateur CSV',
    'Ask each time': 'Demander à chaque fois',
    'Semicolon (;)': 'Point-virgule (;)',
    'Comma (,)': 'Virgule (,)',
    'Clear local data': 'Effacer les données locales',
    'Remove the questionnaire, answers and preferences stored in this browser. Saved interviews and downloaded files are kept.':
      'Supprime le questionnaire, les réponses et les préférences stockés dans ce navigateur. Les entretiens enregistrés et les fichiers téléchargés sont conservés.',
    'Done': 'Terminé',
    'Dismiss': 'Fermer',
    'Interview': 'Entretien',
    'Data exported.': 'Données exportées.',
    'Drag section': 'Déplacer la section',
    'Drag question': 'Déplacer la question',
    'Questions rated': 'Questions notées',
    'Score percentage by domain': 'Pourcentage par domaine',
    'Radar axis labels': 'Libellés des axes du radar',
    'Answer breakdown by grade': 'Répartition des notes',
    'The 0% level is required': 'Le niveau à 0 % est obligatoire',
    'No label': 'Sans libellé',
    'Browser storage is unavailable. These settings apply until you leave the page.':
      'Le stockage du navigateur est indisponible. Ces réglages s’appliquent jusqu’à la fermeture de la page.',
    'Browser storage is unavailable. Changes will not be saved after you leave this page. Export your questionnaire and results before closing.':
      'Le stockage du navigateur est indisponible. Les modifications ne seront pas conservées après avoir quitté la page. Exportez votre questionnaire et vos résultats avant de fermer.',

    /* Saved interviews */
    'Interviews are saved in this browser.': 'Les entretiens sont enregistrés dans ce navigateur.',
    'Current interview': 'Entretien en cours',
    'Archive name': 'Nom dans les archives',
    'Save interview': 'Enregistrer l’entretien',
    'Archive': 'Archives',
    'Loading saved interviews…': 'Chargement des entretiens…',
    'JSON backup': 'Sauvegarde JSON',
    'Import': 'Importer',
    'Export current interview': 'Exporter l’entretien en cours',
    'Save and restore interviews in this browser.': 'Enregistrez et restaurez des entretiens dans ce navigateur.',
    'Name': 'Nom',
    'Save current interview': 'Enregistrer l’entretien actuel',
    'Export current data (JSON)': 'Exporter les données actuelles (JSON)',
    'Import data (JSON)': 'Importer des données (JSON)',
    'No saved interviews yet.': 'Aucun entretien enregistré pour le moment.',
    'Load': 'Charger',
    'Export': 'Exporter',
    'Delete': 'Supprimer',
    'Saved {date}': 'Enregistré le {date}',
    'Interview saved.': 'Entretien enregistré.',
    'Interview loaded.': 'Entretien chargé.',
    'Interview deleted.': 'Entretien supprimé.',
    'Saved interviews are unavailable in this browser.': 'Les entretiens enregistrés sont indisponibles dans ce navigateur.',
    'Unable to save the interview: {error}': 'Impossible d’enregistrer l’entretien : {error}',
    'Import at least one section in the questionnaire.': 'Importez au moins une section dans le questionnaire.',
    'The file is not a valid interview export.': 'Le fichier n’est pas un export d’entretien valide.',
    'Data imported.': 'Données importées.',
    'Load “{name}”? Recorded answers in the current interview will be replaced.':
      'Charger « {name} » ? Les réponses enregistrées dans l’entretien actuel seront remplacées.',
    'Delete “{name}” from saved interviews?': 'Supprimer « {name} » des entretiens enregistrés ?',

    /* Interview view */
    'Questionnaire JSON file': 'Fichier questionnaire JSON',
    'Rebuild scorecard': 'Reconstruire la grille',
    'Start an interview': 'Démarrer un entretien',
    'Choose a questionnaire file above or create one in the editor.': 'Choisissez un questionnaire ci-dessus ou créez-en un dans l’éditeur.',
    'Select a questionnaire file.': 'Sélectionnez un fichier questionnaire.',
    'Select a questionnaire file first.': 'Sélectionnez d’abord un fichier questionnaire.',
    'Questionnaire ready': 'Questionnaire prêt',
    'Questionnaire loaded': 'Questionnaire chargé',
    'Scorecard rebuilt': 'Grille reconstruite',
    'New questionnaire': 'Nouveau questionnaire',
    'Waiting for a questionnaire.': 'En attente d’un questionnaire.',
    'Interview progress': 'Progression de l’entretien',
    'Score': 'Score',
    'Completed': 'Complété',
    'Levels by domain': 'Niveaux par domaine',
    'Weak points': 'Points faibles',
    'No weak points identified.': 'Aucun point faible identifié.',
    'Score overview': 'Vue d’ensemble',
    'Overall level': 'Niveau global',
    'Pending': 'En attente',
    'HR summary': 'Récapitulatif',
    'Print / PDF': 'Imprimer / PDF',
    'Export CSV summary': 'Exporter le résumé CSV',
    'Export JSON summary': 'Exporter le résumé JSON',
    'Choose CSV separator': 'Choisir le séparateur CSV',
    'Which separator should this export use?': 'Quel séparateur utiliser pour cet export ?',
    'Remember this choice': 'Mémoriser ce choix',
    'Cancel': 'Annuler',
    'Question': 'Question',
    'Domain': 'Domaine',
    'Status': 'Statut',
    'Points': 'Points',
    'Answer / notes': 'Réponse / notes',
    'Not rated': 'Non noté',
    'N/A': 'N/A',
    'Not applicable': 'Non applicable',
    'No notes': 'Aucune note',
    'Expected answer': 'Réponse attendue',
    'Rating': 'Notation',
    'Interview notes': 'Notes d’entretien',
    'Candidate': 'Candidat',
    'Interviewer': 'Recruteur',
    'Interview date': 'Date de l’entretien',
    'Candidate name': 'Nom du candidat',
    'Interviewer name': 'Nom du recruteur',
    'Choose interview date from calendar': 'Choisir la date de l’entretien dans le calendrier',
    'Enter a valid date in {format} format.': 'Saisissez une date valide au format {format}.',
    'Record the candidate’s answer or your observations': 'Notez la réponse du candidat ou vos observations',
    'Score for {question}': 'Note pour {question}',
    'Observed answer / recruiter notes for {question}': 'Réponse observée / notes du recruteur pour {question}',
    'this question': 'cette question',
    'Show:': 'Afficher :',
    'All questions': 'Toutes les questions',
    'Only unrated': 'Seulement non notées',
    'Only weak points': 'Seulement les points faibles',
    'Only N/A': 'Seulement N/A',
    'No unrated questions.': 'Aucune question non notée.',
    'No weak points.': 'Aucun point faible.',
    'No N/A questions.': 'Aucune question N/A.',
    'Saved': 'Enregistré',
    'Saving…': 'Enregistrement…',
    'Not saved': 'Non enregistré',
    'Press 0–{max} to rate the focused question.': 'Appuyez sur 0–{max} pour noter la question sélectionnée.',
    'Score {score} of {max}, {percent}%, {answered} of {total} questions answered.':
      'Score {score} sur {max}, {percent} %, {answered} questions sur {total} répondues.',

    /* Editor */
    'Questionnaire editor': 'Éditeur de questionnaire',
    'New questionnaire': 'Nouveau questionnaire',
    'Import JSON': 'Importer JSON',
    'Export JSON': 'Exporter JSON',
    'Undo': 'Annuler',
    'Redo': 'Rétablir',
    'Search sections and questions': 'Rechercher dans les sections et questions',
    'Questionnaire details': 'Détails du questionnaire',
    'Title': 'Titre',
    'Subtitle': 'Sous-titre',
    'Scoring settings': 'Paramètres de notation',
    'Max score per question': 'Score maximal par question',
    'Between 1 and 10. Rating buttons and score totals are derived from this value.':
      'Entre 1 et 10. Les boutons de notation et les totaux sont calculés à partir de cette valeur.',
    'Scoring labels': 'Libellés de notation',
    'Choose the label shown for each score.': 'Choisissez le libellé affiché pour chaque score.',
    'Overall levels': 'Niveaux globaux',
    'Add level': 'Ajouter un niveau',
    'Set the minimum percentage and label for each overall level. The 0% level is always kept.':
      'Définissez le pourcentage minimal et le libellé de chaque niveau global. Le niveau à 0 % est toujours conservé.',
    'Sections': 'Sections',
    'Add section': 'Ajouter une section',
    'Ready.': 'Prêt.',
    'Preview': 'Aperçu',
    'No sections yet.': 'Aucune section pour le moment.',
    'No questions in this section.': 'Aucune question dans cette section.',
    'No questions.': 'Aucune question.',
    'No sections match your search.': 'Aucune section ne correspond à votre recherche.',
    'Section {n}': 'Section {n}',
    'Question {n}': 'Question {n}',
    'Untitled section': 'Section sans titre',
    'Untitled question': 'Question sans titre',
    'Untitled': 'Sans titre',
    'Edit': 'Modifier',
    'Edit section': 'Modifier la section',
    'Edit question': 'Modifier la question',
    'Section title': 'Titre de la section',
    'Identifier': 'Identifiant',
    'Description': 'Description',
    'Label': 'Libellé',
    'Questions': 'Questions',
    'Add question': 'Ajouter une question',
    'Expected answers (one line = one expected point)': 'Réponses attendues (une ligne = un point attendu)',
    'Move to section': 'Déplacer vers la section',
    'Move section up': 'Déplacer la section vers le haut',
    'Move section down': 'Déplacer la section vers le bas',
    'Move question up': 'Déplacer la question vers le haut',
    'Move question down': 'Déplacer la question vers le bas',
    'Duplicate section': 'Dupliquer la section',
    'Duplicate question': 'Dupliquer la question',
    'New section': 'Nouvelle section',
    'New question': 'Nouvelle question',
    'New level': 'Nouveau niveau',
    'Minimum (%)': 'Minimum (%)',
    'Changes saved.': 'Modifications enregistrées.',
    'Changes not saved: browser storage is unavailable.': 'Modifications non enregistrées : le stockage du navigateur est indisponible.',
    'Section added.': 'Section ajoutée.',
    'Section duplicated.': 'Section dupliquée.',
    'Section moved.': 'Section déplacée.',
    'Section removed.': 'Section supprimée.',
    'Question added.': 'Question ajoutée.',
    'Question duplicated.': 'Question dupliquée.',
    'Question moved.': 'Question déplacée.',
    'Question removed.': 'Question supprimée.',
    'Level added.': 'Niveau ajouté.',
    'Level removed.': 'Niveau supprimé.',
    'Structure updated.': 'Structure mise à jour.',
    'Undone.': 'Annulé.',
    'Redone.': 'Rétabli.',
    'Nothing to undo.': 'Rien à annuler.',
    'Nothing to redo.': 'Rien à rétablir.',
    'Questionnaire exported.': 'Questionnaire exporté.',
    'Unable to export: {error}': 'Impossible d’exporter : {error}',
    'Questionnaire loaded.': 'Questionnaire chargé.',
    'New questionnaire created.': 'Nouveau questionnaire créé.',
    'Select a file before loading.': 'Sélectionnez un fichier avant de charger.',
    'Unable to load: {error}': 'Impossible de charger : {error}',
    'Delete "{name}" and its {count} question(s)?': 'Supprimer « {name} » et ses {count} question(s) ?',
    'Delete "{name}"?': 'Supprimer « {name} » ?',
    'Identifier updated. The recorded answer moved with it.': 'Identifiant mis à jour. La réponse enregistrée a suivi.',
    'Identifiers normalized: they must be unique and use letters, digits, "-" or "_".':
      'Identifiants normalisés : ils doivent être uniques et utiliser des lettres, des chiffres, « - » ou « _ ».',
    'Questionnaire preview': 'Aperçu du questionnaire',
    'Max points': 'Points max',
    'Levels: {levels}': 'Niveaux : {levels}',
    'Validation': 'Validation',
    'No issues found.': 'Aucun problème détecté.',
    'This section has no questions.': 'Cette section ne contient aucune question.',
    'Question {n} has no label.': 'La question {n} n’a pas de libellé.',
    'Question {n} has no question text.': 'La question {n} n’a pas d’énoncé.',
    'The questionnaire has no sections.': 'Le questionnaire n’a aucune section.',
    'Two sections share the same title.': 'Deux sections ont le même titre.',
    'Two questions share the same label.': 'Deux questions ont le même libellé.',

    /* Confirmations */
    '{count} answered question(s) are recorded.': '{count} question(s) répondue(s) sont enregistrée(s).',
    'Loading a different questionnaire.': 'Chargement d’un autre questionnaire.',
    'Starting a new questionnaire.': 'Création d’un nouveau questionnaire.',
    'Rebuilding the scorecard.': 'Reconstruction de la grille.',
    'Recorded answers will be cleared. Continue?': 'Les réponses enregistrées seront effacées. Continuer ?',
    'Delete this section and its questions?': 'Supprimer cette section et ses questions ?',
    'Clear the locally stored questionnaire, answers and preferences?': 'Effacer le questionnaire, les réponses et les préférences stockés localement ?',
    'Local data cleared.': 'Données locales effacées.',
    'The candidate and interviewer names will be cleared. Continue?': 'Les noms du candidat et du recruteur seront effacés. Continuer ?',
    '“{name}” is already saved.': '« {name} » est déjà enregistré.',
    'Replace': 'Remplacer',
    'Keep both': 'Garder les deux',
    'For Excel: usually the semicolon with French regional settings, the comma with English ones.': 'Pour Excel : en général le point-virgule avec des paramètres régionaux français, la virgule avec des paramètres anglais.',
    '{count} recorded answer(s) will be lost.': '{count} réponse(s) enregistrée(s) seront perdues.',
    'E.g. Linux Systems & DevOps Engineer Interview': 'Ex. : entretien ingénieur systèmes Linux et DevOps',
    'E.g. Evaluation questionnaire for recruiter or tech lead': 'Ex. : grille d’évaluation pour recruteur ou responsable technique',
    'Questionnaire settings and sections': 'Paramètres et sections du questionnaire',
    'The file is not a questionnaire.': 'Ce fichier n’est pas un questionnaire.',
    'The current questionnaire has changes that were not exported. They will be lost. Continue?': 'Le questionnaire actuel contient des modifications non exportées. Elles seront perdues. Continuer ?',
    'Changing the scale clears {count} recorded rating(s). Notes are kept. Continue?': 'Changer le barème efface {count} note(s) attribuée(s). Les commentaires sont conservés. Continuer ?',
    'Each level needs its own minimum percentage.': 'Chaque niveau doit avoir son propre pourcentage minimum.',

    /* PDF report */
    '{section} (continued)': '{section} (suite)',
    'Interview report': 'Compte rendu d’entretien',
    'Generated': 'Généré',
    'Overall result': 'Résultat global',
    'Level': 'Niveau',
    'Rate': 'Taux',
    'Rated': 'Notées',
    'Results by domain': 'Résultats par domaine',
    'Domain radar': 'Radar par domaine',
    'Ratings breakdown': 'Répartition des notes',
    'Question-by-question recap': 'Récapitulatif question par question',
    'Recruiter notes': 'Notes du recruteur',
    'No questions in this interview.': 'Aucune question dans cet entretien.',
    'Not specified': 'Non renseigné',
    'Question': 'Question',
    'Questions': 'Questions',
    'A4 print preview': 'Aperçu impression A4',
    'Print / Save as PDF': 'Imprimer / Enregistrer en PDF',
    'The print window was blocked. Allow pop-ups for this page and try again.':
      'La fenêtre d’impression a été bloquée. Autorisez les fenêtres surgissantes pour cette page et réessayez.'
  }
};

let currentLanguage = 'en';

function normalizeLanguage(value) {
  return value === 'fr' ? 'fr' : 'en';
}

function setLanguage(value) {
  currentLanguage = normalizeLanguage(value);
}

function getLanguage() {
  return currentLanguage;
}

/* English source text is the key; {name} placeholders are interpolated. */
function t(text, params) {
  const table = I18N_TRANSLATIONS[currentLanguage];
  const translated = table && table[text] !== undefined ? table[text] : text;
  if (!params) return translated;

  return translated.replace(/\{(\w+)\}/g, (match, name) =>
    params[name] === undefined ? match : String(params[name])
  );
}

function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((element) => {
    element.placeholder = t(element.dataset.i18nPlaceholder);
  });
  root.querySelectorAll('[data-i18n-aria-label]').forEach((element) => {
    element.setAttribute('aria-label', t(element.dataset.i18nAriaLabel));
  });
  root.querySelectorAll('[data-i18n-title]').forEach((element) => {
    element.title = t(element.dataset.i18nTitle);
  });
}

if (typeof module === 'object' && module.exports) {
  module.exports = {
    I18N_TRANSLATIONS,
    normalizeLanguage,
    setLanguage,
    getLanguage,
    t,
    applyI18n
  };
}
