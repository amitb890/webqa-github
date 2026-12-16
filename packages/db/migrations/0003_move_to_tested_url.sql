-- url becomes the page that was tested (after redirects); requested_url keeps what the visitor typed.
UPDATE "tests" SET "requested_url" = "url";--> statement-breakpoint
UPDATE "tests" SET "url" = "final_url" WHERE "final_url" IS NOT NULL AND "final_url" <> '';--> statement-breakpoint
UPDATE "tests" SET "domain" = regexp_replace(lower(substring("url" from '^[a-zA-Z][a-zA-Z0-9+.-]*://([^/:?#]+)')), '^www\.', '') WHERE "url" ~ '^[a-zA-Z][a-zA-Z0-9+.-]*://[^/:?#]+';
