'use client';

import React, { useState, useEffect } from 'react';
import { Loader2, Pencil, Trash2, X, Check } from 'lucide-react';

export default function AdminTasksView({ token, backendUrl }: { token: string, backendUrl: string }) {
  const [tasks, setTasks] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [newTask, setNewTask] = useState({ title: '', description: '', assignedTo: '', dueDate: '' });
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [taskFilterDate, setTaskFilterDate] = useState('');
  const [taskPage, setTaskPage] = useState(1);

  // Edit state
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTask, setEditTask] = useState({ title: '', description: '', dueDate: '', status: '', assignedTo: '' });
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetchTasksAndEmployees();
  }, [token]);

  const fetchTasksAndEmployees = async () => {
    setLoading(true);
    try {
      const [taskRes, empRes] = await Promise.all([
        fetch(`${backendUrl}/api/tasks`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${backendUrl}/api/employees`, { headers: { 'Authorization': `Bearer ${token}` } })
      ]);
      const taskData = await taskRes.json();
      const empData = await empRes.json();
      
      if (taskData.success) setTasks(taskData.data);
      if (empData.success) setEmployees(empData.data);
    } catch (err) {
      console.error('Failed to fetch data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setAdding(true);
      const res = await fetch(`${backendUrl}/api/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newTask)
      });
      const data = await res.json();
      if (data.success) {
        setTasks([data.data, ...tasks]);
        setNewTask({ title: '', description: '', assignedTo: '', dueDate: '' });
      }
    } catch (err) {
      console.error('Failed to create task', err);
    } finally {
      setAdding(false);
    }
  };

  const startEditing = (task: any) => {
    setEditingTaskId(task._id);
    setEditTask({
      title: task.title || '',
      description: task.description || '',
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
      status: task.status || 'Pending',
      assignedTo: task.assignedTo?._id || task.assignedTo || ''
    });
  };

  const handleSaveEdit = async (taskId: string) => {
    setSaving(true);
    try {
      const res = await fetch(`${backendUrl}/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(editTask)
      });
      const data = await res.json();
      if (data.success) {
        setTasks(prev => prev.map(t => t._id === taskId ? { ...t, ...data.data } : t));
        setEditingTaskId(null);
      } else {
        // Optimistic update if API doesn't return updated task
        setTasks(prev => prev.map(t => {
          if (t._id !== taskId) return t;
          const assignedEmp = employees.find(e => e._id === editTask.assignedTo);
          return { ...t, title: editTask.title, description: editTask.description, dueDate: editTask.dueDate, status: editTask.status, assignedTo: assignedEmp || t.assignedTo };
        }));
        setEditingTaskId(null);
      }
    } catch (err) {
      console.error('Failed to update task', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    setDeletingId(taskId);
    try {
      const res = await fetch(`${backendUrl}/api/tasks/${taskId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success || res.ok) {
        setTasks(prev => prev.filter(t => t._id !== taskId));
      }
    } catch (err) {
      console.error('Failed to delete task', err);
    } finally {
      setDeletingId(null);
    }
  };

  // Timezone-safe local date string from any date value
  const toLocalDate = (dateVal: string | Date) => {
    const d = new Date(dateVal);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  if (loading) {
    return <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin text-yellow-500" /></div>;
  }

  return (
    <div className="rounded-xl border border-white/10 bg-zinc-900/30 p-4 sm:p-6 max-w-5xl">
      <h2 className="text-xl font-semibold text-yellow-500 mb-6">Task Management</h2>
      
      <form onSubmit={handleCreateTask} className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8 bg-zinc-800 p-6 rounded-xl border border-zinc-700 shadow-md">
        <div className="md:col-span-2">
          <label className="text-xs font-semibold text-zinc-400 mb-1 block">Task Title</label>
          <input 
            type="text" 
            required 
            value={newTask.title} 
            onChange={e => setNewTask({...newTask, title: e.target.value})} 
            placeholder="E.g., Complete UI Dashboard" 
            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-yellow-500" 
          />
        </div>
        <div className="md:col-span-2">
          <label className="text-xs font-semibold text-zinc-400 mb-1 block">Description</label>
          <textarea 
            required 
            value={newTask.description} 
            onChange={e => setNewTask({...newTask, description: e.target.value})} 
            placeholder="Detailed description of the task..." 
            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-3 text-sm text-white h-24 focus:outline-none focus:border-yellow-500 custom-scrollbar" 
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-zinc-400 mb-1 block">Assign To</label>
          <select 
            required 
            value={newTask.assignedTo} 
            onChange={e => setNewTask({...newTask, assignedTo: e.target.value})} 
            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-yellow-500"
          >
            <option value="" disabled>Select Employee</option>
            {employees.map(e => <option key={e._id} value={e._id}>{e.firstName} {e.lastName}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-zinc-400 mb-1 block">Due Date</label>
          <input 
            type="date" 
            value={newTask.dueDate} 
            onChange={e => setNewTask({...newTask, dueDate: e.target.value})} 
            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-yellow-500" 
          />
        </div>
        <div className="md:col-span-2 flex justify-end mt-2">
          <button 
            type="submit" 
            disabled={adding}
            className="bg-yellow-500 text-black px-8 py-3 rounded-lg font-bold hover:bg-yellow-400 transition-colors flex justify-center items-center"
          >
            {adding ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Assign Task'}
          </button>
        </div>
      </form>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-t border-white/5 pt-6">
        <h3 className="text-lg font-semibold text-white">Assigned Tasks List</h3>
        <div className="flex items-center gap-2">
          <label className="text-xs text-zinc-400 font-medium whitespace-nowrap">Filter by Assigned Date:</label>
          <input 
            type="date" 
            value={taskFilterDate} 
            onChange={(e) => { setTaskFilterDate(e.target.value); setTaskPage(1); }}
            className="bg-zinc-900 border border-zinc-700 text-xs text-white rounded-lg p-2 focus:outline-none focus:border-yellow-500"
          />
          {taskFilterDate && (
            <button 
              onClick={() => { setTaskFilterDate(''); setTaskPage(1); }}
              className="text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-2 py-2 rounded-lg border border-zinc-700"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="space-y-4">
        {(() => {
          const filteredTasks = tasks.filter(task => {
            if (!taskFilterDate) return true;
            // Timezone-safe: compare local date string to filter date
            const taskLocalDate = toLocalDate(task.createdAt);
            return taskLocalDate === taskFilterDate;
          });

          if (filteredTasks.length === 0) {
            return <p className="text-zinc-500 italic text-center py-8">No tasks match the filter criteria.</p>;
          }

          const itemsPerPage = 5;
          const totalPages = Math.ceil(filteredTasks.length / itemsPerPage);
          const currentPage = Math.min(taskPage, totalPages);
          const startIndex = (currentPage - 1) * itemsPerPage;
          const paginatedTasks = filteredTasks.slice(startIndex, startIndex + itemsPerPage);

          return (
            <div className="space-y-4">
              <div className="space-y-4">
                {paginatedTasks.map(task => (
                  <div key={task._id} className="bg-zinc-800 p-5 rounded-xl border border-zinc-700 hover:border-yellow-500/30 transition-colors">
                    {editingTaskId === task._id ? (
                      /* ── EDIT MODE ── */
                      <div className="space-y-3">
                        <input
                          type="text"
                          value={editTask.title}
                          onChange={e => setEditTask({ ...editTask, title: e.target.value })}
                          className="w-full bg-zinc-900 border border-yellow-500/50 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-yellow-500"
                          placeholder="Task title"
                        />
                        <textarea
                          value={editTask.description}
                          onChange={e => setEditTask({ ...editTask, description: e.target.value })}
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-2.5 text-sm text-white h-20 focus:outline-none focus:border-yellow-500 custom-scrollbar"
                          placeholder="Description"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="text-[10px] text-zinc-500 mb-1 block">Assign To</label>
                            <select
                              value={editTask.assignedTo}
                              onChange={e => setEditTask({ ...editTask, assignedTo: e.target.value })}
                              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-yellow-500"
                            >
                              {employees.map(e => <option key={e._id} value={e._id}>{e.firstName} {e.lastName}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="text-[10px] text-zinc-500 mb-1 block">Status</label>
                            <select
                              value={editTask.status}
                              onChange={e => setEditTask({ ...editTask, status: e.target.value })}
                              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-yellow-500"
                            >
                              <option>Pending</option>
                              <option>In Progress</option>
                              <option>Completed</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-[10px] text-zinc-500 mb-1 block">Due Date</label>
                            <input
                              type="date"
                              value={editTask.dueDate}
                              onChange={e => setEditTask({ ...editTask, dueDate: e.target.value })}
                              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-yellow-500"
                            />
                          </div>
                        </div>
                        <div className="flex justify-end gap-2 pt-1">
                          <button
                            onClick={() => setEditingTaskId(null)}
                            className="flex items-center gap-1.5 px-3 py-2 bg-zinc-700 hover:bg-zinc-600 rounded-lg text-xs text-zinc-300 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" /> Cancel
                          </button>
                          <button
                            onClick={() => handleSaveEdit(task._id)}
                            disabled={saving}
                            className="flex items-center gap-1.5 px-4 py-2 bg-yellow-500 hover:bg-yellow-400 rounded-lg text-xs font-bold text-black transition-colors disabled:opacity-60"
                          >
                            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* ── VIEW MODE ── */
                      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
                        <div className="flex-1">
                          <h3 className="text-white font-bold text-lg mb-1">{task.title}</h3>
                          <p className="text-sm text-zinc-400 mb-3">{task.description}</p>
                          <div className="flex flex-wrap gap-4 text-xs">
                            <div className="flex items-center gap-1.5 bg-zinc-900 px-3 py-1.5 rounded-md">
                              <span className="text-zinc-500">Assigned to:</span>
                              <span className="text-white font-medium">{task.assignedTo?.firstName} {task.assignedTo?.lastName}</span>
                            </div>
                            <div className="flex items-center gap-1.5 bg-zinc-900 px-3 py-1.5 rounded-md">
                              <span className="text-zinc-500">Assigned:</span>
                              <span className="text-zinc-300 font-medium">{new Date(task.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</span>
                            </div>
                            {task.dueDate && (
                              <div className="flex items-center gap-1.5 bg-zinc-900 px-3 py-1.5 rounded-md">
                                <span className="text-zinc-500">Due:</span>
                                <span className="text-yellow-400 font-medium">{new Date(task.dueDate).toLocaleDateString()}</span>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 self-start sm:self-auto flex-shrink-0">
                          <span className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap
                            ${task.status === 'Completed' ? 'bg-green-500/20 text-green-500 border border-green-500/30' : 
                              task.status === 'In Progress' ? 'bg-blue-500/20 text-blue-500 border border-blue-500/30' : 
                              'bg-yellow-500/20 text-yellow-500 border border-yellow-500/30'}`}
                          >
                            {task.status}
                          </span>
                          <button
                            onClick={() => startEditing(task)}
                            className="p-2 rounded-lg bg-zinc-700 hover:bg-yellow-500/10 text-zinc-400 hover:text-yellow-400 transition-colors border border-zinc-600 hover:border-yellow-500/30"
                            title="Edit Task"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteTask(task._id)}
                            disabled={deletingId === task._id}
                            className="p-2 rounded-lg bg-zinc-700 hover:bg-rose-500/10 text-zinc-400 hover:text-rose-400 transition-colors border border-zinc-600 hover:border-rose-500/30 disabled:opacity-50"
                            title="Delete Task"
                          >
                            {deletingId === task._id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Pagination controls */}
              <div className="flex items-center justify-between border-t border-white/5 pt-4 mt-2">
                <span className="text-xs text-zinc-400">
                  Page <span className="font-semibold text-white">{currentPage}</span> of <span className="font-semibold text-white">{totalPages}</span> &bull; {filteredTasks.length} task{filteredTasks.length !== 1 ? 's' : ''}
                </span>
                {totalPages > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setTaskPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-lg text-xs font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                    >
                      ← Prev
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                      <button
                        key={page}
                        onClick={() => setTaskPage(page)}
                        className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${currentPage === page ? 'bg-yellow-500 text-black' : 'bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white'}`}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      onClick={() => setTaskPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-lg text-xs font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                    >
                      Next →
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
