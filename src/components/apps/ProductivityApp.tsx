import React, { useState, useEffect } from "react";
import { NoteItem, TaskItem, CalendarEvent } from "../../types";
import {
  Notebook,
  Calendar,
  CheckSquare,
  Timer,
  Plus,
  Trash2,
  Clock,
  Check,
  Bell,
} from "lucide-react";

export default function ProductivityApp() {
  const [activeTab, setActiveTab] = useState<"notes" | "tasks" | "calendar" | "timer">("notes");

  // State caches (persisted locally)
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);

  // Note entry state
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");

  // Task entry state
  const [taskText, setTaskText] = useState("");

  // Calendar event entry state
  const [eventTitle, setEventTitle] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventTime, setEventTime] = useState("");

  // Timer/Alarm states
  const [timerMinutes, setTimerMinutes] = useState(1);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [timerLabel, setTimerLabel] = useState("Focus Timer");

  // 1. Initial Local Cache Hydration
  useEffect(() => {
    const cachedNotes = localStorage.getItem("nova_notes");
    const cachedTasks = localStorage.getItem("nova_tasks");
    const cachedEvents = localStorage.getItem("nova_events");

    if (cachedNotes) setNotes(JSON.parse(cachedNotes));
    if (cachedTasks) setTasks(JSON.parse(cachedTasks));
    if (cachedEvents) setEvents(JSON.parse(cachedEvents));
  }, []);

  // Save triggers
  const saveNotes = (updatedNotes: NoteItem[]) => {
    setNotes(updatedNotes);
    localStorage.setItem("nova_notes", JSON.stringify(updatedNotes));
  };

  const saveTasks = (updatedTasks: TaskItem[]) => {
    setTasks(updatedTasks);
    localStorage.setItem("nova_tasks", JSON.stringify(updatedTasks));
  };

  const saveEvents = (updatedEvents: CalendarEvent[]) => {
    setEvents(updatedEvents);
    localStorage.setItem("nova_events", JSON.stringify(updatedEvents));
  };

  // 2. Note Functions
  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) return;

    const newNote: NoteItem = {
      id: Date.now().toString(),
      title: noteTitle,
      content: noteContent,
      updatedAt: new Date().toLocaleDateString(),
    };
    saveNotes([newNote, ...notes]);
    setNoteTitle("");
    setNoteContent("");
  };

  const handleDeleteNote = (id: string) => {
    const filtered = notes.filter((n) => n.id !== id);
    saveNotes(filtered);
  };

  // 3. Task Functions
  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskText.trim()) return;

    const newTask: TaskItem = {
      id: Date.now().toString(),
      text: taskText,
      completed: false,
    };
    saveTasks([...tasks, newTask]);
    setTaskText("");
  };

  const handleToggleTask = (id: string) => {
    const updated = tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t));
    saveTasks(updated);
  };

  const handleDeleteTask = (id: string) => {
    const filtered = tasks.filter((t) => t.id !== id);
    saveTasks(filtered);
  };

  // 4. Calendar Functions
  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim() || !eventDate || !eventTime) return;

    const newEvent: CalendarEvent = {
      id: Date.now().toString(),
      title: eventTitle,
      date: eventDate,
      time: eventTime,
    };
    saveEvents([...events, newEvent].sort((a, b) => a.date.localeCompare(b.date)));
    setEventTitle("");
    setEventDate("");
    setEventTime("");
  };

  const handleDeleteEvent = (id: string) => {
    const filtered = events.filter((e) => e.id !== id);
    saveEvents(filtered);
  };

  // 5. Timer countdown effects
  useEffect(() => {
    if (!timerRunning) return;

    if (timeLeft <= 0) {
      setTimerRunning(false);
      triggerTimerAlert();
      return;
    }

    const tid = setTimeout(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(tid);
  }, [timerRunning, timeLeft]);

  const startTimer = () => {
    setTimeLeft(timerMinutes * 60 + timerSeconds);
    setTimerRunning(true);
  };

  const stopTimer = () => {
    setTimerRunning(false);
  };

  const triggerTimerAlert = () => {
    // Standard audio arpeggio beep alert
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.5);
    } catch {
      // Audio fallback
    }
    alert(`TIMER ALERT: "${timerLabel}" complete!`);
  };

  const formatTimeLeft = () => {
    const m = Math.floor(timeLeft / 60);
    const s = timeLeft % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div className="flex h-full bg-[#030611] font-mono text-slate-100 text-xs">
      {/* Side Tabs Rail */}
      <div className="w-36 border-r border-slate-800 bg-[#070b19] flex flex-col p-2 gap-1.5 h-full select-none">
        <button
          onClick={() => setActiveTab("notes")}
          className={`flex items-center gap-2 p-2 rounded transition-colors text-left font-bold text-[10px] uppercase ${
            activeTab === "notes"
              ? "bg-cyan-950/20 text-cyan-400 border border-cyan-500/30"
              : "text-slate-400 hover:bg-slate-900/60"
          }`}
        >
          <Notebook className="w-3.5 h-3.5" /> NOTES HUD
        </button>
        <button
          onClick={() => setActiveTab("tasks")}
          className={`flex items-center gap-2 p-2 rounded transition-colors text-left font-bold text-[10px] uppercase ${
            activeTab === "tasks"
              ? "bg-cyan-950/20 text-cyan-400 border border-cyan-500/30"
              : "text-slate-400 hover:bg-slate-900/60"
          }`}
        >
          <CheckSquare className="w-3.5 h-3.5" /> TO-DO LIST
        </button>
        <button
          onClick={() => setActiveTab("calendar")}
          className={`flex items-center gap-2 p-2 rounded transition-colors text-left font-bold text-[10px] uppercase ${
            activeTab === "calendar"
              ? "bg-cyan-950/20 text-cyan-400 border border-cyan-500/30"
              : "text-slate-400 hover:bg-slate-900/60"
          }`}
        >
          <Calendar className="w-3.5 h-3.5" /> CALENDAR
        </button>
        <button
          onClick={() => setActiveTab("timer")}
          className={`flex items-center gap-2 p-2 rounded transition-colors text-left font-bold text-[10px] uppercase ${
            activeTab === "timer"
              ? "bg-cyan-950/20 text-cyan-400 border border-cyan-500/30"
              : "text-slate-400 hover:bg-slate-900/60"
          }`}
        >
          <Timer className="w-3.5 h-3.5" /> FOCUS TIMER
        </button>
      </div>

      {/* Workspace Panel */}
      <div className="flex-1 p-3.5 overflow-y-auto custom-scrollbar h-full">
        {/* Notes Viewport */}
        {activeTab === "notes" && (
          <div className="flex flex-col gap-3 h-full max-w-xl mx-auto">
            <form onSubmit={handleAddNote} className="bg-slate-900/50 border border-slate-800 rounded p-3 flex flex-col gap-2">
              <input
                type="text"
                placeholder="Note Title..."
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                className="bg-[#040816] border border-slate-800 rounded px-2.5 py-1 text-slate-100 placeholder-slate-500 font-bold focus:border-cyan-500/60 focus:outline-none"
              />
              <textarea
                placeholder="Note content..."
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                className="bg-[#040816] border border-slate-800 rounded px-2.5 py-1 text-slate-200 placeholder-slate-500 h-16 resize-none focus:border-cyan-500/60 focus:outline-none"
              />
              <button
                type="submit"
                className="py-1 rounded bg-cyan-600 text-[#020617] hover:bg-cyan-500 font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> ADD NOTE
              </button>
            </form>

            <div className="flex flex-col gap-2 overflow-y-auto pr-1">
              {notes.map((n) => (
                <div key={n.id} className="bg-slate-900/30 border border-slate-800/80 p-2.5 rounded relative group">
                  <div className="flex justify-between items-center pr-6">
                    <span className="font-bold text-cyan-300 text-xs">{n.title}</span>
                    <span className="text-[9px] text-slate-500 font-mono">{n.updatedAt}</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1 select-text whitespace-pre-wrap leading-relaxed">{n.content}</p>
                  <button
                    onClick={() => handleDeleteNote(n.id)}
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 hover:text-red-400 p-0.5 transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tasks Viewport */}
        {activeTab === "tasks" && (
          <div className="flex flex-col gap-3 h-full max-w-xl mx-auto">
            <form onSubmit={handleAddTask} className="flex gap-1.5">
              <input
                type="text"
                placeholder="Add critical task..."
                value={taskText}
                onChange={(e) => setTaskText(e.target.value)}
                className="flex-1 bg-[#040816] border border-slate-800 rounded px-3 py-1.5 text-slate-100 placeholder-slate-500 focus:border-cyan-500/60 focus:outline-none"
              />
              <button
                type="submit"
                className="p-2 rounded bg-cyan-600 text-[#020617] hover:bg-cyan-500 font-bold"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            <div className="flex flex-col gap-2 mt-1">
              {tasks.map((t) => (
                <div
                  key={t.id}
                  className={`flex items-center justify-between p-2 rounded border ${
                    t.completed
                      ? "bg-slate-950/40 border-slate-900/60 text-slate-500"
                      : "bg-[#0b1022]/80 border-slate-800/80 text-slate-100"
                  }`}
                >
                  <div className="flex items-center gap-2.5 flex-1 pr-4">
                    <button
                      onClick={() => handleToggleTask(t.id)}
                      className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                        t.completed ? "bg-cyan-500 border-cyan-500 text-[#020617]" : "border-slate-600 hover:border-cyan-400"
                      }`}
                    >
                      {t.completed && <Check className="w-3 h-3 stroke-[3]" />}
                    </button>
                    <span className={`text-[11px] truncate ${t.completed ? "line-through" : ""}`}>{t.text}</span>
                  </div>
                  <button onClick={() => handleDeleteTask(t.id)} className="hover:text-red-400 p-1">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Calendar Viewport */}
        {activeTab === "calendar" && (
          <div className="flex flex-col gap-3 h-full max-w-xl mx-auto">
            <form onSubmit={handleAddEvent} className="bg-slate-900/50 border border-slate-800 rounded p-3 flex flex-col gap-2">
              <input
                type="text"
                placeholder="Event description / title..."
                value={eventTitle}
                onChange={(e) => setEventTitle(e.target.value)}
                className="bg-[#040816] border border-slate-800 rounded px-2.5 py-1 text-slate-100 focus:border-cyan-500/60 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="bg-[#040816] border border-slate-800 rounded px-2 py-1 text-slate-200 focus:outline-none"
                />
                <input
                  type="time"
                  value={eventTime}
                  onChange={(e) => setEventTime(e.target.value)}
                  className="bg-[#040816] border border-slate-800 rounded px-2 py-1 text-slate-200 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="py-1 rounded bg-cyan-600 text-[#020617] hover:bg-cyan-500 font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> ADD SCHEDULING
              </button>
            </form>

            <div className="flex flex-col gap-2 mt-2">
              {events.map((e) => (
                <div key={e.id} className="bg-[#080d1f] border border-slate-800 p-2.5 rounded flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <Calendar className="w-4 h-4 text-cyan-400" />
                    <div>
                      <div className="font-bold text-cyan-300 text-xs">{e.title}</div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5">
                        <Clock className="w-3 h-3" /> {e.date} @ {e.time}
                      </div>
                    </div>
                  </div>
                  <button onClick={() => handleDeleteEvent(e.id)} className="hover:text-red-400 p-1">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Timer Viewport */}
        {activeTab === "timer" && (
          <div className="flex flex-col items-center justify-center h-full max-w-sm mx-auto gap-4 py-4 text-center">
            {/* Round display clock */}
            <div className="w-32 h-32 rounded-full border-4 border-cyan-500/20 flex flex-col items-center justify-center bg-[#070b1a] shadow-[0_0_20px_rgba(6,182,212,0.1)] relative">
              <span className="text-2xl font-black text-cyan-300 font-mono tracking-widest">{formatTimeLeft()}</span>
              <span className="text-[9px] text-slate-500 uppercase font-bold mt-1 tracking-widest">{timerLabel}</span>
              {timerRunning && <div className="absolute inset-0 rounded-full border-4 border-cyan-400 border-t-transparent animate-spin" />}
            </div>

            <div className="w-full flex flex-col gap-2.5">
              <input
                type="text"
                placeholder="Timer label (e.g. Focus block)..."
                value={timerLabel}
                onChange={(e) => setTimerLabel(e.target.value)}
                className="w-full bg-[#040816] border border-slate-800 rounded px-3 py-1.5 text-center text-slate-100 focus:border-cyan-500/60 focus:outline-none"
              />

              <div className="flex items-center gap-2.5 justify-center">
                <div className="flex flex-col items-center">
                  <span className="text-[9px] text-slate-500 font-bold uppercase mb-1">MINUTES</span>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={timerMinutes}
                    onChange={(e) => setTimerMinutes(Math.max(0, Number(e.target.value)))}
                    className="w-14 bg-[#040816] border border-slate-800 rounded py-1 text-center font-bold text-slate-200 outline-none"
                  />
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-[9px] text-slate-500 font-bold uppercase mb-1">SECONDS</span>
                  <input
                    type="number"
                    min={0}
                    max={59}
                    value={timerSeconds}
                    onChange={(e) => setTimerSeconds(Math.max(0, Math.min(59, Number(e.target.value))))}
                    className="w-14 bg-[#040816] border border-slate-800 rounded py-1 text-center font-bold text-slate-200 outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2 mt-1">
                {timerRunning ? (
                  <button
                    onClick={stopTimer}
                    className="flex-1 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white font-bold text-[11px] cursor-pointer uppercase"
                  >
                    HALT TIMER
                  </button>
                ) : (
                  <button
                    onClick={startTimer}
                    className="flex-1 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-[#020617] font-bold text-[11px] cursor-pointer uppercase flex items-center justify-center gap-1"
                  >
                    <Bell className="w-3.5 h-3.5" /> LAUNCH TIMER
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
