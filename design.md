# China Trip Itinerary — Design

Single-page travel itinerary for Air China flights, 14–21 Oct 2026. Web only.
Visual direction follows an airline booking card: white card, hairline border, large times with
airport codes, a thin route line with a stop marker, a soft grey-blue class pill, red "+1 day" note.

## Brand & Colors

| Token | Hex | Use |
|-------|-----|-----|
| background | #F4F6F9 | Page |
| card | #FFFFFF | Flight cards |
| foreground | #0F1A2B | Times, titles |
| muted | #6B7385 | Labels, secondary text |
| border | #E3E7EE | Hairlines |
| pill | #E4ECF7 | Booking class pill |
| accent | #C8102E | Air China red: logo mark, +1 day note, active dots |
| warn | #B45309 | Connection warnings |

## Typography

Poppins (display + body), loaded from Google Fonts. Times use tabular numerals.

## Layout

- Max width 760px, centered.
- Header: trip title, date range, route chain.
- Section per leg: flight card, then a connection note between legs.
- Footer: booking gap warning.

## Fare quotation sheets

- Preserve the existing fare-card design and exact A4 portrait canvas. Fare amounts use the bundled bold mono face, sized 4% larger than before.
- Keep Visa & application on Page 1 for itineraries with up to two journey legs when the fare and baggage summaries also fit there. Otherwise, place Visa & application on the closing page above Penalties & fare conditions. Adjust spacing, never type size, to fit the A4 sheet.
- Fare-option tables keep fixed, aligned passenger, fare, check-in baggage, and cabin baggage columns. Long notes and itineraries flow in labeled continuations.
