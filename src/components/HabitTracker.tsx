import React, { useState, useEffect, useRef } from 'react';
import { Flame, Plus, Trash2, ChevronLeft, ChevronRight, Award, CheckCircle2, AlertTriangle, Bell, Calendar } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

type DayLog = {
  date: string;
  status: 'completed' | 'missed';
};

type Habit = {
  id: string;
  name: string;
  logs: DayLog[];
};

const HabitTracker = () => {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [newHabitName, setNewHabitName] = useState('');
  const [expandedHabit, setExpandedHabit] = useState<string | null>(null);
  const [viewDate, setViewDate] = useState(new Date());
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [notifPermission, setNotifPermission] = useState(Notification.permission);
  
  const isInitialMount = useRef(true);
  const lastNotifiedHour = useRef<number | null>(null);
  const todayStr = new Date().toISOString().split('T')[0];

  useEffect(() => {
    const saved = localStorage.getItem('habit-pro-data');
    if (saved) try { setHabits(JSON.parse(saved)); } catch (e) {}
  }, []);

  useEffect(() => {
    if (isInitialMount.current) { isInitialMount.current = false; return; }
    localStorage.setItem('habit-pro-data', JSON.stringify(habits));
  }, [habits]);

  // 🔔 4-Hour Streak Reminder Logic
  useEffect(() => {
    const checkHabitReminders = () => {
      if (Notification.permission !== "granted") return;
      const now = new Date();
      const currentHour = now.getHours();

      if (currentHour % 4 === 0 && lastNotifiedHour.current !== currentHour) {
        const pendingHabits = habits.filter(h => 
          !h.logs.some(l => l.date === todayStr && l.status === 'completed')
        );

        pendingHabits.forEach(h => {
          const { current } = calculateStreaks(h.logs);
          new Notification("Streak at Risk! 🔥", {
            body: `Don't lose your ${current} day streak for "${h.name}". Finish it now!`,
          });
        });
        lastNotifiedHour.current = currentHour;
      }
    };
    const interval = setInterval(checkHabitReminders, 60000);
    return () => clearInterval(interval);
  }, [habits]);

  const calculateStreaks = (logs: DayLog[]) => {
    const completedDates = logs
      .filter(l => l.status === 'completed')
      .map(l => l.date)
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

    let current = 0; let max = 0; let temp = 0;
    let dateRunner = new Date(todayStr);
    while (completedDates.includes(dateRunner.toISOString().split('T')[0])) {
      current++;
      dateRunner.setDate(dateRunner.getDate() - 1);
    }
    const allSorted = [...completedDates].reverse();
    for (let i = 0; i < allSorted.length; i++) {
      if (i > 0) {
        const prev = new Date(allSorted[i-1]);
        const curr = new Date(allSorted[i]);
        const diff = (curr.getTime() - prev.getTime()) / (1000 * 3600 * 24);
        if (diff === 1) temp++; else temp = 1;
      } else { temp = 1; }
      if (temp > max) max = temp;
    }
    return { current, max: Math.max(max, current) };
  };

  const toggleHabit = (habitId: string, date: string) => {
    if (date !== todayStr) return; // Strict Lock: Today Only
    setHabits(prev => prev.map(h => {
      if (h.id !== habitId) return h;
      const exists = h.logs.find(l => l.date === date);
      return { 
        ...h, 
        logs: exists ? h.logs.filter(l => l.date !== date) : [...h.logs, { date, status: 'completed' }]
      };
    }));
  };

  const { firstDay, totalDays, year, month } = {
    firstDay: new Date(viewDate.getFullYear(), viewDate.getMonth(), 1).getDay(),
    totalDays: new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate(),
    year: viewDate.getFullYear(),
    month: viewDate.getMonth()
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div className="space-y-1">
          <h2 className="text-3xl font-bold tracking-tighter">DISCIPLINE</h2>
          <Button 
            variant="ghost" size="sm" className="h-6 text-[9px] font-black uppercase tracking-widest p-0 opacity-40 hover:opacity-100"
            onClick={() => Notification.requestPermission().then(setNotifPermission)}
          >
            <Bell size={10} className="mr-1" />
            {notifPermission === 'granted' ? 'Alerts Live' : 'Enable Alerts'}
          </Button>
        </div>
        <Button size="icon" className="rounded-xl h-12 w-12" onClick={() => setShowAddModal(true)}>
          <Plus size={24} />
        </Button>
      </div>

      {/* Habits List */}
      <div className="space-y-4">
        {habits.map(habit => {
          const { current, max } = calculateStreaks(habit.logs);
          const isExpanded = expandedHabit === habit.id;
          const isDoneToday = habit.logs.some(l => l.date === todayStr && l.status === 'completed');

          return (
            <Card key={habit.id} className={`overflow-hidden transition-all duration-300 ${isExpanded ? 'ring-1 ring-primary/20' : ''}`}>
              <div 
                onClick={() => setExpandedHabit(isExpanded ? null : habit.id)}
                className="p-6 flex justify-between items-center cursor-pointer hover:bg-muted/30 transition-colors"
              >
                <div className="space-y-2">
                  <h3 className={`text-xl font-bold tracking-tight ${isDoneToday ? 'opacity-40' : ''}`}>{habit.name}</h3>
                  <div className="flex gap-4">
                    <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-orange-600 dark:text-orange-400">
                      <Flame size={12} fill="currentColor"/> {current} Streak
                    </span>
                    <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase opacity-30">
                      <Award size={12}/> {max} Max
                    </span>
                  </div>
                </div>
                <div 
                  onClick={(e) => { e.stopPropagation(); toggleHabit(habit.id, todayStr); }}
                  className={`h-11 w-11 rounded-2xl flex items-center justify-center border-2 transition-all ${
                    isDoneToday ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-muted hover:border-primary'
                  }`}
                >
                  {isDoneToday ? <CheckCircle2 size={24} /> : <Plus size={20} className="opacity-20" />}
                </div>
              </div>

              {isExpanded && (
                <CardContent className="pt-0 animate-in slide-in-from-top-2 border-t border-muted/50 mt-2">
                  {/* Calendar Navigation */}
                  <div className="flex justify-between items-center my-4 bg-muted/50 p-1 rounded-xl">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); setViewDate(new Date(year, month - 1, 1)); }}>
                      <ChevronLeft size={16}/>
                    </Button>
                    <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">
                      {viewDate.toLocaleString('default', { month: 'long' })} {year}
                    </span>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); setViewDate(new Date(year, month + 1, 1)); }}>
                      <ChevronRight size={16}/>
                    </Button>
                  </div>

                  {/* Calendar Grid */}
                  <div className="grid grid-cols-7 gap-1.5 mb-6">
                    {['S','M','T','W','T','F','S'].map(d => <div key={d} className="text-center text-[9px] font-black opacity-20 uppercase">{d}</div>)}
                    {Array(firstDay).fill(0).map((_, i) => <div key={i} />)}
                    {Array.from({ length: totalDays }, (_, i) => {
                      const day = i + 1;
                      const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                      const log = habit.logs.find(l => l.date === dStr);
                      const isToday = dStr === todayStr;
                      const isCompleted = log?.status === 'completed';

                      return (
                        <button 
                          key={day}
                          disabled={!isToday}
                          onClick={(e) => { e.stopPropagation(); toggleHabit(habit.id, dStr); }}
                          className={`aspect-square rounded-lg text-[10px] font-bold transition-all border flex flex-col items-center justify-center relative ${
                            isCompleted ? 'bg-emerald-500 border-emerald-500 text-white' :
                            isToday ? 'border-primary ring-2 ring-primary/20 bg-primary/5' : 
                            'border-muted-foreground/5 opacity-20 cursor-not-allowed'
                          }`}
                        >
                          {day}
                          {isCompleted && <div className="absolute -top-1 -right-1 bg-background rounded-full p-0.5"><CheckCircle2 size={8} className="text-emerald-500" /></div>}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button 
                      variant="ghost" size="sm" className="text-[9px] font-bold uppercase text-muted-foreground hover:text-destructive" 
                      onClick={(e) => { e.stopPropagation(); setDeleteId(habit.id); }}
                    >
                      <Trash2 size={12} className="mr-2" /> Delete Habit
                    </Button>
                  </div>
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>

      {/* Modals */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent><DialogHeader><DialogTitle>New Commitment</DialogTitle></DialogHeader>
          <Input placeholder="Enter habit name..." value={newHabitName} onChange={(e) => setNewHabitName(e.target.value)} className="h-12 border-none bg-muted/50" />
          <Button className="w-full h-12 font-bold" onClick={() => {
            if (!newHabitName.trim()) return;
            setHabits([...habits, { id: Date.now().toString(), name: newHabitName, logs: [] }]);
            setNewHabitName(''); setShowAddModal(false);
          }}>Start Journey</Button>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent><DialogHeader><DialogTitle className="text-rose-500">Destroy Habit?</DialogTitle></DialogHeader>
          <p className="text-sm opacity-60">This will erase all streak history. There is no undo.</p>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => { setHabits(habits.filter(h => h.id !== deleteId)); setDeleteId(null); }}>Delete Permanently</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default HabitTracker;
