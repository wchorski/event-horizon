import type { BookingSelect, UserSelect } from "@ty/Schema";
import { prettyDateToLocale } from "./formatters";

export const bookingSummary = (booking: BookingSelect, clients: UserSelect[]|null) =>
  `${clients ? clients.map(usr => usr.firstName).join(', ') : '[NO CLIENTS]'} ${prettyDateToLocale(booking.start)} (rev ${booking.revision})`;
