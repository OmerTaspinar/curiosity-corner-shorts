"""Batch 2 (days 31-60): current-science mysteries. `python3 episodes/_specs2.py` writes episodes/<slug>/spec.json.
Extra fields vs batch 1: spec tag (top-left NEW chip), source (end chip), music "mystery";
scene slam=True (mid-video cliffhanger headline + hit), rise=True (riser into the scene), at="word" -> kickerWord."""
import json, os, re
VOICE = {"name": "am_michael", "speed": 1.08}

def S(id, text, visual, at=None, **kw):
    d = dict(id=id, text=text, visual=visual, **kw)
    if at is not None:
        toks = [re.sub(r"[^a-z0-9'%-]", "", w.lower()) for w in text.split()]
        d["kickerWord"] = toks.index(re.sub(r"[^a-z0-9'%-]", "", at.lower()))
    return d

def E(slug, title, theme, tag, source, scenes, meta, **kw):
    return dict(slug=slug, title=title, theme=theme, tag=tag, source=source, scenes=scenes, meta=meta, **kw)

EPISODES = [
 E("vanishing-planet", "A planet just vanished", "space", "NEW · DEC 2026", "UCLA · Astrophysical Journal Letters, Dec 2026", [
  S("hook", "A planet just disappeared.", "sys", mode="hero", kicker="A PLANET\n*VANISHED*", captions=False),
  S("watch", "For seven years, NASA's TESS telescope watched it cross its star, every eight days.", "sys", mode="transit", fx=[["beep", 2.2, .2, .4], ["beep", 3.4, .2, .4], ["beep", 4.6, .2, .4]]),
  S("gone", "Then, in March 2026, nothing.", "sys", mode="gone", kicker="*NOTHING.*", at="nothing.", slam=True),
  S("still", "No explosion. No collision. It's still there.", "sys", mode="still", kicker="IT'S STILL\n*THERE*", at="still"),
  S("tug", "A hidden second planet is tugging on it, slowly tilting its orbit.", "sys", mode="tug", fx=[["hum", 0.3, 3.5, .4]], rise=True),
  S("miss", "Now its path misses the star from our point of view, so we can't see it pass.", "sys", mode="miss"),
  S("back", "It should drift back into view in thirty to fifty years.", "timeline", timeline={"marks": [{"label": "2019", "sub": "FIRST SEEN"}, {"label": "2026", "sub": "GONE"}, {"label": "2056+", "sub": "BACK", "accent": True}]}),
  S("loop", "So how many planets are hiding from us right now?", "sys", mode="outro", kicker="HOW MANY ARE\n*HIDING?*", at="hiding"),
 ], ("A Planet Just Vanished From Our Telescopes", "For seven years NASA's TESS watched planet TOI-2535 b cross its star. Then the transits stopped. A hidden neighbor tilted its orbit out of view.", ["toi-2535 b", "exoplanet", "nasa tess", "space news", "astronomy"])),

 E("fire-amoeba", "The fire amoeba", "fire", "NEW · DEC 2026", "Syracuse University · Cell, Dec 2026", [
  S("hook", "Life just broke a heat record.", "amoeba", mode="hero", kicker="LIFE BROKE A\n*HEAT RECORD*", captions=False, fx=[["sizzle", 0.4, 2, .4]]),
  S("limit", "For complex life, scientists thought sixty degrees Celsius was the limit.", "amoeba", mode="limit", kicker="*60°C* LIMIT", at="sixty"),
  S("spring", "Then, in volcanic hot springs in California, they found this.", "amoeba", mode="spring", fx=[["rumble", 0.2, 2.5, .5]], rise=True),
  S("name", "Incendiamoeba cascadensis. The fire amoeba.", "amoeba", mode="reveal", kicker="THE *FIRE*\nAMOEBA", at="fire", slam=True, pron={"Incendiamoeba": "ɪnsˌɛndiəmˈibə", "cascadensis": "kˌæskədˈɛnsɪs"}),
  S("grow", "It grows best around fifty-seven degrees, and it was caught dividing at sixty-three.", "amoeba", mode="divide", kicker="DIVIDING AT\n*63°C*", at="sixty-three."),
  S("shell", "Heat it to seventy, and it changes shape and builds a protective shell.", "amoeba", mode="shell", fx=[["sizzle", 0.3, 2.5, .5]]),
  S("revive", "Cool it down, and it comes back.", "amoeba", mode="revive", kicker="IT COMES\n*BACK*", at="back.", sparkle=True),
  S("loop", "So if complex life can survive this, where else could it be hiding?", "amoeba", mode="outro"),
 ], ("This Amoeba Lives in Boiling Hot Springs", "Incendiamoeba cascadensis, the 'fire amoeba' from Lassen Volcanic National Park, divides at 63°C and survives 70°C, beating the 60°C limit for complex life.", ["fire amoeba", "extremophile", "biology", "hot springs", "science news"])),

 E("gravity-message", "A message sent with gravity", "steel", "NEW · NOV 2026", "University of Queensland · Science Advances, Nov 2026", [
  S("hook", "Scientists sent a message using gravity.", "grav", mode="hero", kicker="A MESSAGE MADE\nOF *GRAVITY*", captions=False),
  S("no", "No radio. No light. No wires.", "grav", mode="no", fx=[["click", 0.2], ["click", 0.8], ["click", 1.4]]),
  S("lift", "In Australia, researchers used an old elevator's 1.8-ton counterweight.", "grav", mode="lift", kicker="*1.8 TON*\nWEIGHT", at="1.8-ton", fx=[["creak", 0.6, 2.4, .5]]),
  S("bits", "Up means one. Down means zero.", "grav", mode="bits", kicker="UP = *1*\nDOWN = *0*", at="up"),
  S("wall", "Behind a brick wall, in a bathroom, a gravity sensor felt the tiny pull change.", "grav", mode="wall", kicker="THROUGH\nA *WALL*", at="wall,", slam=True),
  S("word", "And it decoded the word: gravity.", "grav", mode="decode", fx=[["beep", 0.5, .2, .4], ["beep", 0.75, .2, .4], ["beep", 1.0, .2, .4]], sparkle=True),
  S("slow", "It's slow, one bit per minute. But gravity can't be blocked by walls, rock, or water.", "grav", mode="slow", kicker="*CAN'T* BE\nBLOCKED", at="can't"),
  S("loop", "Future quantum sensors could send messages straight through solid ground.", "grav", mode="outro", kicker="THROUGH\n*SOLID ROCK*", at="solid"),
 ], ("Scientists Sent a Message Using Gravity", "An elevator's 1.8-ton counterweight moved up and down, and a gravimeter behind a brick wall decoded the word 'Gravity' — no radio, no light.", ["gravity", "communication", "physics", "quantum sensors", "science news"])),

 E("tiny-black-hole", "An atom-sized black hole could kill a star", "space", "NEW · NOV 2026", "MIT · The Astrophysical Journal, Nov 2026", [
  S("hook", "An atom-sized black hole could kill a star.", "tbh", mode="hero", kicker="AN *ATOM-SIZED*\nBLACK HOLE", captions=False),
  S("early", "Physicists think tiny black holes from the early universe may still be drifting through space.", "tbh", mode="drift", fx=[["wind", 0.2, 4, .3]]),
  S("mass", "Each one could weigh as much as an asteroid.", "tbh", mode="mass", kicker="ASTEROID\n*MASS*", at="asteroid."),
  S("sink", "If a star captures one, it sinks to the core and starts eating, from the inside.", "tbh", mode="sink", kicker="FROM THE\n*INSIDE*", at="inside.", slam=True),
  S("feed", "Slowly, over millions of years, it feeds on the star.", "tbh", mode="feed", fx=[["rumble", 0.3, 3, .5]]),
  S("jets", "And if the star spins fast enough, jets can blow it apart in under a minute.", "tbh", mode="jets", kicker="*BOOM*", at="apart", fx=[["explode", 2.4, 1.8, .9]], rise=True),
  S("loop", "Some strange explosions we see might be exactly this. A weapon too small to see.", "tbh", mode="outro", kicker="TOO SMALL\nTO *SEE*", at="see."),
 ], ("A Black Hole Smaller Than an Atom Could Destroy a Star", "MIT physicists say tiny primordial black holes could be captured by stars, eat them from the inside, and trigger explosions.", ["black hole", "primordial black hole", "astrophysics", "space news", "stars"])),

 E("giant-scorpion", "A one-meter scorpion", "fire", "NEW · DEC 2026", "Natural History Museum London · Palaeontology, Dec 2026", [
  S("hook", "A scorpion as long as your leg.", "scorp", mode="hero", kicker="A *1-METER*\nSCORPION", captions=False, fx=[["creak", 0.5, 1.5, .4]]),
  S("1871", "In 1871, fossil pieces found in England were labeled as a giant woodlouse-like creature.", "scorp", mode="fossil"),
  S("150", "For over 150 years, that's what everyone thought it was.", "timeline", timeline={"marks": [{"label": "1871", "sub": "WRONG LABEL"}, {"label": "150 YRS", "sub": "UNSOLVED"}, {"label": "2026", "sub": "SOLVED", "accent": True}]}),
  S("truth", "Now, compared with better fossils, the truth is out: it was a scorpion.", "scorp", mode="reveal", kicker="A *SCORPION*", at="scorpion.", slam=True),
  S("size", "Praearcturus gigas. About one meter long, with claws over sixteen centimeters.", "scorp", mode="size", pron={"Praearcturus": "pɹˌiɑɹktˈʊɹəs", "gigas": "ʤˈaɪɡəs"}),
  S("trees", "It lived 415 million years ago, before there were trees.", "scorp", mode="world", kicker="BEFORE\n*TREES*", at="trees."),
  S("water", "It may even have hunted partly in water.", "scorp", mode="water", fx=[["splash", 0.6, 1, .5]]),
  S("loop", "The biggest scorpion ever, hiding in plain sight for 150 years.", "scorp", mode="outro"),
 ], ("The Biggest Scorpion Ever Was Mislabeled for 150 Years", "Praearcturus gigas, a 1-meter scorpion from 415 million years ago, was first mistaken for a giant woodlouse-like crustacean in 1871.", ["scorpion", "fossil", "paleontology", "prehistoric", "science news"])),

 E("brain-chip", "This computer is alive", "default", "NEW · NOV 2026", "Princeton University · Nature Electronics, Nov 2026", [
  S("hook", "This computer is alive.", "neuro", mode="hero", kicker="THIS COMPUTER\nIS *ALIVE*", captions=False),
  S("mesh", "At Princeton, scientists built a tiny 3D mesh of wires and electrodes.", "neuro", mode="mesh", fx=[["hum", 0.2, 3, .3]]),
  S("grow", "Then they let tens of thousands of living brain cells grow into it.", "neuro", mode="grow", kicker="LIVING\n*BRAIN CELLS*", at="brain", slam=True),
  S("wire", "The cells wired themselves into a network.", "neuro", mode="wire", fx=[["zap", 0.5, .9, .4]]),
  S("learn", "And it learned to tell electrical patterns apart, by where they hit, and by their timing.", "neuro", mode="learn", kicker="IT *LEARNED*", at="learned"),
  S("months", "The team watched it for more than six months.", "neuro", mode="months"),
  S("power", "Why bother? A brain uses about a millionth of the power of today's AI for similar tasks.", "compare", compare={"items": [{"label": "AI", "value": 1000000, "text": "1,000,000×", "color": "#ff6f6f"}, {"label": "BRAIN", "value": 24000, "text": "1×", "color": "#7dffb0"}], "stagger": 0.6}),
  S("loop", "So the computers of the future might be grown, not built.", "neuro", mode="outro", kicker="GROWN,\n*NOT BUILT*", at="grown,"),
 ], ("Scientists Built a Computer Out of Living Brain Cells", "Princeton grew tens of thousands of living neurons inside a 3D electrode mesh, and the network learned to tell signal patterns apart.", ["brain cells", "biocomputer", "neuroscience", "ai", "technology news"])),

 E("saturn-decagon", "Saturn's 10-sided storm", "space", "NEW · SEP 2026", "Science Advances, Sep 2026 · Hubble OPAL", [
  S("hook", "Saturn has a ten-sided storm.", "decagon", mode="hero", kicker="A *10-SIDED*\nSTORM", captions=False),
  S("hex", "Its north pole has a famous hexagon, known for more than forty years.", "decagon", mode="hex", kicker="THE *HEXAGON*", at="hexagon,"),
  S("hubble", "Now, Hubble images from 2023 onward reveal something new at the south pole.", "decagon", mode="flip", rise=True),
  S("ten", "A decagon. Ten straight sides, made of clouds.", "decagon", mode="dec", kicker="*TEN* SIDES", at="decagon.", slam=True),
  S("cassini", "The strange part? Cassini orbited Saturn for thirteen years and saw no sign of it.", "decagon", mode="cassini", kicker="*NO SIGN*", at="sign"),
  S("hiding", "So either it formed recently, or it was hiding.", "decagon", mode="hide", fx=[["hum", 0.2, 2.5, .3]]),
  S("loop", "And no one knows what draws these perfect shapes. Nature isn't supposed to use a ruler.", "decagon", mode="outro", kicker="NATURE'S\n*RULER?*", at="ruler."),
 ], ("Saturn Has a Mysterious 10-Sided Storm", "Hubble spotted a decagon of clouds at Saturn's south pole — a counterpart to the famous north-pole hexagon that Cassini never saw.", ["saturn", "saturn hexagon", "hubble", "space news", "planets"])),

 E("hidden-crater", "A crater found on satellite maps", "sky", "NEW · SEP 2026", "Western University · 2025 expedition", [
  S("hook", "He found an asteroid crater on satellite maps.", "crater", mode="hero", kicker="FOUND ON\n*SATELLITE MAPS*", captions=False),
  S("trip", "In 2024, an amateur astronomer was planning a camping trip in Quebec.", "crater", mode="map"),
  S("circle", "Scrolling through satellite images, he noticed a strange circle around a lake.", "crater", mode="circle", kicker="A STRANGE\n*CIRCLE*", at="circle", fx=[["beep", 1.6, .2, .4]]),
  S("cones", "Last year, scientists went there and found shatter cones.", "crater", mode="cones", kicker="SHATTER\n*CONES*", at="shatter", slam=True),
  S("shock", "These rocks only form under the extreme shock of an asteroid impact.", "crater", mode="impact", fx=[["explode", 0.5, 1.8, .8]]),
  S("size", "The crater is about 25 kilometers wide and around 390 million years old.", "card", card={"title": "UHACKATIK", "lines": ["QUEBEC, CANADA", "*≈25 KM WIDE*", "*≈390 MILLION YEARS*", "FOUND BY AN AMATEUR"], "color": "#7fe8ff"}),
  S("name", "Its new name is Uhackatik.", "crater", mode="name", pron={"Uhackatik": "uhˈækətɪk"}),
  S("loop", "So next time you scroll a map, look closer. What else is hiding there?", "crater", mode="outro", kicker="LOOK\n*CLOSER*", at="closer."),
 ], ("He Found an Asteroid Crater on Satellite Maps", "An amateur astronomer planning a camping trip spotted a 25 km circle in Quebec. Scientists confirmed shatter cones: a 390-million-year-old impact crater.", ["impact crater", "asteroid", "quebec", "geology", "satellite"])),

 E("super-ice", "Ice as strong as concrete", "ice", "NEW · DEC 2026", "Hebrew University · Colloids and Surfaces B, Dec 2026", [
  S("hook", "This ice is as strong as concrete.", "ice", mode="hero", kicker="ICE AS STRONG\nAS *CONCRETE*", captions=False, fx=[["hit", 0.9, 1, .5]]),
  S("ww2", "In World War Two, Britain tested ice mixed with wood pulp, called Pykrete.", "ice", mode="ww2", kicker="*PYKRETE*", at="pykrete.", pron={"Pykrete": "pˈaɪkɹit"}),
  S("now", "Now scientists in Jerusalem made a modern version.", "ice", mode="lab"),
  S("mix", "They froze water with cellulose nanocrystals and a special protein.", "ice", mode="mix", fx=[["sparkle", 1.2, 1, .4]]),
  S("ten", "The result is about ten times stronger than normal ice.", "ice", mode="hammer", kicker="*10×* STRONGER", at="ten", slam=True, fx=[["hit", 1.6, 1, .6]]),
  S("energy", "And it absorbs around seventy times more energy before it breaks.", "bigStat", stat={"from": 0, "to": 70, "suffix": "×", "unit": "MORE ENERGY ABSORBED", "color": "#9fe8ff"}),
  S("loop", "Made from water and plants, it could one day be a building material that simply melts away.", "ice", mode="outro", kicker="IT JUST\n*MELTS AWAY*", at="melts"),
 ], ("Scientists Made Ice as Strong as Concrete", "BioPykrete — ice frozen with cellulose nanocrystals and a protein — is about 10x stronger than normal ice and absorbs ~70x more energy.", ["pykrete", "ice", "materials science", "engineering", "science news"])),

 E("failed-supernova", "Stars that vanish without exploding", "space", "NEW · NOV 2026", "Caltech · Physical Review D, Nov 2026", [
  S("hook", "Some giant stars don't explode. They vanish.", "fsn", mode="hero", kicker="STARS THAT\n*VANISH*", captions=False),
  S("sample", "In 257 black hole collisions, scientists found a strange pattern.", "fsn", mode="merge", kicker="*257* COLLISIONS", at="257", fx=[["tone", 0.8, 2, .3]]),
  S("ten", "About three in four involve black holes near ten times the Sun's mass.", "fsn", mode="hist"),
  S("gap", "And between twelve and sixteen? Almost nothing. A gap.", "fsn", mode="gap", kicker="*THE GAP*", at="gap.", slam=True),
  S("why", "The best explanation: those black holes came from stars that collapsed without a supernova.", "fsn", mode="collapse", rise=True),
  S("dark", "No explosion. No flash. The star just goes dark.", "fsn", mode="dark", kicker="IT JUST\n*GOES DARK*", at="dark."),
  S("loop", "Astronomers haven't confirmed one yet. So somewhere tonight, a star might simply blink out.", "fsn", mode="outro"),
 ], ("Some Giant Stars Don't Explode. They Vanish.", "A gap in 257 black hole mergers suggests many black holes formed from massive stars that collapsed without a supernova.", ["black holes", "supernova", "ligo", "gravitational waves", "space news"])),

 E("jonathan-tortoise", "Born in 1832", "sky", "NEW · NOV 2026", "University of Cambridge · Science Advances, Nov 2026", [
  S("hook", "This tortoise was born in 1832.", "tort", mode="hero", kicker="BORN IN\n*1832*", captions=False),
  S("meet", "Meet Jonathan. About 194 years old, the oldest known land animal alive.", "tort", mode="meet", kicker="*194* YEARS OLD", at="194"),
  S("island", "He arrived on the island of Saint Helena 144 years ago, and he's still there.", "tort", mode="island", fx=[["wind", 0.2, 3, .3]]),
  S("dna", "Now scientists have read his DNA.", "tort", mode="dna", kicker="HIS *DNA*", at="dna.", slam=True),
  S("287", "They found 287 unusual gene variants linked to protection against aging.", "bigStat", stat={"from": 0, "to": 287, "unit": "ANTI-AGING GENE VARIANTS", "color": "#9be15d"}),
  S("young", "And his genes still behave like a much younger tortoise's.", "tort", mode="young", sparkle=True),
  S("loop", "He was alive before the telephone was invented, and he might outlive us all.", "tort", mode="outro", kicker="OLDER THAN\nTHE *TELEPHONE*", at="telephone"),
 ], ("This Tortoise Was Born in 1832", "Jonathan, a 194-year-old Aldabra giant tortoise on St Helena, carries 287 gene variants linked to protection against aging.", ["jonathan the tortoise", "oldest animal", "longevity", "genetics", "animals"])),

 E("mind-game", "Playing a game with thoughts", "default", "NEW · DEC 2026", "Yale University · Nature Neuroscience, Dec 2026", [
  S("hook", "They played a game using only their thoughts.", "mind", mode="hero", kicker="PLAYING WITH\n*THOUGHTS*", captions=False),
  S("no", "No controller. No implant. Just a brain scanner.", "mind", mode="no"),
  S("mri", "At Yale, people lay inside an MRI that read their brain every two seconds.", "mind", mode="mri", fx=[["hum", 0, 4, .4]]),
  S("move", "Each scan was turned into a direction, steering a character through a virtual arena.", "mind", mode="arena", fx=[["beep", 1.5, .2, .3], ["beep", 2.5, .2, .3]]),
  S("old", "Older systems took up to ten sessions, and a third of people never learned.", "compare", compare={"items": [{"label": "OLD", "value": 10, "text": "10 SESSIONS", "color": "#ff6f6f"}, {"label": "NEW", "value": 1, "text": "< 1 HOUR", "color": "#62f0ff"}], "stagger": 0.7}),
  S("hour", "This one worked in under an hour.", "mind", mode="win", kicker="UNDER AN\n*HOUR*", at="hour.", slam=True),
  S("trick", "The trick? It listened for patterns the brain already makes, instead of forcing new ones.", "mind", mode="trick"),
  S("loop", "So the hard part wasn't teaching the brain. It was teaching the machine to listen.", "mind", mode="outro", kicker="THE MACHINE\n*LISTENS*", at="listen."),
 ], ("They Played a Game Using Only Their Thoughts", "Yale's fMRI brain-computer interface let people steer a character with their thoughts in under an hour — no implant needed.", ["brain computer interface", "mind control", "neuroscience", "fmri", "technology news"])),

 E("green-star", "Green stars shouldn't exist", "space", "NEW · OCT 2026", "University of Warwick · RAS Techniques & Instruments, Oct 2026", [
  S("hook", "Green stars shouldn't exist.", "gstar", mode="hero", kicker="A *GREEN*\nSTAR", captions=False),
  S("colors", "Stars glow red, orange, yellow, white, or blue. Never green.", "gstar", mode="colors"),
  S("why", "A star shines in every color at once, and green mixed with everything else just looks white.", "gstar", mode="mix"),
  S("found", "But astronomers found a white dwarf that really looks green.", "gstar", mode="found", rise=True),
  S("eat", "The reason is grim. It's swallowing rocky debris, the shattered remains of planets.", "gstar", mode="eat", kicker="EATING\n*PLANETS*", at="swallowing", slam=True, fx=[["rumble", 1.0, 2.5, .5]]),
  S("sodium", "Sodium from that debris soaks up orange light.", "gstar", mode="sodium", fx=[["tone", 0.5, 1.5, .3]]),
  S("green", "Take orange out of white, and what's left glows green.", "gstar", mode="green", kicker="WHAT'S LEFT:\n*GREEN*", at="green."),
  S("loop", "So that green glow is the ghost of worlds that used to exist.", "gstar", mode="outro"),
 ], ("Astronomers Found a Green Star", "White dwarf WD J1330+6435 looks green because sodium from shredded planetary debris absorbs its orange light.", ["green star", "white dwarf", "astronomy", "space news", "planets"])),

 E("plesiosaur-vomit", "Fossilized vomit", "ocean", "NEW · DEC 2026", "Equinor · Geological Magazine, Dec 2026", [
  S("hook", "Scientists found fossilized vomit from the age of dinosaurs.", "vomit", mode="hero", kicker="FOSSIL\n*VOMIT*", captions=False),
  S("norway", "Off the coast of Norway, drilling for a carbon storage site brought up strange lumps.", "vomit", mode="drill", fx=[["rumble", 0.4, 3, .4]]),
  S("lumps", "More than twenty of them, from walnut to mango size.", "vomit", mode="lumps", kicker="*20+* LUMPS", at="twenty"),
  S("name", "They're regurgitalites. Fossil vomit.", "vomit", mode="name", kicker="*REGURGITALITES*", at="regurgitalites.", slam=True, pron={"regurgitalites": "ɹɪɡˈɜɹʤɪtəlˌaɪts"}),
  S("inside", "Inside: shells, sea lilies, and the hard parts of squid-like animals called belemnites.", "vomit", mode="inside", pron={"belemnites": "bˈɛləmnˌaɪts"}),
  S("who", "The likely culprits: long-necked marine reptiles called plesiosaurs.", "vomit", mode="plesio", kicker="*PLESIOSAURS*", at="plesiosaurs."),
  S("why", "They ate shellfish from the deep seabed, then swam to shallow water and threw up the hard parts.", "vomit", mode="swim", fx=[["splash", 2.6, 1, .5]]),
  S("loop", "A meal from over 100 million years ago, and we can still read the menu.", "vomit", mode="outro"),
 ], ("Scientists Found Fossilized Vomit From the Age of Dinosaurs", "Over 20 regurgitalites found off Norway show plesiosaurs ate shellfish and belemnites, then threw up the hard parts in shallow water.", ["plesiosaur", "fossil", "paleontology", "jurassic", "science news"])),

 E("time-flaw", "Time itself might be blurry", "storm", "NEW · DEC 2026", "CREF Rome · Physical Review Research", [
  S("hook", "Time itself might be blurry.", "timef", mode="hero", kicker="TIME MIGHT\nBE *BLURRY*", captions=False, ticks=True),
  S("clock", "Imagine a perfect clock. No friction, no errors.", "timef", mode="clock", ticks=True),
  S("rome", "Physicists in Rome say even that clock might never be perfectly precise.", "timef", mode="doubt", kicker="NEVER\n*PERFECT*", at="never"),
  S("theory", "Because of theories where gravity forces quantum particles to pick one state.", "timef", mode="quantum", fx=[["zap", 0.8, .9, .3]]),
  S("jitter", "If they're right, space-time itself jitters.", "timef", mode="jitter", kicker="SPACE-TIME\n*JITTERS*", at="jitters.", slam=True, fx=[["rumble", 0.5, 2, .5]]),
  S("limit", "And that jitter puts a hard limit on how precisely time can be measured.", "timef", mode="limit"),
  S("watch", "Your watch is safe. The effect is far below anything we can measure.", "timef", mode="watch", ticks=True),
  S("loop", "But it means there may be no such thing as an exact moment.", "timef", mode="outro", kicker="NO EXACT\n*MOMENT*", at="exact"),
 ], ("Time Itself Might Be Blurry", "Physicists show that if gravity-driven quantum collapse is real, space-time jitters and even a perfect clock has a precision limit.", ["time", "quantum physics", "physics", "space-time", "science news"])),

 E("venus-moon", "Venus may have eaten its moon", "fire", "NEW · SEP 2026", "UC Riverside · The Astrophysical Journal, Sep 2026", [
  S("hook", "Venus may have eaten its moon.", "venus", mode="hero", kicker="VENUS ATE\nITS *MOON?*", captions=False),
  S("slow", "Venus spins so slowly that one day there lasts 243 Earth days.", "bigStat", stat={"from": 0, "to": 243, "unit": "EARTH DAYS = 1 VENUS DAY", "color": "#ffb347"}),
  S("sim", "A new study simulated moons around it, from half our Moon's mass to ten times more.", "venus", mode="sims"),
  S("crash", "Most of them spiraled inward and crashed.", "venus", mode="crash", kicker="SPIRALED\n*AND CRASHED*", at="crashed.", slam=True, fx=[["explode", 1.3, 1.8, .9]]),
  S("ours", "Our Moon does the opposite. It drifts away about four centimeters every year.", "venus", mode="ours", kicker="*+4 CM* / YEAR", at="four"),
  S("clue", "And here's a clue: about eighty percent of Venus's surface is roughly the same age, as if it was repaved all at once.", "venus", mode="surface", rise=True),
  S("loop", "It's not proof. But if it happened, the evidence is buried under Venus's surface.", "venus", mode="outro", kicker="BURIED\n*EVIDENCE*", at="evidence"),
 ], ("Did Venus Eat Its Own Moon?", "Simulations show moons around slow-spinning Venus would spiral in and crash — which could explain why ~80% of its surface is the same age.", ["venus", "moon", "planets", "astronomy", "space news"])),

 E("new-shrew", "America found a new mammal", "sky", "NEW · DEC 2026", "Journal of Mammalogy, Dec 2026", [
  S("hook", "America just found a new mammal.", "shrew", mode="hero", kicker="A *NEW*\nMAMMAL", captions=False),
  S("first", "It's the first new land mammal discovered in the US in eighty years.", "bigStat", stat={"from": 0, "to": 80, "unit": "YEARS SINCE THE LAST ONE", "color": "#9be15d"}),
  S("tiny", "And it weighs less than a nickel.", "shrew", mode="nickel", kicker="LIGHTER THAN\nA *NICKEL*", at="nickel."),
  S("where", "It lives high in Colorado's San Juan Mountains.", "shrew", mode="mountains", fx=[["wind", 0, 3, .4]]),
  S("nine", "Only nine individuals are known.", "shrew", mode="nine", kicker="ONLY *9*", at="nine", slam=True),
  S("name", "Its name: Sorex miipuvuchi.", "shrew", mode="name", pron={"Sorex": "sˈɔɹɛks", "miipuvuchi": "mˌipuvˈutʃi"}),
  S("loop", "It was in America's backyard the whole time. So what else haven't we found?", "shrew", mode="outro", kicker="WHAT ELSE\n*IS OUT THERE?*", at="else"),
 ], ("America Just Discovered a New Mammal", "Sorex miipuvuchi, a shrew lighter than a nickel from Colorado's San Juan Mountains, is the first new US land mammal in 80 years.", ["new species", "shrew", "colorado", "animals", "science news"])),

 E("bacteria-steel", "Bacteria grew a super material", "steel", "NEW · DEC 2026", "Rice University · Nature Communications", [
  S("hook", "Bacteria grew a material as strong as some metals.", "bact", mode="hero", kicker="GROWN BY\n*BACTERIA*", captions=False),
  S("spin", "Some bacteria naturally spin tiny fibers of cellulose.", "bact", mode="spin"),
  S("tangle", "Normally, those fibers grow in a random tangle.", "bact", mode="tangle", kicker="RANDOM\n*TANGLE*", at="tangle."),
  S("tank", "So scientists put the bacteria in a spinning tank.", "bact", mode="tank", fx=[["hum", 0.2, 3, .4]]),
  S("align", "The flow lined the fibers up as they grew, like combing hair.", "bact", mode="align", kicker="*ALIGNED*", at="lined", slam=True, fx=[["swoosh", 0.8, .6, .5]]),
  S("553", "With boron nitride added, the sheets reached about 553 megapascals of strength.", "bigStat", stat={"from": 0, "to": 553, "unit": "MPa TENSILE STRENGTH", "color": "#7fe8ff"}),
  S("props", "That's in the range of some aluminum alloys. And it's flexible, transparent, and biodegradable.", "bact", mode="sheet", sparkle=True),
  S("loop", "Tomorrow's materials might not be manufactured. They might be farmed.", "bact", mode="outro", kicker="FARMED,\n*NOT MADE*", at="farmed."),
 ], ("Bacteria Grew a Material as Strong as Metal", "Rice University aligned bacterial cellulose fibers in a spinning bioreactor, making sheets up to ~553 MPa — flexible, transparent and biodegradable.", ["bacterial cellulose", "materials science", "bioplastic", "sustainability", "science news"])),

 E("betelgeuse-companion", "Something is moving inside Betelgeuse", "space", "NEW · NOV 2026", "MIT Haystack · The Astronomical Journal, Nov 2026", [
  S("hook", "Something is plowing through Betelgeuse.", "betel", mode="hero", kicker="SOMETHING IN\n*BETELGEUSE*", captions=False, pron={"Betelgeuse": "bˈitəlʤus"}),
  S("huge", "Betelgeuse is so huge that, in place of our Sun, it would swallow the orbit of Mars.", "betel", mode="huge", pron={"Betelgeuse": "bˈitəlʤus"}),
  S("shape", "Radio telescopes noticed its shape kept changing, from round to stretched.", "betel", mode="shape", fx=[["tone", 0.6, 2, .3]]),
  S("cause", "The cause: a hidden companion star, named Siwarha.", "betel", mode="reveal", kicker="*SIWARHA*", at="siwarha.", slam=True, pron={"Siwarha": "sɪwˈɑɹhə"}),
  S("inside", "It orbits so close that it travels through the giant's own atmosphere.", "betel", mode="orbit"),
  S("wake", "Like a boat in water, it leaves a wake behind it.", "betel", mode="wake", kicker="IT LEAVES\nA *WAKE*", at="wake", fx=[["wind", 0.3, 2.5, .4]]),
  S("loop", "It's far too faint to see directly. We only know it's there from the trail it leaves.", "betel", mode="outro"),
 ], ("A Hidden Star Is Plowing Through Betelgeuse", "Radio data from the VLA and ALMA show Betelgeuse's companion Siwarha orbiting inside its atmosphere, leaving a wake like a boat.", ["betelgeuse", "siwarha", "stars", "astronomy", "space news"])),

 E("cave-dna", "DNA on cave walls", "fire", "NEW · DEC 2026", "Max Planck Institute · Nature Communications, Dec 2026", [
  S("hook", "Cave walls remembered who was there.", "cave", mode="hero", kicker="DNA ON\n*CAVE WALLS*", captions=False),
  S("art", "Prehistoric people left art in caves across Spain and Portugal.", "cave", mode="art"),
  S("samples", "Scientists scraped fifty-four tiny samples from those walls.", "cave", mode="scrape", kicker="*54* SAMPLES", at="fifty-four", fx=[["click", 1.0], ["click", 1.3]]),
  S("five", "Five still held real ancient human DNA.", "cave", mode="dna", kicker="ANCIENT\n*HUMAN DNA*", at="human", slam=True),
  S("saliva", "In two, there was no animal DNA at all. Only human, maybe from saliva.", "cave", mode="saliva"),
  S("women", "And three of the five came mostly from women.", "cave", mode="women", kicker="MOSTLY\n*WOMEN*", at="women."),
  S("crust", "Mineral crusts may have helped protect it, like a time capsule.", "cave", mode="crust", sparkle=True),
  S("loop", "So every wall you touch might be keeping a record of you.", "cave", mode="outro"),
 ], ("Ancient Human DNA Was Found on Cave Walls", "Scientists recovered ancient human DNA from 5 of 54 samples taken near rock art in caves in Spain and Portugal.", ["ancient dna", "cave art", "archaeology", "prehistoric", "science news"])),

 E("muscle-robot", "A robot with real muscle", "ocean", "NEW · OCT 2026", "MIT · Advanced Functional Materials, Oct 2026", [
  S("hook", "This robot swims with real muscle.", "robo", mode="hero", kicker="A ROBOT WITH\n*REAL MUSCLE*", captions=False),
  S("grow", "At MIT, engineers grew muscle cells on a gel film thinner than a credit card.", "robo", mode="film"),
  S("light", "The cells were changed so they contract when light hits them.", "robo", mode="light", kicker="LIGHT =\n*CONTRACT*", at="contract", fx=[["zap", 0.8, .9, .3]]),
  S("fins", "Two fins. Flash one with light, and the robot turns.", "robo", mode="turn", kicker="*FLASH* & TURN", at="flash", slam=True),
  S("speed", "Top speed: about four body lengths per minute.", "compare", compare={"items": [{"label": "ROBOT", "value": 4, "text": "4", "color": "#ff6fa8"}, {"label": "OLYMPIAN", "value": 65, "text": "65", "color": "#62f0ff"}], "stagger": 0.6}),
  S("slow", "An Olympic swimmer manages up to sixty-five. So it's slow, for now.", "robo", mode="maze"),
  S("loop", "Part machine, part living tissue, steered by light. And it's just getting started.", "robo", mode="outro", kicker="PART *ALIVE*", at="living"),
 ], ("MIT Built a Robot That Swims With Real Muscle", "MIT grew light-sensitive muscle cells on a thin gel film. Flash a fin with light and the biohybrid robot turns.", ["biohybrid robot", "mit", "robotics", "muscle", "technology news"])),

 E("moon-5-hours", "The Moon formed in 5 hours", "space", "NEW · SEP 2026", "Astrophysical Journal Letters, Sep 2026", [
  S("hook", "The Moon may have formed in five hours.", "moonf", mode="hero", kicker="THE MOON\nIN *5 HOURS*", captions=False),
  S("theia", "Four and a half billion years ago, a Mars-sized world called Theia slammed into Earth.", "moonf", mode="impact", fx=[["explode", 3.2, 1.8, .9]], pron={"Theia": "θˈiə"}),
  S("old", "For decades, models said the debris slowly gathered into the Moon over months or years.", "moonf", mode="disk"),
  S("liquid", "But those models treated rock like a liquid.", "moonf", mode="liquid", kicker="ROCK AS\n*LIQUID?*", at="liquid."),
  S("new", "A new simulation added what was missing: the strength of solid rock.", "moonf", mode="solid", rise=True),
  S("five", "In some runs, an intact Moon was flung into orbit within about five hours.", "moonf", mode="fling", kicker="*5 HOURS*", at="five", slam=True),
  S("loop", "That's shorter than a flight across the Atlantic. The Moon you see tonight began in a single afternoon.", "moonf", mode="outro", kicker="ONE\n*AFTERNOON*", at="afternoon."),
 ], ("The Moon May Have Formed in Just 5 Hours", "New simulations that include rock strength show the giant Theia impact could have flung an intact Moon into orbit within about five hours.", ["moon", "theia", "giant impact", "planetary science", "space news"])),

 E("collapsing-caves", "Caves collapsing upward", "fire", "NEW · NOV 2026", "Communications Earth & Environment, Nov 2026", [
  S("hook", "These trenches are caves collapsing upward.", "trench", mode="hero", kicker="CAVES COLLAPSING\n*UPWARD*", captions=False, fx=[["rumble", 0.5, 2, .5]]),
  S("plain", "Australia's Nullarbor Plain is one of the largest limestone regions on Earth.", "trench", mode="plain", pron={"Nullarbor": "nˈʌləbɔɹ"}),
  S("lines", "Across it run long, straight trenches, up to twenty kilometers long.", "trench", mode="lines", kicker="UP TO *20 KM*", at="twenty"),
  S("river", "But no river made them. There's no sign of flowing water.", "trench", mode="noriver", kicker="*NO* RIVER", at="river"),
  S("scan", "So scientists looked underneath, with drones, boreholes, and geophysics.", "trench", mode="scan", fx=[["beep", 0.8, .2, .3], ["beep", 1.6, .2, .3]]),
  S("below", "Under the trenches: zones of broken rock, lined up with caves.", "trench", mode="below", kicker="HIDDEN\n*CAVES*", at="caves.", slam=True),
  S("slow", "Buried caves are slowly collapsing upward, over millions of years.", "trench", mode="collapse", fx=[["rumble", 0.3, 3, .5]]),
  S("loop", "And similar shapes on Mars could point to caves there, where life might shelter from radiation.", "trench", mode="outro", kicker="CAVES ON\n*MARS?*", at="mars"),
 ], ("These Trenches Are Caves Collapsing Upward", "Straight trenches up to 20 km long across Australia's Nullarbor Plain sit above buried caves slowly collapsing upward over millions of years.", ["nullarbor", "caves", "geology", "australia", "mars"])),

 E("black-hole-split", "Can a black hole split in two?", "space", "NEW · NOV 2026", "Physical Review D, Nov 2026", [
  S("hook", "Can a black hole break in two?", "bhs", mode="hero", kicker="A BLACK HOLE\n*SPLITTING?*", captions=False),
  S("no", "For decades, the answer was a firm no.", "bhs", mode="no", kicker="*NO.*", at="no."),
  S("entropy", "Splitting would lower a black hole's entropy, and physics hates that.", "bhs", mode="entropy"),
  S("loophole", "But a new study found a loophole.", "bhs", mode="loop1", kicker="A *LOOPHOLE*", at="loophole.", slam=True),
  S("spin", "If a black hole spins near its maximum speed, the rules leave a tiny opening.", "bhs", mode="spin", fx=[["wind", 0.2, 3.5, .4]], rise=True),
  S("pants", "Physicists call it a pair of pants. One black hole goes in, two come out.", "bhs", mode="split", kicker="1 IN,\n*2 OUT*", at="two", fx=[["hit", 2.6, 1, .6]]),
  S("search", "Nobody has seen it happen yet, but gamma-ray telescopes could catch the pieces.", "bhs", mode="search"),
  S("loop", "The most unbreakable thing in the universe might not be.", "bhs", mode="outro"),
 ], ("Can a Black Hole Split in Two?", "A new study finds a loophole: black holes spinning near their maximum rate might split — a 'pair of pants' topology.", ["black hole", "physics", "general relativity", "space news", "astrophysics"])),

 E("dino-steak-knives", "Dinosaurs sawed their food", "fire", "NEW · DEC 2026", "University of Reading · Palaeontology, Dec 2026", [
  S("hook", "Meat-eating dinosaurs didn't just bite. They sawed.", "dino", mode="hero", kicker="DINOSAURS\n*SAWED*", captions=False, fx=[["creak", 1.0, 1.5, .4]]),
  S("teeth", "Allosaurus and Velociraptor had flat, curved teeth, serrated on both edges.", "dino", mode="teeth"),
  S("machine", "To test them, scientists built a machine: the DinoSAW.", "dino", mode="machine", kicker="THE *DINOSAW*", at="dinosaw.", slam=True, pron={"DinoSAW": "dˈaɪnoʊsˌɔ"}, fx=[["hum", 0.4, 2.5, .4]]),
  S("gel", "It cut into gel that behaves like flesh, with a replica tooth.", "dino", mode="gel"),
  S("force", "A straight bite needed about twenty-one newtons. A backward pull, only fourteen.", "compare", compare={"items": [{"label": "BITE", "value": 21.4, "text": "21 N", "color": "#ff6f6f", "dec": 0}, {"label": "PULL", "value": 14, "text": "14 N", "color": "#ffd84d", "dec": 0}], "stagger": 1.6}),
  S("why", "Pulling back lets both serrated edges cut, so it takes about a third less force.", "dino", mode="pull", kicker="*⅓* LESS FORCE", at="third"),
  S("loop", "So they likely used their S-shaped necks to rip backward, just like eagles and Komodo dragons today.", "dino", mode="outro"),
 ], ("Meat-Eating Dinosaurs Sawed Their Food", "Using a machine called the DinoSAW, scientists showed a backward pull of a serrated theropod tooth needs about a third less force than a bite.", ["dinosaurs", "allosaurus", "velociraptor", "paleontology", "science news"])),

 E("lava-sunscreen", "A planet with sunscreen", "fire", "NEW · OCT 2026", "University of Birmingham · The Astronomical Journal, Oct 2026", [
  S("hook", "This planet wears sunscreen.", "lava", mode="hero", kicker="A PLANET WITH\n*SUNSCREEN*", captions=False),
  S("world", "TOI-561 b is a rocky lava world. A year there lasts less than eleven hours.", "lava", mode="orbit", pron={"TOI-561": "tˈi ˈoʊ ˈaɪ fˈaɪv sˈɪksti wˈʌn"}),
  S("lost", "It's so close to its star that it should have lost its atmosphere billions of years ago.", "lava", mode="strip", fx=[["wind", 0.4, 3, .5]]),
  S("cool", "But when astronomers measured it, its dayside was far cooler than predicted.", "lava", mode="thermal", kicker="TOO\n*COOL*", at="cooler"),
  S("clouds", "The explanation: a thick atmosphere, with clouds made of rock.", "lava", mode="clouds", kicker="CLOUDS\nMADE OF *ROCK*", at="rock.", slam=True),
  S("reflect", "Those clouds reflect about seventy-five percent of the starlight before it reaches the surface.", "bigStat", stat={"from": 0, "to": 75, "suffix": "%", "unit": "OF STARLIGHT REFLECTED", "color": "#ffd27a"}),
  S("loop", "A shield of floating stone, on a planet made of lava.", "lava", mode="outro"),
 ], ("This Lava Planet Wears Sunscreen Made of Rock", "TOI-561 b, a lava world 280 light-years away, kept a thick atmosphere with silicate clouds that reflect about 75% of its starlight.", ["toi-561 b", "exoplanet", "lava planet", "astronomy", "space news"])),

 E("sixth-dwarf", "A possible sixth dwarf planet", "space", "NEW · NOV 2026", "Harvard & Smithsonian CfA · Rubin Observatory", [
  S("hook", "Our solar system may have a new dwarf planet.", "dwarf", mode="hero", kicker="A NEW\n*DWARF PLANET?*", captions=False),
  S("found", "In October, an astronomer spotted something moving in Rubin Observatory data.", "dwarf", mode="detect", fx=[["beep", 1.8, .2, .4]]),
  S("size", "It's roughly a thousand kilometers wide, and farther out than Pluto.", "dwarf", mode="size", kicker="*≈1,000 KM*", at="thousand"),
  S("why", "So why did nobody see it? It was hiding in front of the Milky Way.", "dwarf", mode="hide", kicker="HIDING IN\n*THE MILKY WAY*", at="milky", slam=True),
  S("stars", "Countless background stars buried its faint movement.", "dwarf", mode="stars"),
  S("back", "Once they knew where to look, they found it in images going back to 2016.", "dwarf", mode="track", kicker="SEEN SINCE\n*2016*", at="2016."),
  S("sixth", "If confirmed, it'll be the sixth recognized dwarf planet.", "dwarf", mode="lineup", sparkle=True),
  S("loop", "And it's probably not the last one hiding out there.", "dwarf", mode="outro"),
 ], ("Our Solar System May Have a New Dwarf Planet", "2026 ED138, about 1,000 km wide and beyond Pluto, hid against the crowded Milky Way until Rubin Observatory data revealed it.", ["dwarf planet", "2026 ed138", "rubin observatory", "pluto", "space news"])),

 E("mars-hot-south", "Mars has a hot secret", "fire", "NEW · AUG 2026", "Caltech · Nature, Aug 2026", [
  S("hook", "Mars has a hot secret.", "mars", mode="hero", kicker="MARS IS\n*HOT INSIDE*", captions=False),
  S("dead", "Mars looks dead. Cold, dusty, frozen.", "mars", mode="dead", fx=[["wind", 0, 3, .4]]),
  S("track", "But scientists tracked tiny changes in the speed of three orbiting spacecraft, over decades.", "mars", mode="probes", fx=[["beep", 1.0, .2, .3], ["beep", 2.2, .2, .3]]),
  S("flex", "As the Sun's gravity squeezes Mars, the planet flexes, and that nudges the spacecraft.", "mars", mode="flex"),
  S("hot", "The result: its southern interior is 200 to 400 degrees Celsius hotter than the north.", "mars", mode="heat", kicker="*+400°C*\nIN THE SOUTH", at="200", slam=True),
  S("molten", "It may even be partly molten.", "mars", mode="molten", fx=[["rumble", 0.2, 2, .5]]),
  S("split", "Mars already looks split in two: low northern plains, high southern highlands.", "mars", mode="split"),
  S("loop", "That buried heat might be why the planet looks like two different worlds.", "mars", mode="outro", kicker="TWO\n*WORLDS*", at="worlds."),
 ], ("Mars Is Hiding Heat Under Its South", "Decades of spacecraft tracking show Mars' southern interior is 200–400°C hotter than the north and may be partly molten.", ["mars", "planetary science", "nasa", "space news", "geology"])),

 E("planet-x2", "A hidden planet twice Earth's mass", "space", "NEW · NOV 2026", "Monthly Notices of the RAS, Nov 2026", [
  S("hook", "There may be a planet we've never seen.", "px2", mode="hero", kicker="A *HIDDEN*\nPLANET", captions=False),
  S("orbits", "Far beyond Neptune, icy worlds move in strange, stretched, tilted orbits.", "px2", mode="orbits"),
  S("pull", "Something seems to be pulling on them.", "px2", mode="pull", kicker="SOMETHING\n*PULLING*", at="pulling"),
  S("sim", "Astronomers ran 4.5 billion years of solar system history in a computer.", "px2", mode="sim", fx=[["riser", 0.4, 2.5, .4]]),
  S("match", "The best match? A planet about twice the mass of Earth, still out there.", "px2", mode="reveal", kicker="*2×* EARTH", at="twice", slam=True),
  S("dark", "So far away that sunlight barely reaches it, it would be almost invisible to telescopes.", "px2", mode="dark"),
  S("loop", "No one has seen it yet. But if it's real, our solar system had nine planets all along.", "px2", mode="outro", kicker="*9* PLANETS?", at="nine"),
 ], ("A Hidden Planet May Be Lurking Beyond Neptune", "Simulations of 4.5 billion years suggest a 'Planet X2' about twice Earth's mass could explain the strange orbits beyond Neptune.", ["planet x", "planet nine", "solar system", "neptune", "space news"])),

 E("pristine-galaxy", "A galaxy almost pure Big Bang", "space", "NEW · DEC 2026", "Gemini South · Nature, Dec 2026", [
  S("hook", "This galaxy is almost pure Big Bang.", "pristine", mode="hero", kicker="ALMOST PURE\n*BIG BANG*", captions=False),
  S("forged", "Almost every atom heavier than helium was forged inside stars.", "pristine", mode="forge"),
  S("first", "So the first galaxies should be nearly pure hydrogen and helium.", "pristine", mode="hhe"),
  S("found", "Now a telescope in Chile has found one, by accident.", "pristine", mode="found", kicker="BY\n*ACCIDENT*", at="accident.", slam=True),
  S("shadow", "It showed up as a shadow, absorbing light from a quasar far behind it.", "pristine", mode="shadow"),
  S("carbon", "It has about eleven thousand times less carbon than our solar system.", "bigStat", stat={"from": 0, "to": 11000, "suffix": "×", "unit": "LESS CARBON", "color": "#9fc8ff"}),
  S("stars", "It may have fewer than ten thousand stars. Our galaxy has hundreds of billions.", "pristine", mode="stars"),
  S("loop", "Looking at it is like seeing the universe before it learned to cook.", "pristine", mode="outro"),
 ], ("Astronomers Found a Galaxy Made of Almost Pure Big Bang", "UMP-DLA-1, seen 1.1 billion years after the Big Bang, has about 11,000x less carbon than our solar system and fewer than 10,000 stars.", ["galaxy", "big bang", "early universe", "astronomy", "space news"])),
]

ORDER = [e["slug"] for e in EPISODES]

if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    for e in EPISODES:
        d = os.path.join(here, e["slug"]); os.makedirs(d, exist_ok=True)
        spec = {"slug": e["slug"], "title": e["title"], "theme": e.get("theme", "default"), "voice": VOICE, "music": "mystery",
                "tag": e["tag"], "source": e["source"], "scenes": e["scenes"]}
        json.dump(spec, open(os.path.join(d, "spec.json"), "w"), indent=1, ensure_ascii=False)
    print(len(EPISODES), "specs written")
