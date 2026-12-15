CREATE TABLE "tool_runs" (
	"id" text PRIMARY KEY NOT NULL,
	"tool_slug" text NOT NULL,
	"check_name" text NOT NULL,
	"url" text NOT NULL,
	"domain" text NOT NULL,
	"urls" text[] NOT NULL,
	"url_count" integer NOT NULL,
	"passed" integer NOT NULL,
	"failed" integer NOT NULL,
	"errors" integer NOT NULL,
	"settings" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"rules" jsonb NOT NULL,
	"results" jsonb NOT NULL,
	"user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "tool_runs_created_at_idx" ON "tool_runs" USING btree ("created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "tool_runs_tool_idx" ON "tool_runs" USING btree ("tool_slug","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "tool_runs_domain_idx" ON "tool_runs" USING btree ("domain");