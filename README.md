Event hosting platform (tickets, planning, upcoming/past promotion)
## Development and Production instructions
<details>
  <summary>⚙️ DEV Environment</summary>

```shell
## spin up development postgres container
cp .env.example .env.development
cp .env.development .env
pnpm db:create
## If any schema changes have been made
pnpm db:generate
pnpm db:migrate
pnpm db:seed:truncate
```

any changes made to `schema.ts` or `seed-data.ts` need to rerun

```shell
pnpm db:generate
pnpm db:migrate
pnpm db:seed:truncate
```

Drizzle will warn you of any changes with an interactive cli. For example if a column name is new or a rename

```shell
pnpm db:generate
pnpm db:migrate

No config path provided, using default 'drizzle.config.ts'
Reading config file '../drizzle.config.ts'
Using 'pg' driver for database querying
[✓] Pulling schema from database...

~ date › timestamp column will be renamed
--- all columns conflicts in events table resolved ---


~ date › timestamp column will be renamed
--- all columns conflicts in tickets table resolved ---

[✓] Changes applied
```

### Drizzle Studio

```shell
mkdir -p "$HOME/Library/Application Support/drizzle-studio"
touch "$HOME/Library/Application Support/drizzle-studio/localhost.pem"
touch "$HOME/Library/Application Support/drizzle-studio/localhost-key.pem"

npm run db:studio
```

https://local.drizzle.studio/

---

HOW to generate sql files and migrations with

```shell
npx drizzle-kit generate   # generates SQL migration files
npx drizzle-kit migrate    # runs them against your DB
```

How to handle failures

```sh
drizzle-kit migrate
No config path provided, using default 'drizzle.config.ts'
Reading config file '../drizzle.config.ts'
Using 'pg' driver for database querying
[⣷] applying migrations...[ELIFECYCLE] Command failed with exit code 1
```

The errors you're looking for will be in your database logs. i.e. the postgres container

```log
2026-10-21 17:31:01.486 UTC [281] ERROR:  invalid input value for enum member_role: "staff"
2026-10-21 17:31:01.486 UTC [281] STATEMENT:  
	ALTER TABLE "members" ALTER COLUMN "role" SET DATA TYPE "public"."member_role" USING "role"::"public"."member_role";
```

or

```log
2026-11-06 16:53:46.385 UTC [37] ERROR:  constraint "meeting_packets_department_id_departments_id_fk" of relation "meeting_packets" does not exist
2026-11-06 16:53:46.385 UTC [37] STATEMENT:  
    ALTER TABLE "meeting_packets" DROP CONSTRAINT "meeting_packets_department_id_departments_id_fk";
```

> [!tip] Bad migrations will stack up. When youre confident you've figured out the migration issue, drop the recently created migrations and generate a new one.

before a git commit it's easy to spot the green 'created' files. drop those

```sh
## drizzle v1: `drop` has been depreciated. you can just remove the folder inside drizzle/*
pnpm drizzle-kit drop
pnpm db:genearate
```


### Better Auth config

https://better-auth.com/docs/installation (with some help from https://www.giorgiosaud.io/notebook/better-auth-drizzle-neon-astro)

```shell
# generate auth-schema.ts
pnpm dlx auth@latest generate
# for this project, I've heavily modified and combined it with db/schema.ts
```

### DB Migration checking

as of now `drizzle-kit migrate` does a pretty p-poor job of printing out errors. Here is a way to manually run the migrations and see what's wrong

```sh
❯ docker compose exec -T db \
psql \
-U event_horizon_db_user \
-d event_horizon_db_1 \
< drizzle/0000_early_lady_vermin.sql

## output
ERROR:  type "booking_status" already exists
ERROR:  type "org_member_role" already exists
ERROR:  relation "users" already exists
ERROR:  relation "verifications" already exists
ERROR:  constraint "roles_organization_id_organizations_id_fk" for relation "roles" already exists
ERROR:  constraint "sessions_user_id_users_id_fk" for relation "sessions" already exists
...

docker compose exec -T db \
  psql \
  -U event_horizon_db_user \
  -d event_horizon_db_1 \
  < drizzle/0001_harsh_aaron_stack.sql

## output
ERROR:  column "updated_at" of relation "organizations" already exists
```

### export DB to json

```sh
docker compose exec db \
  psql \
  -U event_horizon_db_user \
  -d event_horizon_db_1 \
  -t -A \
  -c 'SELECT json_agg(t) FROM timelines t;' \
  > timelines.json
```

### Nuke the DB

sidestep migration missmatches in dev

```shell
docker exec -it postgres_container psql -U admin -d postgres
DROP DATABASE "event-horizon-app-9";
CREATE DATABASE "event-horizon-app-9";

rm -rf drizzle
pnpm db:generate
pnpm db:migrate
```

### Fix the DB
Eventually you will run into a migration error. Here is my fix when I changed an `text` column into a an `enum`.

I had a custom role type `staff` but better-auth defaults to use `owner, admin, member`. So I'm going to prune this offending data and fix the seed again.

```sh
docker compose exec db psql -U PGUSER -d PGDATABASE
## See what
SELECT * FROM members WHERE role = 'staff';

SELECT role, count(*) FROM members GROUP BY role;

BEGIN;
DELETE FROM members WHERE role = 'staff';
-- check the reported row count matches what you expected
COMMIT;   -- or ROLLBACK; if something looks off

SELECT * FROM members WHERE role = 'staff';

## manually verify a user
UPDATE users
SET email_verified = true
WHERE email = 'will@tawtaw.site';
```

### Postgres RLS
Row level security is the best place to start when you want to restrict access to certain data. use the `db/policies.ts` to filter in/out at the database level. 

## HTMX Tips
- https://htmx.org/attributes/hx-on/

## Policies vs Access Control vs Permissions
There are 3 levels to data allowence

- `db/policies.ts` - RLS at the database level - great for "this data should never/only be allowed to be processed under these conditions"
- `lib/auth/accessControl.ts` - app level access. better-auth's way of allowing a user with a 'has' or 'can' prefix
- `lib/auth/permission.ts` - works alongside `accessControl.ts` for wrapped meta permissions such as "author of item", "admin of organization" etc

</details>

<details>
  <summary>🤖 RAG Chat AI Assistant</summary>
  > [!note] This assumes you're already setup with Open-Webui and Ollama LLMs

- https://github.com/open-webui/oikb
- https://docs.openwebui.com/features/knowledge-base-sync/

```shell
pip install oikb
cp .oikb.yaml.example .oikb.yaml
## add in your own api_key and kb_id(s)
oikb init
oikb sync
```

</details>

<details>
<summary> 🏭 Production</summary>

```shell
cp .env.example .env
cp compose.yml.example compose.yml
docker compose build
docker compose up --remove-orphans
```

## Seed Production Database
With the app running you can manually seed the database. This seed skips over matching primary keys with `onConflictDoNothing()`. 
```sh
docker compose run --rm seed
```

## create first user 
Useful if you get lock the keys in the car.
```sh
pnpm dlx auth@latest create-admin --email admin@example.com --name "Admin" --role admin
```

</details>

<details>
  <summary>Credits</summary>
  
  - Icons from https://opensvg.dev/icons
</details>

#todo
- [ ] change `bookingClient` to `bookingInvite` for clarity
- [ ] use `Astro.locals.rls` on any `/pages/org/:slug` route
- [ ] fix endpoints for location and user search. make sure to narrow down by organization (maybe even hide search if user is not apart of organization). maybe even do a search for user (by email) before creating new user
- [ ] impliment better-auth's teams/departments plugin 
- [ ] org member management but only by member.role === 'admin'
- [ ] invitations: allow admin to cancel and users to reject invitations https://better-auth.com/docs/plugins/organization
- [x] CRITICAL: make password requirments 
- [ ] make little ℹ️ hover/buttons next to fields that need more explaining
- [x] after sign-up, auto login doesn't set browser headers or session correctly
- [x] password rest form doesn't throw error if user doesn't exist
- [x] make sure /timelines and /bookings are still reachable with middleware auth
- [x] how do i enable a master admin account, and not allow any random signups (that can just add themselves to any organization)

## outlook calendar integration
#todo
- [ ] need to PROTECT partial routes too as if they are api routes
- [ ] if outlook_id is not found then remove/delete_flag on packet?

## Document manager

#todo
- [ ] clearly define the route with PREP vs PUB, Department, meeting year, meeting date, Section, file
- [ ] make a 'dropzone' in the section path for 3rd party uploads
- [ ] make files like this viewable `Documents/PREPARATIONS/MOEITS Board/2026/10-08/1. Approval of the Minutes`
- [ ] how to cover page and aggenda page for pdf-packet-builder?
- [ ] Entra ID SSO (Microsoft) https://better-auth.com/docs/authentication/microsoft
- [ ] how do i multi tenante the MS Client ID/Secret?
- [ ] Sharepoint Browser
- [ ] department folder structure
- [ ] Meeting generator (ties with Packet + Event + Zoom link)

## booking app

#todo
- [ ] send email when booking is created: both to user or non-user is invited
- [ ] steps. update number in real time (upon create and delete)
- [ ] timeline: drag timerange swap is a little goofy if targeting below row (but that dragged row is already the next one in line)
- [ ] timeline: when moment is deleted, delete all steps from idb
- [ ] timeline: when `+ add item` auto focus the generated input field
- [ ] timeline: sepearte rows (TBD marker bleed together)
- [ ] timeline: update step counter when adding new step
- [ ] timeline: auto re-order moments when time change. bonus -- add drag and drop (keep time duration, shift all other rows when dropped)
- [ ] timeline: pressing browser back button from 'booking/:id' page does not fire the client `timelineSignals.ts` script
- [ ] `+ add moment` double adds moment....
- [ ] use Better Auth Organizations https://better-auth.com/docs/plugins/organization
- [ ] convert all env to use https://docs.astro.build/en/guides/environment-variables/
- [ ] add "organization" in schema that allows SaaS multi tenant multi buisness to use this app, but seperate users, locations, bookings, etc to respective user base.
- [ ] if user is not apart of org then only self created/owned Events, Bookings, Timelines, etc are viewable.
- [ ] print url removal https://stackoverflow.com/questions/2192806/can-i-remove-the-url-from-my-print-css-so-the-web-address-doesnt-print
- [ ] footer linking to open source repo and tawtaw.site
- [ ] REMOVE any microsoft, wordpress, api hooks and functions
- [ ] remove any other testing or example pages from old repo
- [ ] timeline template importer. think through how data comes in and ui refreshes
- [ ] Move Skills editor to slide in out bar, or maybe popup modal directly on each line
- [ ] umami script in baselayout
- [ ] commit button saves data to server
- [ ] fully utilize timelineStore object so whole UI is reactive
- [ ] timeline, quickstart page w link to templates
- [ ] fetch and show found timelines in local storage for continued editing
- [ ] printable version CSS
- [ ] integrate icon and color to skill editor and reflect in table and print
- [ ] check light mode
- [x] Timeline `commit` button will commit data to local storage, increment revision
- [ ] allow undo and redo (or restore to previous revision)
- [x] create `Timeline` schema that combines Moments, Steps, Groups, Skills into one identifiable.
- [x] ability to import and export a `Timeline` or templates JSON
- [ ] use the db.select() thoughtfully to not just grab ALL data
- [ ] how to create `virtual` fields (like an `event.location_info` pulls the location.name location.address in a short one liner without having to make a join or api)
- [ ] db exporter data to .json file
- [x] table sorting for each column (asc, desc, default)
- [ ] restructure top level errors to include `fieldName` so it can target and style the problem field if it exists
- [ ] show "no changes" and disable `update` button on single-page forms. also set button to disabled upon first press
- [ ] how to seed fresh database automatically (with docker container like `migrate`)
- [ ] TRANSFER what learned from partials/course-tickets/... to partials/users/...
- [ ] use css grid to keep all field-errors in same height (and keep input fields from getting pushed up)
- [x] fix all db `db.ts` fields to use snakecase
- [x] delete button (with are you sure) for editable table
- [ ] For production with auth enabled, generate a token and configure sqld with --auth-jwt-key-file or the SQLD_AUTH_JWT_KEY env var.
- [x] search field for each main admin model page
- [ ] ask how to bypass Cloudflare blocking. WP import is getting 403
- [ ] css style construction theme (road signs, asphalt, road paint, concrete, gerders, tire tracks, scafolding)
- [x] composable and editable table Component!!!!
- [x] admin table for `events` and a "fetch events" button that get Wordpress data
- [x] `/attendance/admin/events/id/[id].astro/admin` make an editable table for admin use
- [x] pull from db all `Event` and display them on page
  - [x] label with subject and date of class (with clickble link)
  - [x] `/events/[id].astro` reveals attendence form.
  - [x] user submits member data (creates their member profile and checks them as attended)
- [x] how do i save db data into an csv and save it to sharepoint?
- [ ] look into using the MS SDK

```js
import { Client } from "@microsoft/microsoft-graph-client";
```

- [x] genrate persistant MS token
      Bottom Line
      Graph Explorer tokens are for testing only. For production or persistent use:
- [ ] move `timestamp` files to real database like sqlite

Register your own app in Azure AD.
Implement OAuth flow with refresh tokens or client credentials.
Use MSAL or similar libraries to handle token lifecycle automatically.

## Wordpress api/events/import endpoint

use with `custom-events-api.php` plugin

endpoint example `${WORDPRESS_ENDPOINT}/wp-json/wchorski/v1/events?after=2024-01-01T00:00:00`

## Docker's Named volumes

because I'm not used to using named volumes (but i must use it to deploy on synology nas)

```shell
docker volume inspect libsql-data


{
  "Name": "libsql-data",
  "Mountpoint": "/var/lib/docker/volumes/libsql-data/_data"
}
```

## Zod Validation

https://www.codegenes.net/blog/zod-validation-based-on-another-field/#prerequisites

## HTMX Learning

- https://singhajit.com/htmx-guide-modern-web-development/
