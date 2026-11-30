'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  CalendarDays,
  Plus,
  IndianRupee,
  Users,
  CheckCircle2,
  Clock,
  MapPin,
  Check,
  ChevronRight,
  TrendingUp,
  AlertCircle,
  FileText,
  MessageSquare,
} from 'lucide-react';
import { api } from '@/lib/api';
import { EventItem } from '@/lib/types';
import PlanEventModal from '@/components/PlanEventModal';

export default function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [activeEventId, setActiveEventId] = useState<string>('');
  const [isNewEventModalOpen, setIsNewEventModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // New task form
  const [showAddTask, setShowAddTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState('Decoration');
  const [newTaskDueDate, setNewTaskDueDate] = useState('2026-11-15');
  const [newTaskCost, setNewTaskCost] = useState(50000);

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const data = await api.getEvents();
      if (data && data.length > 0) {
        setEvents(data);
        setActiveEventId(data[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  const activeEvent = events.find((e) => e.id === activeEventId) || events[0];

  const handleToggleTask = async (taskId: string) => {
    if (!activeEvent) return;
    try {
      const updated = await api.toggleEventTask(activeEvent.id, taskId);
      setEvents((prev) => prev.map((e) => (e.id === activeEvent.id ? updated : e)));
    } catch {
      // optimistic update
      setEvents((prev) =>
        prev.map((e) => {
          if (e.id !== activeEvent.id) return e;
          const tasks = e.tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t));
          return { ...e, tasks, tasksCompleted: tasks.filter((t) => t.completed).length };
        })
      );
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEvent || !newTaskTitle.trim()) return;
    try {
      const updated = await api.addEventTask(activeEvent.id, {
        title: newTaskTitle,
        category: newTaskCategory,
        dueDate: newTaskDueDate,
        cost: Number(newTaskCost),
      });
      setEvents((prev) => prev.map((ev) => (ev.id === activeEvent.id ? updated : ev)));
      setNewTaskTitle('');
      setShowAddTask(false);
    } catch {}
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: '60px 20px' }}>
        <div style={{ height: '380px', borderRadius: 'var(--radius-xl)' }} className="skeleton" />
      </div>
    );
  }

  const budgetSpentPct = activeEvent ? Math.min(100, Math.round((activeEvent.spent / activeEvent.budget) * 100)) : 0;
  const tasksCompletedPct = activeEvent && activeEvent.totalTasks > 0
    ? Math.round((activeEvent.tasksCompleted / activeEvent.totalTasks) * 100)
    : 0;

  return (
    <div style={{ paddingTop: '36px', paddingBottom: '96px' }}>
      <div className="container">
        
        {/* Top Header & Event Switcher */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: 'clamp(22px, 2.2vw, 28px)', fontWeight: 600, letterSpacing: '-0.015em' }}>My Events & Dashboard</h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={() => setIsNewEventModalOpen(true)}
              className="btn-primary"
              style={{ padding: '10px 20px', fontSize: '14px' }}
            >
              <Plus size={16} /> Plan New Event
            </button>
          </div>
        </div>

        {/* Event Selection Pills */}
        <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '8px', marginBottom: '32px' }}>
          {events.map((ev) => {
            const isActive = ev.id === activeEvent?.id;
            return (
              <button
                key={ev.id}
                onClick={() => setActiveEventId(ev.id)}
                style={{
                  padding: '12px 20px',
                  borderRadius: 'var(--radius-pill)',
                  border: isActive ? '2px solid var(--brand-primary)' : '1px solid var(--border-light)',
                  backgroundColor: isActive ? 'var(--rose-50)' : '#FFF',
                  color: isActive ? 'var(--brand-primary)' : 'var(--text-secondary)',
                  fontWeight: isActive ? 700 : 500,
                  fontSize: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  whiteSpace: 'nowrap',
                  boxShadow: 'var(--shadow-xs)',
                }}
              >
                <CalendarDays size={16} />
                <span>{ev.title}</span>
                <span style={{ fontSize: '11px', opacity: 0.8 }}>({ev.eventType})</span>
              </button>
            );
          })}
        </div>

        {activeEvent && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
            
            {/* Active Event Banner */}
            <div
              style={{
                background: 'linear-gradient(135deg, #111827 0%, #1E1B4B 100%)',
                color: '#FFF',
                borderRadius: 'var(--radius-xl)',
                padding: '32px',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '24px',
                boxShadow: 'var(--shadow-lg)',
              }}
            >
              <div>
                <span
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.15)',
                    padding: '4px 12px',
                    borderRadius: 'var(--radius-pill)',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: 'var(--gold-500)',
                  }}
                >
                  {activeEvent.eventType} Event
                </span>
                <h2 style={{ fontSize: '26px', fontWeight: 600, marginTop: '8px', color: '#FFF' }}>
                  {activeEvent.title}
                </h2>
                <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginTop: '8px', fontSize: '14px', color: '#CBD5E1' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <CalendarDays size={15} color="var(--brand-primary)" /> {activeEvent.date}
                  </span>
                  <span>•</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <MapPin size={15} color="var(--brand-primary)" /> {activeEvent.location}
                  </span>
                  <span>•</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Users size={15} color="var(--brand-primary)" /> {activeEvent.guestCount} Guests
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <Link
                  href="/explore"
                  className="btn-gold"
                  style={{ padding: '10px 20px', fontSize: '13px' }}
                >
                  Browse Vendors for This Event
                </Link>
              </div>
            </div>

            {/* Dashboard Metrics Cards (Section 9 Requirement) */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
              
              {/* Metric 1: Total Budget */}
              <div style={{ padding: '20px', backgroundColor: '#FFF', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-xs)' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Total Budget</span>
                <h3 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--text-primary)', marginTop: '4px' }}>
                  ₹{activeEvent.budget.toLocaleString()}
                </h3>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginTop: '4px' }}>Allocated budget</span>
              </div>

              {/* Metric 2: Spent */}
              <div style={{ padding: '20px', backgroundColor: '#FFF', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-xs)' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Spent So Far</span>
                <h3 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--brand-primary)', marginTop: '4px' }}>
                  ₹{activeEvent.spent.toLocaleString()}
                </h3>
                <span style={{ fontSize: '12px', color: 'var(--brand-primary)', fontWeight: 700, display: 'block', marginTop: '4px' }}>
                  {budgetSpentPct}% of total budget
                </span>
              </div>

              {/* Metric 3: Remaining */}
              <div style={{ padding: '20px', backgroundColor: '#FFF', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-xs)' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Remaining Budget</span>
                <h3 style={{ fontSize: '24px', fontWeight: 600, color: '#059669', marginTop: '4px' }}>
                  ₹{activeEvent.remaining.toLocaleString()}
                </h3>
                <span style={{ fontSize: '12px', color: '#059669', fontWeight: 600, display: 'block', marginTop: '4px' }}>Available funds</span>
              </div>

              {/* Metric 4: Pending Payments */}
              <div style={{ padding: '20px', backgroundColor: '#FFF', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-xs)' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Pending Payments</span>
                <h3 style={{ fontSize: '24px', fontWeight: 600, color: '#D97706', marginTop: '4px' }}>
                  ₹{activeEvent.pendingPayments.toLocaleString()}
                </h3>
                <span style={{ fontSize: '12px', color: '#D97706', fontWeight: 600, display: 'block', marginTop: '4px' }}>Due before D-day</span>
              </div>

              {/* Metric 5: Vendors Booked */}
              <div style={{ padding: '20px', backgroundColor: '#FFF', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-xs)' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Vendors Booked</span>
                <h3 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--text-primary)', marginTop: '4px' }}>
                  {activeEvent.vendorsBooked} Confirmed
                </h3>
                <Link href="/bookings" style={{ fontSize: '12px', color: 'var(--brand-primary)', fontWeight: 600, display: 'block', marginTop: '4px' }}>
                  View bookings →
                </Link>
              </div>

              {/* Metric 6: Tasks Completed */}
              <div style={{ padding: '20px', backgroundColor: '#FFF', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-xs)' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Tasks Checklist</span>
                <h3 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--text-primary)', marginTop: '4px' }}>
                  {activeEvent.tasksCompleted} / {activeEvent.totalTasks}
                </h3>
                <span style={{ fontSize: '12px', color: '#059669', fontWeight: 700, display: 'block', marginTop: '4px' }}>
                  {tasksCompletedPct}% ready
                </span>
              </div>
            </div>

            {/* Budget Progress Meter */}
            <div style={{ backgroundColor: '#FFF', padding: '24px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-light)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '14px', fontWeight: 700 }}>Event Budget Tracking</span>
                <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  ₹{activeEvent.spent.toLocaleString()} spent of ₹{activeEvent.budget.toLocaleString()}
                </span>
              </div>
              <div style={{ height: '10px', backgroundColor: '#F3F4F6', borderRadius: '5px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${budgetSpentPct}%`,
                    height: '100%',
                    background: 'var(--brand-gradient)',
                    borderRadius: '5px',
                    transition: 'width 0.4s ease',
                  }}
                />
              </div>
            </div>

            {/* Interactive Tasks Checklist Section */}
            <div style={{ backgroundColor: '#FFF', padding: '32px', borderRadius: 'var(--radius-xl)', border: '1px solid var(--border-light)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div>
                  <h3 style={{ fontSize: '20px', fontWeight: 600 }}>Event Run-Sheet & Task Checklist</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                    Check off milestones as you finalize vendors, menus, and logistics.
                  </p>
                </div>
                <button
                  onClick={() => setShowAddTask(!showAddTask)}
                  className="btn-secondary"
                  style={{ padding: '8px 16px', fontSize: '13px' }}
                >
                  <Plus size={14} /> Add Custom Task
                </button>
              </div>

              {/* Add Task Inline Form */}
              {showAddTask && (
                <form
                  onSubmit={handleAddTask}
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    padding: '16px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-light)',
                    marginBottom: '20px',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '10px',
                  }}
                >
                  <input
                    type="text"
                    required
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Task title (e.g. Confirm drone videographer)"
                    style={{ flex: 2, minWidth: '200px' }}
                  />
                  <select
                    value={newTaskCategory}
                    onChange={(e) => setNewTaskCategory(e.target.value)}
                    style={{ flex: 1, minWidth: '120px' }}
                  >
                    <option value="Venues">Venues</option>
                    <option value="Food & Catering">Food & Catering</option>
                    <option value="Photography">Photography</option>
                    <option value="Decoration">Decoration</option>
                    <option value="Entertainment">Entertainment</option>
                    <option value="Beauty & Fashion">Beauty & Fashion</option>
                    <option value="Logistics">Logistics</option>
                  </select>
                  <input
                    type="date"
                    value={newTaskDueDate}
                    onChange={(e) => setNewTaskDueDate(e.target.value)}
                    style={{ flex: 1, minWidth: '130px' }}
                  />
                  <input
                    type="number"
                    value={newTaskCost}
                    onChange={(e) => setNewTaskCost(Number(e.target.value))}
                    placeholder="Est. Cost (₹)"
                    style={{ width: '110px' }}
                  />
                  <button type="submit" className="btn-primary" style={{ padding: '8px 16px' }}>
                    Save Task
                  </button>
                </form>
              )}

              {/* Tasks List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {activeEvent.tasks.map((task) => (
                  <div
                    key={task.id}
                    onClick={() => handleToggleTask(task.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '14px 18px',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: task.completed ? '#F9FAFB' : '#FFF',
                      border: '1px solid var(--border-light)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      opacity: task.completed ? 0.75 : 1,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                      <div
                        style={{
                          width: '22px',
                          height: '22px',
                          borderRadius: '6px',
                          border: task.completed ? '2px solid #059669' : '2px solid #D1D5DB',
                          backgroundColor: task.completed ? '#059669' : 'transparent',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#FFF',
                        }}
                      >
                        {task.completed && <Check size={14} strokeWidth={3} />}
                      </div>
                      <div>
                        <span
                          style={{
                            fontSize: '14px',
                            fontWeight: 600,
                            textDecoration: task.completed ? 'line-through' : 'none',
                            color: task.completed ? 'var(--text-muted)' : 'var(--text-primary)',
                          }}
                        >
                          {task.title}
                        </span>
                        <div style={{ display: 'flex', gap: '10px', fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          <span>{task.category}</span>
                          <span>• Due: {task.dueDate}</span>
                          {task.assignedVendor && (
                            <span style={{ color: 'var(--brand-primary)', fontWeight: 600 }}>
                              Assigned: {task.assignedVendor}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {task.cost && (
                      <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                        ₹{task.cost.toLocaleString()}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Plan Event Modal */}
      {isNewEventModalOpen && (
        <PlanEventModal
          onClose={() => {
            setIsNewEventModalOpen(false);
            loadEvents();
          }}
        />
      )}
    </div>
  );
}
