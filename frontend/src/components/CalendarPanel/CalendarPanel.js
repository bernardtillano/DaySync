import { useCallback, useEffect, useMemo, useState } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

import { api } from "../../api";
import MonthView from "./MonthView";
import WeekView from "./WeekView";
import DayView from "./DayView";
import EventSidebar from "./EventSidebar";
import {
  addDays,
  groupEventsByDay,
  startOfMonth,
  startOfWeek,
} from "./calendarUtils";
import "./CalendarPanel.css";

const VIEWS = ["Month", "Week", "Day"];

function titleFor(view, anchor) {
  if (view === "Day") {
    return anchor.toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }
  if (view === "Week") {
    const start = startOfWeek(anchor);
    const end = addDays(start, 6);
    const sameMonth = start.getMonth() === end.getMonth();
    if (sameMonth) {
      return `${start.toLocaleString(undefined, {
        month: "long",
      })} ${start.getDate()}–${end.getDate()}, ${end.getFullYear()}`;
    }
    return `${start.toLocaleString(undefined, {
      month: "short",
    })} ${start.getDate()} – ${end.toLocaleString(undefined, {
      month: "short",
    })} ${end.getDate()}, ${end.getFullYear()}`;
  }
  return anchor.toLocaleString(undefined, {
    month: "long",
    year: "numeric",
  });
}

export default function CalendarPanel() {
  const [view, setView] = useState("Month");
  const [anchor, setAnchor] = useState(() => new Date());
  const [events, setEvents] = useState([]);
  const [connected, setConnected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Compute the loaded window so we re-fetch when the user navigates outside it.
  const range = useMemo(() => {
    if (view === "Day") {
      const start = new Date(anchor);
      start.setHours(0, 0, 0, 0);
      const end = addDays(start, 1);
      return { start, end };
    }
    if (view === "Week") {
      const start = startOfWeek(anchor);
      return { start, end: addDays(start, 7) };
    }
    const monthStart = startOfMonth(anchor);
    const gridStart = startOfWeek(monthStart);
    return { start: gridStart, end: addDays(gridStart, 42) };
  }, [view, anchor]);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.calendarEvents({
        start: range.start.toISOString(),
        end: range.end.toISOString(),
      });
      setConnected(Boolean(res.connected));
      setEvents(res.events || []);
    } catch (e) {
      setError(e.message || "Failed to load events.");
    } finally {
      setLoading(false);
    }
  }, [range.start, range.end]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  // After the OAuth bounce sets ?calendar=connected, immediately refresh.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("calendar") === "connected") {
      window.history.replaceState({}, "", window.location.pathname);
      fetchEvents();
    }
  }, [fetchEvents]);

  async function connectCalendar() {
    try {
      const res = await api.calendarAuth();
      if (res.redirect_url) {
        window.location.href = res.redirect_url;
      }
    } catch (e) {
      setError(e.message);
    }
  }

  function shift(direction) {
    setAnchor((d) => {
      const next = new Date(d);
      if (view === "Day") next.setDate(next.getDate() + direction);
      else if (view === "Week") next.setDate(next.getDate() + 7 * direction);
      else next.setMonth(next.getMonth() + direction);
      return next;
    });
  }

  const eventsByDay = useMemo(() => groupEventsByDay(events), [events]);

  return (
    <div className="calendar">
      <header className="calendar__header">
        <div className="calendar__title-group">
          <button
            type="button"
            className="icon-btn"
            onClick={() => shift(-1)}
            aria-label="Previous"
          >
            <FiChevronLeft />
          </button>
          <h2 className="calendar__title">{titleFor(view, anchor)}</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={() => shift(1)}
            aria-label="Next"
          >
            <FiChevronRight />
          </button>
          <button
            type="button"
            className="calendar__today-btn"
            onClick={() => setAnchor(new Date())}
          >
            Today
          </button>
        </div>
        <select
          className="calendar__view-select"
          value={view}
          onChange={(e) => setView(e.target.value)}
          aria-label="Calendar view"
        >
          {VIEWS.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      </header>

      {connected === false && (
        <div className="calendar__connect">
          <span>Google Calendar is not connected.</span>
          <button
            type="button"
            className="calendar__connect-btn"
            onClick={connectCalendar}
          >
            Connect Google Calendar
          </button>
        </div>
      )}
      {error && <div className="calendar__error">{error}</div>}

      <div className="calendar__body">
        <div className="calendar__view">
          {view === "Month" && (
            <MonthView
              anchor={anchor}
              eventsByDay={eventsByDay}
              onSelectDay={(d) => {
                setAnchor(d);
                setView("Day");
              }}
            />
          )}
          {view === "Week" && (
            <WeekView
              anchor={anchor}
              eventsByDay={eventsByDay}
              onSelectDay={(d) => {
                setAnchor(d);
                setView("Day");
              }}
            />
          )}
          {view === "Day" && (
            <DayView anchor={anchor} eventsByDay={eventsByDay} />
          )}
          {loading && events.length === 0 && (
            <div className="calendar__loading">Loading events…</div>
          )}
        </div>
        <EventSidebar eventsByDay={eventsByDay} />
      </div>
    </div>
  );
}
