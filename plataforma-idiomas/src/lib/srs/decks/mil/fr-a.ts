/**
 * Francés · ampliación A1–A2. Una palabra por línea:
 * lema | categoría | AFI | traducciones al español (;) | al inglés (;) | símbolo opcional
 * Categorías: m/f (nombre masculino/femenino), n, v, adj, adv, prep, conj, pron, int, num, expr.
 * «# NIVEL» abre un bloque. Solo se AÑADEN líneas al final: el id de cada palabra es su posición.
 */
export default String.raw`
# A1
salut|int|sa.ly|hola;chao|hi;bye|👋
au revoir|int|o ʁə.vwaʁ|adiós|goodbye|👋
oui|adv|wi|sí|yes|✅
non|adv|nɔ̃|no|no|❌
s'il vous plaît|expr|sil vu plɛ|por favor|please|🙏
pardon|int|paʁ.dɔ̃|perdón;disculpe|sorry;excuse me|🙇
homme|m|ɔm|hombre|man|👨
femme|f|fam|mujer;esposa|woman;wife|👩
garçon|m|ɡaʁ.sɔ̃|chico;niño|boy|👦
fille|f|fij|chica;hija|girl;daughter|👧
bébé|m|be.be|bebé|baby|👶
famille|f|fa.mij|familia|family|👪
mari|m|ma.ʁi|marido|husband|🤵
fils|m|fis|hijo|son|👦
grand-mère|f|ɡʁɑ̃.mɛʁ|abuela|grandmother|👵
grand-père|m|ɡʁɑ̃.pɛʁ|abuelo|grandfather|👴
nom|m|nɔ̃|nombre;apellido|name;surname|🏷️
âge|m|ɑʒ|edad|age|🎂
an|m|ɑ̃|año|year|📅
jour|m|ʒuʁ|día|day|📅
mois|m|mwa|mes|month|🗓️
lundi|m|lœ̃.di|lunes|Monday|📅
mardi|m|maʁ.di|martes|Tuesday|📅
mercredi|m|mɛʁ.kʁə.di|miércoles|Wednesday|📅
jeudi|m|ʒø.di|jueves|Thursday|📅
vendredi|m|vɑ̃.dʁə.di|viernes|Friday|📅
samedi|m|sam.di|sábado|Saturday|📅
dimanche|m|di.mɑ̃ʃ|domingo|Sunday|📅
demain|adv|də.mɛ̃|mañana|tomorrow|➡️
hier|adv|jɛʁ|ayer|yesterday|⬅️
maintenant|adv|mɛ̃t.nɑ̃|ahora|now|⏱️
midi|m|mi.di|mediodía|noon|🕛
nuit|f|nɥi|noche|night|🌙
un|num|œ̃|uno|one|1️⃣
deux|num|dø|dos|two|2️⃣
trois|num|tʁwa|tres|three|3️⃣
quatre|num|katʁ|cuatro|four|4️⃣
cinq|num|sɛ̃k|cinco|five|5️⃣
six|num|sis|seis|six|6️⃣
sept|num|sɛt|siete|seven|7️⃣
huit|num|ɥit|ocho|eight|8️⃣
neuf|num|nœf|nueve|nine|9️⃣
dix|num|dis|diez|ten|🔟
vingt|num|vɛ̃|veinte|twenty|
cent|num|sɑ̃|cien|hundred|💯
rouge|adj|ʁuʒ|rojo|red|🟥
bleu|adj|blø|azul|blue|🟦
vert|adj|vɛʁ|verde|green|🟩
jaune|adj|ʒon|amarillo|yellow|🟨
noir|adj|nwaʁ|negro|black|⬛
blanc|adj|blɑ̃|blanco|white|⬜
tête|f|tɛt|cabeza|head|🙂
main|f|mɛ̃|mano|hand|✋
pied|m|pje|pie|foot|🦶
œil|m|œj|ojo|eye|👁️
bouche|f|buʃ|boca|mouth|👄
bras|m|bʁa|brazo|arm|💪
jambe|f|ʒɑ̃b|pierna|leg|🦵
chien|m|ʃjɛ̃|perro|dog|🐕
oiseau|m|wa.zo|pájaro|bird|🐦
poisson|m|pwa.sɔ̃|pez;pescado|fish|🐟
cheval|m|ʃə.val|caballo|horse|🐴
vache|f|vaʃ|vaca|cow|🐄
fleur|f|flœʁ|flor|flower|🌸
arbre|m|aʁbʁ|árbol|tree|🌳
soleil|m|sɔ.lɛj|sol|sun|☀️
mer|f|mɛʁ|mar|sea|🌊
ville|f|vil|ciudad|city;town|🏙️
pays|m|pe.i|país|country|🗺️
magasin|m|ma.ɡa.zɛ̃|tienda|shop;store|🏪
marché|m|maʁ.ʃe|mercado|market|🛒
gare|f|ɡaʁ|estación de tren|train station|🚉
bus|m|bys|autobús|bus|🚌
avion|m|a.vjɔ̃|avión|plane|✈️
hôtel|m|o.tɛl|hotel|hotel|🏨
restaurant|m|ʁɛs.to.ʁɑ̃|restaurante|restaurant|🍽️
banque|f|bɑ̃k|banco|bank|🏦
parc|m|paʁk|parque|park|🌳
église|f|e.ɡliz|iglesia|church|⛪
musée|m|my.ze|museo|museum|🏛️
plage|f|plaʒ|playa|beach|🏖️
table|f|tabl|mesa|table|🪑
chaise|f|ʃɛz|silla|chair|🪑
lit|m|li|cama|bed|🛏️
fenêtre|f|fə.nɛtʁ|ventana|window|🪟
salle de bains|f|sal də bɛ̃|cuarto de baño|bathroom|🛁
téléphone|m|te.le.fɔn|teléfono|phone|📱
ordinateur|m|ɔʁ.di.na.tœʁ|ordenador;computadora|computer|💻
clé|f|kle|llave|key|🔑
sac|m|sak|bolso;bolsa|bag|👜
stylo|m|sti.lo|bolígrafo|pen|🖊️
cahier|m|ka.je|cuaderno|notebook|📓
thé|m|te|té|tea|🍵
jus|m|ʒy|zumo;jugo|juice|🧃
vin|m|vɛ̃|vino|wine|🍷
bière|f|bjɛʁ|cerveza|beer|🍺
œuf|m|œf|huevo|egg|🥚
riz|m|ʁi|arroz|rice|🍚
poulet|m|pu.lɛ|pollo|chicken|🍗
légume|m|le.ɡym|verdura|vegetable|🥦
fruit|m|fʁɥi|fruta|fruit|🍓
banane|f|ba.nan|plátano;banana|banana|🍌
orange|f|ɔ.ʁɑ̃ʒ|naranja|orange|🍊
tomate|f|tɔ.mat|tomate|tomato|🍅
sucre|m|sykʁ|azúcar|sugar|🍬
sel|m|sɛl|sal|salt|🧂
gâteau|m|ɡɑ.to|pastel;tarta|cake|🍰
petit-déjeuner|m|pə.ti.de.ʒœ.ne|desayuno|breakfast|🥐
déjeuner|m|de.ʒœ.ne|almuerzo;comida|lunch|🍽️
dîner|m|di.ne|cena|dinner|🍲
être|v|ɛtʁ|ser;estar|to be|
avoir|v|a.vwaʁ|tener;haber|to have|
dire|v|diʁ|decir|to say|💬
savoir|v|sa.vwaʁ|saber|to know|🧠
lire|v|liʁ|leer|to read|📖
écrire|v|e.kʁiʁ|escribir|to write|✍️
écouter|v|e.ku.te|escuchar|to listen|👂
regarder|v|ʁə.ɡaʁ.de|mirar;ver|to watch;to look at|👀
jouer|v|ʒwe|jugar;tocar|to play|⚽
travailler|v|tʁa.va.je|trabajar|to work|💼
étudier|v|e.ty.dje|estudiar|to study|📚
apprendre|v|a.pʁɑ̃dʁ|aprender|to learn|🎓
donner|v|dɔ.ne|dar|to give|🎁
ouvrir|v|u.vʁiʁ|abrir|to open|🔓
fermer|v|fɛʁ.me|cerrar|to close|🔒
marcher|v|maʁ.ʃe|caminar;funcionar|to walk;to work|🚶
courir|v|ku.ʁiʁ|correr|to run|🏃
chanter|v|ʃɑ̃.te|cantar|to sing|🎤
danser|v|dɑ̃.se|bailar|to dance|💃
cuisiner|v|kɥi.zi.ne|cocinar|to cook|🍳
appeler|v|a.ple|llamar|to call|📞
s'appeler|v|sa.ple|llamarse|to be called|🏷️
bon|adj|bɔ̃|bueno|good|👍
mauvais|adj|mo.vɛ|malo|bad|👎
joli|adj|ʒɔ.li|bonito|pretty|✨
vieux|adj|vjø|viejo|old|🧓
jeune|adj|ʒœn|joven|young|🧒
long|adj|lɔ̃|largo|long|📏
court|adj|kuʁ|corto|short|
heureux|adj|œ.ʁø|feliz|happy|😊
triste|adj|tʁist|triste|sad|😢
malade|adj|ma.lad|enfermo|ill;sick|🤒
très|adv|tʁɛ|muy|very|
beaucoup|adv|bo.ku|mucho|a lot;much|
un peu|expr|œ̃ pø|un poco|a little|🤏
ici|adv|i.si|aquí|here|📍
là|adv|la|ahí;allí|there|👉
et|conj|e|y|and|➕
mais|conj|mɛ|pero|but|
ou|conj|u|o|or|
avec|prep|a.vɛk|con|with|🤝
sans|prep|sɑ̃|sin|without|
dans|prep|dɑ̃|en;dentro de|in|📥
sur|prep|syʁ|sobre;encima de|on|⬆️
sous|prep|su|debajo de|under|⬇️
# A2
hiver|m|i.vɛʁ|invierno|winter|❄️
printemps|m|pʁɛ̃.tɑ̃|primavera|spring|🌷
été|m|e.te|verano|summer|🌞
automne|m|o.tɔn|otoño|autumn;fall|🍂
neige|f|nɛʒ|nieve|snow|❄️
vent|m|vɑ̃|viento|wind|💨
nuage|m|nɥaʒ|nube|cloud|☁️
ciel|m|sjɛl|cielo|sky|🌤️
montagne|f|mɔ̃.taɲ|montaña|mountain|⛰️
rivière|f|ʁi.vjɛʁ|río|river|🏞️
lac|m|lak|lago|lake|🏞️
forêt|f|fɔ.ʁɛ|bosque|forest|🌲
campagne|f|kɑ̃.paɲ|campo|countryside|🌾
île|f|il|isla|island|🏝️
village|m|vi.laʒ|pueblo|village|🏘️
pont|m|pɔ̃|puente|bridge|🌉
place|f|plas|plaza;sitio|square;seat|📍
centre-ville|m|sɑ̃.tʁə.vil|centro de la ciudad|town centre;downtown|🏙️
pharmacie|f|faʁ.ma.si|farmacia|pharmacy|💊
hôpital|m|o.pi.tal|hospital|hospital|🏥
bureau de poste|m|by.ʁo də pɔst|oficina de correos|post office|📮
boulangerie|f|bu.lɑ̃ʒ.ʁi|panadería|bakery|🥖
supermarché|m|sy.pɛʁ.maʁ.ʃe|supermercado|supermarket|🛒
bureau|m|by.ʁo|oficina;escritorio|office;desk|🏢
usine|f|y.zin|fábrica|factory|🏭
aéroport|m|a.e.ʁɔ.pɔʁ|aeropuerto|airport|🛫
métro|m|me.tʁo|metro|underground;subway|🚇
taxi|m|tak.si|taxi|taxi|🚕
bateau|m|ba.to|barco|boat|⛵
moto|f|mɔ.to|moto|motorbike|🏍️
valise|f|va.liz|maleta|suitcase|🧳
passeport|m|pas.pɔʁ|pasaporte|passport|🛂
carte|f|kaʁt|mapa;tarjeta;carta|map;card;menu|🗺️
plan|m|plɑ̃|plano;plan|map;plan|🗺️
chemin|m|ʃə.mɛ̃|camino|path;way|🛤️
gauche|f|ɡoʃ|izquierda|left|⬅️
droite|f|dʁwat|derecha|right|➡️
tout droit|expr|tu dʁwa|todo recto|straight ahead|⬆️
près|adv|pʁɛ|cerca|near|📍
loin|adv|lwɛ̃|lejos|far|🔭
devant|prep|də.vɑ̃|delante de|in front of|
derrière|prep|dɛ.ʁjɛʁ|detrás de|behind|
entre|prep|ɑ̃tʁ|entre|between|
à côté de|prep|a ko.te də|al lado de|next to|
chemise|f|ʃə.miz|camisa|shirt|👔
pantalon|m|pɑ̃.ta.lɔ̃|pantalón|trousers;pants|👖
robe|f|ʁɔb|vestido|dress|👗
jupe|f|ʒyp|falda|skirt|👗
chaussure|f|ʃo.syʁ|zapato|shoe|👞
manteau|m|mɑ̃.to|abrigo|coat|🧥
chapeau|m|ʃa.po|sombrero|hat|👒
lunettes|f|ly.nɛt|gafas|glasses|👓
montre|f|mɔ̃tʁ|reloj|watch|⌚
taille|f|taj|talla;estatura|size;height|📏
prix|m|pʁi|precio|price|🏷️
euro|m|ø.ʁo|euro|euro|💶
monnaie|f|mɔ.nɛ|cambio;moneda|change;currency|🪙
cadeau|m|ka.do|regalo|gift;present|🎁
fête|f|fɛt|fiesta|party|🎉
anniversaire|m|a.ni.vɛʁ.sɛʁ|cumpleaños;aniversario|birthday|🎂
mariage|m|ma.ʁjaʒ|boda;matrimonio|wedding;marriage|💍
cousin|m|ku.zɛ̃|primo|cousin|🧑
oncle|m|ɔ̃kl|tío|uncle|👨
tante|f|tɑ̃t|tía|aunt|👩
voisin|m|vwa.zɛ̃|vecino|neighbour|🏠
collègue|m|kɔ.lɛɡ|compañero de trabajo|colleague|🧑‍💼
patron|m|pa.tʁɔ̃|jefe|boss|👔
élève|m|e.lɛv|alumno|pupil;student|🧑‍🎓
étudiant|m|e.ty.djɑ̃|estudiante|student|🎓
professeur|m|pʁɔ.fe.sœʁ|profesor|teacher|🧑‍🏫
infirmier|m|ɛ̃.fiʁ.mje|enfermero|nurse|🧑‍⚕️
cuisinier|m|kɥi.zi.nje|cocinero|cook;chef|🧑‍🍳
serveur|m|sɛʁ.vœʁ|camarero|waiter|🧑‍🍳
vendeur|m|vɑ̃.dœʁ|vendedor;dependiente|shop assistant|🛍️
policier|m|pɔ.li.sje|policía|police officer|👮
métier|m|me.tje|oficio;profesión|job;trade|🛠️
cours|m|kuʁ|clase;curso|class;lesson|📚
leçon|f|lə.sɔ̃|lección|lesson|📖
devoirs|m|də.vwaʁ|deberes|homework|📝
examen|m|ɛɡ.za.mɛ̃|examen|exam|📝
question|f|kɛs.tjɔ̃|pregunta|question|❓
réponse|f|ʁe.pɔ̃s|respuesta|answer|💬
mot|m|mo|palabra|word|🔤
phrase|f|fʁaz|frase|sentence|💬
langue|f|lɑ̃ɡ|lengua;idioma|language;tongue|🗣️
lettre|f|lɛtʁ|carta;letra|letter|✉️
journal|m|ʒuʁ.nal|periódico;diario|newspaper|📰
film|m|film|película|film;movie|🎬
cinéma|m|si.ne.ma|cine|cinema|🎬
musique|f|my.zik|música|music|🎵
chanson|f|ʃɑ̃.sɔ̃|canción|song|🎶
sport|m|spɔʁ|deporte|sport|🏅
football|m|fut.bɔl|fútbol|football;soccer|⚽
piscine|f|pi.sin|piscina|swimming pool|🏊
jeu|m|ʒø|juego|game|🎲
photo|f|fɔ.to|foto|photo|📷
dessin|m|de.sɛ̃|dibujo|drawing|🎨
loisir|m|lwa.ziʁ|ocio;afición|hobby;leisure|🎯
week-end|m|wi.kɛnd|fin de semana|weekend|🛋️
soirée|f|swa.ʁe|velada;fiesta|evening;party|🌆
minute|f|mi.nyt|minuto|minute|⏱️
moment|m|mɔ.mɑ̃|momento|moment|⏳
fois|f|fwa|vez|time (occasion)|🔁
date|f|dat|fecha|date|📅
année|f|a.ne|año|year|📅
tôt|adv|to|temprano|early|🌅
tard|adv|taʁ|tarde|late|🌃
bientôt|adv|bjɛ̃.to|pronto|soon|⏳
encore|adv|ɑ̃.kɔʁ|todavía;otra vez|still;again|🔁
jamais|adv|ʒa.mɛ|nunca|never|🚫
parfois|adv|paʁ.fwa|a veces|sometimes|
d'habitude|adv|da.bi.tyd|normalmente|usually|
vite|adv|vit|rápido|quickly;fast|⚡
lentement|adv|lɑ̃t.mɑ̃|despacio|slowly|🐢
ensuite|adv|ɑ̃.sɥit|luego;después|then;next|➡️
après|prep|a.pʁɛ|después de|after|
avant|prep|a.vɑ̃|antes de|before|
pendant|prep|pɑ̃.dɑ̃|durante|during;for|
depuis|prep|də.pɥi|desde;desde hace|since;for|
quand|conj|kɑ̃|cuando|when|
si|conj|si|si|if|
donc|conj|dɔ̃k|así que;entonces|so;therefore|
comment|adv|kɔ.mɑ̃|cómo|how|❓
pourquoi|adv|puʁ.kwa|por qué|why|❓
où|adv|u|dónde|where|❓
combien|adv|kɔ̃.bjɛ̃|cuánto|how much;how many|❓
qui|pron|ki|quién|who|❓
quoi|pron|kwa|qué|what|❓
tout|pron|tu|todo|everything;all|
rien|pron|ʁjɛ̃|nada|nothing|
quelqu'un|pron|kɛl.kœ̃|alguien|someone|👤
personne|f|pɛʁ.sɔn|persona;nadie|person;nobody|👤
chose|f|ʃoz|cosa|thing|📦
idée|f|i.de|idea|idea|💡
envie|f|ɑ̃.vi|ganas|desire;wish|
peur|f|pœʁ|miedo|fear|😨
faim|f|fɛ̃|hambre|hunger|🍽️
soif|f|swaf|sed|thirst|🥤
sommeil|m|sɔ.mɛj|sueño|sleepiness;sleep|😴
douleur|f|du.lœʁ|dolor|pain|🤕
fièvre|f|fjɛvʁ|fiebre|fever|🤒
rhume|m|ʁym|resfriado|cold|🤧
médicament|m|me.di.ka.mɑ̃|medicamento|medicine|💊
dent|f|dɑ̃|diente|tooth|🦷
ventre|m|vɑ̃tʁ|vientre;barriga|stomach;belly|
dos|m|do|espalda|back|
cœur|m|kœʁ|corazón|heart|❤️
corps|m|kɔʁ|cuerpo|body|🧍
cheveux|m|ʃə.vø|pelo;cabello|hair|💇
visage|m|vi.zaʒ|cara|face|🙂
appartement|m|a.paʁ.tə.mɑ̃|piso;apartamento|flat;apartment|🏢
immeuble|m|i.mœbl|edificio|building|🏢
étage|m|e.taʒ|piso;planta|floor;storey|🏢
ascenseur|m|a.sɑ̃.sœʁ|ascensor|lift;elevator|🛗
escalier|m|ɛs.ka.lje|escalera|stairs|🪜
jardin|m|ʒaʁ.dɛ̃|jardín|garden|🌻
salon|m|sa.lɔ̃|salón|living room|🛋️
canapé|m|ka.na.pe|sofá|sofa|🛋️
armoire|f|aʁ.mwaʁ|armario|wardrobe|🚪
frigo|m|fʁi.ɡo|nevera|fridge|🧊
four|m|fuʁ|horno|oven|♨️
assiette|f|a.sjɛt|plato|plate|🍽️
verre|m|vɛʁ|vaso;vidrio|glass|🥛
tasse|f|tas|taza|cup|☕
couteau|m|ku.to|cuchillo|knife|🔪
fourchette|f|fuʁ.ʃɛt|tenedor|fork|🍴
cuillère|f|kɥi.jɛʁ|cuchara|spoon|🥄
bouteille|f|bu.tɛj|botella|bottle|🍾
soupe|f|sup|sopa|soup|🥣
salade|f|sa.lad|ensalada;lechuga|salad;lettuce|🥗
pomme de terre|f|pɔm də tɛʁ|patata|potato|🥔
carotte|f|ka.ʁɔt|zanahoria|carrot|🥕
oignon|m|ɔ.ɲɔ̃|cebolla|onion|🧅
beurre|m|bœʁ|mantequilla|butter|🧈
huile|f|ɥil|aceite|oil|🫒
chocolat|m|ʃɔ.kɔ.la|chocolate|chocolate|🍫
glace|f|ɡlas|helado;hielo;espejo|ice cream;ice|🍦
dessert|m|de.sɛʁ|postre|dessert|🍮
recette|f|ʁə.sɛt|receta|recipe|📜
addition|f|a.di.sjɔ̃|cuenta|bill;check|🧾
réservation|f|ʁe.zɛʁ.va.sjɔ̃|reserva|booking;reservation|📋
arriver|v|a.ʁi.ve|llegar|to arrive|🛬
partir|v|paʁ.tiʁ|irse;salir|to leave|🛫
sortir|v|sɔʁ.tiʁ|salir|to go out|🚪
entrer|v|ɑ̃.tʁe|entrar|to enter|🚪
rester|v|ʁɛs.te|quedarse|to stay|🏠
rentrer|v|ʁɑ̃.tʁe|volver a casa|to go home|🏠
monter|v|mɔ̃.te|subir|to go up|⬆️
descendre|v|de.sɑ̃dʁ|bajar|to go down|⬇️
tourner|v|tuʁ.ne|girar|to turn|↪️
traverser|v|tʁa.vɛʁ.se|cruzar|to cross|🚸
conduire|v|kɔ̃.dɥiʁ|conducir|to drive|🚗
voyager|v|vwa.ja.ʒe|viajar|to travel|🧳
visiter|v|vi.zi.te|visitar|to visit|🏛️
payer|v|pe.je|pagar|to pay|💳
coûter|v|ku.te|costar|to cost|💶
vendre|v|vɑ̃dʁ|vender|to sell|🏷️
choisir|v|ʃwa.ziʁ|elegir|to choose|☝️
essayer|v|e.se.je|probar;intentar|to try|👗
mettre|v|mɛtʁ|poner|to put|
porter|v|pɔʁ.te|llevar|to carry;to wear|
laver|v|la.ve|lavar|to wash|🧼
nettoyer|v|ne.twa.je|limpiar|to clean|🧹
se reposer|v|sə ʁə.po.ze|descansar|to rest|🛋️
se promener|v|sə pʁɔm.ne|pasear|to go for a walk|🚶
nager|v|na.ʒe|nadar|to swim|🏊
penser|v|pɑ̃.se|pensar|to think|🤔
croire|v|kʁwaʁ|creer|to believe|
comprendre|v|kɔ̃.pʁɑ̃dʁ|entender|to understand|💡
connaître|v|kɔ.nɛtʁ|conocer|to know (be familiar with)|🤝
demander|v|də.mɑ̃.de|preguntar;pedir|to ask|🙋
répondre|v|ʁe.pɔ̃dʁ|responder|to answer|💬
aider|v|e.de|ayudar|to help|🤝
envoyer|v|ɑ̃.vwa.je|enviar|to send|📤
recevoir|v|ʁə.sə.vwaʁ|recibir|to receive|📥
montrer|v|mɔ̃.tʁe|mostrar|to show|👉
trouver|v|tʁu.ve|encontrar|to find|🔍
perdre du temps|expr|pɛʁdʁ dy tɑ̃|perder el tiempo|to waste time|⌛
devoir|v|də.vwaʁ|deber;tener que|must;to have to|
falloir|v|fa.lwaʁ|hacer falta|to be necessary|
pleuvoir|v|plø.vwaʁ|llover|to rain|🌧️
libre|adj|libʁ|libre|free|🕊️
occupé|adj|ɔ.ky.pe|ocupado|busy|📵
prêt|adj|pʁɛ|listo|ready|✅
fermé|adj|fɛʁ.me|cerrado|closed|🔒
ouvert|adj|u.vɛʁ|abierto|open|🔓
plein|adj|plɛ̃|lleno|full|
vide|adj|vid|vacío|empty|
propre|adj|pʁɔpʁ|limpio;propio|clean;own|✨
sale|adj|sal|sucio|dirty|
calme|adj|kalm|tranquilo|calm;quiet|😌
bruyant|adj|bʁɥi.jɑ̃|ruidoso|noisy|🔊
gentil|adj|ʒɑ̃.ti|amable|kind;nice|🤗
sympa|adj|sɛ̃.pa|majo;simpático|nice;friendly|😊
drôle|adj|dʁol|gracioso|funny|😂
intelligent|adj|ɛ̃.te.li.ʒɑ̃|inteligente|clever;intelligent|🧠
sérieux|adj|se.ʁjø|serio|serious|
timide|adj|ti.mid|tímido|shy|🙈
fort|adj|fɔʁ|fuerte|strong|💪
faible|adj|fɛbl|débil|weak|
lourd|adj|luʁ|pesado|heavy|🏋️
léger|adj|le.ʒe|ligero|light|🪶
rapide|adj|ʁa.pid|rápido|fast|⚡
lent|adj|lɑ̃|lento|slow|🐢
proche|adj|pʁɔʃ|cercano|close;near|📍
dernier|adj|dɛʁ.nje|último|last|🔚
premier|adj|pʁə.mje|primero|first|🥇
prochain|adj|pʁɔ.ʃɛ̃|próximo|next|➡️
même|adj|mɛm|mismo|same|🟰
autre|adj|otʁ|otro|other|
seul|adj|sœl|solo|alone;only|🧍
important|adj|ɛ̃.pɔʁ.tɑ̃|importante|important|❗
possible|adj|pɔ.sibl|posible|possible|
délicieux|adj|de.li.sjø|delicioso|delicious|😋
`;
