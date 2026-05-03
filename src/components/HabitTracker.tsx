import { useState, useEffect, useRef } from 'react';
import { Flame, Plus, Trash2, ChevronLeft, ChevronRight, Award } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type DayLog = {
  date: string;
  status: 'completed' | 'missed';
  reason?: string;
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
  
  const isInitialMount = useRef(true);
  const todayStr = new Date().toISOString().split('T')[0];

  useEffect(() => {
    const saved = localStorage.getItem('habit-pro-data');
    if (saved) try { setHabits(JSON.parse(saved)); } catch (e) {}
  }, []);

  useEffect(() => {
    if (isInitialMount.current) { isInitialMount.current = false; return; }
    localStorage.setItem('habit-pro-data', JSON.stringify(habits));
  }, [habits]);

  const calculateStreaks = (logs: DayLog[]) => {
    const completedDates = logs
      .filter(l => l.status === 'completed')
      .map(l => l.date)
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

    let current = 0;
    let max = 0;
    let temp = 0;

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

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    return { firstDay, totalDays, year, month };
  };

  const handleAction = (habitId: string, date: string) => {
    if (date > todayStr) return; 
    if (date === todayStr) {
      setHabits(prev => prev.map(h => {
        if (h.id !== habitId) return h;
        const exists = h.logs.find(l => l.date === date);
        if (exists?.status === 'completed') return { ...h, logs: h.logs.filter(l => l.date !== date) };
        return { ...h, logs: [...h.logs.filter(l => l.date !== date), { date, status: 'completed' }] };
      }));
    }
  };

  const addHabit = () => {
    if (!newHabitName.trim()) return;
    setHabits([...habits, { id: Date.now().toString(), name: newHabitName, logs: [] }]);
    setNewHabitName('');
    setShowAddModal(false);
  };

  const { firstDay, totalDays, year, month } = getDaysInMonth(viewDate);
  const monthName = viewDate.toLocaleString('default', { month: 'long' });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold tracking-tighter">DISCIPLINE</h2>
        <Button variant="outline" size="icon" onClick={() => setShowAddModal(true)}>
          <Plus size={20} />
        </Button>
      </div>

      {/* Add Habit Dialog */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>New Habit</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <Input 
              placeholder="Reading, Exercise..." 
              value={newHabitName}
              onChange={(e) => setNewHabitName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addHabit()}
            />
            <Button className="w-full" onClick={addHabit}>Create Habit</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Habits List */}
      <div className="space-y-4">
        {habits.map(habit => {
          const { current, max } = calculateStreaks(habit.logs);
          const isExpanded = expandedHabit === habit.id;

          return (
            <Card key={habit.id} className="overflow-hidden">
              <div 
                onClick={() => setExpandedHabit(isExpanded ? null : habit.id)}
                className="p-6 flex justify-between items-center cursor-pointer hover:bg-muted/50 transition-colors"
              >
                <div className="space-y-1">
                  <h3 className="text-xl font-bold">{habit.name}</h3>
                  <div className="flex gap-4 opacity-50 font-bold text-[10px] uppercase">
                    <span className="flex items-center gap-1"><Flame size={12}/> {current} Current</span>
                    <span className="flex items-center gap-1"><Award size={12}/> {max} Max</span>
                  </div>
                </div>
                <ChevronRight className={`opacity-20 transition-transform ${isExpanded ? 'rotate-90' : ''}`} size={20} />
              </div>

              {isExpanded && (
                <CardContent className="animate-in slide-in-from-top-2 duration-300">
                  <div className="flex justify-between items-center mb-6 bg-muted p-1 rounded-md">
                    <Button variant="ghost" size="icon" onClick={() => setViewDate(new Date(year, month - 1, 1))}>
                      <ChevronLeft size={16}/>
                    </Button>
                    <span className="text-[10px] font-bold uppercase tracking-widest">{monthName} {year}</span>
                    <Button variant="ghost" size="icon" onClick={() => setViewDate(new Date(year, month + 1, 1))}>
                      <ChevronRight size={16}/>
                    </Button>
                  </div>

                  <div className="grid grid-cols-7 gap-1.5 mb-6">
                    {['S','M','T','W','T','F','S'].map(d => <div key={d} className="text-center text-[10px] font-bold opacity-20 uppercase">{d}</div>)}
                    {Array(firstDay).fill(0).map((_, i) => <div key={i} />)}
                    {Array.from({ length: totalDays }, (_, i) => {
                      const day = i + 1;
                      const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                      const log = habit.logs.find(l => l.date === dStr);
                      const isToday = dStr === todayStr;

                      return (
                        <button 
                          key={day}
                          onClick={() => handleAction(habit.id, dStr)}
                          className={`aspect-square rounded-md text-[10px] font-bold transition-all border flex items-center justify-center ${
                            log?.status === 'completed' ? 'bg-foreground text-background border-foreground' :
                            log?.status === 'missed' ? 'bg-muted border-foreground/10' :
                            isToday ? 'border-foreground border-2' : 'border-transparent opacity-40'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>

                  <Button variant="ghost" className="w-full text-[10px] font-bold uppercase opacity-30 hover:opacity-100 hover:text-destructive" onClick={() => setHabits(habits.filter(h => h.id !== habit.id))}>
                    <Trash2 size={12} className="mr-2" /> Delete Habit
                  </Button>
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default HabitTracker;
