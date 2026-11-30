'use client';

import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Search,
  Plus,
  Edit2,
  Trash2,
  ArrowLeft,
  X,
  CheckCircle2,
  ListTodo,
  MapPin,
  Users,
} from 'lucide-react';
import { api } from '@/lib/api';
import { EventItem } from '@/lib/types';

interface EventsTabProps {
  onBack: () => void;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export default function EventsTab({ onBack, showToast }: EventsTabProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [activeEventId, setActiveEventId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    eventType: 'Wedding',
    date: '',
    location: 'Mumbai',
    guestCount: 200,
    budget: 800000,
    spent: 0,
  });

  const loadEvents = async () => {
    setIsLoading(true);
    try {
      const data = await api.getEvents().catch(() => [] as EventItem[]);
      setEvents(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      showToast('Failed to load events', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const openAddModal = () => {
    setIsEditing(false);
    setActiveEventId(null);
    setFormData({
      title: 'Grand Wedding Celebration',
      eventType: 'Wedding',
      date: new Date().toISOString().split('T')[0],
      location: 'Mumbai',
      guestCount: 250,
      budget: 1000000,
      spent: 0,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (evt: EventItem) => {
    setIsEditing(true);
    setActiveEventId(evt.id);
    setFormData({
      title: evt.title || '',
      eventType: evt.eventType || 'Wedding',
      date: evt.date || '',
      location: evt.location || 'Mumbai',
      guestCount: Number(evt.guestCount) || 100,
      budget: Number(evt.budget) || 500000,
      spent: Number(evt.spent) || 0,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      showToast('Event title is required', 'error');
      return;
    }

    try {
      if (isEditing && activeEventId) {
        await api.updateEvent(activeEventId, formData);
        showToast(`Event "${formData.title}" updated successfully`);
      } else {
        await api.createEvent(formData);
        showToast(`Event "${formData.title}" created successfully in database`);
      }
      setIsModalOpen(false);
      await loadEvents();
    } catch (err: any) {
      console.error(err);
      showToast('Failed to save event', 'error');
    }
  };

  const handleDelete = async (evt: EventItem) => {
    if (!window.confirm(`Permanently delete event "${evt.title}" and its checklist tasks?`)) return;
    try {
      await api.deleteEvent(evt.id);
      showToast(`Event "${evt.title}" deleted`);
      setEvents((prev) => prev.filter((item) => item.id !== evt.id));
    } catch (err) {
      showToast('Failed to delete event', 'error');
    }
  };

  const toggleTask = async (eventId: string, taskId: string) => {
    try {
      await api.toggleEventTask(eventId, taskId);
      await loadEvents();
      showToast('Task status toggled');
    } catch (err) {
      showToast('Failed to toggle task', 'error');
    }
  };

  const filteredEvents = events.filter((e) =>
    e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    e.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
    e.eventType.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div>
      {/* Top Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '14px',
          marginBottom: '20px',
        }}
      >
        <div>
          <button
            onClick={onBack}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '8px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E8E0D5',
              color: '#252C35',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <ArrowLeft size={15} color="#722F37" />
            <span>Back to Dashboard</span>
          </button>
          <div style={{ fontSize: '13px', color: '#6E7B8D', marginTop: '6px' }}>
            <span>Dashboard</span>
            <span style={{ margin: '0 6px' }}>/</span>
            <span style={{ color: '#252C35', fontWeight: 700 }}>Events & Planner Projects</span>
          </div>
        </div>

        <button
          onClick={openAddModal}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            borderRadius: '10px',
            backgroundColor: '#722F37',
            color: '#FFFFFF',
            fontSize: '13.5px',
            fontWeight: 700,
            border: 'none',
            cursor: 'pointer',
            boxShadow: '0 2px 4px rgba(114, 47, 55, 0.25)',
          }}
        >
          <Plus size={16} />
          <span>Create Event</span>
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '14px',
          padding: '16px 20px',
          border: '1px solid #E8E0D5',
          marginBottom: '20px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '14px',
        }}
      >
        <div style={{ position: 'relative', width: '360px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: '#9AA6B7' }} />
          <input
            type="text"
            placeholder="Search event title, city, type..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '9px 12px 9px 36px',
              borderRadius: '8px',
              border: '1px solid #E8E0D5',
              fontSize: '13px',
              outline: 'none',
            }}
          />
        </div>

        <div style={{ fontSize: '13px', color: '#6E7B8D', fontWeight: 600 }}>
          Showing <span style={{ color: '#722F37', fontWeight: 600 }}>{filteredEvents.length}</span> of {events.length} planned celebrations
        </div>
      </div>

      {/* Events Cards Grid */}
      {isLoading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#6E7B8D' }}>Loading events from MySQL database...</div>
      ) : filteredEvents.length === 0 ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#6E7B8D' }}>No events found matching your search.</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '18px' }}>
          {filteredEvents.map((evt) => (
            <div
              key={evt.id}
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '16px',
                border: '1px solid #E8E0D5',
                padding: '20px',
                boxShadow: '0 2px 6px rgba(37, 44, 53, 0.03)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px', marginBottom: '8px' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#252C35' }}>{evt.title}</h3>
                    <div style={{ fontSize: '12px', color: '#722F37', fontWeight: 700, marginTop: '2px' }}>
                      {evt.eventType} • {evt.date || 'TBD'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      onClick={() => openEditModal(evt)}
                      title="Edit Event"
                      style={{
                        padding: '6px 9px',
                        borderRadius: '6px',
                        backgroundColor: '#F8F4EE',
                        border: '1px solid #E8E0D5',
                        color: '#722F37',
                        cursor: 'pointer',
                      }}
                    >
                      <Edit2 size={13} />
                    </button>
                    <button
                      onClick={() => handleDelete(evt)}
                      title="Delete Event"
                      style={{
                        padding: '6px 9px',
                        borderRadius: '6px',
                        backgroundColor: '#FEF2F2',
                        border: '1px solid #FECACA',
                        color: '#DC2626',
                        cursor: 'pointer',
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', color: '#4A5565', fontSize: '12.5px', marginBottom: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <MapPin size={13} color="#9AA6B7" />
                    <span>{evt.location}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Users size={13} color="#9AA6B7" />
                    <span>{evt.guestCount} Guests</span>
                  </div>
                </div>

                {/* Financial Summary */}
                <div
                  style={{
                    backgroundColor: '#FAF6F0',
                    borderRadius: '10px',
                    padding: '12px 14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginBottom: '14px',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '11px', color: '#9AA6B7', fontWeight: 700, textTransform: 'uppercase' }}>Budget</div>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: '#252C35' }}>
                      ₹{Number(evt.budget).toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#9AA6B7', fontWeight: 700, textTransform: 'uppercase' }}>Spent</div>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: '#16A34A' }}>
                      ₹{Number(evt.spent).toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#9AA6B7', fontWeight: 700, textTransform: 'uppercase' }}>Remaining</div>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: '#D97706' }}>
                      ₹{Number(evt.remaining).toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Tasks Checklist */}
                {Array.isArray(evt.tasks) && evt.tasks.length > 0 && (
                  <div>
                    <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#6E7B8D', marginBottom: '8px', display: 'flex', justifyContent: 'space-between' }}>
                      <span>Checklist Tasks ({evt.tasksCompleted}/{evt.totalTasks})</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {evt.tasks.map((t) => (
                        <div
                          key={t.id}
                          onClick={() => toggleTask(evt.id, t.id)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '6px 10px',
                            borderRadius: '8px',
                            backgroundColor: t.completed ? '#F0FDF4' : '#FFFFFF',
                            border: '1px solid #E8E0D5',
                            fontSize: '12px',
                            cursor: 'pointer',
                          }}
                        >
                          <input type="checkbox" checked={t.completed} readOnly />
                          <span style={{ textDecoration: t.completed ? 'line-through' : 'none', color: t.completed ? '#6E7B8D' : '#252C35', flex: 1 }}>
                            {t.title}
                          </span>
                          <span style={{ fontSize: '11px', color: '#9AA6B7' }}>{t.category}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit / Add Modal */}
      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(37, 44, 53, 0.55)',
            backdropFilter: 'blur(3px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '540px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              border: '1px solid #E8E0D5',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '18px 24px',
                borderBottom: '1px solid #E8E0D5',
                backgroundColor: '#FAF6F0',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#252C35' }}>
                {isEditing ? 'Edit Event Project' : 'Create New Event Project'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6E7B8D' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ padding: '24px' }}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                  Event Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Event Type
                  </label>
                  <select
                    value={formData.eventType}
                    onChange={(e) => setFormData({ ...formData, eventType: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  >
                    <option value="Wedding">Wedding</option>
                    <option value="Reception">Reception</option>
                    <option value="Birthday">Birthday</option>
                    <option value="Anniversary">Anniversary</option>
                    <option value="Corporate Event">Corporate Event</option>
                    <option value="Engagement">Engagement</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Event Date
                  </label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Location / City
                  </label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Guest Count
                  </label>
                  <input
                    type="number"
                    value={formData.guestCount}
                    onChange={(e) => setFormData({ ...formData, guestCount: Number(e.target.value) })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '24px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Total Budget (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    value={formData.budget}
                    onChange={(e) => setFormData({ ...formData, budget: Number(e.target.value) })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Amount Spent (₹)
                  </label>
                  <input
                    type="number"
                    value={formData.spent}
                    onChange={(e) => setFormData({ ...formData, spent: Number(e.target.value) })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '8px',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E8E0D5',
                    color: '#6E7B8D',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '9px 22px',
                    borderRadius: '8px',
                    backgroundColor: '#722F37',
                    border: 'none',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {isEditing ? 'Save Changes' : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

