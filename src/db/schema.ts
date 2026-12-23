import {
  pgTable,
  serial,
  varchar,
  integer,
  doublePrecision,
  text,
  timestamp,
  jsonb,
  index,
} from "drizzle-orm/pg-core";

export const gameSaves = pgTable("game_saves", {
  id: serial("id").primaryKey(),
  saveKey: varchar("save_key", { length: 80 }).notNull().unique(),
  playerName: varchar("player_name", { length: 80 }).notNull(),
  day: integer("day").notNull().default(1),
  netWorth: doublePrecision("net_worth").notNull().default(38000),
  revision: integer("revision").notNull().default(1),
  state: jsonb("state").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const gameLedger = pgTable(
  "game_ledger",
  {
    id: serial("id").primaryKey(),
    saveKey: varchar("save_key", { length: 80 }).notNull(),
    day: integer("day").notNull(),
    minuteOfDay: integer("minute_of_day").notNull().default(510),
    category: varchar("category", { length: 40 }).notNull(),
    description: text("description").notNull(),
    amount: doublePrecision("amount").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("ledger_save_idx").on(table.saveKey)]
);
