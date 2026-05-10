import {
  eventsForDay,
  formatTime,
  parseEventEnd,
} from "./calendarUtils";

export default function DayView({ anchor, eventsByDay }) {
  const events = eventsForDay(eventsByDay, anchor);
  return (
    <div className="day-view">
      {events.length === 0 ? (
        <div className="day-view__empty">No events for this day.</div>
      ) : (
        <ul className="day-view__list">
          {events.map((ev) => {
            const end = parseEventEnd(ev);
            return (
              <li
                key={ev.id}
                className="day-view__event"
                style={{ borderLeftColor: ev.color }}
              >
                <div className="day-view__time">
                  {ev.all_day
                    ? "All day"
                    : `${formatTime(ev._start)}${end ? ` – ${formatTime(end)}` : ""}`}
                </div>
                <div className="day-view__title">{ev.title}</div>
                {ev.location && (
                  <div className="day-view__loc">{ev.location}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
