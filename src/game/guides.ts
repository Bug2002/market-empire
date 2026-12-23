import type { Feature } from "./progression";

/** Three short steps shown the first time a part of the game opens. */
export const GUIDES: Record<Feature, string[]> = {
  city: ["Pick a place and tap Visit.", "Visiting lowers stress and takes a few hours.", "You may meet someone new there."],
  markets: ["Tap a company, then tap Buy.", "If its price rises, you make a profit. If it falls, you lose money.", "2x to 5x power borrows money, so profit and loss both get bigger."],
  social: ["Tap a person to see their profile.", "Chat and spend time together to become closer.", "Money does not buy friendship. Kindness and keeping promises do."],
  shopping: ["Choose an item and tap Buy Now.", "It arrives after a few game hours.", "Clothes help at events. Better laptops raise freelance pay."],
  hacking: ["Pick a target and guess its secret number. Each guess tells you higher or lower.", "Sell stolen files on the dark web. You choose the price.", "Every job raises police attention. If it gets too high, they take everything."],
  signals: ["Choose a plan and add money to your trading wallet. It trades shares by day, forex in the evening and crypto at night.", "Turn on Auto and the app buys and sells for you. Income stays in the wallet, and you can withdraw it to your bank.", "More power makes profits bigger, and losses bigger too. About 3 in 4 trades win."],
  events: ["Pick an invitation and tap Attend Now.", "Events raise your reputation.", "You meet investors and founders there."],
  crypto: ["Crypto works like stocks but is open day and night.", "Prices swing much more, so start small.", "Profits are taxed at 30%."],
  property: ["Rent a home by paying two months' deposit.", "Buying costs more, but the home becomes yours.", "Homes you do not live in can be rented out for income."],
  ailab: ["Tap Start Training to build a prediction model.", "Training takes some game hours.", "Then create an agent that trades for you with limits you set."],
  startups: ["Open a startup and read its pitch.", "Offer an amount and a valuation, then sign.", "Some startups fail and some pay back many times over. Never invest everything."],
  travel: ["Choose a city and tap Fly.", "Each city has its own events and people.", "Fly home to Ahmedabad when you are done."],
  mining: ["Buy a machine and it mines coins by itself.", "Electricity costs money every day, so check the daily profit.", "Service machines before they break."],
  business: ["Register a company and put money into it.", "Hire people. Good staff earn revenue every month.", "Keep enough cash in the company to pay salaries."],
  vehicles: ["Pick a car and a colour, then buy it.", "You need a free parking space at home.", "Cars cost money every month for fuel and service."],
  aviation: ["A membership lets you book private jets.", "Owning a jet makes every trip faster and cheaper.", "This is a luxury for billionaires."],
};
