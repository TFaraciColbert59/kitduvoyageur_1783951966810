/* Contenu d'exemple de la maquette (personnes, lieux et chiffres fictifs). */
window.D=(function(){
const ME={name:'Tony Faraci',first:'Tony',handle:'tony_frc',bio:'Alpes & Pyrénées · bivouac léger · IT·FR',level:'Explorateur · niv. 14',xp:[6420,8000],
  stats:{sorties:42,km:1318,dplus:48620,especes:63},followers:1080,following:339};
const P=[
  {id:'lea',name:'Léa Martin',handle:'lea.alt',bio:'Guide en herbe · Écrins'},
  {id:'hugo',name:'Hugo Bernard',handle:'hugo.b',bio:'Trail & ultra · Chamonix'},
  {id:'ines',name:'Inès Caron',handle:'ines.c',bio:'Botaniste de poche'},
  {id:'malo',name:'Malo Durand',handle:'malo.dr',bio:'Kayak & vanlife'},
  {id:'cam',name:'Camille Roux',handle:'cam.roux',bio:'Photographe · Vercors'},
  {id:'yanis',name:'Yanis Ferrand',handle:'yanis.f',bio:'Ski de rando'},
  {id:'sarah',name:'Sarah Klein',handle:'sarah.k',bio:'Alpinisme · Valais'}];
const byId=id=>P.find(p=>p.id===id)||{name:ME.name,handle:ME.handle};
const ADV={title:'Néouvielle · 3 jours',region:'Pyrénées',days:3,in:4,date:'12 → 14 déc.',ready:.82,km:38.4,dplus:2480,budget:[214,260],
  stages:[{d:'J1',t:'Lac d’Orédon → Refuge de la Glère',km:13.2,dp:860,h:'5 h 10',night:'Refuge (gardé)'},
          {d:'J2',t:'Glère → Lac d’Aumar par la Hourquette',km:14.1,dp:1020,h:'6 h 05',night:'Bivouac autorisé 19 h–9 h'},
          {d:'J3',t:'Aumar → Orédon par les lacs',km:11.1,dp:600,h:'4 h 20',night:'Retour'}],
  checks:[['Sac',.9,'backpack'],['Météo',.7,'cloud-sun'],['Corps',.85,'heart-pulse'],['Papiers',1,'file-text'],['Cordée',.6,'users']]};
const FAMILIES=[
  {id:'marche',n:'Marche & Trail',i:'footprints',a:['Randonnée','Trek itinérant','Trail court','Ultra-trail','Marche nordique','Backyard ultra','Course d’orientation','Raquettes']},
  {id:'montagne',n:'Montagne & Rocher',i:'mountain',a:['Alpinisme','Via ferrata','Escalade falaise','Grandes voies','Bloc','Canyoning','Spéléologie']},
  {id:'neige',n:'Neige & Glace',i:'snowflake',a:['Ski de randonnée','Splitboard','Ski nordique','Cascade de glace','Ski alpin','Pulka','Biathlon loisir']},
  {id:'velo',n:'Vélo',i:'bike',a:['Gravel','VTT cross-country','Enduro','Bikepacking','Route','Fatbike','Vélo voyage','VAE montagne']},
  {id:'eauvive',n:'Eau vive & Pagaie',i:'waves',a:['Kayak de mer','Kayak eau vive','Canoë itinérant','Packraft','Rafting','Stand-up paddle','Nage en eau libre']},
  {id:'mer',n:'Mer & Glisse',i:'sailboat',a:['Surf','Kitesurf','Wingfoil','Windsurf','Voile légère','Bodyboard','Longe-côte']},
  {id:'sousleau',n:'Sous l’eau',i:'fish',a:['Plongée bouteille','Apnée','Randonnée palmée','Plongée Nitrox','Spéléo-plongée','Photo sous-marine','Plongée sur épave']},
  {id:'air',n:'Air & Vol libre',i:'feather',a:['Parapente','Paramoteur','Deltaplane','Speed-riding','Drone FPV','Saut à l’élastique']},
  {id:'overland',n:'Vanlife & Overland',i:'car-front',a:['Vanlife','Overland 4×4','Moto-trail','Road-trip','Train & randonnée','Itinérance à cheval','Cyclo-camping']},
  {id:'nature',n:'Nature & Observation',i:'binoculars',a:['Ornithologie','Mycologie','Astronomie','Photo nature','Pêche à la mouche','Cueillette sauvage','Bushcraft','Canicross']},
  {id:'indoor',n:'Indoor & Entraînement',i:'activity',a:['Salle d’escalade','Tapis & côtes','Home-trainer','Renforcement','Natation piscine','Yoga montagne','Hypoxie']},
  {id:'reeduc',n:'Rééducation & Bien-être',i:'heart-pulse',a:['Reprise post-blessure','Marche santé','Respiration','Bains froids','Mobilité','Sophrologie nature','Sommeil & récupération','Grossesse active','Senior actif']}];
const AGENTS=[
  ['01','Géographe','route','Routage, étapes, continuité des traces'],['02','Météo & Aléas','cloud-lightning','Micro-climat par altitude, orages, avalanches'],
  ['03','Découverte & Pokédex','bird','Spots, activités, faune & flore'],['04','Budget & Résas','wallet','Économie réelle, nuits, transports'],
  ['05','Réglementation','scroll','Bivouac légal, eau, formalités'],['06','Corps & Capteurs','heart-pulse','Physiologie, allure, fatigue'],
  ['07','Matériel & Kit','backpack','Sac, poids, usure, cycle de vie'],['08','Sécurité & SOS','life-buoy','Waze outdoor, suivi en direct'],
  ['09','Social & Clubs','users','Fil, reels, affinités de cordée'],['10','Récits & Carnets','notebook-pen','Storytelling, médias'],
  ['11','Confiance & Vie privée','shield-check','Modération, anti-triche, RGPD'],['12','Progression & Boutique','trophy','Défis, XP, conseils d’achat'],
  ['13','Tour de contrôle','cpu','Back-office, catalogue, santé système']];
const POSTS=[
  {id:'p1',who:'lea',place:'Lac Blanc · Écrins',img:[14,'alpin'],txt:'Premier bivouac sous la neige de l’hiver. Le réchaud a tenu à −9 °C, pas mes doigts.',likes:842,com:56,act:'Bivouac',km:'9,6 km',dp:'+1 040 m',t:'2 h'},
  {id:'p2',who:'hugo',place:'Aiguilles Rouges',img:[22,'aube'],txt:'4 h 52 pour la boucle des lacs. Les jambes ont dit non au km 31, la tête a dit oui.',likes:1204,com:88,act:'Trail',km:'34,2 km',dp:'+2 310 m',t:'5 h'},
  {id:'p3',who:'ines',place:'Vercors · Hauts-Plateaux',img:[37,'foret'],txt:'Sabot de Vénus repéré au bord du sentier. 3e observation validée dans le Pokédex collectif ce mois-ci.',likes:466,com:21,act:'Nature',species:'Cypripedium calceolus',t:'8 h'},
  {id:'p4',who:'malo',place:'Gorges de l’Ardèche',img:[45,'littoral'],txt:'Descente en canoë sur deux jours. Niveau d’eau parfait, 18 °C.',likes:390,com:17,act:'Canoë',km:'32 km',t:'1 j'},
  {id:'p5',who:'cam',place:'Pré de Saint-Ange',img:[58,'crepuscule'],txt:'Lumière rasante de 17 h 12. Pas de filtre, juste le Vercors.',likes:2210,com:131,act:'Photo',t:'1 j'}];
const STORIES=[['lea',14,'alpin'],['hugo',22,'aube'],['ines',37,'foret'],['malo',45,'littoral'],['cam',58,'crepuscule'],['yanis',63,'alpin'],['sarah',71,'jour']];
const CLUB={name:'Cordée des Écrins',city:'Grenoble',members:248,sorties:12,since:2021,motto:'On part ensemble, on rentre ensemble.'};
const CARNET={title:'Traversée des Pyrénées · GR10',days:48,km:866,dplus:48000,author:'tony_frc',
  days_:[['J1','Hendaye → Olhette','Océan dans le dos, montagne devant.',22],['J2','Olhette → Ainhoa','Brouillard laiteux, pottoks curieux.',27],['J3','Ainhoa → Bidarray','Première vraie montée, première ampoule.',33],['J4','Bidarray → Saint-Étienne-de-Baïgorry','Crête d’Iparla : vertige et vautours.',41],['J5','Baïgorry → Saint-Jean-Pied-de-Port','Jour de repos ?! Non.',47]]};
const THREADS=[
  {id:'t1',who:'lea',last:'Je prends la tente 2 places, tu prends le réchaud ?',time:'09:12',unread:2,pin:1},
  {id:'t2',group:'Cordée Néouvielle',members:['lea','hugo','ines'],last:'Hugo : départ 7 h 30 à Orédon, ça marche',time:'08:40',unread:1},
  {id:'t3',who:'hugo',last:'📍 Trace partagée · Boucle des lacs',time:'Hier'},
  {id:'t4',group:'Cordée des Écrins · #sorties',members:['sarah','yanis','cam'],last:'Sarah : inscriptions ouvertes pour samedi',time:'Hier'},
  {id:'t5',who:'ines',last:'Merci pour l’ID de la gentiane !',time:'Lun.'},
  {id:'t6',who:'malo',last:'On se cale un week-end packraft ?',time:'Dim.'}];
const GEAR=[
  {c:'portage_bagagerie',n:'Portage',i:'backpack',items:[['Sac 38 L ultra-léger',780,.22],['Housse étanche',62,.1]]},
  {c:'abri_bivouac',n:'Abri',i:'tent',items:[['Tente 1 place monoparoi',890,.35],['Sardines titane ×8',64,.05]]},
  {c:'couchage_repos',n:'Couchage',i:'bed-double',items:[['Sac de couchage −5 °C confort',720,.4],['Matelas R 4,5',420,.62]]},
  {c:'vetements',n:'Multicouches',i:'shirt',items:[['Veste hardshell 3 couches',420,.48],['Doudoune synthétique',360,.3],['Sous-couche mérinos 150',180,.55]]},
  {c:'cuisine_feu',n:'Cuisine',i:'cooking-pot',items:[['Réchaud gaz + popote 750 mL',310,.2],['Cartouche 230 g',380,.0]]},
  {c:'hydratation_eau',n:'Eau',i:'droplets',items:[['Filtre à membrane',85,.3],['Gourde souple 1 L ×2',72,.1]]},
  {c:'sante_premiers_secours',n:'Premiers secours',i:'cross',items:[['Trousse de secours montagne',240,.0],['Couverture de survie',55,.0]]},
  {c:'electronique',n:'Électronique',i:'battery-medium',items:[['Batterie 10 000 mAh',180,.15],['Frontale 400 lm',88,.25]]}];
const PRODUCTS=[
  {id:'k1',n:'Kit Bivouac Hiver Pyrénées',p:289,old:342,tag:'Kit LKDV',seed:14,pal:'alpin',w:'3,1 kg',r:4.8},
  {id:'k2',n:'Filtre à eau membrane 0,1 µm',p:39,tag:'Eau',seed:45,pal:'littoral',w:'85 g',r:4.7},
  {id:'k3',n:'Doudoune synthétique 120 g',p:149,tag:'Multicouches',seed:22,pal:'aube',w:'360 g',r:4.6},
  {id:'k4',n:'Frontale rechargeable 400 lm',p:54,tag:'Électronique',seed:63,pal:'nuit',w:'88 g',r:4.9},
  {id:'k5',n:'Trousse secours montagne',p:42,tag:'Sécurité',seed:37,pal:'foret',w:'240 g',r:4.8},
  {id:'k6',n:'Matelas isolant R 4,5',p:119,tag:'Couchage',seed:58,pal:'crepuscule',w:'420 g',r:4.5}];
const SPECIES=[['Gypaète barbu','Gypaetus barbatus','bird','Rare',.04],['Edelweiss','Leontopodium nivale','flower-2','Peu commun',.18],['Isard','Rupicapra pyrenaica','paw-print','Commun',.62],['Desman des Pyrénées','Galemys pyrenaicus','fish','Très rare',.01],['Gentiane de Koch','Gentiana acaulis','flower-2','Commun',.44],['Marmotte des Alpes','Marmota marmota','squirrel','Commun',.71]];
const NOTIFS=[['cortex','sparkles','Cortex','Fenêtre météo idéale samedi 7 h–13 h sur la Hourquette d’Aubert.','2 min'],['like','heart','Léa Martin','a aimé ton carnet « GR10 »','18 min'],['club','users','Cordée des Écrins','Nouvelle sortie : Arête des Cosmiques · sam.','1 h'],['gear','backpack','Kit Studio','Ta veste hardshell atteint 48 % d’usure : réimperméabiliser.','3 h'],['safety','shield-check','Suivi en direct','Inès a bien terminé sa sortie (retour 18 h 04).','Hier'],['order','package','Commande #LK-2318','Expédiée · livraison jeudi','Hier']];
return{ME,P,byId,ADV,FAMILIES,AGENTS,POSTS,STORIES,CLUB,CARNET,THREADS,GEAR,PRODUCTS,SPECIES,NOTIFS};
})();
