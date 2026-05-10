import {
  eventsForDay,
  isSameDay,
  isSameMonth,
  monthGrid,
} from "./calendarUtils";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MAX_DOTS = 3;

export default function MonthView({ anchor, eventsByDay, onSelectDay }) {
  const days = monthGrid(anchor);
  const today = new Date();

  return (
    <div className="month-view">
      <div className="month-view__dow">
        {WEEKDAYS.map((d) => (
          <div key={d} className="month-view__dow-cell">
            {d}
          </div>
        ))}
      </div>
      <div className="month-view__grid">
        {days.map((day) => {
          const dayEvents = eventsForDay(eventsByDay, day);
          const inMonth = isSameMonth(day, anchor);
          const isToday = isSameDay(day, today);
          const visible = dayEvents.slice(0, MAX_DOTS);
          const overflow = dayEvents.length - visible.length;

          return (
            <button
              key={day.toISOString()}
              type="button"
              className={[
                "month-cell",
                inMonth ? "" : "month-cell--out",
                isToday ? "month-cell--today" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => onSelectDay?.(day)}
            >
              <div className="month-cell__num">
                <span className={isToday ? "month-cell__num-today" : ""}>
                  {day.getDate()}
                </span>
              </div>
              <div className="month-cell__events">
                {visible.map((ev) => (
                  <div
                    key={ev.id}
                    className="month-cell__event"
                    style={{ borderLeftColor: ev.color }}
                    title={ev.title}
                  >
                    <span className="month-cell__event-title">{ev.title}</span>
                  </div>
                ))}
                {overflow > 0 && (
                  <div className="month-cell__more">+{overflow} more</div>
                )}
              </div>
              {dayEvents.length > 0 && (
                <div className="month-cell__dots">
                  {dayEvents.slice(0, 4).map((ev, i) => (
                    <span
                      key={`${ev.id}-${i}`}
                      className="month-cell__dot"
                      style={{ background: ev.color }}
                    />
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
