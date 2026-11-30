// lib/bookingsHelpers.ts

import { db } from "@db/db";
import {
  booking as Booking,
  bookingInvitation as BookingInvitation,
  location as Location,
} from "@db/schema";
import { user as User } from "@db/auth-schema";
import { BadRequestError, NotFoundError } from "@lib/errors";
import { or, inArray, and, eq, type InferInsertModel } from "drizzle-orm";
import type { Tx } from "@db/with-user";

export async function resolveLocation(
  locationId: string | null,
  location?: /* your location insert type */ any,
): Promise<string | undefined> {
  if (locationId) return locationId;
  if (!location) return undefined;

  const [created] = await db
    .insert(Location)
    .values(location)
    .returning({ id: Location.id });

  return created?.id;
}

const MAX_CLIENTS = 10;

type ClientSources = {
  emails?: string[]; // already validated by zod
  userIds?: string[]; // from the combobox
};

export type ResolvedClient = { email: string; userId: string | null };

export async function resolveClientLinks({
  emails = [],
  userIds = [],
}: ClientSources): Promise<ResolvedClient[]> {
  const normalized = [...new Set(emails.map((e) => e.trim().toLowerCase()))];
  const ids = [...new Set(userIds)];

  if (!normalized.length && !ids.length) return [];

  // one query covers both sources
  const found = await db
    .select({
      id: User.id,
      email: User.email,
      emailVerified: User.emailVerified,
      banned: User.banned,
    })
    .from(User)
    .where(
      or(
        normalized.length ? inArray(User.email, normalized) : undefined,
        ids.length ? inArray(User.id, ids) : undefined,
      ),
    );

  // every picked id must exist
  const foundIds = new Set(found.map((u) => u.id));
  if (ids.some((id) => !foundIds.has(id))) {
    throw new BadRequestError("Selected user was not found");
  }

  // only verified, non-banned accounts get linked
  const linkable = (u: (typeof found)[number]) => u.emailVerified && !u.banned;
  const byEmail = new Map(found.map((u) => [u.email.toLowerCase(), u]));

  // the Map dedupes: a picked user whose email was also typed collapses to one entry
  const result = new Map<string, ResolvedClient>();

  for (const email of normalized) {
    const u = byEmail.get(email);
    result.set(email, { email, userId: u && linkable(u) ? u.id : null });
  }

  for (const id of ids) {
    const u = found.find((x) => x.id === id)!;
    const email = u.email.trim().toLowerCase();
    result.set(email, { email, userId: linkable(u) ? u.id : null });
  }

  if (result.size > MAX_CLIENTS) {
    throw new BadRequestError(`You can invite up to ${MAX_CLIENTS} invitations`);
  }

  return [...result.values()];
}

type InvitationInput = { email: string; userId: string | null };

type CreateBookingInput = {
  locationId: string | null;
  location?: Omit<typeof Location.$inferInsert, "authorUserId">;
  invitations?: InvitationInput[];
  authorUserId: string;
  // client_id?: string;
  start: Date;
  end: Date;
  notes?: string;
};

export async function createBooking(tx: Tx, input: CreateBookingInput) {
  // 1. location
  const locationId =
    input.locationId ??
    (input.location
      ? (
          await tx
            .insert(Location)
            .values({
              ...input.location,
              authorUserId: input.authorUserId,
            })
            .returning({ id: Location.id })
        )[0]?.id
      : undefined);

  // 2. booking
  const [booking] = await tx
    .insert(Booking)
    .values({
      start: input.start,
      end: input.end,
      notes: input.notes,
      status: "REQUESTED",
      authorUserId: input.authorUserId,
      locationId,
    })
    .returning();

  if (!booking) throw new NotFoundError("Booking not created");

  // 3. invitations
  if (input.invitations?.length) {
    await tx
      .insert(BookingInvitation)
      .values(
        input.invitations.map((c) => ({
          bookingId: booking.id,
          email: c.email,
          userId: c.userId,
          claimedAt: c.userId ? new Date() : null,
        })),
      )
      .onConflictDoNothing();
  }

  return booking;
}

// What resolveClientLinks returns (adjust to match your actual return type)
export type ClientLink = {
  email: string;
  userId?: string | null; // set when the email matches an existing user
};

// Location fields the caller may supply; authorUserId is set server-side
type NewLocation = Omit<
  InferInsertModel<typeof Location>,
  "id" | "authorUserId" | "createdAt" | "updatedAt"
>;

type LocationChange =
  | { locationId?: string | null; location?: never }
  | { location?: NewLocation; locationId?: never };

export type UpdateBookingInput = LocationChange &
  Omit<
    InferInsertModel<typeof Booking>,
    "id" | "authorUserId" | "createdAt" | "updatedAt"
  > & {
    editorUserId: string;
    invitations?: ResolvedClient[]
  };
// export type UpdateBookingInput = LocationChange & {
//   editorUserId: string;
//   start?: Date;
//   end?: Date;
//   notes?: string | null;
//   secretNotes?: string | null;
//   invitations?: ClientLink[];
// };
export async function updateBooking(
  tx: Tx,
  id: string,
  input: UpdateBookingInput,
) {
  // 1. location: insert a new one rather than mutating a shared row
  let locationId = input.locationId;
  if (locationId === undefined && input.location) {
    const [loc] = await tx
      .insert(Location)
      .values({ ...input.location, authorUserId: input.editorUserId })
      .returning({ id: Location.id });
    locationId = loc.id;
  }

  // 2. booking: undefined fields are skipped by drizzle
  const patch = {
    start: input.start,
    end: input.end,
    notes: input.notes,
    secretNotes: input.secretNotes,
    locationId,
    status: input.status,
  };
  const hasChanges = Object.values(patch).some((v) => v !== undefined);

  console.log({ updateBooking_id: id });
  console.log({ patch });
  const [booking] = hasChanges
    ? await tx.update(Booking).set(patch).where(eq(Booking.id, id)).returning()
    : await tx.select().from(Booking).where(eq(Booking.id, id));
  console.log({ booking });
  if (!booking) throw new NotFoundError("Booking not found");

  // 3. invitations: undefined = leave alone, [] = remove all
  if (input.invitations !== undefined) {
    //? zod validation normalizes email strings
    // const norm = (e: string) => e.trim().toLowerCase();

    const existing = await tx
      .select({ email: BookingInvitation.email })
      .from(BookingInvitation)
      .where(eq(BookingInvitation.bookingId, id)); // add role filter if relevant

    const existingEmails = new Set(existing.map((c) => c.email));
    const inputEmails = new Map(input.invitations.map((c) => [c.email, c]));

    const toRemove = [...existingEmails].filter((e) => !inputEmails.has(e));
    const toAdd = [...inputEmails.entries()].filter(
      ([e]) => !existingEmails.has(e),
    );

    if (toRemove.length) {
      await tx
        .delete(BookingInvitation)
        .where(
          and(
            eq(BookingInvitation.bookingId, id),
            inArray(BookingInvitation.email, toRemove),
          ),
        );
    }

    if (toAdd.length) {
      await tx
        .insert(BookingInvitation)
        .values(
          toAdd.map(([email, c]) => ({
            bookingId: id,
            email,
            userId: c.userId,
            claimed_at: c.userId ? new Date() : null,
          })),
        )
        .onConflictDoNothing(); // guards against races with the unique constraint
    }
  }

  return booking;
}
