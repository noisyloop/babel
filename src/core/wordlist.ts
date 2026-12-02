/**
 * Vocabulary for the "words" mode: common English words plus a few
 * punctuation tokens. Every page in that mode is a sequence of these tokens.
 *
 * IMPORTANT: the order of this list defines every address in words mode.
 * Appending, removing or reordering words moves every page to a new address,
 * so treat a change here as a new library version (bump LIBRARY_VERSION).
 * Duplicates are dropped at load time, keeping the first occurrence.
 */
const RAW = `
the of and to a in is it you that he was for on are with as i his they be at one have this from
or had by hot word but what some we can out other were all there when up use your how said an each
she which do their time if will way about many then them write would like so these her long make
thing see him two has look more day could go come did number sound no most people my over know
water than call first who may down side been now find any new work part take get place made live
where after back little only round man year came show every good me give our under name very
through just form sentence great think say help low line differ turn cause much mean before move
right boy old too same tell does set three want air well also play small end put home read hand
port large spell add even land here must big high such follow act why ask men change went light
kind off need house picture try us again animal point mother world near build self earth father
head stand own page should country found answer school grow study still learn plant cover food
sun four between state keep eye never last let thought city tree cross farm hard start might
story saw far sea draw left late run don't while press close night real life few north open seem
together next white children begin got walk example ease paper group always music those both mark
often letter until mile river car feet care second book carry took science eat room friend began
idea fish mountain stop once base hear horse cut sure watch color face wood main enough plain girl
usual young ready above ever red list though feel talk bird soon body dog family direct pose leave
song measure door product black short numeral class wind question happen complete ship area half
rock order fire south problem piece told knew pass since top whole king space heard best hour
better true during hundred five remember step early hold west ground interest reach fast verb sing
listen six table travel less morning ten simple several vowel toward war lay against pattern slow
center love person money serve appear road map rain rule govern pull cold notice voice unit power
town fine certain fly fall lead cry dark machine note wait plan figure star box noun field rest
correct able pound done beauty drive stood contain front teach week final gave green oh quick
develop ocean warm free minute strong special mind behind clear tail produce fact street inch
multiply nothing course stay wheel full force blue object decide surface deep moon island foot
system busy test record boat common gold possible plane stead dry wonder laugh thousand ago ran
check game shape equate miss brought heat snow tire bring yes distant fill east paint language
among grand ball yet wave drop heart am present heavy dance engine position arm wide sail material
size vary settle speak weight general ice matter circle pair include divide syllable felt perhaps
pick sudden count square reason length represent art subject region energy hunt probable bed
brother egg ride cell believe fraction forest sit race window store summer train sleep prove lone
leg exercise wall catch mount wish sky board joy winter sat written wild instrument kept glass
grass cow job edge sign visit past soft fun bright gas weather month million bear finish happy
hope flower clothe strange gone jump baby eight village meet root buy raise solve metal whether
push seven paragraph third shall held hair describe cook floor either result burn hill safe cat
century consider type law bit coast copy phrase silent tall sand soil roll temperature finger
industry value fight lie beat excite natural view sense ear else quite broke case middle kill son
lake moment scale loud spring observe child straight consonant nation dictionary milk speed method
organ pay age section dress cloud surprise quiet stone tiny climb cool design poor lot experiment
bottom key iron single stick flat twenty skin smile crease hole trade melody trip office receive
row mouth exact symbol die least trouble shout except wrote seed tone join suggest clean break
lady yard rise bad blow oil blood touch grew cent mix team wire cost lost brown wear garden equal
sent choose fell fit flow fair bank collect save control decimal gentle woman captain practice
separate difficult doctor please protect noon whose locate ring character insect caught period
indicate radio spoke atom human history effect electric expect crop modern element hit student
corner party supply bone rail imagine provide agree thus capital won't chair danger fruit rich
thick soldier process operate guess necessary sharp wing create neighbor wash bat rather crowd
corn compare poem string bell depend meat rub tube famous dollar stream fear sight thin triangle
planet hurry chief colony clock mine tie enter major fresh search send yellow gun allow print dead
spot desert suit current lift rose continue block chart hat sell success company subtract event
particular deal swim term opposite wife shoe shoulder spread arrange camp invent cotton born
determine quart nine truck noise level chance gather shop stretch throw shine property column
molecule select wrong gray repeat require broad prepare salt nose plural anger claim continent
oxygen sugar death pretty skill women season solution magnet silver thank branch match suffix
especially fig afraid huge sister steel discuss forward similar guide experience score apple
bought led pitch coat mass card band rope slip win dream evening condition feed tool total basic
smell valley nor double seat arrive master track parent shore division sheet substance favor
connect post spend chord fat glad original share station dad bread charge proper bar offer segment
slave duck instant market degree populate chick dear enemy reply drink occur support speech nature
range steam motion path liquid log meant quotient teeth shell neck
i'm it's i'll i've you're we're they're that's there's can't didn't isn't wasn't doesn't couldn't
wouldn't shouldn't let's he's she's what's who's
also because however maybe really something someone everything everyone nobody anything always
sometimes nowhere somewhere everywhere tomorrow yesterday today tonight already almost alone along
around away behind below beside beyond inside outside within without upon across into onto past
until unless whatever whenever wherever whoever though although instead perhaps indeed quite
rather enough very too just only even still yet again ever never soon later early now then here
there
anyone become becomes became being believe belong beneath better between bitter blame blank blind
bloom borrow bother bounce bow brain brave breath breathe brick bridge brief broken brush bubble
bucket budget burst bury button cabin cake calm camera candle candy canvas careful carpet castle
cave ceiling chain chalk champion channel chapter chase cheap cheek cheese cherry chicken chin
chocolate church circus citizen clay clever client cliff closet clue coach coffee coin collar
comfort compass concert confess copper cottage couch cough council courage cousin crack craft
crash crazy cream creature crew crime crisp crown cruel crumb crust cup cupboard curious curtain
curve cushion custom daily damage damp danger daughter dawn debt decade defend delight deliver
demand desk detail diamond dinner dirt dirty dish distance dizzy dove drawer dragon drift drum dust
duty eager eagle elbow empty engine entrance envelope escape evil exit fabric fade faith false
fame fancy fantasy feather fence festival fever fierce film flag flame flash fleet flight float
flood flour fog fold folk forget forgive fork fortune fountain fox frame freeze frost frozen
funny fur future gallery gap garage gate gaze ghost giant gift giraffe glove glow glue goat grace
grain grape grateful grave greedy grief grin guard guest guilt habit hammer handle harbor harm
harvest haste hawk hazard heal heaven hedge helmet hero hidden hike hint hollow holy honest honey
honor hook horizon hospital host hotel hug humble hunger hungry husband hut ink inn insult invite
island ivory jacket jar jaw jewel journey judge juice jungle kettle kid kingdom kiss kitchen kite
knee knife knock knot ladder lamp lantern laughter lazy leaf leather lemon lesson liberty library
lid lion lip lock lonely loose lord loyal luck lumber lunch lung magic maid mail mammal mansion
marble marriage mask meadow medal medicine memory mercy merry message midnight mirror mist mistake
monster mood moss motor mud muscle museum mystery nail narrow nest net nerve noble nurse nut oak
oar obey ocean odd orange orbit orchard oven owl owner palace pale palm pan panic parade parcel
pardon parrot passage pause peace peach peak pear pearl pebble pen pencil penny pepper perfume
pet piano pie pig pillow pilot pin pine pink pipe pirate pity planet pleasure plenty plum pocket
poet poison polish pond pony pool porch portrait potato powder praise pray prayer pride priest
prince princess prison prize promise proud pudding puddle pump pumpkin punish pupil puppy purple
purse puzzle queen quest rabbit rage rainbow rare rat raven razor recipe regret reward ribbon rice
riddle ripe risk rival robe robot rocket roof rot rough royal rug ruin rumor rush rust sack sacred
saddle sailor salad sauce scar scarf scent scissors scream screen secret seek shadow shame shark
sheep shelf shelter shield shiver shock shy sick silk silly sink sky slender slice slide slim
slope smoke snake sneeze soap sock sofa soup sour spark spider spirit splash spoon sport stable
stage stair stamp steady steep stem stir stomach storm stove strain straw stripe stroke stumble
sunlight sunset swallow swamp swan sweat sweep sweet swing sword tank tea tear teacher temple tent
thief thirst thorn thread throat throne thumb thunder ticket tide tiger timber toast toe tomato
tongue tooth torch tower toy trail treasure tremble tribe trick truth tunnel turtle twin twist
umbrella uncle valley velvet victory violin voyage wagon waist wander warn wax weak wealth weave
web wedding weed wheat whisper whistle wicked widow wire wise witch wolf wonderful worm worry
wound wrap wrist yawn youth zone
able account actually address admit adult advice affect afford agency agent ahead aim alive allow
amount analysis ancient angle angry announce annual apart apartment apparent approach approve
argue argument army arrest article artist aspect assume attack attempt attend attention audience
author authority available avoid award aware balance battle beach beautiful bedroom beer beyond
bill billion birth blade blanket bless bond boss bowl brand budget building burden business
cable campaign cancer candidate career careful carry category cause ceremony chamber chest choice
civil claim classic climate clinic closely clothes coach code collection college combine comfort
command comment commit committee community compete complain complex computer concern conclude
conduct conference confirm conflict congress connection conscious construct context contract
contribute conversation cookie cool corporate cost cotton county couple courage court craft
credit critic culture customer cycle dangerous data dead debate decision deep defense define
degree democracy deny department depth describe deserve desire despite destroy detect device
diet difference digital dinner direction director disease display distance district dog domestic
doubt dozen drama due dust economy edge editor education effort election emotion emphasis employ
encounter encourage enjoy enormous ensure entire environment episode error essay establish estate
evidence exactly examine excellent exchange executive exist expand expensive expert explain
explore expose express extend extreme fail failure faith familiar fashion fault feature federal
fiction finally finance firm fish fishing flight focus forever formal former fortune foundation
frame frequent friendly fuel function fund funny gallery gap garlic gender generate generation
gentleman global goal golden government grandmother guilty guitar gun habit hall handsome hang
happiness headline health healthy height hello highway hire holiday honest horror household
housing huge humor ice identify identity ignore illness image impact imply important impossible
improve income increase incredible independent index indicate individual influence inform injury
innocent insist install instance institution intelligence intend internal international
interview introduce invest investigate island issue item jacket joke journal journey judgment
junior jury justice kick killer kitchen knee label labor ladder landscape largely laser launch
lawyer layer leader league lean leather lecture legal legend lemon license limit link literature
little loan local logic loose loss lovely lucky machine magazine manage manner marriage massive
meal media meeting member memory mental mention menu mere message metal middle military mirror
mission mistake mobile model moral mostly motion mouse movie murder muscle museum mystery narrow
native negative neither nervous network news nice normal novel nuclear nurse object obvious
occasion odd official okay online opinion option ordinary organize origin otherwise outcome
owner pace pack pain painting panel partner passion patient pattern payment peace penalty
perform perfect permanent personal phone photo physical pilot pink pitch platform pleasant plenty
pocket poetry police policy political pollution popular population portion positive potential
poverty powerful practical predict prefer pregnant pressure prevent previous price pride primary
prince principle priority prison private probably procedure professor profile profit program
progress project promote prompt proof proposal prospect proud public purpose quality quarter
quiet quote rapid rare rate reaction reader reality realize recall recent recognize recommend
recover reduce reflect reform refuse regard regular reject relation release relevant relief
religion remain remote remove repair replace report rescue research resident resource respond
response restaurant retire return reveal revenue review revolution rhythm ritual romantic roughly
route routine rural sacred sample satisfy scene schedule scholar scream screen sculpture secret
secure senior sensitive series serious session severe sexual shadow shelter shift shoot shot
shower signal significant silence silent sing sir site situation slight smart smooth society
soldier solid somebody somehow source spirit sponsor stable standard statement status steady
stock storage strategy strength stress strike structure struggle studio stuff style suffer
suggest sun super surgery survey survive suspect sustain sweet symptom target task taste tax
technology teenager telephone television tension terrible territory terror theme theory therapy
thin threat ticket tight tiny title tomorrow tongue tonight tooth tour tourist tower trace
tradition traffic tragedy transfer transform trial trust truth typical ultimate unable uncle
union unique universe unknown unusual upper urban usual vacation valuable variety vast vehicle
version veteran victim video violence virtual vision visitor vital volume vote wage warning wealth
weapon wedding weekend welcome welfare western whisper wine winner wisdom wise witness wooden
worker worth wound yard yellow youth
babel borges hexagon
`;

/** Punctuation tokens. They attach to the previous word when a page is rendered. */
export const PUNCTUATION = [".", ",", "!", "?", ";", ":", "—"] as const;

/**
 * Word endings. "+ing" after "make" renders as "making", so the vocabulary
 * covers most inflected forms without listing each one.
 */
export const SUFFIXES = ["+s", "+es", "+ed", "+ing", "+er", "+est", "+ly"] as const;

function buildVocabulary(): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const w of RAW.split(/\s+/)) {
    if (w && !seen.has(w)) {
      seen.add(w);
      out.push(w);
    }
  }
  for (const p of PUNCTUATION) out.push(p);
  for (const x of SUFFIXES) out.push(x);
  return out;
}

/**
 * Every token in words mode, each exactly once. (Every token must be unique,
 * otherwise two addresses would show the same page and the mapping would
 * stop being reversible.)
 */
export const VOCABULARY: readonly string[] = buildVocabulary();
