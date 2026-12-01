// db/seed/departments.ts
import type { MeetingPacketInsert } from "@ty/Schema";

export type MeetingPacketsSeedInsert = Omit<
  MeetingPacketInsert,
  "createdAt" | "updatedAt" | "publishedAt"
> & {
  createdAt: string;
  updatedAt: string;
  publishedAt: string;
};

const meetingPackets: MeetingPacketsSeedInsert[] = [
  {
    id: "01a23202-fcd2-7a91-b55e-980b9ef6a33c",
    eventId: null,
    status: "PUBLISHED",
    publishedFileId: "01I3CT5Y2DPOUJJQ2BPNEJINTO5NEVPRX2",
    publishedFileUrl:
      "https://moeits.sharepoint.com/sites/MOEDocs/Board%20Document%20Library/PUBLISHED/MOEITS%20Board/2026/12-20/MeetingPacket-v2.pdf",
    publishedAt: "2026-12-01 14:57:45.621",
    notes: null,
    createdAt: "2026-12-01 14:29:46.319064",
    updatedAt: "2026-12-01 14:57:45.622",
    sharepointFolderId: "01I3CT5YYLKY4R4HCFFBGJROWOR7HFOD2W",
    outlookEventId:
      "AAMkAGE1MjUwMWYwLTJjNjgtNGZjYy04Zjc1LWZjMmQ1YTVhZjNjMgBGAAAAAACXlTtgHKdxTqr-bKKM0O4XBwDHIQkRwA0SSL8hHNnj6eqaAAAAAAENAADHIQkRwA0SSL8hHNnj6eqaAATz1fElAAA=",
    outlookWebLink:
      "https://outlook.office365.com/owa/?itemid=AAMkAGE1MjUwMWYwLTJjNjgtNGZjYy04Zjc1LWZjMmQ1YTVhZjNjMgBGAAAAAACXlTtgHKdxTqr%2FbKKM0O4XBwDHIQkRwA0SSL8hHNnj6eqaAAAAAAENAADHIQkRwA0SSL8hHNnj6eqaAATz1fElAAA%3D&exvsurl=1&path=/calendar/item",
    organizationId: "01a09194-09ff-7d63-9c55-d0096b02db89",
    teamId: "01a22f2f-d899-74a4-9187-ccd2221feabe",
    authorUserId: "019f392d-8814-76aa-93f6-bd1c6c6bff19",
  },
];
export default meetingPackets;
