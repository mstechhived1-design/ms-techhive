'use client';

import React, { useState, useEffect } from 'react';
import { Loader2, Calendar, Search, ChevronDown, ChevronUp, MessageSquare, Sun, Moon } from 'lucide-react';

export default function AdminWorkStatusView({ token, backendUrl }: { token: string, backendUrl: string }) {
  const [loading, setLoading] = useState(true);
  const [workStatuses, setWorkStatuses] = useState<any[]>([]);
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().split('T')[0]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [activeFeedbackId, setActiveFeedbackId] = useState<string | null>(null);
  const [activeContext, setActiveContext] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [rating, setRating] = useState(0);
  const [productivityScore, setProductivityScore] = useState<number | null>(null);
  const [workProgressPercent, setWorkProgressPercent] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchStatuses();
  }, [dateFilter, token]);

  const fetchStatuses = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${backendUrl}/api/work-status/all?date=${dateFilter}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      setWorkStatuses(data.workStatuses || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleExpand = (id: string) => {
    if (expandedId === id) {
      setExpandedId(null);
      closeFeedbackForm();
    } else {
      setExpandedId(id);
      closeFeedbackForm();
    }
  };

  const openFeedbackForm = (status: any, context: string) => {
    setActiveFeedbackId(status._id);
    setActiveContext(context);

    const existing = status.feedbacks?.find((f: any) => f.context === context);
    if (existing) {
      setFeedback(existing.message);
      setRating(existing.rating || 0);
    } else {
      setFeedback('');
      setRating(0);
    }
    setProductivityScore(status.productivityScore || null);
    setWorkProgressPercent(status.workProgressPercent || 0);
  };

  const closeFeedbackForm = () => {
    setActiveFeedbackId(null);
    setActiveContext(null);
    setFeedback('');
    setRating(0);
    setProductivityScore(null);
    setWorkProgressPercent(0);
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedback.trim()) return;

    setSubmitting(true);
    try {
      const payload: any = { feedback, context: activeContext };
      if (rating > 0) payload.rating = rating;
      if (productivityScore) payload.productivityScore = productivityScore;
      if (activeContext === 'Evening') payload.workProgressPercent = workProgressPercent;

      const response = await fetch(`${backendUrl}/api/work-status/${activeFeedbackId}/feedback`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (data.success) {
        setMessage('Feedback submitted successfully');
        fetchStatuses();
        closeFeedbackForm();
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const FeedbackItem = ({ fb }: { fb: any }) => (
    <div className="mt-3 bg-zinc-800 p-3 rounded-xl border border-zinc-700">
      <div className="flex justify-between items-start mb-1">
        <span className="text-xs font-semibold text-yellow-400 flex items-center gap-1">
          <MessageSquare className="w-3 h-3" /> Feedback
        </span>
        {fb.rating && (
          <div className="flex text-yellow-400 text-xs gap-0.5">
            {[...Array(5)].map((_, i) => (
              <span key={i}>{i < fb.rating ? '★' : '☆'}</span>
            ))}
          </div>
        )}
      </div>
      <p className="text-gray-300 text-sm whitespace-pre-wrap">{fb.message}</p>
      <p className="text-[10px] text-gray-500 mt-2 text-right">
        {new Date(fb.createdAt).toLocaleString()}
      </p>
    </div>
  );

  return (
    <div className="flex flex-col bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden shadow-xl mt-8">
      {/* Filters Header */}
      <div className="bg-zinc-900 px-4 sm:px-6 py-4 border-b border-zinc-800 flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-white">Work Updates</h2>
          <p className="text-sm text-gray-400">Review employee daily progress</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="pl-10 pr-4 py-2 bg-zinc-800 border border-zinc-700 text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400/20 text-sm"
            />
          </div>
          <button
            onClick={fetchStatuses}
            className="p-2 bg-yellow-400 text-black rounded-xl hover:bg-yellow-500 transition-colors"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>
      </div>

      {message && (
        <div className="bg-green-500/10 text-green-500 border border-green-500/20 px-6 py-3 text-sm font-semibold">
          {message}
        </div>
      )}

      {/* List Content */}
      <div className="p-4 sm:p-6">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-yellow-400" />
          </div>
        ) : workStatuses.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-500">
            <MessageSquare className="w-12 h-12 text-zinc-700 mb-4" />
            <p>No work updates found for this date.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {workStatuses.map(status => {
              const morningFeedback = status.feedbacks?.find((f: any) => f.context === 'Morning');
              const eveningFeedback = status.feedbacks?.find((f: any) => f.context === 'Evening');
              const employee = status.employeeId || {};

              return (
                <div key={status._id} className="bg-zinc-900 rounded-2xl border border-zinc-800 shadow-sm overflow-hidden">
                  <div
                    onClick={() => handleExpand(status._id)}
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-zinc-800 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-yellow-400 rounded-full flex items-center justify-center text-black font-bold text-sm">
                        {employee.firstName?.[0] || 'E'}
                      </div>
                      <div>
                        <h3 className="font-bold text-white">{employee.firstName} {employee.lastName}</h3>
                        <p className="text-xs text-gray-400">{employee.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="hidden sm:flex flex-col items-end gap-1">
                        <div className="flex gap-2 text-xs">
                          {status.workProgressPercent !== undefined && (
                            <span className={`px-2 py-0.5 rounded-md font-semibold ${status.workProgressPercent >= 35 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'}`}>
                              Progress: {status.workProgressPercent}%
                            </span>
                          )}
                          <span className={`px-2 py-0.5 rounded-md ${status.morningPlan ? 'bg-green-500/10 text-green-500' : 'bg-zinc-800 text-gray-500'}`}>
                            Morning: {status.morningPlan ? 'Submitted' : 'Pending'}
                          </span>
                          <span className={`px-2 py-0.5 rounded-md ${status.eveningReport ? 'bg-yellow-400/10 text-yellow-400' : 'bg-zinc-800 text-gray-500'}`}>
                            Evening: {status.eveningReport ? 'Submitted' : 'Pending'}
                          </span>
                        </div>
                      </div>
                      {expandedId === status._id ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
                    </div>
                  </div>

                  {/* Expanded Content */}
                  {expandedId === status._id && (
                    <div className="border-t border-zinc-800 bg-zinc-900/50">
                      <div className={`grid grid-cols-1 ${status.eveningReport ? 'md:grid-cols-2' : ''} gap-0`}>
                        {/* Morning Plan Column */}
                        <div className={`p-4 sm:p-6 ${status.eveningReport ? 'border-b md:border-b-0 md:border-r' : ''} border-zinc-800 flex flex-col`}>
                          <h4 className="font-bold text-gray-300 text-sm mb-3 flex items-center gap-2">
                            <Sun className="w-4 h-4 text-orange-500" /> Morning Plan
                          </h4>
                          <div className="bg-zinc-800 p-4 rounded-xl border border-zinc-700 text-sm text-gray-300 min-h-[100px] space-y-4">
                            <div>
                              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Morning Plan</span>
                              {status.morningPlan || <span className="text-gray-500 italic"> Not submitted yet... </span>}
                            </div>
                            {status.goals && (
                              <div>
                                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Goals</span>
                                {status.goals}
                              </div>
                            )}
                          </div>

                          {/* Morning Feedback */}
                          <div className="mt-4 pt-4 border-t border-zinc-800">
                            {morningFeedback && <FeedbackItem fb={morningFeedback} />}
                            {status.morningPlan && activeFeedbackId !== status._id && (
                              <button
                                onClick={() => openFeedbackForm(status, 'Morning')}
                                className="mt-2 text-xs font-semibold text-yellow-400 hover:text-yellow-300 hover:underline flex items-center gap-1"
                              >
                                <MessageSquare className="w-3 h-3" />
                                {morningFeedback ? 'Edit Morning Feedback' : 'Give Morning Feedback'}
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Evening Report Column */}
                        {status.eveningReport && (
                          <div className="p-4 sm:p-6 flex flex-col">
                            <h4 className="font-bold text-gray-300 text-sm mb-3 flex items-center gap-2">
                              <Moon className="w-4 h-4 text-yellow-400" /> Evening Report
                            </h4>
                            <div className="bg-zinc-800 p-4 rounded-xl border border-zinc-700 text-sm text-gray-300 min-h-[100px] space-y-4">
                              <div>
                                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Evening Report</span>
                                {status.eveningReport}
                              </div>
                              {status.completedWork && (
                                <div>
                                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Completed Work</span>
                                  {status.completedWork}
                                </div>
                              )}
                              {status.challenges && (
                                <div>
                                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Challenges</span>
                                  {status.challenges}
                                </div>
                              )}
                            </div>

                            {/* Evening Feedback */}
                            <div className="mt-4 pt-4 border-t border-zinc-800">
                              {eveningFeedback && <FeedbackItem fb={eveningFeedback} />}
                              {activeFeedbackId !== status._id && (
                                <button
                                  onClick={() => openFeedbackForm(status, 'Evening')}
                                  className="mt-2 text-xs font-semibold text-yellow-400 hover:text-yellow-300 hover:underline flex items-center gap-1"
                                >
                                  <MessageSquare className="w-3 h-3" />
                                  {eveningFeedback ? 'Edit Evening Feedback' : 'Give Evening Feedback'}
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Feedback Form Modal */}
                      {activeFeedbackId === status._id && (
                        <div className="p-6 bg-zinc-800 border-t border-b border-zinc-700">
                          <div className="flex justify-between items-center mb-4">
                            <h4 className="font-bold text-white flex items-center gap-2">
                              <MessageSquare className="w-4 h-4 text-yellow-400" />
                              {activeContext} Feedback
                            </h4>
                            <button onClick={closeFeedbackForm} className="text-gray-400 hover:text-gray-200 text-sm">Cancel</button>
                          </div>
                          <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                            <textarea
                              value={feedback}
                              onChange={(e) => setFeedback(e.target.value)}
                              placeholder={`Write ${activeContext?.toLowerCase()} feedback...`}
                              className="w-full p-3 text-sm border border-zinc-600 rounded-xl focus:ring-2 focus:ring-yellow-400/20 outline-none bg-zinc-900 text-white"
                              rows={3}
                            />
                            {activeContext === 'Evening' && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-xs font-semibold text-gray-400 mb-1">Productivity Score (1-10)</label>
                                  <input
                                    type="number"
                                    min="1"
                                    max="10"
                                    value={productivityScore || ''}
                                    onChange={(e) => setProductivityScore(Number(e.target.value))}
                                    className="w-full p-2 text-sm border border-zinc-600 rounded-lg bg-zinc-900 text-white outline-none"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-semibold text-gray-400 mb-1">Daily Work Progress (%)</label>
                                  <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    value={workProgressPercent}
                                    onChange={(e) => setWorkProgressPercent(Number(e.target.value))}
                                    className="w-full p-2 text-sm border border-zinc-600 rounded-lg bg-zinc-900 text-white outline-none"
                                  />
                                </div>
                              </div>
                            )}
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    key={star}
                                    type="button"
                                    onClick={() => setRating(star)}
                                    className={`text-2xl hover:scale-110 transition-transform ${star <= rating ? 'text-yellow-400' : 'text-zinc-600'}`}
                                  >
                                    ★
                                  </button>
                                ))}
                              </div>
                              <button
                                type="submit"
                                disabled={submitting}
                                className="px-4 py-2 bg-yellow-400 text-black text-sm font-semibold rounded-lg hover:bg-yellow-500 disabled:opacity-50"
                              >
                                {submitting ? 'Saving...' : 'Submit Feedback'}
                              </button>
                            </div>
                          </form>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
