import type { TeamInsert } from "@ty/Schema";

export type TeamSeedInsert = Omit<TeamInsert, "createdAt" | "updatedAt"> & {
  createdAt: string;
  updatedAt: string;
};

const teams: TeamSeedInsert[] = [
  {
    id: "01a22f2d-a8a9-7815-83f3-b4a32cfc2e73",
    name: "Apprentice",
    organizationId: "01a09194-09ff-7d63-9c55-d0096b02db89",
    createdAt: "2026-05-01T21:06:36.444Z",
    updatedAt: "2026-05-01T21:06:36.444Z",
  },
  {
    id: "01a22f2e-0b88-7a12-9301-c32f3d2ab9d2",
    name: "Health & Welfare",
    organizationId: "01a09194-09ff-7d63-9c55-d0096b02db89",
    createdAt: "2026-05-01T21:06:36.444Z",
    updatedAt: "2026-05-01T21:06:36.444Z",
  },
  {
    id: "01a22f2f-d899-74a4-9187-ccd2221feabe",
    name: "MOEITS Board",
    organizationId: "01a09194-09ff-7d63-9c55-d0096b02db89",
    createdAt: "2026-05-01T21:06:36.444Z",
    updatedAt: "2026-05-01T21:06:36.444Z",
  },
];
export default teams;
