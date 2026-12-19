CREATE TABLE `account_settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`initialBalance` varchar(20) NOT NULL DEFAULT '10000',
	`currentBalance` varchar(20) NOT NULL DEFAULT '10000',
	`leverage` int NOT NULL DEFAULT 1000,
	`riskPercentage` varchar(20) NOT NULL DEFAULT '2',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `account_settings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `broker_contract_specs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`asset` varchar(20) NOT NULL DEFAULT 'XAUUSD',
	`broker` varchar(64) NOT NULL DEFAULT 'Custom Broker',
	`minLotSize` double NOT NULL DEFAULT 0.01,
	`lotStep` double NOT NULL DEFAULT 0.01,
	`contractSize` double NOT NULL DEFAULT 1,
	`tickSize` double NOT NULL DEFAULT 0.01,
	`tickValue` double NOT NULL DEFAULT 1,
	`pnlMultiplier` double NOT NULL DEFAULT 1,
	`accountCurrency` varchar(8) NOT NULL DEFAULT 'USD',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `broker_contract_specs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `monthly_performance` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`month` int NOT NULL,
	`year` int NOT NULL,
	`startingBalance` varchar(20) NOT NULL,
	`endingBalance` varchar(20) NOT NULL,
	`profitLoss` varchar(20) NOT NULL,
	`returnPercentage` varchar(20) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `monthly_performance_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `saved_calculator_results` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`calculatorType` varchar(64) NOT NULL,
	`payload` json NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `saved_calculator_results_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `trade_execution_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`symbol` varchar(32) NOT NULL DEFAULT 'XAUUSD',
	`payload` json NOT NULL,
	`executedAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `trade_execution_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `trading_journal` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`date` timestamp NOT NULL,
	`pair` varchar(20) NOT NULL DEFAULT 'XAUUSD',
	`asset` varchar(20) NOT NULL DEFAULT 'XAUUSD',
	`broker` varchar(64) NOT NULL DEFAULT 'Custom Broker',
	`type` enum('Buy','Sell') NOT NULL,
	`entry` varchar(20) NOT NULL,
	`stopLoss` varchar(20) NOT NULL,
	`takeProfit` varchar(20) NOT NULL,
	`exit` varchar(20),
	`lots` double NOT NULL DEFAULT 0,
	`profitLoss` varchar(20),
	`fees` varchar(20) NOT NULL DEFAULT '0',
	`netProfitLoss` varchar(20),
	`status` enum('Open','Closed','Pending') NOT NULL DEFAULT 'Open',
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `trading_journal_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`openId` varchar(64) NOT NULL,
	`name` text,
	`email` varchar(320),
	`loginMethod` varchar(64),
	`role` enum('user','admin') NOT NULL DEFAULT 'user',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastSignedIn` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_openId_unique` UNIQUE(`openId`)
);
--> statement-breakpoint
CREATE INDEX `broker_contract_specs_user_asset_broker_idx` ON `broker_contract_specs` (`userId`,`asset`,`broker`);--> statement-breakpoint
CREATE INDEX `saved_calculator_results_user_id_idx` ON `saved_calculator_results` (`userId`);--> statement-breakpoint
CREATE INDEX `trade_execution_history_user_id_idx` ON `trade_execution_history` (`userId`);--> statement-breakpoint
CREATE INDEX `trade_execution_history_executed_at_idx` ON `trade_execution_history` (`executedAt`);