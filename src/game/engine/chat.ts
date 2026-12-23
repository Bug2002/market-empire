import type { GameState, NpcState } from "../types";
import { CHARACTER_MAP } from "../data/characters";
import { VOICES } from "../data/voices";
import { getDayOfWeek } from "../utils";
import { rand } from "./core";

/** Written replies chosen by what the player said, who is answering, how close they are and the time of day. */

export interface ChatResult {
  bubbles: string[];
  affection: number;
  trust: number;
  respect: number;
  tension: number;
  trait?: string;
}

type Mood = "stranger" | "friend" | "partner" | "work";
const moodOf = (id: string, n: NpcState): Mood => (!CHARACTER_MAP[id].romanceCapable ? "work" : n.stage >= 4 ? "partner" : n.stage >= 2 ? "friend" : "stranger");

const INTENTS: [string, RegExp][] = [
  ["insult", /\b(stupid|idiot|ugly|shut up|hate you|useless|bitch|pagal|bakwas|dumb)\b/],
  ["sexual", /\b(sex|sexy|nude|nudes|naked|boobs?|horny|hot pic|make love|sleep with (me|you)|in bed with)\b/],
  ["sorry", /\b(sorry|apolog|my fault|forgive|maaf)/],
  ["awake", /\b(awake|still up|can'?t sleep)\b/],
  ["night", /\b(good ?night|gn|sleep well|going to (bed|sleep)|sweet dreams|shubh ratri)\b/],
  ["bye", /\b(bye|gotta go|talk later|ttyl|see you|see ya|catch you later)\b/],
  ["love", /\b(i love you|love you|luv u|i like you|have feelings|crush on you|pyaar|falling for you)\b/],
  ["miss", /\b(miss(ed)? (you|u)|thinking (of|about) you)\b/],
  ["meet", /\b(meet|coffee|dinner|lunch|date|movie together|go out|hang ?out|milte|see you tonight|free (today|tonight|tomorrow|this weekend))\b/],
  ["sad", /\b(sad|tired|stress|stressed|lonely|depress|upset|bad day|worried|anxious|cry|crying|hurt|failed|lost (money|my)|exhausted|not (good|ok|okay|well|great)|sick|ill|hospital|passed away|died)\b/],
  ["news", /\b(got (the|a) job|promot|passed|won|bought (a|my)|profit|good news|finally|i did it|selected|engaged|started my)\b/],
  ["howare", /\b(how are (you|u)|how r u|how('?s| is) (it going|life|everything|your day|ur day)|how have you been|kaise ho|kaisi ho|kem cho|how was your day|you ok|are you (ok|okay|well))\b/],
  ["doing", /\b(what('?re| are)? (you|u) (doing|up to)|wyd|what's up|whats up|sup|wassup|kya kar rahi)\b/],
  ["compliment", /\b(beautiful|pretty|cute|gorgeous|lovely|nice (pic|photo|smile)|amazing|smart|you look|stunning|proud of you|sundar)\b/],
  ["thanks", /\b(thank|thanks|thx|appreciate|shukriya|dhanyavaad)/],
  ["money", /\b(i('?m| am) rich|crore|lakh|billion|my (car|villa|penthouse)|lambo|bank balance|net worth)\b/],
  ["family", /\b(your (family|mom|mother|dad|father|parents|brother|sister))\b/],
  ["food", /\b(food|eat|ate|eating|hungry|cook|dinner|lunch|breakfast|favou?rite dish|biryani|pizza|chai|coffee)\b/],
  ["watch", /\b(movie|film|series|netflix|music|song|book|reading|watch(ing)?)\b/],
  ["weekend", /\b(weekend|sunday|saturday|free time|hobb(y|ies)|for fun)\b/],
  ["dream", /\b(dream|goal|ambition|future|five years|want in life)\b/],
  ["job", /\b(your (work|job|office|company|project)|how('?s| is) work)\b/],
  ["market", /\b(market|stock|share|trading|invest|crypto|bitcoin|startup|business)\b/],
  ["laugh", /\b(haha+|lol|lmao|hehe|rofl|funny|joke)\b|😂|🤣/],
  ["hello", /^(hi+|hey+|hello+|yo|namaste|hola|good (morning|evening|afternoon)|gm)\b/],
  ["yes", /^(yes|yeah|yep|ya|sure|ok|okay|haan|of course|definitely|true)\b/],
  ["no", /^(no|nope|nah|not really|nahi)\b/],
];

/** Things worth remembering, with the question to ask on another day. */
const FACTS: [RegExp, (m: RegExpMatchArray) => [string, string, string]][] = [
  [/\bmy (mom|mother|dad|father|brother|sister|grandmother|grandfather|dog|cat|friend|wife|son|daughter)\b.*\b(sick|ill|hospital|unwell|operation|surgery|not well|fever)\b/, (m) => [m[1], `your ${m[1]} is unwell`, `How is your ${m[1]} doing now? I kept thinking about it`]],
  [/\b(exam|interview|presentation|test|match|flight|surgery)\b.*\b(tomorrow|today|tonight|next week|monday|soon|coming)\b/, (m) => [m[1], `you have a ${m[1]} coming up`, `So how did the ${m[1]} go? Tell me everything`]],
  [/\bmy (boss|landlord|neighbour|manager|colleague)\b/, (m) => [m[1], `your ${m[1]}`, `Is your ${m[1]} still giving you trouble?`]],
  [/\bi (?:really )?(?:love|like|enjoy|play) (?!you\b|u\b)([a-z ]{3,24})/, (m) => [m[1].trim(), `you like ${m[1].trim()}`, `Random, but I saw something about ${m[1].trim()} today and thought of you`]],
  [/\bi(?:'m| am) from ([a-z]{3,20})/, (m) => [m[1], `you are from ${m[1]}`, `Do you ever miss ${m[1][0].toUpperCase() + m[1].slice(1)}?`]],
];

function daypart(s: GameState): "night" | "morning" | "work" | "evening" {
  const h = s.minuteOfDay / 60;
  const weekend = getDayOfWeek(s) % 6 === 0;
  return h < 6.5 ? "night" : h < 10 ? "morning" : h < 18.5 && !weekend ? "work" : h < 18.5 ? "morning" : "evening";
}

/** Nobody answers between 00:30 and 06:30, unless they are your partner and it matters. */
export const isAsleep = (s: GameState) => s.minuteOfDay >= 30 && s.minuteOfDay < 390;

export function replyTo(s: GameState, id: string, raw: string): ChatResult {
  const n = s.npcs[id];
  const v = VOICES[id];
  const def = CHARACTER_MAP[id];
  const mood = moodOf(id, n);
  const text = raw.toLowerCase().trim();
  const name = s.playerName.split(" ")[0];
  const said = (n.said ??= []);
  const pick = (options: string[]) => {
    const fresh = options.filter((o) => !said.includes(o));
    const from = fresh.length ? fresh : options;
    const line = from[Math.floor(rand(s) * from.length)];
    said.push(line);
    if (said.length > 40) said.splice(0, said.length - 40);
    return line;
  };
  const r: ChatResult = { bubbles: [], affection: 1.2, trust: 0.8, respect: 0.4, tension: 0 };
  const say = (...options: string[]) => r.bubbles.push(pick(options));
  const by = (o: Partial<Record<Mood, string[]>> & { friend: string[] }) => say(...(o[mood] ?? o.friend));
  const now = () => pick(daypart(s) === "morning" ? v.morning : daypart(s) === "work" ? v.work : v.evening);

  // Remember what they were told
  let learned: string | null = null;
  for (const [re, make] of FACTS) {
    const m = text.match(re);
    if (!m) continue;
    const [key, note, ask] = make(m);
    const facts = (n.facts ??= []);
    const old = facts.findIndex((f) => f.key === key);
    if (old >= 0) facts.splice(old, 1);
    facts.unshift({ key, note, ask, day: s.day, asked: false });
    facts.length = Math.min(facts.length, 12);
    learned = key;
    break;
  }

  const intent = INTENTS.find(([, re]) => re.test(text))?.[0] ?? (text.endsWith("?") ? "question" : "talk");
  const lastAsked = n.asked;
  n.asked = undefined;
  const askBack = (topic: string, ...options: string[]) => {
    n.asked = topic;
    say(...options);
  };

  switch (intent) {
    case "insult":
      Object.assign(r, { affection: -6, trust: -6, respect: -5, tension: 14 });
      by({ stranger: ["Wow. Ok. Not talking to you like this", "And that's my cue to leave"], friend: ["That hurt, actually", "Don't talk to me like that. I mean it"], partner: ["You don't get to speak to me like that. We'll talk when you've calmed down", "I'm putting my phone away now"], work: ["That is not how I speak with people. Let's stop here", "I'll assume that was a bad moment. Please don't repeat it"] });
      break;
    case "sexual":
      if (mood === "partner" && n.stage >= 5) {
        r.affection = 0.5;
        say("Haha, not over text 🙈 Come see me instead", `${name}! I'm in public. Behave`, "Some things are better in person, you know");
      } else {
        Object.assign(r, { affection: -7, trust: -8, respect: -7, tension: 15 });
        by({ stranger: ["No. Please don't message me like that", "We barely know each other. That's not okay"], friend: ["Ok no. That made me uncomfortable", "I thought we were friends. Don't do that"], partner: ["Slow down. I'm not there yet, and I need you to respect that"], work: ["That is completely inappropriate. If it happens again I will block you"] });
      }
      break;
    case "sorry":
      Object.assign(r, { trust: 2.5, tension: -10 });
      if (n.tension >= 8) by({ friend: ["Thank you for saying it. I was hurt, but I'm glad you said something", "Ok. I needed to hear that. Let's move on"], partner: ["Come here. I don't like fighting with you", "I'm sorry too. I was sharp"], work: ["Appreciated. Consider it forgotten"] });
      else say("Sorry for what? We're fine", "You don't need to apologise to me for that", `${v.laugh} relax, it's all good`);
      break;
    case "awake": say("Yes, sadly. Why are you up?", "Wide awake. What's on your mind?"); break;
    case "night":
      by({ friend: ["Night! Don't scroll for another hour, I know you", "Sleep well. Talk tomorrow?"], partner: ["Goodnight love. Dream of something nice", "Night ❤️ text me when you wake up"], stranger: ["Good night!", "Night, sleep well"], work: ["Good night. Rest properly"] });
      break;
    case "bye":
      say("Ok, talk soon!", "Go, go. Tell me how it goes", "Bye! Eat something");
      break;
    case "love":
      if (mood === "partner") { r.affection = 3; say(n.stage >= 5 ? "I love you too. There, I said it first today" : "You're making me smile at my phone like an idiot", "I like you a lot. More than I planned to, honestly", "Say that again when I see you"); }
      else if (mood === "work") { r.tension = 6; say("You're kind, but I keep this friendship professional, and I'd like it to stay that way"); }
      else if (n.affection >= 24 && n.trust >= 18) { r.affection = 2; say("Oh. Ok. I wasn't expecting that... I think I like you too", "You can't just say that at this hour. Ask me properly, in person"); }
      else { Object.assign(r, { affection: -0.5, tension: 3 }); say("That's sweet, but we're still getting to know each other. Let's not rush", "Slow down a little? I like talking to you. Let's start there"); }
      break;
    case "miss":
      by({ stranger: [`${v.laugh} you barely know me`, "Smooth. But thank you"], friend: ["Aw. We should fix that and meet soon", "I was wondering where you went"], partner: ["Miss you more. It's been a long day without you", "Then stop texting and come over"], work: ["Kind of you. Let's catch up when I'm in town"] });
      break;
    case "meet":
      by({ stranger: ["Maybe! Somewhere public and with good chai", "Let me see how this week goes. Ask me again?"], friend: ["Yes please. You pick the place, I'll be ten minutes late", "I'd like that. Something simple?"], partner: ["Yes. I don't even need to check my calendar", "Only if you're not looking at charts the whole time"], work: ["Happy to. A coffee between meetings works best for me"] });
      r.bubbles.push("Send me the plan");
      break;
    case "sad": {
      Object.assign(r, { trust: 2.2, affection: 1.6, trait: "honesty" });
      if (learned) say(`Oh no. I'm sorry about your ${learned}`, "That's really hard. I'm sorry");
      else by({ friend: ["Oh no, what happened?", "Hey. Do you want to talk about it, or should I distract you?"], partner: ["Come here. Tell me everything", "I'm calling you in five minutes, pick up"], stranger: ["I'm sorry, that sounds rough. Are you ok?"], work: ["I'm sorry to hear that. Take the time you need"] });
      askBack("sad", "Have you eaten something at least?", "Since when has it been like this?", "Is someone with you?");
      break;
    }
    case "news":
      Object.assign(r, { affection: 2, respect: 1.2 });
      by({ friend: ["WAIT. Really?! That's so good", "Look at you! I'm so happy for you"], partner: ["I knew it. I'm so proud of you", "We are celebrating tonight, no arguments"], stranger: ["Oh nice, congratulations!"], work: ["Well earned. Congratulations"] });
      askBack("news", "How did it happen? Tell me properly", "Who did you tell first?", "So how are you going to celebrate?");
      break;
    case "howare": {
      const day = ((n.birthdayDay * 7 + s.day * 13) % 5) - 1; // each person has their own good and bad days
      if (day <= 0) { say(...v.badDay); if (mood !== "stranger") say("Anyway. Better now that you asked", "Sorry, didn't mean to unload"); }
      else if (day === 3) say(...v.goodDay);
      else say("Pretty good! Tired in a nice way", "Can't complain. Well, I can, but I won't", "I'm okay. A normal day, which I like");
      askBack("howare", "And you? The real answer, please", "How about you?", "What about your day?");
      break;
    }
    case "doing":
      r.bubbles.push(now());
      askBack("doing", "You?", "What are you up to?", "Why, are you bored?");
      break;
    case "compliment":
      r.affection = 1.8;
      by({ stranger: ["Thank you! That's nice of you", `${v.laugh} okay, thank you`], friend: ["Stop, I'm blushing. Don't stop", "Who taught you to say things like that?"], partner: ["You're not so bad yourself", "Keep talking, I'm listening"], work: ["Thank you, that's kind"] });
      break;
    case "thanks":
      Object.assign(r, { trust: 1.4, trait: "kindness" });
      say("Anytime. I mean it", "Of course! That's what I'm here for", "Don't thank me, just owe me a chai");
      break;
    case "money":
      if (def.wealthAffinity >= 0.1) { r.respect = 0.8; say("Impressive. And what do you do with it that makes you happy?"); }
      else { Object.assign(r, { affection: -1.5, trust: -1, respect: -1.5, trait: "boastful" }); say("Good for you. But you know I didn't ask, right?", `${v.laugh} ok big shot. Tell me something that isn't a number`, "Money talk again? I liked the story about your day more"); }
      break;
    case "family": say(v.family); askBack("family", "Are you close to yours?", "What's your family like?"); break;
    case "food": say(v.food); askBack("food", "What did you eat today?", "What's your comfort food?"); break;
    case "watch": say(v.watching); askBack("watch", "What about you, anything good lately?", "Recommend me something"); break;
    case "weekend": say(v.weekend); askBack("weekend", "What about yours?", "Any plans?"); break;
    case "dream": Object.assign(r, { trust: 1.4, trait: "curiosity" }); say(v.dream); askBack("dream", "What about you? Not the money answer, the real one", "What would you do if you never had to work?"); break;
    case "job": r.bubbles.push(pick(v.work)); askBack("job", "How's yours?", "Do you like what you do?"); break;
    case "market":
      r.trait = "intellect";
      if (/AI|tech|coding|Macro|M&A|fintech|invest|strategy|10-K/i.test(def.interests.join())) say("Ok now I'm interested. What made you pick that one?", "Careful with that. Everyone's a genius until it falls", "What's your plan if you're wrong? That's the only question I ever ask");
      else say("I understood about half of that, but you sound excited", "Explain it like I'm five. I'm serious", `Is this the part where I nod? ${v.laugh}`);
      break;
    case "laugh": say(`${v.laugh} stop`, "I'm funny, I know", "You laugh at everything I say. I'm keeping you"); break;
    case "hello":
      say(...v.hey);
      if (daypart(s) === "morning" && rand(s) < 0.5) r.bubbles.push(pick(v.morning));
      else askBack("howare", "How's your day going?", "What's new with you?", "Long time! Well, sort of");
      break;
    case "yes": case "no": answer(); break;
    case "question":
      say("Hmm, good question. Let me think about it", "Honestly? Not sure. What do you think?", "Depends on the day, if I'm truthful", "Why do you ask?");
      break;
    default: answer();
  }

  /** The player answered something, or is just talking. */
  function answer() {
    if (learned && /exam|interview|presentation|test|match|flight/.test(learned)) say(`Ooh, good luck with the ${learned}! You'll be fine`, "Are you nervous? Tell me how it goes, okay?");
    else if (learned && intent === "talk") {
      say("Oh, I didn't know that about you", "Ok, I'm remembering that", "Wait, tell me more about that");
    } else if (lastAsked === "food") say("Ok now I'm hungry. Thanks for that", "You and I would eat well together");
    else if (lastAsked === "sad") say("Ok. I'm glad you told me. I'm here, yeah?", "One thing at a time. You'll get through it");
    else if (lastAsked === "dream") { r.trust = 1.8; say("I like that answer. More than you think", "Then why aren't you doing it yet? I'm asking nicely"); }
    else if (lastAsked === "howare" || lastAsked === "doing") say("Sounds about right", "I like hearing about your normal days", "That's a lot for one day");
    else if (lastAsked === "family") say("That's sweet. I'd like to hear more about them", "Families, right? Can't live with them, can't stop calling them");
    else if (lastAsked) say("Ha, I would not have guessed that", "Good answer", "Noted. I'll test you on that later");
    else if (text.length > 90) { r.trust = 1.6; say("I read that twice. Thank you for telling me", "That's a lot to carry. I'm glad you said it out loud", "I hear you. Keep going, I'm listening"); }
    else say("Hmm, go on", "Really? Tell me more", "I know what you mean", `${v.laugh} ok, that's very you`, "And then what happened?");
    if (rand(s) < 0.4) askBack("talk", "So what else is going on with you?", "What are you doing later?", "Ok, tell me one good thing from today");
  }

  if (r.trait) s.valuesProfile[r.trait] = (s.valuesProfile[r.trait] || 0) + 1.2;
  // Busy people answer briefly
  if (daypart(s) === "work" && mood !== "partner" && r.bubbles.length > 1 && intent !== "sad" && rand(s) < 0.25) {
    r.bubbles.length = 1;
    n.asked = undefined;
    say("In a meeting, talk later?", "Back to work, more tonight");
  }
  return r;
}

/** Now and then they write first: to ask about something you told them, or to share their day. */
export function spontaneousText(s: GameState): { id: string; text: string } | null {
  const people = Object.entries(s.npcs).filter(([, n]) => n.met && !n.ended && n.stage >= 1 && s.day - n.lastInteractionDay >= 1 && s.day - n.lastInteractionDay <= 10);
  if (!people.length || rand(s) > 0.35) return null;
  const [id, n] = people[Math.floor(rand(s) * people.length)];
  const v = VOICES[id];
  const fact = n.facts?.find((f) => !f.asked && s.day > f.day);
  if (fact) {
    fact.asked = true;
    n.asked = "talk";
    return { id, text: fact.ask };
  }
  const lines = [...v.goodDay, ...v.badDay, ...v.morning].filter((l) => !(n.said ?? []).includes(l));
  if (!lines.length) return null;
  const text = lines[Math.floor(rand(s) * lines.length)];
  (n.said ??= []).push(text);
  return { id, text };
}
