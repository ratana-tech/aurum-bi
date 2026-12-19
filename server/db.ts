import { and, asc, desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { createPool } from "mysql2";
import {
  accountSettings,
  brokerContractSpecs,
  InsertAccountSettings,
  InsertBrokerContractSpec,
  InsertMonthlyPerformance,
  InsertTradingJournalEntry,
  InsertUser,
  monthlyPerformance,
  tradingJournal,
  users,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      const databaseUrl = new URL(process.env.DATABASE_URL);

      const pool = createPool({
        host: databaseUrl.hostname,
        port: Number(databaseUrl.port || 4000),
        user: decodeURIComponent(databaseUrl.username),
        password: decodeURIComponent(databaseUrl.password),
        database: decodeURIComponent(
          databaseUrl.pathname.replace(/^\/+/, "")
        ),
        ssl: {
          minVersion: "TLSv1.2",
          rejectUnauthorized: true,
        },
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
      });

      _db = drizzle(pool);
    } catch (error) {
      console.warn("[Database] Failed to configure connection:", error);
      _db = null;
    }
  }

  return _db;
}

async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("Database is not configured");
  return db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = { openId: user.openId };
    const updateSet: Record<string, unknown> = {};
    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    for (const field of textFields) {
      const value = user[field];
      if (value !== undefined) {
        const normalized = value ?? null;
        values[field] = normalized;
        updateSet[field] = normalized;
      }
    }
    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }
    if (!values.lastSignedIn) values.lastSignedIn = new Date();
    if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
    await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function listJournalEntries(userId: number) {
  const db = await requireDb();
  return db.select().from(tradingJournal).where(eq(tradingJournal.userId, userId)).orderBy(desc(tradingJournal.date), desc(tradingJournal.id));
}

export async function listBrokerContractSpecs(userId: number) {
  const db = await requireDb();
  return db.select().from(brokerContractSpecs).where(eq(brokerContractSpecs.userId, userId)).orderBy(asc(brokerContractSpecs.asset), asc(brokerContractSpecs.broker));
}

export async function getBrokerContractSpec(userId: number, asset: string, broker: string) {
  const db = await requireDb();
  const rows = await db.select().from(brokerContractSpecs).where(and(
    eq(brokerContractSpecs.userId, userId),
    eq(brokerContractSpecs.asset, asset),
    eq(brokerContractSpecs.broker, broker),
  )).limit(1);
  return rows[0] ?? null;
}

export async function upsertBrokerContractSpec(entry: InsertBrokerContractSpec) {
  const db = await requireDb();
  const existing = await db.select().from(brokerContractSpecs).where(and(
    eq(brokerContractSpecs.userId, entry.userId),
    eq(brokerContractSpecs.asset, entry.asset ?? "XAUUSD"),
    eq(brokerContractSpecs.broker, entry.broker ?? "Custom Broker"),
  )).limit(1);
  const values = {
    minLotSize: entry.minLotSize,
    lotStep: entry.lotStep,
    contractSize: entry.contractSize,
    tickSize: entry.tickSize,
    tickValue: entry.tickValue,
    pnlMultiplier: entry.pnlMultiplier,
    accountCurrency: entry.accountCurrency,
    updatedAt: new Date(),
  };
  if (existing[0]) {
    await db.update(brokerContractSpecs).set(values).where(eq(brokerContractSpecs.id, existing[0].id));
    const rows = await db.select().from(brokerContractSpecs).where(eq(brokerContractSpecs.id, existing[0].id)).limit(1);
    return rows[0];
  }
  const result = await db.insert(brokerContractSpecs).values(entry);
  const id = Number((result as unknown as { insertId: number }).insertId);
  const rows = await db.select().from(brokerContractSpecs).where(eq(brokerContractSpecs.id, id)).limit(1);
  return rows[0];
}

export async function createJournalEntry(entry: InsertTradingJournalEntry) {
  const db = await requireDb();
  const result = await db.insert(tradingJournal).values(entry);
  const id = Number((result as unknown as { insertId: number }).insertId);
  const rows = await db.select().from(tradingJournal).where(eq(tradingJournal.id, id)).limit(1);
  return rows[0];
}

export async function deleteJournalEntry(userId: number, id: number) {
  const db = await requireDb();
  await db.delete(tradingJournal).where(and(eq(tradingJournal.userId, userId), eq(tradingJournal.id, id)));
  return { success: true } as const;
}

export async function listMonthlyPerformance(userId: number, year: number) {
  const db = await requireDb();
  return db.select().from(monthlyPerformance)
    .where(and(eq(monthlyPerformance.userId, userId), eq(monthlyPerformance.year, year)))
    .orderBy(asc(monthlyPerformance.month));
}

export async function upsertMonthlyPerformance(entry: InsertMonthlyPerformance) {
  const db = await requireDb();
  const existing = await db.select().from(monthlyPerformance).where(and(
    eq(monthlyPerformance.userId, entry.userId),
    eq(monthlyPerformance.year, entry.year),
    eq(monthlyPerformance.month, entry.month),
  )).limit(1);
  const values = {
    profitLoss: entry.profitLoss,
    endingBalance: entry.endingBalance,
    returnPercentage: entry.returnPercentage,
    updatedAt: new Date(),
  };
  if (existing[0]) {
    await db.update(monthlyPerformance).set(values).where(eq(monthlyPerformance.id, existing[0].id));
    const rows = await db.select().from(monthlyPerformance).where(eq(monthlyPerformance.id, existing[0].id)).limit(1);
    return rows[0];
  }
  const result = await db.insert(monthlyPerformance).values(entry);
  const id = Number((result as unknown as { insertId: number }).insertId);
  const rows = await db.select().from(monthlyPerformance).where(eq(monthlyPerformance.id, id)).limit(1);
  return rows[0];
}

export async function getAccountSettings(userId: number) {
  const db = await requireDb();
  const rows = await db.select().from(accountSettings).where(eq(accountSettings.userId, userId)).limit(1);
  return rows[0] ?? null;
}

export async function upsertAccountSettings(entry: InsertAccountSettings) {
  const db = await requireDb();
  const existing = await db.select().from(accountSettings).where(eq(accountSettings.userId, entry.userId)).limit(1);
  const values = {
    initialBalance: entry.initialBalance,
    currentBalance: entry.currentBalance,
    leverage: entry.leverage,
    riskPercentage: entry.riskPercentage,
    updatedAt: new Date(),
  };
  if (existing[0]) {
    await db.update(accountSettings).set(values).where(eq(accountSettings.id, existing[0].id));
    const rows = await db.select().from(accountSettings).where(eq(accountSettings.id, existing[0].id)).limit(1);
    return rows[0];
  }
  const result = await db.insert(accountSettings).values(entry);
  const id = Number((result as unknown as { insertId: number }).insertId);
  const rows = await db.select().from(accountSettings).where(eq(accountSettings.id, id)).limit(1);
  return rows[0];
}
