import { addDays, eventsForDay, formatTime } from "./calendarUtils";

function EventList({ events, emptyText }) {
  if (events.length === 0) {
    return <div className="sidebar__empty">{emptyText}</div>;
  }
  return (
    <ul className="sidebar__list">
      {events.map((ev) => (
        <li
          key={ev.id}
          className="event-pill"
          style={{ borderLeftColor: ev.color }}
        >
          <div className="event-pill__title">{ev.title}</div>
          <div className="event-pill__time">
            {ev.all_day ? "All day" : formatTime(ev._start)}
            {ev.location ? ` · ${ev.location}` : ""}
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function EventSidebar({ eventsByDay }) {
  const today = new Date();
  const tomorrow = addDays(today, 1);
  const todayEvents = eventsForDay(eventsByDay, today);
  const tomorrowEvents = eventsForDay(eventsByDay, tomorrow);

  return (
    <aside className="sidebar">
      <div className="sidebar__section">
        <div className="sidebar__heading">
          <div className="sidebar__heading-main">Today</div>
          <div className="sidebar__heading-sub">
            {today.toLocaleDateString(undefined, {
              weekday: "long",
              month: "short",
              day: "numeric",
            })}
          </div>
        </div>
        <EventList events={todayEvents} emptyText="Nothing on the books." />
      </div>
      <div className="sidebar__divider" />
      <div className="sidebar__section sidebar__section--tomorrow">
        <div className="sidebar__heading">
          <div className="sidebar__heading-main">Tomorrow</div>
          <div className="sidebar__heading-sub">
            {tomorrow.toLocaleDateString(undefined, {
              weekday: "long",
              month: "short",
              day: "numeric",
            })}
          </div>
        </div>
        <EventList events={tomorrowEvents} emptyText="Nothing yet." />
      </div>
    </aside>
  );
}
