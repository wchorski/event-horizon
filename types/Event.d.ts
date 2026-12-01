import type {
  Event,
  Attendee,
  DateTimeTimeZone,
  ItemBody,
  Location,
} from "@microsoft/microsoft-graph-types";

type EventData = {
  "@odata.context": string;
  "@odata.nextLink"?: string;
  value: CalEvent[];
} | null;

type CalEvent = {
  id: string;
  subject: string;
  start: {
    dateTime: string;
    timeZone: string;
  };
  end: {
    dateTime: string;
    timeZone: string;
  };
  isAllDay: boolean;
  isCancelled: boolean;
  isDraft: boolean;
  showAs: "free" | "busy";
  type: "singleInstance" | "occurrence";
};

export interface OutlookCalendarEvent {
  "@odata.context": string;
  "@odata.etag": string;
  id: string;
  createdDateTime: string;
  lastModifiedDateTime: string;
  changeKey: string;
  categories: string[];
  transactionId: string;
  originalStartTimeZone: string;
  originalEndTimeZone: string;
  iCalUId: string;
  uid: string;
  reminderMinutesBeforeStart: number;
  isReminderOn: boolean;
  hasAttachments: boolean;
  subject: string;
  bodyPreview: string;
  importance: "low" | "normal" | "high";
  sensitivity: "normal" | "personal" | "private" | "confidential";
  isAllDay: boolean;
  isCancelled: boolean;
  isOrganizer: boolean;
  responseRequested: boolean;
  seriesMasterId: string | null;
  showAs:
    | "free"
    | "tentative"
    | "busy"
    | "oof"
    | "workingElsewhere"
    | "unknown";
  type: "singleInstance" | "occurrence" | "exception" | "seriesMaster";
  webLink: string;
  onlineMeetingUrl: string | null;
  isOnlineMeeting: boolean;
  onlineMeetingProvider: string;
  allowNewTimeProposals: boolean;
  occurrenceId: string | null;
  isDraft: boolean;
  hideAttendees: boolean;

  responseStatus: {
    response: string;
    time: string;
  };

  body: {
    contentType: "text" | "html";
    content: string;
  };

  start: {
    dateTime: string;
    timeZone: string;
  };

  end: {
    dateTime: string;
    timeZone: string;
  };

  location: Location;

  locations: unknown[];

  recurrence: unknown | null;

  attendees: OutlookCalendarAttendee[];

  organizer: {
    emailAddress: OutlookEmailAddress;
  };

  onlineMeeting: unknown | null;

  "calendar@odata.associationLink": string;
  "calendar@odata.navigationLink": string;
}

export interface OutlookCalendarAttendee {
  emailAddress: OutlookEmailAddress;
  type: "required" | "optional" | "resource";
  status: {
    response: string;
    time: string;
  };
}

export interface OutlookEmailAddress {
  name: string;
  address: string;
}
