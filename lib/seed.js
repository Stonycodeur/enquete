const t=(label,type='long',extra={})=>({label,type,required:false,...extra});
const c=(label,type,options,extra={})=>t(label,type,{options:options.split('|'),...extra});
const si=(precision,when='Oui')=>({precision,when});
const ON='Oui|Non',ONP='Oui|Non|Partiellement',autre=si('Précisez','Autres');
const build=(role,entite,criteres)=>[
 t('Fonction','text',{section:'Identité du répondant'}),t('Grade','text'),t('Service / Chambre','text'),t('Ancienneté dans la fonction','text'),
 c('Qualité du répondant','single','Évaluateur|Évalué'),t('Date de réponse au questionnaire','date'),
 t('Comment les services et les Chambres de la Cour des comptes sont-ils organisés ?','long',{section:'I. Organisation et fonctionnement de la Cour des comptes'}),
 t('Comment les agents publics qui exercent au sein de la Cour des comptes sont-ils affectés dans les services ?'),
 t('Dans le cadre des missions qui lui sont dévolues, comment le travail est-il organisé au sein de la Cour des comptes ?'),
 c('Les effectifs disponibles à la Cour sont-ils suffisants et compétents au regard du volume de travail à accomplir ?','single',ONP,{section:'II. Disponibilité et adéquation des moyens de travail',...si('Veuillez préciser','')}),
 c('Les moyens matériels mis à la disposition des agents sont-ils en nombre suffisant ?','single',ON,si('Si non, quels sont les manquements ?','Non')),
 t('Comment ces manquements sont-ils comblés pour pouvoir atteindre les objectifs ?'),
 c('L’ordre de mission est-il généralement délivré avant le démarrage des travaux de contrôle ?','single',ON,{section:'III. Organisation du travail et définition des objectifs'}),
 c(`Existe-t-il, au sein de votre Chambre ou de votre section, des objectifs annuels de production assignés aux ${role} ?`,'single',ON,si('Si oui, lesquels ?')),
 c('Existe-t-il un tableau de suivi permettant de mesurer périodiquement le niveau de réalisation des objectifs assignés aux agents ?','single',ON,si('Si oui, à quelle fréquence est-il actualisé ?')),
 c('Existe-t-il un dispositif d’évaluation de la performance des agents à la Cour des comptes ?','single',ON,{section:'IV. Évaluation de la performance des agents',...si('Si oui, quel en est le mécanisme ? Si non, comment les agents sont-ils évalués ?','')}),
 c('Existe-t-il des outils de gestion de l’évaluation ?','single',ON,si('Si oui, quels sont ces outils de gestion ?')),
 c('Quels sont les principaux indicateurs utilisés pour apprécier le rendement des agents ?','multi','Nombre de rapports produits|Nombre de dossiers instruits|Respect des délais d’instruction|Respect des délais de production|Qualité des actes produits|Autres',autre),
 c(`Quel est le niveau de réalisation des objectifs de production de votre ${entite} de 2023 à 2026 ?`,'single','Objectifs atteints|Objectifs non atteints|Objectifs partiellement atteints',si('Commentaire','')),
 t(criteres),
 c('Dans le cadre de la production des actes juridictionnels, quels éléments permettent d’apprécier la performance d’un agent ?','multi','Respect des délais d’instruction|Respect des délais de production|Nombre de rapports produits|Qualité juridique des rapports|Respect de la procédure contradictoire|Pertinence de la qualification juridique des faits|Autres',autre),
 c('Bénéficiez-vous régulièrement de formations professionnelles ?','single','Oui|Non|Occasionnellement',{section:'V. Formation, motivation et amélioration des performances'}),
 c('Selon vous, quelles mesures pourraient contribuer à améliorer durablement la performance des agents ?','multi','Renforcement des capacités|Amélioration des équipements|Réorganisation du travail|Renforcement de l’encadrement|Révision des objectifs de production|Autres',autre),
 c(`Selon vous, les résultats de l’évaluation de la performance sont-ils pris en compte dans les décisions relatives à la carrière des ${role} ?`,'single',ONP,{section:'VI. Récompenses, sanctions et motivation des agents'}),
 c('Existe-t-il des mécanismes de récompense des agents après des résultats positifs à l’évaluation ?','single',ON),
 c('Si oui, lesquelles ?','multi','Promotion|Avancement|Prime|Récompense financière|Distinction honorifique|Autres',autre),
 c('Existe-t-il des mécanismes d’accompagnement ou de sanction des agents après des résultats négatifs à l’évaluation ?','single',ON),
 c('Si oui, lesquels ?','multi','Entretien de recadrage|Formation de mise à niveau|Réaffectation|Suspension des primes|Accompagnement professionnel|Mesures disciplinaires|Autres',autre),
 c('Pensez-vous que le système actuel d’évaluation de la performance constitue un véritable levier d’amélioration de la performance administrative ?','single',ONP,{section:'VII. Synthèse et recommandations',...si('Pourquoi ?','')}),
 t('Quelles réformes du système actuel d’évaluation de la performance proposeriez-vous ?')
].map((q,i)=>({id:'q'+(i+1),...(i<6?{ident:true}:{}),...(i===5?{today:true}:{}),...q}));
const crit='Quels sont les principaux critères que vous utilisez pour apprécier le rendement professionnel des agents ?';
export default {
 settings:{title:'Enquête sur l’évaluation de la performance des agents publics',
  intro:'Cas de la Cour des comptes du Gabon. Étude menée par Mme MAMBISSA OLIKAKARI Spencia Arsella, Élève-Administrateur à l’ENA, au sein du CSERGEPA.\n\nVos réponses restent confidentielles et servent à des fins exclusivement académiques.',
  emailRequired:false,mode:'choix',proposeNext:true,deadline:''},
 questionnaires:[
  {id:'magistrats',name:'Magistrat',open:true,questions:build('magistrats','Chambre',crit)},
  {id:'greffiers',name:'Greffier',open:true,questions:build('greffiers','Greffe','Quels sont les principaux critères qui sont utilisés pour apprécier le rendement professionnel des agents ?')},
  {id:'assistants',name:'Assistant de vérification',open:true,questions:build('Assistants de Vérification','Chambre',crit)}
 ]};
