import { COOKIE_NAME } from "@shared/const";
import { z } from "zod";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import {
  createJournalEntry,
  deleteJournalEntry,
  getBrokerContractSpec,
  getAccountSettings,
  listBrokerContractSpecs,
  listJournalEntries,
  listMonthlyPerformance,
  upsertAccountSettings,
  upsertBrokerContractSpec,
  upsertMonthlyPerformance,
} from "./db";

const journalEntryInput = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  asset: z.enum(["XAUUSD", "BTCUSD", "ETHUSD"]).default("XAUUSD"),
  pair: z.string().min(1).max(20).default("XAUUSD"),
  broker: z.enum(["Exness", "Investizo", "Custom Broker"]).default("Custom Broker"),
  type: z.enum(["BUY", "SELL"]),
  entry: z.number().positive(),
  sl: z.number().nonnegative().default(0),
  tp: z.number().nonnegative().default(0),
  exit: z.number().positive(),
  lots: z.number().positive(),
  fees: z.number().nonnegative().default(0),
  notes: z.string().max(2000).default(""),
});

const contractSpecInput = z.object({
  asset: z.enum(["XAUUSD", "BTCUSD", "ETHUSD"]),
  broker: z.enum(["Exness", "Investizo", "Custom Broker"]),
  minLotSize: z.number().positive(),
  lotStep: z.number().positive(),
  contractSize: z.number().positive(),
  tickSize: z.number().positive(),
  tickValue: z.number().positive(),
  pnlMultiplier: z.number().positive(),
  accountCurrency: z.string().trim().min(3).max(8),
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  trading: router({
    journal: router({
      list: protectedProcedure.query(({ ctx }) => listJournalEntries(ctx.user.id)),
      create: protectedProcedure.input(journalEntryInput).mutation(async ({ ctx, input }) => {
        const direction = input.type === "BUY" ? 1 : -1;
        const brokerSpec = await getBrokerContractSpec(ctx.user.id, input.asset, input.broker);
        const referenceMultiplier = input.asset === "XAUUSD" ? 100 : 1;
        const calculatedPnl = (input.exit - input.entry) * input.lots * (brokerSpec?.pnlMultiplier ?? referenceMultiplier) * direction;
        const netProfitLoss = calculatedPnl - input.fees;
        return createJournalEntry({
          userId: ctx.user.id,
          date: input.date ? new Date(`${input.date}T00:00:00.000Z`) : new Date(),
          pair: input.asset,
          asset: input.asset,
          broker: input.broker,
          type: input.type === "BUY" ? "Buy" : "Sell",
          entry: input.entry.toFixed(4),
          stopLoss: input.sl.toFixed(4),
          takeProfit: input.tp.toFixed(4),
          exitPrice: input.exit.toFixed(4),
          lots: input.lots,
          profitLoss: calculatedPnl.toFixed(2),
          fees: input.fees.toFixed(2),
          netProfitLoss: netProfitLoss.toFixed(2),
          status: "Closed",
          notes: input.notes,
        });
      }),
      delete: protectedProcedure
        .input(z.object({ id: z.number().int().positive() }))
        .mutation(({ ctx, input }) => deleteJournalEntry(ctx.user.id, input.id)),
    }),
    contracts: router({
      list: protectedProcedure.query(({ ctx }) => listBrokerContractSpecs(ctx.user.id)),
      upsert: protectedProcedure.input(contractSpecInput).mutation(({ ctx, input }) => upsertBrokerContractSpec({ userId: ctx.user.id, ...input })),
    }),
    monthlyPerformance: router({
      list: protectedProcedure
        .input(z.object({ year: z.number().int().min(2000).max(2100) }))
        .query(({ ctx, input }) => listMonthlyPerformance(ctx.user.id, input.year)),
      upsert: protectedProcedure
        .input(z.object({ year: z.number().int().min(2000).max(2100), month: z.number().int().min(1).max(12), pnl: z.number().finite() }))
        .mutation(({ ctx, input }) => {
          const pnlText = input.pnl.toFixed(2);
          return upsertMonthlyPerformance({
            userId: ctx.user.id,
            year: input.year,
            month: input.month,
            startingBalance: "0",
            endingBalance: pnlText,
            profitLoss: pnlText,
            returnPercentage: "0",
          });
        }),
    }),
    settings: router({
      get: protectedProcedure.query(async ({ ctx }) => {
        const settings = await getAccountSettings(ctx.user.id);
        return settings
          ? { accountBalance: Number(settings.currentBalance || settings.initialBalance), leverage: settings.leverage, currency: "USD" }
          : { accountBalance: 10000, leverage: 1000, currency: "USD" };
      }),
      save: protectedProcedure
        .input(z.object({ accountBalance: z.number().positive(), leverage: z.number().int().min(1).max(5000) }))
        .mutation(({ ctx, input }) => upsertAccountSettings({
          userId: ctx.user.id,
          initialBalance: input.accountBalance.toFixed(2),
          currentBalance: input.accountBalance.toFixed(2),
          leverage: input.leverage,
          riskPercentage: "2",
        })),
    }),
  }),
});

export type AppRouter = typeof appRouter;
