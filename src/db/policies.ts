// db/policies.ts
import { PgPolicy, pgPolicy, type AnyPgColumn } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { appUser } from "@db/roles";
import { myself, isAdmin } from "./sql";
import { booking, bookingInvitation } from "./schema";
import { member, user } from "./auth-schema";

//! do not make policies for @db/auth-schema types. Better-auth handles it's own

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
        FROM ${user}
        WHERE ${user.id} = ${myself}
        AND ${user.banned} = true
      )
    `,
  });

const emailVerified = (name: string) =>
  pgPolicy(name, {
    as: "restrictive",
    for: "all",
    to: appUser,
    using: sql`
      EXISTS (
        SELECT 1
        FROM ${user}
        WHERE ${user.id} = ${myself}
        AND ${user.emailVerified} = true
      )
    `,
  });

const isMemberOf = (orgId: AnyPgColumn) => sql`exists (
  select 1
  from ${member}
  where ${member.organizationId} = ${orgId}
    and ${member.userId} = ${myself}
)`;

const isOrgAdmin = (orgId: AnyPgColumn) => sql`exists (
  select 1
  from ${member}
  where ${member.organizationId} = ${orgId}
    and ${member.userId} = ${myself}
    and string_to_array(${member.role}, ',') && array['owner','admin']
)`;

export const locationPolicies = (t: {
  id: AnyPgColumn;
  authorUserId: AnyPgColumn;
  private: AnyPgColumn;
}): PgPolicy[] => [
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
  pgPolicy("location_invitee_read", {
    for: "select",
    to: appUser,
    using: sql`exists (
      select 1
      from ${booking}
      join ${bookingInvitation} on ${bookingInvitation.bookingId} = ${booking.id}
      where ${booking.locationId} = ${t.id}
        and ${bookingInvitation.userId} = ${myself}
    )`,
  }),
  notBanned("location_not_banned"),
  emailVerified("location_session_user_is_verified"),
];

export const bookingPolicies = (t: {
  id: AnyPgColumn;
  authorUserId: AnyPgColumn;
  locationId: AnyPgColumn;
}): PgPolicy[] => [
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
      from ${bookingInvitation}
      where ${bookingInvitation.bookingId} = ${t.id}
        and ${bookingInvitation.userId} = ${myself}
    )`,
  }),
  //? diff policy for vendor
  // pgPolicy("booking_vendor_read", {
  //   for: "select",
  //   to: appUser,
  // }),
  notBanned("booking_not_banned"),
  emailVerified("booking_session_user_is_verified"),
];

export const bookingInvitationPolicies = (t: {
  bookingId: AnyPgColumn;
  userId: AnyPgColumn;
}) => {
  const isAuthor = sql`exists (
    select 1 from ${booking}
    where ${booking.id} = ${t.bookingId}
      and ${booking.authorUserId} = ${myself}
  )`;
  const canAccess = sql`${t.userId} = ${myself} OR ${isAuthor}`;

  return [
    admin("booking_invitation_admin"),
    pgPolicy("booking_invitation_read", {
      for: "select",
      to: appUser,
      using: canAccess,
    }),
    pgPolicy("booking_invitation_update", {
      for: "update",
      to: appUser,
      using: canAccess,
      withCheck: canAccess,
    }),
    notBanned("booking_invitations_not_banned"),
    emailVerified("booking_invitation_session_user_is_verified"),
  ];
};

// TODO
// only allow org owner & admin to create/update packets
// members allowed to read packets from their org
export const meetingPacketPolicies = (t: {
  organizationId: AnyPgColumn;
  authorUserId: AnyPgColumn;
}) => [
  admin("meeting_packet_app_admin"),
  notBanned("meeting_packet_not_banned"),

  pgPolicy("meeting_packet_select_members", {
    for: "select",
    to: appUser,
    using: isMemberOf(t.organizationId),
  }),
  pgPolicy("meeting_packet_insert_org_admins", {
    for: "insert",
    to: appUser,
    withCheck: sql`${isOrgAdmin(t.organizationId)} and ${t.authorUserId} = ${myself}`,
  }),
  pgPolicy("meeting_packet_update_org_admins", {
    for: "update",
    to: appUser,
    using: isOrgAdmin(t.organizationId),
    withCheck: isOrgAdmin(t.organizationId),
  }),
  pgPolicy("meeting_packet_delete_org_admins", {
    for: "delete",
    to: appUser,
    using: isOrgAdmin(t.organizationId),
  }),
];
