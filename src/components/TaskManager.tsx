import React, { useState, useEffect, useRef } from 'react';
import { Plus, Trash2, Clock, Bell, CalendarDays, Edit3 } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type TaskStatus = 'todo' | 'inprogress' | 'inreview' | 'completed';
type Priority = 'low' | 'medium' | 'high' | 'urgent';

type Todo = {
  id: string;
  task: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  deadline: string;
  createdAt: string;
};

const TaskManager = () => {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [input, setInput] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [deadline, setDeadline] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [notifPermission, setNotifPermission] = useState(Notification.permission);
  
  const isInitialMount = useRef(true);
  const notifiedTasks = useRef(new Set<string>());

  useEffect(() => {
    const saved = localStorage.getItem('pro-task-data');
    if (saved) try { setTodos(JSON.parse(saved)); } catch (e) {}
  }, []);

  useEffect(() => {
    if (isInitialMount.current) { isInitialMount.current = false; return; }
    localStorage.setItem('pro-task-data', JSON.stringify(todos));
  }, [todos]);

  useEffect(() => {
    const checkDeadlines = () => {
      if (Notification.permission !== "granted") return;
      const now = new Date().getTime();
      const thresholds = [
        { m: 2880, label: "2 days" }, { m: 1440, label: "1 day" },
        { m: 480, label: "8 hours" }, { m: 240, label: "4 hours" },
        { m: 120, label: "2 hours" }, { m: 60, label: "1 hour" },
        { m: 30, label: "30 minutes" }, { m: 15, label: "15 minutes" }, { m: 5, label: "5 minutes" }
      ];

      todos.forEach(t => {
        if (t.status === 'completed') return;
        const target = new Date(t.deadline).getTime();
        const diffMins = Math.floor((target - now) / 60000);
        thresholds.forEach(th => {
          const uniqueId = `${t.id}-${th.m}`;
          if (diffMins === th.m && !notifiedTasks.current.has(uniqueId)) {
            new Notification("Task Reminder", { body: `"${t.task}" is due in ${th.label}` });
            notifiedTasks.current.add(uniqueId);
          }
        });
      });
    };
    const interval = setInterval(checkDeadlines, 30000);
    return () => clearInterval(interval);
  }, [todos]);

  const openAdd = () => {
    setEditingId(null); setInput(''); setDescription(''); setPriority('medium'); setDeadline('');
    setShowAdd(true);
  };

  const openEdit = (t: Todo) => {
    setEditingId(t.id); setInput(t.task); setDescription(t.description || '');
    setPriority(t.priority); setDeadline(t.deadline);
    setShowAdd(true);
  };

  const handleSave = () => {
    if (!input.trim() || !deadline) return;
    if (editingId) {
      setTodos(todos.map(t => t.id === editingId ? { ...t, task: input, description, priority, deadline } : t));
    } else {
      setTodos([{
        id: Date.now().toString(),
        task: input,
        description,
        status: 'todo',
        priority,
        deadline,
        createdAt: new Date().toISOString()
      }, ...todos]);
    }
    setShowAdd(false);
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-start">
        <div className="space-y-2">
          <h2 className="text-3xl font-bold tracking-tighter uppercase">Workflow</h2>
          <Button 
            variant="outline" size="sm" 
            className="h-7 text-[10px] font-bold uppercase px-3 border-muted-foreground/20"
            onClick={() => Notification.requestPermission().then(p => setNotifPermission(p))}
          >
            <Bell size={12} className="mr-2" />
            {notifPermission === 'granted' ? 'Alerts ON' : 'Enable Alerts'}
          </Button>
        </div>
        <Button size="icon" className="rounded-xl h-12 w-12 shadow-lg" onClick={openAdd}>
          <Plus size={24} />
        </Button>
      </div>

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold tracking-tight">
              {editingId ? 'Edit Task' : 'New Task'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-5 pt-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold opacity-40 uppercase ml-1">Task Title</label>
              <Input value={input} onChange={(e) => setInput(e.target.value)} className="h-12 font-medium bg-muted/40 border-none" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold opacity-40 uppercase ml-1">Context / Description</label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[100px] bg-muted/40 border-none resize-none" placeholder="Add some details..." />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold opacity-40 uppercase ml-1">Priority Level</label>
              <div className="grid grid-cols-4 gap-2">
                {(['low', 'medium', 'high', 'urgent'] as Priority[]).map(p => (
                  <Button key={p} variant={priority === p ? "default" : "outline"} className="text-[9px] h-8 uppercase font-bold" onClick={() => setPriority(p)}>{p}</Button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold opacity-40 uppercase ml-1">Target Deadline</label>
              <Input type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="h-12 font-bold bg-muted/20" />
            </div>
            <Button className="w-full h-12 font-bold uppercase tracking-widest" onClick={handleSave}>
              {editingId ? 'Update Task' : 'Create Task'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="space-y-10">
        {(['todo', 'inprogress', 'inreview', 'completed'] as TaskStatus[]).map(cat => {
          const catTasks = todos.filter(t => t.status === cat);
          if (catTasks.length === 0 && cat !== 'todo') return null;
          return (
            <div key={cat} className="space-y-4">
              <h3 className="text-[10px] font-black opacity-30 uppercase tracking-[0.2em] flex items-center gap-2 px-1">
                <span className={`w-1.5 h-1.5 rounded-full ${cat === 'completed' ? 'bg-emerald-500' : 'bg-primary animate-pulse'}`} />
                {cat} <span className="opacity-40">({catTasks.length})</span>
              </h3>
              <div className="space-y-3">
                {catTasks.map(todo => (
                  <Card key={todo.id} className={`border-muted group hover:border-primary/20 transition-all ${todo.priority === 'urgent' && todo.status !== 'completed' ? 'border-l-4 border-l-rose-500' : ''}`}>
                    <CardContent className="p-6 space-y-4">
                      <div className="flex justify-between items-start gap-4">
                        <div className="space-y-1 flex-1 cursor-pointer" onClick={() => openEdit(todo)}>
                          <p className={`font-bold text-lg leading-tight ${todo.status === 'completed' ? 'line-through opacity-30' : ''}`}>{todo.task}</p>
                          {todo.description && <p className="text-xs opacity-50 line-clamp-2 font-medium">{todo.description}</p>}
                          <div className="flex items-center gap-3 pt-2">
                            <span className={`text-[8px] font-bold px-2 py-0.5 rounded uppercase ${todo.priority === 'urgent' ? 'bg-rose-500 text-white' : 'bg-muted opacity-60'}`}>{todo.priority}</span>
                            <div className="flex items-center gap-1 text-[9px] font-bold opacity-40 uppercase"><Clock size={10} /> {new Date(todo.deadline).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEdit(todo)} className="h-8 w-8 opacity-0 group-hover:opacity-100"><Edit3 size={14}/></Button>
                          <Button variant="ghost" size="icon" onClick={() => setTodos(todos.filter(x => x.id !== todo.id))} className="h-8 w-8 opacity-0 group-hover:opacity-100 text-destructive"><Trash2 size={14}/></Button>
                        </div>
                      </div>
                      <div className="grid grid-cols-4 gap-1 bg-muted/50 p-1 rounded-xl">
                        {(['todo', 'inprogress', 'inreview', 'completed'] as TaskStatus[]).map(s => (
                          <button key={s} onClick={() => setTodos(todos.map(t => t.id === todo.id ? { ...t, status: s } : t))} className={`py-1.5 rounded-lg text-[8px] font-bold uppercase transition-all ${todo.status === s ? 'bg-background shadow-sm text-primary font-black' : 'opacity-40 hover:opacity-100'}`}>{s === 'inprogress' ? 'Active' : s}</button>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TaskManager;
