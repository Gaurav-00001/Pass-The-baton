import React, { useState } from 'react';
import { ArrowLeft, Check, Footprints, Bike, Dumbbell, PersonStanding, Waves, Plus } from 'lucide-react';
import { localActivityDate, type ActivityType } from '../lib/activities.ts';

interface Props { onBack: () => void; onSave: (activity: { type: ActivityType; durationMin: number; distanceKm: number | null; calories: number | null; date: string; time: string; notes: string }) => void; }
const TYPES: Array<{ name: ActivityType; icon: React.ReactNode }> = [
  { name: 'Running', icon: <Footprints size={18}/> }, { name: 'Walking', icon: <PersonStanding size={18}/> },
  { name: 'Cycling', icon: <Bike size={18}/> }, { name: 'Gym', icon: <Dumbbell size={18}/> },
  { name: 'Yoga', icon: <Waves size={18}/> }, { name: 'Other', icon: <Plus size={18}/> },
];
const field = 'mt-1.5 w-full rounded-xl border border-white/10 bg-[#0C120E] px-3.5 py-3 text-[14px] text-[#F4F7F2] outline-none focus:border-[#B7FF00]/60';
export const AddActivityScreen: React.FC<Props> = ({ onBack, onSave }) => {
  const [type, setType] = useState<ActivityType>('Running');
  const [duration, setDuration] = useState('30');
  const [distance, setDistance] = useState('');
  const [calories, setCalories] = useState('');
  const [date, setDate] = useState(localActivityDate());
  const [time, setTime] = useState(() => { const now = new Date(); return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`; });
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Number(duration);
    if (!Number.isFinite(mins) || mins < 1 || mins > 1440) { setError('Enter a duration between 1 and 1,440 minutes.'); return; }
    const km = distance.trim() ? Number(distance) : null;
    const kcal = calories.trim() ? Number(calories) : null;
    if (km !== null && (!Number.isFinite(km) || km < 0)) { setError('Enter a valid distance.'); return; }
    if (kcal !== null && (!Number.isFinite(kcal) || kcal < 0)) { setError('Enter valid calories.'); return; }
    if (!date || date > localActivityDate()) { setError('Choose today or an earlier activity date.'); return; }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) { setError('Choose a valid activity time.'); return; }
    onSave({ type, durationMin: mins, distanceKm: km, calories: kcal, date, time, notes: notes.trim() });
  };
  return <div className="screen-enter flex min-h-[100dvh] flex-1 flex-col px-5 pb-32 pt-6">
    <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#A4AEA5]"><ArrowLeft size={16}/> Back</button>
    <div className="mt-5"><p className="eyebrow">YOUR ACTIVITY, YOUR STORY</p><h1 className="mt-2 text-[30px] font-extrabold tracking-[-.04em] text-white">Log an activity</h1><p className="mt-1 text-[14px] text-[#A4AEA5]">Log an activity you actually completed. Add the details yourself.</p></div>
    <form onSubmit={submit} className="mt-6 flex flex-1 flex-col">
      <label className="text-[12px] font-bold uppercase tracking-wider text-[#A4AEA5]">Activity type</label>
      <div className="mt-2 grid grid-cols-3 gap-2">{TYPES.map(item => <button key={item.name} type="button" onClick={() => setType(item.name)} className={`flex min-h-[72px] flex-col items-center justify-center gap-2 rounded-xl border text-[12px] font-bold ${type === item.name ? 'border-[#B7FF00] bg-[#B7FF00]/10 text-[#B7FF00]' : 'border-white/10 bg-white/[.03] text-[#C7CEC8]'}`}>{item.icon}{item.name}</button>)}</div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <label className="text-[12px] font-bold text-[#A4AEA5]">Duration (minutes)<input className={field} type="number" min="1" max="1440" required value={duration} onChange={e=>setDuration(e.target.value)} placeholder="30"/></label>
        <label className="text-[12px] font-bold text-[#A4AEA5]">Distance (km)<span className="font-normal"> · optional</span><input className={field} type="number" min="0" step="0.01" value={distance} onChange={e=>setDistance(e.target.value)} placeholder="e.g. 5.2"/></label>
        <label className="text-[12px] font-bold text-[#A4AEA5]">Calories<span className="font-normal"> · optional</span><input className={field} type="number" min="0" value={calories} onChange={e=>setCalories(e.target.value)} placeholder="e.g. 240"/></label>
        <label className="text-[12px] font-bold text-[#A4AEA5]">Activity date<input className={field} type="date" value={date} max={localActivityDate()} onChange={e=>setDate(e.target.value)}/></label>
        <label className="col-span-2 text-[12px] font-bold text-[#A4AEA5]">Start time<input className={field} type="time" value={time} onChange={e=>setTime(e.target.value)}/></label>
      </div>
      <label className="mt-4 text-[12px] font-bold text-[#A4AEA5]">Notes <span className="font-normal">· optional</span><textarea className={`${field} min-h-[88px] resize-y`} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="How did it feel? Add a little detail..."/></label>
      {error && <p role="alert" className="mt-3 text-[12px] font-semibold text-rose-300">{error}</p>}
      <div className="mt-auto pt-7"><button type="submit" className="btn-lime"><Check size={18}/> Save activity</button><p className="mt-3 text-center text-[11px] text-[#78847A]">Only activities you save will appear in your history.</p></div>
    </form>
  </div>;
};
