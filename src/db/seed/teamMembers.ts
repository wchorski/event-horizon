import type { TeamMemberInsert } from "@ty/Schema";

export type TeamMemberSeedInsert = Omit<TeamMemberInsert, "createdAt"> & {
  createdAt: string;
};

const teamMembers: TeamMemberSeedInsert[] = [
  {
    id: "01a22f5a-2bfe-73c5-b3ac-54afb76f366b",
    teamId: "01a22f2f-d899-74a4-9187-ccd2221feabe",
    userId: "01a22f2c-2dee-73cb-ac96-0930577f5012",
    membershipKey: "AxrMRCxwLH5MzHdTZQ2191AOMzWPG4J-8bnBSJU9FVM",
    createdAt: "2026-12-01 02:06:08.382",
  },
  {
    id: "01a22f5a-2bfe-7f1c-8b53-6cd0edfd43ab",
    teamId: "01a22f2d-a8a9-7815-83f3-b4a32cfc2e73",
    userId: "01a22f2c-2dee-73cb-ac96-0930577f5012",
    membershipKey: "nDBdjbV7EPBUQQlXWDvL8RzbvMYMZ3fjRbztECKdkNU",
    createdAt: "2026-12-01 02:06:08.382",
  },
  {
    id: "01a2319c-b3a8-7a65-a13d-d6a0756d8e8a",
    teamId: "01a22f2d-a8a9-7815-83f3-b4a32cfc2e73",
    userId: "019f392d-8814-76aa-93f6-bd1c6c6bff19",
    membershipKey: "WQzwDxydMrFNnoRuaZJLmgyZ8fhOrXTCWIYnqqef1dw",
    createdAt: "2026-12-01 12:38:02.92",
  },
  {
    id: "01a231a4-dadf-7fc9-8f8b-e8cd0da1669f",
    teamId: "01a22f2f-d899-74a4-9187-ccd2221feabe",
    userId: "019f392d-8814-76aa-93f6-bd1c6c6bff19",
    membershipKey: "5QmP8kg0duE6marKSXqdMAbqfzpdX3uB0Ydvxv956TE",
    createdAt: "2026-12-01 12:46:57.247",
  },
  {
    id: "01a231a4-dae1-732c-b49a-f144f6d79ef9",
    teamId: "01a22f2e-0b88-7a12-9301-c32f3d2ab9d2",
    userId: "019f392d-8814-76aa-93f6-bd1c6c6bff19",
    membershipKey: "lCCiDxDy_O7ltOFR5K9eieMo4NlJgsdDIZomY7ZmhK0",
    createdAt: "2026-12-01 12:46:57.249",
  },
];
export default teamMembers;
