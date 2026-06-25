'use client';

import React, { useState, useEffect } from 'react';
import { Loader2, Sun, Moon, CheckCircle, MessageSquare, RotateCw } from 'lucide-react';

export default function WorkStatusView({ token, backendUrl }: { token: string, backendUrl: string }) {
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<any>(null);
  
  const [morningPlan, setMorningPlan] = useState('');
  const [eveningReport, setEveningReport] = useState('');
  const [goals, setGoals] = useState('');
  const [completedWork, setCompletedWork] = useState('');
  const [challenges, setChallenges] = useState('');
  const [supportNeeded, setSupportNeeded] = useState('');
  const [tomorrowPlan, setTomorrowPlan] = useState('');
  
  const [isEditingMorning, setIsEditingMorning] = useState(false);
  const [isEditingEvening, setIsEditingEvening] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const getTodayString = () => new Date().toLocaleDateString('en-CA');
  const [selectedDate, setSelectedDate] = useState(getTodayString());

  const isToday = selectedDate === getTodayString();
  const currentHour = new Date().getHours();
  const isMorningRestricted = isToday && currentHour >= 12 && !status?.morningPlan;

  const getFeedback = (ctx: string) => status?.feedbacks?.find((f: any) => f.context === ctx);
  const morningFeedback = getFeedback('Morning');
  const eveningFeedback = getFeedback('Evening');
  const generalFeedback = getFeedback('General');

  useEffect(() => {
    fetchStatus();
  }, [selectedDate, token]);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${backendUrl}/api/work-status/me?date=${selectedDate}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success && data.workStatuses?.length > 0) {
        setStatus(data.workStatuses[0]);
      } else {
        setStatus(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleMorningSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!morningPlan.trim()) {
      setMessage('Please enter your morning plan');
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch(`${backendUrl}/api/work-status/morning`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ morningPlan, goals })
      });
      const data = await response.json();
      if (data.success) {
        setMessage('Morning plan submitted successfully');
        setStatus(data.workStatus);
        setMorningPlan('');
        setGoals('');
        setIsEditingMorning(false);
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage(data.message || 'Failed to submit morning plan');
      }
    } catch (err) {
      setMessage('Failed to submit morning plan');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMorningEdit = () => {
    if (status?.morningPlan) {
      setMorningPlan(status.morningPlan);
      setGoals(status.goals || '');
      setIsEditingMorning(true);
    }
  };

  const handleEveningSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eveningReport.trim()) {
      setMessage('Please enter your evening report');
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch(`${backendUrl}/api/work-status/evening`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ eveningReport, completedWork, challenges, supportNeeded, tomorrowPlan })
      });
      const data = await response.json();
      if (data.success) {
        setMessage('Evening report submitted successfully');
        setStatus(data.workStatus);
        setEveningReport('');
        setCompletedWork('');
        setChallenges('');
        setSupportNeeded('');
        setTomorrowPlan('');
        setIsEditingEvening(false);
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage(data.message || 'Failed to submit evening report');
      }
    } catch (err) {
      setMessage('Failed to submit evening report');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEveningEdit = () => {
    if (status?.eveningReport) {
      setEveningReport(status.eveningReport);
      setCompletedWork(status.completedWork || '');
      setChallenges(status.challenges || '');
      setSupportNeeded(status.supportNeeded || '');
      setTomorrowPlan(status.tomorrowPlan || '');
      setIsEditingEvening(true);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 bg-zinc-900 rounded-xl border border-zinc-800">
        <Loader2 className="w-8 h-8 animate-spin text-yellow-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">
            {isToday ? "Today's Work Status" : "Work History"}
          </h2>
          <p className="text-sm text-gray-400">
            {isToday ? "Track your daily progress and get feedback." : `Viewing records for ${new Date(selectedDate).toLocaleDateString()}`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchStatus}
            className="p-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-yellow-500 hover:bg-zinc-800 transition flex items-center justify-center"
            title="Refresh Status"
          >
            <RotateCw className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 bg-zinc-900 p-2 rounded-xl border border-zinc-800">
            <span className="text-sm font-medium text-gray-400 pl-2">Date:</span>
            <input
              type="date"
              value={selectedDate}
              max={getTodayString()}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="p-1 text-sm bg-transparent border-none focus:ring-0 text-white cursor-pointer"
            />
          </div>
        </div>
      </div>

      {message && (
        <div className="bg-yellow-400/20 border border-yellow-400/50 text-yellow-200 px-4 py-2 rounded-md">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Morning Plan */}
        <div className="bg-zinc-900 rounded-2xl border border-zinc-800 flex flex-col">
          <div className="p-4 bg-yellow-400/10 border-b border-yellow-400/20 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Sun className="w-5 h-5 text-yellow-400" />
              <h3 className="font-bold text-white">Morning Plan</h3>
            </div>
            {status?.morningPlan && (
              <span className="flex items-center gap-1 text-xs text-green-500 bg-green-500/10 px-2 py-1 rounded-md">
                <CheckCircle className="w-3 h-3" /> Submitted
              </span>
            )}
          </div>

          <div className="p-4 sm:p-6 flex-1 flex flex-col">
            {isMorningRestricted && !status?.morningPlan ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 bg-red-500/10 border border-red-500/20 rounded-xl">
                <p className="text-red-500 font-medium mb-1">Submission closed</p>
                <p className="text-sm text-red-400 text-center">Your time for morning plan is over.</p>
              </div>
            ) : (status?.morningPlan && !isEditingMorning) || (!isToday && status?.morningPlan) ? (
              <div className="flex-1 flex flex-col">
                <div className="bg-zinc-800 p-4 rounded-xl space-y-4">
                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase">Morning Plan</h4>
                    <p className="text-gray-300 mt-1">{status.morningPlan}</p>
                  </div>
                  {status.goals && (
                    <div>
                      <h4 className="text-xs font-semibold text-gray-500 uppercase">Goals</h4>
                      <p className="text-gray-300 mt-1">{status.goals}</p>
                    </div>
                  )}
                </div>
                {isToday && (
                  <button onClick={handleMorningEdit} className="mt-4 py-2 text-yellow-400 hover:bg-yellow-400/10 border border-yellow-400/20 rounded-xl transition-colors">
                    Edit Morning Plan
                  </button>
                )}
              </div>
            ) : !isToday && !status?.morningPlan ? (
              <div className="flex-1 flex items-center justify-center text-gray-500 italic">No morning plan submitted.</div>
            ) : (
              <form onSubmit={handleMorningSubmit} className="flex flex-col h-full gap-3">
                <textarea
                  value={morningPlan}
                  onChange={(e) => setMorningPlan(e.target.value)}
                  placeholder="Key tasks for today?"
                  className="w-full h-24 p-3 bg-zinc-800 border border-zinc-700 rounded-xl text-white outline-none focus:border-yellow-400"
                />
                <textarea
                  value={goals}
                  onChange={(e) => setGoals(e.target.value)}
                  placeholder="Specific goals? (Optional)"
                  className="w-full h-16 p-3 bg-zinc-800 border border-zinc-700 rounded-xl text-white outline-none focus:border-yellow-400"
                />
                <div className="flex gap-3 mt-auto">
                  {isEditingMorning && (
                    <button type="button" onClick={() => setIsEditingMorning(false)} className="flex-1 py-2 bg-zinc-700 hover:bg-zinc-600 rounded-xl">Cancel</button>
                  )}
                  <button type="submit" disabled={submitting} className="flex-1 py-2 bg-yellow-400 hover:bg-yellow-500 text-black font-semibold rounded-xl flex items-center justify-center">
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Submit'}
                  </button>
                </div>
              </form>
            )}
            {morningFeedback && (
              <div className="mt-4 p-3 bg-yellow-400/10 border border-yellow-400/20 rounded-xl">
                <p className="text-xs font-bold text-yellow-400 flex items-center gap-1 mb-1"><MessageSquare className="w-3 h-3" /> Manager Feedback</p>
                <p className="text-sm text-gray-300">{morningFeedback.message}</p>
              </div>
            )}
          </div>
        </div>

        {/* Evening Report */}
        <div className="bg-zinc-900 rounded-2xl border border-zinc-800 flex flex-col">
          <div className="p-4 bg-indigo-500/10 border-b border-indigo-500/20 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Moon className="w-5 h-5 text-indigo-400" />
              <h3 className="font-bold text-white">Evening Report</h3>
            </div>
            {status?.eveningReport && (
              <span className="flex items-center gap-1 text-xs text-green-500 bg-green-500/10 px-2 py-1 rounded-md">
                <CheckCircle className="w-3 h-3" /> Submitted
              </span>
            )}
          </div>

          <div className="p-4 sm:p-6 flex-1 flex flex-col">
            {(status?.eveningReport && !isEditingEvening) || (!isToday && status?.eveningReport) ? (
              <div className="flex-1 flex flex-col">
                <div className="bg-zinc-800 p-4 rounded-xl space-y-4">
                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase">Evening Report</h4>
                    <p className="text-gray-300 mt-1">{status.eveningReport}</p>
                  </div>
                  {status.completedWork && (
                    <div>
                      <h4 className="text-xs font-semibold text-gray-500 uppercase">Completed Work</h4>
                      <p className="text-gray-300 mt-1">{status.completedWork}</p>
                    </div>
                  )}
                </div>
                {isToday && (
                  <button onClick={handleEveningEdit} className="mt-4 py-2 text-indigo-400 hover:bg-indigo-500/10 border border-indigo-500/20 rounded-xl transition-colors">
                    Edit Evening Report
                  </button>
                )}
              </div>
            ) : !isToday && !status?.eveningReport ? (
              <div className="flex-1 flex items-center justify-center text-gray-500 italic">No evening report submitted.</div>
            ) : (
              <form onSubmit={handleEveningSubmit} className="flex flex-col h-full gap-3">
                <textarea
                  value={eveningReport}
                  onChange={(e) => setEveningReport(e.target.value)}
                  placeholder="General Evening Report"
                  className="w-full h-20 p-3 bg-zinc-800 border border-zinc-700 rounded-xl text-white outline-none focus:border-indigo-500"
                />
                <textarea
                  value={completedWork}
                  onChange={(e) => setCompletedWork(e.target.value)}
                  placeholder="Specific Completed Work"
                  className="w-full h-16 p-3 bg-zinc-800 border border-zinc-700 rounded-xl text-white outline-none focus:border-indigo-500"
                />
                <div className="flex gap-3 mt-auto">
                  {isEditingEvening && (
                    <button type="button" onClick={() => setIsEditingEvening(false)} className="flex-1 py-2 bg-zinc-700 hover:bg-zinc-600 rounded-xl">Cancel</button>
                  )}
                  <button type="submit" disabled={submitting} className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl flex items-center justify-center">
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Submit'}
                  </button>
                </div>
              </form>
            )}
            {eveningFeedback && (
              <div className="mt-4 p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-indigo-400 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5" /> Manager Feedback
                  </p>
                  {eveningFeedback.rating && (
                    <div className="flex gap-0.5 text-xs text-yellow-400">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <span key={i}>{i < eveningFeedback.rating ? '★' : '☆'}</span>
                      ))}
                    </div>
                  )}
                </div>
                
                <p className="text-sm text-gray-300 italic">"{eveningFeedback.message}"</p>

                {status && (status.workProgressPercent !== undefined || status.productivityScore !== undefined) && (
                  <div className="pt-2 border-t border-indigo-500/10 flex flex-wrap gap-2">
                    {status.workProgressPercent !== undefined && (
                      <span className={`px-2 py-0.5 rounded-md text-xs font-semibold ${status.workProgressPercent >= 35 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'}`}>
                        Progress: {status.workProgressPercent}%
                      </span>
                    )}
                    {status.productivityScore !== undefined && (
                      <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                        Productivity: {status.productivityScore}/10
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      
      {generalFeedback && (
        <div className="bg-zinc-800 border border-zinc-700 rounded-2xl p-4 sm:p-6 flex gap-4 items-start">
          <MessageSquare className="w-6 h-6 text-blue-400 flex-shrink-0" />
          <div>
            <h3 className="font-bold text-white mb-2">Manager Feedback</h3>
            <p className="text-gray-300 text-sm">"{generalFeedback.message}"</p>
          </div>
        </div>
      )}
    </div>
  );
}
