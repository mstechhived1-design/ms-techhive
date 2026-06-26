'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Plus, Clock, Save, X, Trash2 } from 'lucide-react';
import { getApiUrl } from '@/lib/config/env';

interface Shift {
  _id: string;
  name: string;
  startTime: string;
  endTime: string;
  gracePeriodMinutes: number;
  workingDays: number[];
}

export default function ShiftsPage() {
  const { isAuthenticated } = useAuth();
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [assignForm, setAssignForm] = useState({ employeeId: '', shiftId: '' });
  const [assignMessage, setAssignMessage] = useState('');
  const [selectedShiftId, setSelectedShiftId] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    startTime: '09:00',
    endTime: '18:00',
    gracePeriodMinutes: 15,
    workingDays: [1, 2, 3, 4, 5]
  });

  const daysOfWeek = [
    { value: 0, label: 'Sunday' },
    { value: 1, label: 'Monday' },
    { value: 2, label: 'Tuesday' },
    { value: 3, label: 'Wednesday' },
    { value: 4, label: 'Thursday' },
    { value: 5, label: 'Friday' },
    { value: 6, label: 'Saturday' }
  ];

  useEffect(() => {
    if (isAuthenticated) {
      fetchShifts();
      fetchEmployees();
    }
  }, [isAuthenticated]);

  const fetchEmployees = async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${getApiUrl().replace(/\/api$/, '')}/api/employees`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setEmployees(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch employees', err);
    }
  };

  const fetchShifts = async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${getApiUrl().replace(/\/api$/, '')}/api/shifts`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setShifts(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch shifts', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDayToggle = (day: number) => {
    setFormData(prev => {
      const isSelected = prev.workingDays.includes(day);
      const newDays = isSelected 
        ? prev.workingDays.filter(d => d !== day)
        : [...prev.workingDays, day].sort();
      return { ...prev, workingDays: newDays };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${getApiUrl().replace(/\/api$/, '')}/api/shifts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (data.success) {
        setShifts([data.data, ...shifts]);
        setShowForm(false);
        setFormData({ name: '', startTime: '09:00', endTime: '18:00', gracePeriodMinutes: 15, workingDays: [1,2,3,4,5] });
      } else {
        alert(data.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this shift?')) return;
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${getApiUrl().replace(/\/api$/, '')}/api/shifts/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setShifts(shifts.filter(s => s._id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAssignShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignForm.employeeId || !assignForm.shiftId) {
      setAssignMessage('Please select both employee and shift');
      return;
    }
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${getApiUrl().replace(/\/api$/, '')}/api/shifts/assign`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(assignForm)
      });
      const data = await res.json();
      if (data.success) {
        setAssignMessage('Shift assigned successfully!');
        setAssignForm({ employeeId: '', shiftId: '' });
        fetchEmployees(); // refresh to show assigned shift if needed
      } else {
        setAssignMessage(data.error || 'Failed to assign shift');
      }
    } catch (err) {
      setAssignMessage('Error assigning shift');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Clock className="w-6 h-6 text-primary" /> Shift Management
          </h1>
          <p className="text-muted-foreground mt-1">Manage employee working hours and schedules</p>
        </div>
        <div className="flex gap-3">
          {!showForm && (
            <button 
              onClick={() => setShowForm(true)}
              className="bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-lg font-medium flex items-center gap-2"
            >
              <Plus size={18} /> Add New Shift
            </button>
          )}
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
        <h2 className="text-lg font-bold text-foreground mb-4">Assign Shift to Employee</h2>
        {assignMessage && (
          <div className="mb-4 p-3 rounded bg-zinc-800 text-yellow-500 border border-yellow-500/20 text-sm">
            {assignMessage}
          </div>
        )}
        <form onSubmit={handleAssignShift} className="flex flex-col md:flex-row gap-4 items-end">
          <div className="flex-1 w-full">
            <label className="block text-sm font-medium mb-1">Select Employee</label>
            <select 
              value={assignForm.employeeId} 
              onChange={e => setAssignForm({...assignForm, employeeId: e.target.value})}
              className="w-full bg-background border border-border rounded-lg px-3 py-2 text-foreground focus:ring-1 focus:ring-primary outline-none"
            >
              <option value="">-- Choose Employee --</option>
              {employees.map(emp => (
                <option key={emp._id} value={emp._id}>
                  {emp.firstName} {emp.lastName} {emp.shift ? `(Current: ${shifts.find(s => s._id === emp.shift)?.name || 'Unknown'})` : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 w-full">
            <label className="block text-sm font-medium mb-1">Select Shift</label>
            <select 
              value={assignForm.shiftId} 
              onChange={e => setAssignForm({...assignForm, shiftId: e.target.value})}
              className="w-full bg-background border border-border rounded-lg px-3 py-2 text-foreground focus:ring-1 focus:ring-primary outline-none"
            >
              <option value="">-- Choose Shift --</option>
              {shifts.map(shift => (
                <option key={shift._id} value={shift._id}>{shift.name}</option>
              ))}
            </select>
          </div>
          <div className="w-full md:w-auto">
            <button type="submit" className="w-full md:w-auto bg-zinc-800 hover:bg-zinc-700 text-white px-6 py-2 rounded-lg font-medium border border-zinc-700">
              Assign
            </button>
          </div>
        </form>
      </div>

      {showForm && (
        <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold text-foreground">Create Shift</h2>
            <button onClick={() => setShowForm(false)} className="text-muted-foreground hover:text-foreground">
              <X size={20} />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Shift Name</label>
                <input 
                  type="text" 
                  value={formData.name} 
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full bg-background border border-border rounded-lg px-3 py-2 text-foreground focus:ring-1 focus:ring-primary outline-none"
                  placeholder="e.g. Morning Shift"
                  required 
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Grace Period (Minutes)</label>
                <input 
                  type="number" 
                  value={formData.gracePeriodMinutes} 
                  onChange={e => setFormData({...formData, gracePeriodMinutes: Number(e.target.value)})}
                  className="w-full bg-background border border-border rounded-lg px-3 py-2 text-foreground focus:ring-1 focus:ring-primary outline-none"
                  required 
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Start Time</label>
                <input 
                  type="time" 
                  value={formData.startTime} 
                  onChange={e => setFormData({...formData, startTime: e.target.value})}
                  className="w-full bg-background border border-border rounded-lg px-3 py-2 text-foreground focus:ring-1 focus:ring-primary outline-none"
                  required 
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">End Time</label>
                <input 
                  type="time" 
                  value={formData.endTime} 
                  onChange={e => setFormData({...formData, endTime: e.target.value})}
                  className="w-full bg-background border border-border rounded-lg px-3 py-2 text-foreground focus:ring-1 focus:ring-primary outline-none"
                  required 
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2">Working Days</label>
              <div className="flex flex-wrap gap-2">
                {daysOfWeek.map(day => (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => handleDayToggle(day.value)}
                    className={`px-3 py-1 text-sm rounded-full border ${formData.workingDays.includes(day.value) ? 'bg-primary/20 border-primary text-primary' : 'bg-background border-border text-muted-foreground'}`}
                  >
                    {day.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end mt-4">
              <button 
                type="submit" 
                className="bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-2 rounded-lg font-medium flex items-center gap-2"
              >
                <Save size={18} /> Save Shift
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="text-center text-muted-foreground py-10">Loading shifts...</div>
      ) : shifts.length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-8 text-center">
          <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
          <h3 className="text-lg font-semibold text-foreground mb-1">No Shifts Found</h3>
          <p className="text-muted-foreground">You haven't created any work shifts yet.</p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {shifts.map(shift => {
              const isSelected = selectedShiftId === shift._id;
              const assignedCount = employees.filter(emp => emp.shift === shift._id).length;
              return (
                <div 
                  key={shift._id} 
                  onClick={() => setSelectedShiftId(selectedShiftId === shift._id ? null : shift._id)}
                  className={`bg-card border rounded-xl p-5 hover:border-primary/50 transition-all cursor-pointer select-none ${isSelected ? 'border-primary ring-1 ring-primary' : 'border-border'}`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="text-lg font-bold text-foreground">{shift.name}</h3>
                    <button 
                      onClick={(e) => { e.stopPropagation(); handleDelete(shift._id); }} 
                      className="text-red-500 hover:text-red-400 p-1 bg-red-500/10 rounded"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <div className="space-y-2 text-sm text-muted-foreground">
                    <div className="flex justify-between border-b border-border pb-1">
                      <span>Timing</span>
                      <span className="font-semibold text-foreground">{shift.startTime} - {shift.endTime}</span>
                    </div>
                    <div className="flex justify-between border-b border-border pb-1">
                      <span>Grace Period</span>
                      <span className="font-semibold text-foreground">{shift.gracePeriodMinutes} mins</span>
                    </div>
                    <div className="flex justify-between border-b border-border pb-1">
                      <span>Assigned Employees</span>
                      <span className="font-semibold text-foreground bg-primary/10 text-primary px-2 py-0.5 rounded">{assignedCount}</span>
                    </div>
                    <div className="pt-1">
                      <span className="block mb-1 text-xs">Days:</span>
                      <div className="flex flex-wrap gap-1">
                        {shift.workingDays.map(d => (
                          <span key={d} className="bg-primary/10 text-primary text-xs px-2 py-0.5 rounded">
                            {daysOfWeek.find(dow => dow.value === d)?.label.substring(0, 3)}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {selectedShiftId && (
            <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                Employees Assigned to &ldquo;{shifts.find(s => s._id === selectedShiftId)?.name}&rdquo;
              </h3>
              {employees.filter(emp => emp.shift === selectedShiftId).length === 0 ? (
                <p className="text-muted-foreground text-sm italic">No employees assigned to this shift yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {employees.filter(emp => emp.shift === selectedShiftId).map(emp => (
                    <div key={emp._id} className="flex items-center gap-3 p-3 bg-zinc-950/40 border border-zinc-850 rounded-lg">
                      <img 
                        src={emp.profileImage || '/images/hero-character.png'} 
                        alt={emp.firstName} 
                        className="w-10 h-10 rounded-full object-cover border border-zinc-800"
                        onError={(e) => { e.currentTarget.src = '/images/hero-character.png'; }}
                      />
                      <div>
                        <p className="text-sm font-bold text-foreground">{emp.firstName} {emp.lastName}</p>
                        <p className="text-xs text-muted-foreground">{emp.position} | {emp.empId}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
