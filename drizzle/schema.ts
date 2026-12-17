import { double, index, int, json, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/** Existing database table. Numeric values are intentionally stored as varchar for compatibility. */
export const tradingJournal = mysqlTable("trading_journal", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  date: timestamp("date").notNull(),
  pair: varchar("pair", { length: 20 }).notNull().default("XAUUSD"),
  asset: varchar("asset", { length: 20 }).notNull().default("XAUUSD"),
  broker: varchar("broker", { length: 64 }).notNull().default("Custom Broker"),
  type: mysqlEnum("type", ["Buy", "Sell"]).notNull(),
  entry: varchar("entry", { length: 20 }).notNull(),
  stopLoss: varchar("stopLoss", { length: 20 }).notNull(),
  takeProfit: varchar("takeProfit", { length: 20 }).notNull(),
  exitPrice: varchar("exit", { length: 20 }),
  lots: double("lots").notNull().default(0),
  profitLoss: varchar("profitLoss", { length: 20 }),
  fees: varchar("fees", { length: 20 }).notNull().default("0"),
  netProfitLoss: varchar("netProfitLoss", { length: 20 }),
  status: mysqlEnum("status", ["Open", "Closed", "Pending"]).notNull().default("Open"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type TradingJournalEntry = typeof tradingJournal.$inferSelect;
export type InsertTradingJournalEntry = typeof tradingJournal.$inferInsert;

/** User-editable contract assumptions; defaults are reference rules, not broker guarantees. */
export const brokerContractSpecs = mysqlTable("broker_contract_specs", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  asset: varchar("asset", { length: 20 }).notNull().default("XAUUSD"),
  broker: varchar("broker", { length: 64 }).notNull().default("Custom Broker"),
  minLotSize: double("minLotSize").notNull().default(0.01),
  lotStep: double("lotStep").notNull().default(0.01),
  contractSize: double("contractSize").notNull().default(1),
  tickSize: double("tickSize").notNull().default(0.01),
  tickValue: double("tickValue").notNull().default(1),
  pnlMultiplier: double("pnlMultiplier").notNull().default(1),
  accountCurrency: varchar("accountCurrency", { length: 8 }).notNull().default("USD"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({
  userAssetBrokerIdx: index("broker_contract_specs_user_asset_broker_idx").on(table.userId, table.asset, table.broker),
}));

export type BrokerContractSpec = typeof brokerContractSpecs.$inferSelect;
export type InsertBrokerContractSpec = typeof brokerContractSpecs.$inferInsert;

/** Existing database table; one row per user/month is enforced by the server upsert helper. */
export const monthlyPerformance = mysqlTable("monthly_performance", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  month: int("month").notNull(),
  year: int("year").notNull(),
  startingBalance: varchar("startingBalance", { length: 20 }).notNull(),
  endingBalance: varchar("endingBalance", { length: 20 }).notNull(),
  profitLoss: varchar("profitLoss", { length: 20 }).notNull(),
  returnPercentage: varchar("returnPercentage", { length: 20 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type MonthlyPerformance = typeof monthlyPerformance.$inferSelect;
export type InsertMonthlyPerformance = typeof monthlyPerformance.$inferInsert;

/** Existing database table. The unique userId index is already provisioned in the database. */
export const accountSettings = mysqlTable("account_settings", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  initialBalance: varchar("initialBalance", { length: 20 }).notNull().default("10000"),
  currentBalance: varchar("currentBalance", { length: 20 }).notNull().default("10000"),
  leverage: int("leverage").notNull().default(1000),
  riskPercentage: varchar("riskPercentage", { length: 20 }).notNull().default("2"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AccountSettings = typeof accountSettings.$inferSelect;
export type InsertAccountSettings = typeof accountSettings.$inferInsert;

/** Durable user-scoped calculator snapshots. The payload preserves calculator-specific fields without schema churn. */
export const savedCalculatorResults = mysqlTable("saved_calculator_results", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  calculatorType: varchar("calculatorType", { length: 64 }).notNull(),
  payload: json("payload").$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({
  userIdIdx: index("saved_calculator_results_user_id_idx").on(table.userId),
}));

export type SavedCalculatorResult = typeof savedCalculatorResults.$inferSelect;
export type InsertSavedCalculatorResult = typeof savedCalculatorResults.$inferInsert;

/** Durable user-scoped trade execution records with an extensible broker/execution payload. */
export const tradeExecutionHistory = mysqlTable("trade_execution_history", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  symbol: varchar("symbol", { length: 32 }).notNull().default("XAUUSD"),
  payload: json("payload").$type<Record<string, unknown>>().notNull(),
  executedAt: timestamp("executedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({
  userIdIdx: index("trade_execution_history_user_id_idx").on(table.userId),
  executedAtIdx: index("trade_execution_history_executed_at_idx").on(table.executedAt),
}));

export type TradeExecutionHistory = typeof tradeExecutionHistory.$inferSelect;
export type InsertTradeExecutionHistory = typeof tradeExecutionHistory.$inferInsert;
