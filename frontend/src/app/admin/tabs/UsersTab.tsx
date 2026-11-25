'use client';

import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Plus,
  Edit2,
  Trash2,
  ArrowLeft,
  X,
  Shield,
  Mail,
  Phone,
  MapPin,
  Lock,
  Ban,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  UserX,
} from 'lucide-react';
import { api } from '@/lib/api';
import { UserProfile } from '@/lib/types';

interface UsersTabProps {
  onBack: () => void;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export default function UsersTab({ onBack, showToast }: UsersTabProps) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [activeUserId, setActiveUserId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'customer' as 'customer' | 'vendor' | 'admin',
    phone: '',
    city: 'Mumbai',
    address: '',
    status: 'active' as 'active' | 'suspended',
    suspensionReason: '',
  });

  // Suspend Modal
  const [suspendModalUser, setSuspendModalUser] = useState<UserProfile | null>(null);
  const [suspensionReasonInput, setSuspensionReasonInput] = useState('');
  const [isSubmittingSuspension, setIsSubmittingSuspension] = useState(false);

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const data = await api.getAllUsers().catch(() => [] as UserProfile[]);
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      showToast('Failed to load users', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const openAddModal = () => {
    setIsEditing(false);
    setActiveUserId(null);
    setFormData({
      name: '',
      email: '',
      password: '',
      role: 'customer',
      phone: '',
      city: 'Mumbai',
      address: '',
      status: 'active',
      suspensionReason: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (u: UserProfile) => {
    setIsEditing(true);
    setActiveUserId(u.id);
    setFormData({
      name: u.name || '',
      email: u.email || '',
      password: '',
      role: (u.role as any) || 'customer',
      phone: u.phone || '',
      city: u.city || 'Mumbai',
      address: u.address || '',
      status: (u.status as any) || (u.isSuspended ? 'suspended' : 'active'),
      suspensionReason: u.suspensionReason || '',
    });
    setIsModalOpen(true);
  };

  const openSuspendModal = (u: UserProfile) => {
    setSuspendModalUser(u);
    setSuspensionReasonInput(u.suspensionReason || '');
  };

  const handleConfirmSuspend = async () => {
    if (!suspendModalUser) return;
    setIsSubmittingSuspension(true);
    try {
      await api.suspendUser(suspendModalUser.id, true, suspensionReasonInput.trim());
      showToast(`User account "${suspendModalUser.name}" has been suspended`, 'info');
      setSuspendModalUser(null);
      await loadUsers();
    } catch (err: any) {
      console.error(err);
      showToast('Failed to suspend user account', 'error');
    } finally {
      setIsSubmittingSuspension(false);
    }
  };

  const handleUnsuspend = async (u: UserProfile) => {
    try {
      await api.suspendUser(u.id, false);
      showToast(`User account "${u.name}" reactivated successfully`, 'success');
      await loadUsers();
    } catch (err) {
      console.error(err);
      showToast('Failed to reactivate user account', 'error');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim()) {
      showToast('Name and email are required', 'error');
      return;
    }

    try {
      if (isEditing && activeUserId) {
        await api.updateUser(activeUserId, formData);
        showToast(`User "${formData.name}" updated successfully`);
      } else {
        await api.createUser(formData);
        showToast(`User "${formData.name}" added successfully`);
      }
      setIsModalOpen(false);
      await loadUsers();
    } catch (err: any) {
      console.error(err);
      showToast('Failed to save user', 'error');
    }
  };

  const handleDelete = async (u: UserProfile) => {
    if (!window.confirm(`Permanently delete account for "${u.name}" (${u.email})?`)) return;
    try {
      await api.deleteUser(u.id);
      showToast(`User "${u.name}" deleted`);
      setUsers((prev) => prev.filter((item) => item.id !== u.id));
    } catch (err) {
      showToast('Failed to delete user', 'error');
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.phone || '').includes(searchQuery) ||
      (u.city || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const isUserSuspended = Boolean(u.isSuspended || u.status === 'suspended');
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && !isUserSuspended) ||
      (statusFilter === 'suspended' && isUserSuspended);
    return matchesSearch && matchesRole && matchesStatus;
  });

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
            <span style={{ color: '#252C35', fontWeight: 700 }}>Customers & Users</span>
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
          <span>Add New User</span>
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
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '12px', flex: 1, minWidth: 'min(100%, 240px)' }}>
          <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: '380px' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: '#9AA6B7' }} />
            <input
              type="text"
              placeholder="Search user name, email, phone, city..."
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

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            style={{
              padding: '9px 14px',
              borderRadius: '8px',
              border: '1px solid #E8E0D5',
              fontSize: '13px',
              backgroundColor: '#FFFFFF',
              color: '#252C35',
              fontWeight: 600,
            }}
          >
            <option value="all">All Roles</option>
            <option value="customer">Customers</option>
            <option value="vendor">Vendors</option>
            <option value="admin">Administrators</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            style={{
              padding: '9px 14px',
              borderRadius: '8px',
              border: '1px solid #E8E0D5',
              fontSize: '13px',
              backgroundColor: '#FFFFFF',
              color: '#252C35',
              fontWeight: 600,
            }}
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="suspended">Suspended Only</option>
          </select>
        </div>

        <div style={{ fontSize: '13px', fontWeight: 600, color: '#6E7B8D' }}>
          Showing <span style={{ color: '#722F37', fontWeight: 800 }}>{filteredUsers.length}</span> of {users.length} users
        </div>
      </div>

      {/* Users Table */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          border: '1px solid #E8E0D5',
          overflow: 'hidden',
          boxShadow: '0 2px 6px rgba(37, 44, 53, 0.03)',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ backgroundColor: '#FAF6F0', borderBottom: '1px solid #E8E0D5', color: '#6E7B8D', fontWeight: 700 }}>
                <th style={{ padding: '14px 18px' }}>User & Avatar</th>
                <th style={{ padding: '14px 18px' }}>Email & Phone</th>
                <th style={{ padding: '14px 18px' }}>Role</th>
                <th style={{ padding: '14px 18px' }}>Status</th>
                <th style={{ padding: '14px 18px' }}>City & Address</th>
                <th style={{ padding: '14px 18px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: '#6E7B8D' }}>
                    Loading users from MySQL database...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: '#6E7B8D' }}>
                    No users found matching your search.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const isSuspended = Boolean(u.isSuspended || u.status === 'suspended');

                  return (
                    <tr
                      key={u.id}
                      style={{
                        borderBottom: '1px solid #F1ECE4',
                        backgroundColor: isSuspended ? '#FFFDFD' : '#FFFFFF',
                        transition: 'background-color 0.15s ease',
                      }}
                    >
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div
                            style={{
                              width: '38px',
                              height: '38px',
                              borderRadius: '50%',
                              overflow: 'hidden',
                              backgroundColor: '#E8E0D5',
                              border: isSuspended ? '2px solid #FCA5A5' : '1px solid #E8E0D5',
                              flexShrink: 0,
                            }}
                          >
                            <img
                              src={u.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
                              alt={u.name}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          </div>
                          <div>
                            <div style={{ fontWeight: 800, color: isSuspended ? '#991B1B' : '#252C35' }}>
                              {u.name}
                            </div>
                            <div style={{ fontSize: '11px', color: '#9AA6B7', fontFamily: 'monospace' }}>{u.id}</div>
                          </div>
                        </div>
                      </td>

                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ color: '#252C35', fontWeight: 600 }}>{u.email}</div>
                        <div style={{ fontSize: '12px', color: '#6E7B8D' }}>{u.phone || 'No phone recorded'}</div>
                      </td>

                      <td style={{ padding: '14px 18px' }}>
                        <span
                          style={{
                            backgroundColor:
                              u.role === 'admin'
                                ? '#FEE2E2'
                                : u.role === 'vendor'
                                ? '#FEF3C7'
                                : '#DCFCE7',
                            color:
                              u.role === 'admin'
                                ? '#B91C1C'
                                : u.role === 'vendor'
                                ? '#B45309'
                                : '#15803D',
                            padding: '3px 10px',
                            borderRadius: '9999px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            textTransform: 'capitalize',
                          }}
                        >
                          {u.role || 'customer'}
                        </span>
                      </td>

                      {/* Account Status Badge */}
                      <td style={{ padding: '14px 18px' }}>
                        {isSuspended ? (
                          <div style={{ display: 'inline-flex', flexDirection: 'column', gap: '3px' }}>
                            <span
                              style={{
                                backgroundColor: '#FEE2E2',
                                color: '#DC2626',
                                border: '1px solid #FECACA',
                                padding: '3px 9px',
                                borderRadius: '9999px',
                                fontSize: '11px',
                                fontWeight: 800,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                width: 'fit-content',
                              }}
                            >
                              <Ban size={11} />
                              <span>Suspended</span>
                            </span>
                            {u.suspensionReason && (
                              <span
                                style={{
                                  fontSize: '11px',
                                  color: '#B91C1C',
                                  maxWidth: '150px',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                                title={u.suspensionReason}
                              >
                                {u.suspensionReason}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span
                            style={{
                              backgroundColor: '#DCFCE7',
                              color: '#15803D',
                              border: '1px solid #BBF7D0',
                              padding: '3px 9px',
                              borderRadius: '9999px',
                              fontSize: '11px',
                              fontWeight: 800,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                            }}
                          >
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#15803D' }} />
                            <span>Active</span>
                          </span>
                        )}
                      </td>

                      <td style={{ padding: '14px 18px', color: '#4A5565' }}>
                        <div style={{ fontWeight: 600 }}>{u.city || 'Mumbai'}</div>
                        <div style={{ fontSize: '11.5px', color: '#9AA6B7' }}>{u.address || '—'}</div>
                      </td>

                      <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          {/* Suspend or Reactivate Button */}
                          {isSuspended ? (
                            <button
                              type="button"
                              onClick={() => handleUnsuspend(u)}
                              title="Reactivate user account"
                              style={{
                                padding: '6px 10px',
                                borderRadius: '6px',
                                backgroundColor: '#ECFDF5',
                                border: '1px solid #A7F3D0',
                                color: '#059669',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '12px',
                                fontWeight: 700,
                              }}
                            >
                              <CheckCircle2 size={13} />
                              <span>Reactivate</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openSuspendModal(u)}
                              title="Suspend user account"
                              style={{
                                padding: '6px 10px',
                                borderRadius: '6px',
                                backgroundColor: '#FFFBEB',
                                border: '1px solid #FDE68A',
                                color: '#D97706',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '12px',
                                fontWeight: 700,
                              }}
                            >
                              <Ban size={13} />
                              <span>Suspend</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            title="Edit User"
                            style={{
                              padding: '6px 10px',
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
                            type="button"
                            onClick={() => handleDelete(u)}
                            title="Delete User"
                            style={{
                              padding: '6px 10px',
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
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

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
              maxHeight: '90vh',
              overflowY: 'auto',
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
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#252C35' }}>
                {isEditing ? 'Edit User Profile' : 'Add New User Account'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6E7B8D' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ padding: '24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Role *
                  </label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  >
                    <option value="customer">Customer</option>
                    <option value="vendor">Vendor</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                  {isEditing ? 'New Password (leave blank to keep current)' : 'Password *'}
                </label>
                <input
                  type="password"
                  required={!isEditing}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder={isEditing ? '••••••••' : 'Min 6 characters'}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '14px', marginBottom: '24px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    City
                  </label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Address
                  </label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>
              </div>

              {/* Account Status & Suspension Details in Modal */}
              <div
                style={{
                  backgroundColor: formData.status === 'suspended' ? '#FEF2F2' : '#F8F4EE',
                  border: formData.status === 'suspended' ? '1px solid #FECACA' : '1px solid #E8E0D5',
                  borderRadius: '10px',
                  padding: '14px',
                  marginBottom: '20px',
                }}
              >
                <div style={{ marginBottom: formData.status === 'suspended' ? '12px' : 0 }}>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Account Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1px solid #E8E0D5',
                      fontSize: '13px',
                      backgroundColor: '#FFFFFF',
                      fontWeight: 700,
                      color: formData.status === 'suspended' ? '#DC2626' : '#15803D',
                    }}
                  >
                    <option value="active">Active (Normal Access)</option>
                    <option value="suspended">Suspended (Blocked from Login)</option>
                  </select>
                </div>

                {formData.status === 'suspended' && (
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#991B1B', marginBottom: '6px' }}>
                      Reason for Suspension
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Terms violation, unpaid charges, suspicious activity"
                      value={formData.suspensionReason}
                      onChange={(e) => setFormData({ ...formData, suspensionReason: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: '6px',
                        border: '1px solid #FCA5A5',
                        fontSize: '12.5px',
                        backgroundColor: '#FFFFFF',
                      }}
                    />
                  </div>
                )}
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
                  {isEditing ? 'Save Changes' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Suspend Confirmation Modal */}
      {suspendModalUser && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 110,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={() => setSuspendModalUser(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '20px',
              width: '100%',
              maxWidth: '480px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              overflow: 'hidden',
              border: '1px solid #FECACA',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '20px 24px',
                borderBottom: '1px solid #FEE2E2',
                backgroundColor: '#FEF2F2',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    backgroundColor: '#FEE2E2',
                    border: '1px solid #FECACA',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#DC2626',
                  }}
                >
                  <Ban size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: '#991B1B' }}>
                    Suspend User Account
                  </h3>
                  <div style={{ fontSize: '12px', color: '#B91C1C' }}>
                    Restrict access and terminate active sessions
                  </div>
                </div>
              </div>
              <button
                onClick={() => setSuspendModalUser(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#991B1B',
                  cursor: 'pointer',
                  padding: '4px',
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '24px' }}>
              {/* User Identity Preview */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  backgroundColor: '#F8F4EE',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  marginBottom: '16px',
                  border: '1px solid #E8E0D5',
                }}
              >
                <img
                  src={
                    suspendModalUser.avatar ||
                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'
                  }
                  alt={suspendModalUser.name}
                  style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }}
                />
                <div>
                  <div style={{ fontWeight: 800, fontSize: '14px', color: '#252C35' }}>
                    {suspendModalUser.name}
                  </div>
                  <div style={{ fontSize: '12px', color: '#6E7B8D' }}>
                    {suspendModalUser.email} &bull;{' '}
                    <span style={{ textTransform: 'capitalize', fontWeight: 700 }}>
                      {suspendModalUser.role || 'customer'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Warning Notice */}
              <div
                style={{
                  backgroundColor: '#FFFBEB',
                  border: '1px solid #FDE68A',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  marginBottom: '16px',
                  fontSize: '12.5px',
                  color: '#92400E',
                  lineHeight: 1.45,
                }}
              >
                <strong>Warning:</strong> Suspending this account will immediately block the user from logging in on PlanZoo. Their current active portal session will be terminated.
              </div>

              {/* Optional Reason Input */}
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    color: '#252C35',
                    marginBottom: '6px',
                  }}
                >
                  Reason for Suspension (Optional)
                </label>
                <textarea
                  rows={3}
                  value={suspensionReasonInput}
                  onChange={(e) => setSuspensionReasonInput(e.target.value)}
                  placeholder="e.g. Terms of service violation, unpaid fees, dispute..."
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #E8E0D5',
                    fontSize: '13px',
                    resize: 'vertical',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Buttons */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '12px',
                  marginTop: '20px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setSuspendModalUser(null)}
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
                  type="button"
                  disabled={isSubmittingSuspension}
                  onClick={handleConfirmSuspend}
                  style={{
                    padding: '9px 22px',
                    borderRadius: '8px',
                    backgroundColor: '#DC2626',
                    border: 'none',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    cursor: isSubmittingSuspension ? 'not-allowed' : 'pointer',
                    opacity: isSubmittingSuspension ? 0.7 : 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <Ban size={14} />
                  <span>{isSubmittingSuspension ? 'Suspending...' : 'Suspend Account'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

