-- Rename the revenue/cost ledger from IncomeEntry to FinanceEntry to match
-- the renamed "Finance" page. Non-destructive: a plain table rename, no
-- columns or data are dropped.

ALTER TABLE "IncomeEntry" RENAME TO "FinanceEntry";
