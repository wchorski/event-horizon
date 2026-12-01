import {
  memberRole,
  bookingStatus,
  integrationProvider,
  bookingInvitationStatus,
  bookingInvitationRole,
} from "./schema";

export const MEMBER_ROLES = memberRole.enumValues;
export const BOOKING_STATUSES = bookingStatus.enumValues;
export const BOOKING_INVITATION_STATUSES = bookingInvitationStatus.enumValues;
export const BOOKING_INVITATION_ROLES = bookingInvitationRole.enumValues;
export const INTEGRATION_PROVIDERS = integrationProvider.enumValues;
export type DocumentParentFolderName = "PREPARATIONS" | "PUBLISHED";
export const DOCUMENT_PARENT_FOLDERS = ["PREPARATIONS", "PUBLISHED"] as const;
