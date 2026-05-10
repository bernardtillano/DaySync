import {
  eventsForDay,
  formatTime,
  isSameDay,
  weekGrid,
} from "./calendarUtils";

export default function WeekView({ anchor, eventsByDay, onSelectDay }) {
  const days = weekGrid(anchor);
  const today = new Date();

  return (
    <div className="week-view">
      {days.map((day) => {
        const isToday = isSameDay(day, today);
        const dayEvents = eventsForDay(eventsByDay, day);
        return (
          <div
            key={day.toISOString()}
            className={`week-col ${isToday ? "week-col--today" : ""}`}
          >
            <button
              type="button"
              className="week-col__header"
              onClick={() => onSelectDay?.(day)}
            >
              <div className="week-col__dow">
                {day.toLocaleDateString(undefined, { weekday: "short" })}
              </div>
              <div className={`week-col__num ${isToday ? "today-pill" : ""}`}>
                {day.getDate()}
              </div>
            </button>
            <div className="week-col__events">
              {dayEvents.length === 0 ? (
                <div className="week-col__empty">—</div>
              ) : (
                dayEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="event-pill"
                    style={{ borderLeftColor: ev.color }}
                  >
                    <div className="event-pill__title">{ev.title}</div>
                    {!ev.all_day && (
                      <div className="event-pill__time">
                        {formatTime(ev._start)}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
