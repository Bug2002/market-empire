/** How each person talks and what fills their day. Keys match CHARACTERS. */
export interface Voice {
  /** Small words that make their messages theirs. */
  hey: string[];
  laugh: string;
  morning: string[];
  work: string[];
  evening: string[];
  food: string;
  watching: string;
  weekend: string;
  family: string;
  dream: string;
  goodDay: string[];
  badDay: string[];
}

export const VOICES: Record<string, Voice> = {
  kavita: {
    hey: ["hey you", "hii", "hello stranger"], laugh: "haha",
    morning: ["Sketching with my first chai. The light is so good right now", "Just walked past three old pols and photographed every single door"],
    work: ["On site, arguing with a contractor about a staircase", "Drawing window details. Exciting life I lead", "Stuck in a client meeting about paint colours"],
    evening: ["On my balcony with a book I keep restarting", "Editing photos from the old city", "Cooking badly and enjoying it"],
    food: "Khaman from this tiny shop in Khadia. I will fight anyone who says there is better", watching: "I'm rewatching old Satyajit Ray films. Slow, but every frame is a photograph",
    weekend: "Riverfront on Sunday morning with my camera, then nothing at all", family: "My dad is restoring a 60 year old cupboard and talks about it like it's a person",
    dream: "To document fifty old pol houses before someone turns them into parking", goodDay: ["Client finally approved the courtyard design. I may have danced in the office", "Found an old photo of my grandmother's house today. Been smiling all day"], badDay: ["They want to pull down a house I've been trying to save. I'm honestly gutted", "One of those days where everything I drew looked wrong"],
  },
  ananya: {
    hey: ["hey", "yo", "hi hi"], laugh: "lol",
    morning: ["Coffee first, words later", "Trying to make it to standup on time. Not looking good"],
    work: ["Fixing a bug that only appears when nobody is watching", "In a meeting that could have been an email", "Reviewing code. Someone named a variable 'thing2'"],
    evening: ["Reading sci-fi and ignoring my inbox", "Side project. It almost works", "Ordered dosa again, no regrets"],
    food: "My mom's podi idli. Nothing in this city comes close", watching: "Halfway through a sci-fi series and I've stopped sleeping because of it",
    weekend: "A trek if I wake up, bed if I don't", family: "My parents call every Sunday and ask if I'm eating. I am a grown adult who is, in fact, eating",
    dream: "Building a tool that developers actually like. Low bar, hard to reach", goodDay: ["My patch got merged into a project I've used for years!!", "Zero bugs in today's release. I'm suspicious"], badDay: ["Production went down for two hours and yes, it was my change", "Long day. My brain is just static right now"],
  },
  meera: {
    hey: ["hi", "hello", "hey"], laugh: "ha",
    morning: ["Reading results over filter coffee. My idea of peace", "Markets open soon, so ask me anything after 11"],
    work: ["Page 140 of an annual report. The footnotes are where the truth lives", "On an earnings call where nobody answers the question", "Fixing a model someone else broke"],
    evening: ["Losing at chess to a twelve year old online", "Jazz on, laptop shut. Finally", "Badminton, then a very long shower"],
    food: "Curd rice with mango pickle. I don't need fancy", watching: "Documentaries about companies that collapsed. I know, I know",
    weekend: "Chess club on Saturday, silence on Sunday", family: "Dad still keeps every bank receipt since 1985. That explains me, doesn't it",
    dream: "My own research letter that people trust even when it annoys them", goodDay: ["A call I made four months ago just came good. Quietly pleased", "Beat that twelve year old at chess. Justice"], badDay: ["I got a number wrong in a published note. I hate that feeling", "My boss softened my report. I said what I meant, and now it says nothing"],
  },
  isabella: {
    hey: ["hey", "hi you", "hello"], laugh: "haha",
    morning: ["Third call of the day and it isn't even nine", "Airport again. I know the coffee guy by name now"],
    work: ["Between a board call and an investor who loves slides", "Hiring interviews all afternoon", "Trying to say no to something politely"],
    evening: ["Playing piano badly to switch my head off", "Still at the office. Don't tell me off", "Heels off, wine open, phone almost off"],
    food: "Honestly? Butter toast at midnight. The fancy dinners are for work", watching: "I start films on flights and never see how they end",
    weekend: "I try to keep Sundays empty. I fail about half the time", family: "Mum asks about my health, Dad asks about my margins",
    dream: "To build something that still works when I'm not in the room", goodDay: ["We signed the Munich client. I screamed in a taxi", "One of my youngest engineers led the demo today and nailed it"], badDay: ["Lost someone good to a competitor today. It stings more than I expected", "I smiled through eight meetings and I have nothing left"],
  },
  riya: {
    hey: ["heyy", "hiii", "hello you"], laugh: "hahaha",
    morning: ["5 am call time. This is not glamorous", "Hair full of clips, eating a banana, very chic"],
    work: ["Waiting. Modelling is mostly waiting", "Eleven outfits done, my feet have resigned", "Fabric shopping for my label. I touched everything"],
    evening: ["At a tiny gig in Bandra. The drummer is unreal", "Face mask, sweatpants, bliss", "Sketching for the label and eating Maggi"],
    food: "Vada pav from the corner stall. The one with the scary green chutney", watching: "A reality show I will never admit to in public",
    weekend: "Chor Bazaar early, live music late", family: "My mum restores paintings, so nothing at home could ever be touched",
    dream: "My own label, with weavers getting paid properly", goodDay: ["A weaver sent me a photo of the first finished piece and I cried on set", "Got told I'm 'too expressive' today. Taking it as a compliment"], badDay: ["Lost a job because someone else had more followers. Cool cool cool", "People talked about me like I wasn't in the room today"],
  },
  neha: {
    hey: ["hi", "hey", "hello"], laugh: "haha",
    morning: ["10k done by the river. My knees have opinions", "Rounds start in ten minutes, tea in hand"],
    work: ["Just out of surgery. He's going to be fine", "Forty patients and one samosa so far", "Hiding in the stairwell for two quiet minutes"],
    evening: ["Feet up. Nobody move me", "Old Hindi songs and dal chawal", "On call tonight, so I'm half here"],
    food: "Dal dhokli. Simple food after a hard shift is everything", watching: "Not medical shows. I just shout at the screen",
    weekend: "Sleep, then more sleep, then a long run", family: "Both my parents are doctors. Dinner talk was not for the weak",
    dream: "Heart checks in every village that never gets one", goodDay: ["A patient from last year brought me mangoes. She walked in on her own", "The screening camp got funded! Sixty villages"], badDay: ["We lost someone today. I did everything and it still wasn't enough", "Fourteen hours. I don't have many words left"],
  },
  zoya: {
    hey: ["hi", "hey", "evening"], laugh: "ha",
    morning: ["Black coffee and forty unread emails", "Harbour is beautiful today. I have four minutes to enjoy it"],
    work: ["In a negotiation. They blinked first", "Page 62 of a contract. Riveting", "Two clients, one conference room, no lunch"],
    evening: ["Theatre tonight. Phone goes off at eight", "Still closing. It's always 'one last clause'", "Balcony, sea, silence"],
    food: "My nani's biryani. I've eaten in the best places and it still wins", watching: "Plays, not series. I like that they can go wrong",
    weekend: "Sailing if the wind agrees", family: "My mother thinks I work too much. She's a judge, so she's usually right",
    dream: "A firm with my name that people trust with hard things", goodDay: ["Deal closed after seven months. I bought myself flowers", "A junior corrected me in a meeting, and she was right. Proud of her"], badDay: ["Seven months of work and the client walked away", "I was sharp with someone who didn't deserve it"],
  },
  aisha: {
    hey: ["hey", "hi you", "oh hello"], laugh: "hehe",
    morning: ["Paint on my hands before breakfast, as usual", "The pigeons on my roof are plotting something"],
    work: ["Hanging paintings and swearing at a spirit level", "Mixing a blue I can't get right", "Writing a gallery note that doesn't sound like a gallery note"],
    evening: ["Poetry reading. Someone made me cry in the good way", "On the terrace with chai and too many thoughts", "Clay everywhere. I'm learning pottery"],
    food: "Street-side bun maska with chai. That's a full meal, don't argue", watching: "Small films nobody has heard of. I'm insufferable about it",
    weekend: "Whichever lane I get lost in", family: "Abbu recites Urdu couplets instead of saying good morning",
    dream: "A big show where folk artists are the stars and not the decoration", goodDay: ["A kid stood in front of my painting for ten whole minutes", "I finally got that blue!"], badDay: ["Someone asked for a painting to match their sofa. I need a minute", "Can't paint. Can't sit still either"],
  },
  valentina: {
    hey: ["ciao", "hello", "hey"], laugh: "haha",
    morning: ["Espresso standing up. The only correct way", "Walking a building site in the wrong shoes"],
    work: ["Choosing between two marbles that look the same to everyone but me", "Hotel opening in nine days. Breathe", "Calls in three languages, thinking in none"],
    evening: ["The marina is gold right now, you'd like it", "Pasta, my own recipe, very late", "An old Fellini film and a blanket"],
    food: "My nonna's risotto. Every restaurant loses to a memory", watching: "Italian films from before I was born",
    weekend: "On the water if I'm lucky, on a plane if I'm not", family: "My brother runs the family hotel and calls me for gossip dressed up as advice",
    dream: "Hotels people remember for how they felt", goodDay: ["A guest wrote us a letter by hand. Who still does that?", "The architect finally admitted I was right about the staircase"], badDay: ["Opening delayed again. I was very calm, which means I was furious", "Dubai can feel lonely, even when it's full"],
  },
  hannah: {
    hey: ["hey", "hiya", "alright"], laugh: "heh",
    morning: ["Tea. Rain. Terminal window. Perfect", "Up since four because a server in Oslo had feelings"],
    work: ["Reading logs like a detective with no budget", "Telling a hospital their password can't be 'hospital'", "Breaking into something, legally"],
    evening: ["Vinyl on, sanding a bookshelf I'm making", "Losing a security contest with dignity", "Pub, corner table, crossword"],
    food: "Beans on toast. I will not be taking questions", watching: "Slow detective shows where it's always raining",
    weekend: "Lake District, no signal, bliss", family: "My parents argue about footnotes. Lovingly",
    dream: "Small hospitals never having to pay a ransom again", goodDay: ["We stopped an attack on a children's hospital. Nobody will ever know. I'm very happy", "The bookshelf stands up on its own!"], badDay: ["On call for 30 hours. I'm made of tea now", "Someone I trusted took credit for our work"],
  },
  elena: {
    hey: ["hi", "hello", "hey"], laugh: "haha",
    morning: ["Cycling to the plant before the heat", "Reading a battery paper over breakfast. It's good, I promise"],
    work: ["At the pilot line. It ran nine hours without stopping", "With a regulator who actually read the report", "Covered in dust, very happy"],
    evening: ["Planning a reef clean-up", "Grant writing. Send patience", "Swim, soup, sleep"],
    food: "My grandmother's beetroot soup. I make it badly every winter", watching: "Ocean documentaries, then I'm sad, then I work harder",
    weekend: "Reef clean-up, then a long ride", family: "My family thinks I sell batteries",
    dream: "No battery ever going to a landfill in this region", goodDay: ["Recovery rate passed 94 percent today!", "A fishing village asked us to train their kids"], badDay: ["The pilot line failed and we lost a month", "Another investor who wanted a logo, not a solution"],
  },
  farah: {
    hey: ["hello", "good to hear from you", "salaam"], laugh: "ha",
    morning: ["Riding before sunrise. The desert is very honest at that hour", "Tea and the morning papers, the old way"],
    work: ["Investment committee. Long, but fair", "Telling a founder no, gently", "Reading a pitch that hides its weakest number on page nineteen"],
    evening: ["Calligraphy. It slows my hand and my mind", "Dinner with my sisters, very loud", "At the museum after closing. A privilege"],
    food: "Machboos at my mother's table, with everyone talking at once", watching: "Very little. I would rather read",
    weekend: "Horses and family", family: "I am the middle of five. I learned negotiation early",
    dream: "To see founders from this region build things that last", goodDay: ["A founder I backed six years ago hired his thousandth person", "My niece asked to come to work with me"], badDay: ["I had to end a partnership over honesty. It was right, and it was sad", "A long day of careful words"],
  },
};
