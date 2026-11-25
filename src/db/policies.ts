// db/policies.ts
import { pgPolicy, type AnyPgColumn } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { appUser } from "@db/roles";
import { myself, isAdmin } from "./sql";

// using: You can only modify rows you already own.
// withCheck: After modification, the row must still belong to you.

const admin = (name: string) =>
  pgPolicy(name, {
    for: "all",
    to: appUser,
    using: isAdmin,
    withCheck: isAdmin,
  });

const notBanned = (name: string) =>
  pgPolicy(name, {
    as: "restrictive",
    for: "all",
    to: appUser,
    using: sql`
      NOT EXISTS (
        SELECT 1
        FROM public."user"
        WHERE id = ${myself}
        AND banned = true
      )
    `,
  });

export const locationPolicies = (t: {
  id: AnyPgColumn;
  authorUserId: AnyPgColumn;
  private: AnyPgColumn;
}) => [
  admin("location_admin"),
  pgPolicy("location_read", {
    for: "select",
    to: appUser,
    using: sql`${t.private} = false or ${t.authorUserId} = ${myself}`,
  }),
  pgPolicy("location_write", {
    for: "all",
    to: appUser,
    using: sql`${t.authorUserId} = ${myself}`,
    withCheck: sql`${t.authorUserId} = ${myself}`,
  }),
  // TODO allow members to view locations set to under an organization
  // participants can read a location through a booking, never write it
  // pgPolicy("location_participant_read", {
  //   for: "select",
  //   to: appUser,
  //   using: sql`app_can_view_location(${t.id})`,
  // }),
  notBanned("location_not_banned"),
];

export const bookingPolicies = (t: {
  id: AnyPgColumn;
  authorUserId: AnyPgColumn;
  locationId: AnyPgColumn;
}) => [
  admin("booking_admin"),
  pgPolicy("booking_author", {
    for: "all",
    to: appUser,
    using: sql`${t.authorUserId} = ${myself}`,
    // not allowed to change to another author user.id
    withCheck: sql`${t.authorUserId} = ${myself}`,
  }),
  pgPolicy("booking_invitee_read", {
    for: "select",
    to: appUser,
    using: sql`exists (
      select 1
      from booking_client bc
      where bc.booking_id = ${t.id}
        and bc.user_id = ${myself}
    )`,
  }),
  //? diff policy for vendor
  // pgPolicy("booking_vendor_read", {
  //   for: "select",
  //   to: appUser,
  // }),
  notBanned("booking_not_banned"),
];

export const bookingClientPolicies = (t: {
  bookingId: AnyPgColumn;
  userId: AnyPgColumn;
}) => [
  admin("booking_client_admin"),
  pgPolicy("booking_client_user_read", {
    for: "select",
    to: appUser,
    using: sql`${t.userId} = ${myself}`,
    // prevents someone from changing user_id to another user's ID.
    withCheck: sql`${t.userId} = ${myself}`,
  }),
  pgPolicy("booking_client_user_update", {
    for: "update",
    to: appUser,
    using: sql`${t.userId} = ${myself}`,
    // prevents someone from changing user_id to another user's ID.
    withCheck: sql`${t.userId} = ${myself}`,
  }),
  notBanned("booking_clients_not_banned"),
];
