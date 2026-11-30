import type { BookingSelect, UserSelect } from "@ty/Schema";
import { prettyDateToLocale } from "./formatters";

export const bookingSummary = (booking: BookingSelect, invites: UserSelect[]|null) =>
  `${invites ? invites.map(usr => usr.firstName).join(', ') : '[NO CLIENTS]'} ${prettyDateToLocale(booking.start)} (rev ${booking.revision})`;
