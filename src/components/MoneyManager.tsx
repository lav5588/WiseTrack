import React, { useState, useEffect, useRef } from 'react';
import { PlusCircle, MinusCircle, Trash2, Calendar, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

type Transaction = {
  id: string;
  type: 'income' | 'expense' | 'debt_given' | 'debt_taken';
  amount: number;
  person?: string;
  category: string;
  date: string;
  description: string;
};

const MoneyManager = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [amount, setAmount] = useState('');
  const [person, setPerson] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [type, setType] = useState<'income' | 'expense' | 'debt_given' | 'debt_taken'>('expense');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  
  const isInitialMount = useRef(true);

  useEffect(() => {
    const saved = localStorage.getItem('money-data');
    if (saved) try { setTransactions(JSON.parse(saved)); } catch (e) {}
  }, []);

  useEffect(() => {
    if (isInitialMount.current) { isInitialMount.current = false; return; }
    localStorage.setItem('money-data', JSON.stringify(transactions));
  }, [transactions]);

  const addTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || isNaN(parseFloat(amount))) return;
    const newTx: Transaction = {
      id: Date.now().toString(),
      type,
      amount: parseFloat(amount),
      person: (type === 'debt_given' || type === 'debt_taken') ? person : '',
      category: 'General',
      date,
      description: description || 'No description'
    };
    setTransactions(prev => [newTx, ...prev]);
    setAmount(''); setPerson(''); setDescription('');
  };

  const totals = transactions.reduce((acc, curr) => {
    if (curr.type === 'income') acc.balance += curr.amount;
    if (curr.type === 'expense') acc.balance -= curr.amount;
    if (curr.type === 'debt_given') { acc.balance -= curr.amount; acc.lent += curr.amount; }
    if (curr.type === 'debt_taken') { acc.balance += curr.amount; acc.debt += curr.amount; }
    return acc;
  }, { balance: 0, lent: 0, debt: 0 });

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h2 className="text-3xl font-bold tracking-tighter">FINANCE</h2>
        <p className="text-[10px] font-bold opacity-40 uppercase tracking-widest">Cashflow & Debt</p>
      </div>

      {/* Stats Cards with Semantic Borders */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-l-4 border-l-muted-foreground/20">
          <CardHeader className="pb-2">
            <span className="text-[10px] font-bold opacity-40 uppercase">Net Balance</span>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">₹{totals.balance.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-emerald-500/50">
          <CardHeader className="pb-2">
            <span className="text-[10px] font-bold opacity-40 uppercase text-emerald-600 dark:text-emerald-400">Lent (Receivable)</span>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">₹{totals.lent.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-rose-500/50">
          <CardHeader className="pb-2">
            <span className="text-[10px] font-bold opacity-40 uppercase text-rose-600 dark:text-rose-400">Debt (Payable)</span>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-rose-600 dark:text-rose-400">₹{totals.debt.toLocaleString()}</p>
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
              <AlertTriangle size={18} /> Confirm Deletion
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm opacity-60">This record will be permanently removed.</p>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => {
              setTransactions(prev => prev.filter(t => t.id !== deleteId));
              setDeleteId(null);
            }}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="text-lg">Log Entry</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={addTransaction} className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <select 
                  className="bg-muted text-sm p-2 rounded-md font-bold outline-none border-none ring-offset-background focus:ring-2 focus:ring-ring"
                  value={type} 
                  onChange={(e: any) => setType(e.target.value)}
                >
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                  <option value="debt_given">Lent</option>
                  <option value="debt_taken">Debt</option>
                </select>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <Input type="number" placeholder="Amount ₹" value={amount} onChange={(e) => setAmount(e.target.value)} />
              {(type === 'debt_given' || type === 'debt_taken') && (
                <Input placeholder="Person Name" value={person} onChange={(e) => setPerson(e.target.value)} className="border-primary/20" />
              )}
              <Input placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
              <Button className="w-full font-bold">SAVE TRANSACTION</Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader><CardTitle className="text-lg">Overview</CardTitle></CardHeader>
          <CardContent className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[...transactions].reverse().slice(-7)}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" />
                <XAxis dataKey="date" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip cursor={{fill: 'hsl(var(--muted)/0.5)'}} contentStyle={{backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))', borderRadius: '8px'}} />
                <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                  { [...transactions].reverse().slice(-7).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.type === 'income' || entry.type === 'debt_taken' ? 'hsl(142, 71%, 45%)' : 'hsl(346, 84%, 50%)'} opacity={0.8} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-lg">History</CardTitle></CardHeader>
        <CardContent className="divide-y divide-muted p-0">
          {transactions.length === 0 ? (
            <div className="p-12 text-center text-[10px] font-bold opacity-20 uppercase tracking-widest">No Records</div>
          ) : (
            transactions.map(tx => {
              const isPositive = tx.type === 'income' || tx.type === 'debt_taken';
              return (
                <div key={tx.id} className="p-4 flex justify-between items-center hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={isPositive ? "text-emerald-500" : "text-rose-500"}>
                      {isPositive ? <PlusCircle size={18} /> : <MinusCircle size={18} />}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold capitalize">{tx.type.replace('_', ' ')}</span>
                        {tx.person && <span className="text-[9px] font-bold px-1.5 bg-primary/10 text-primary rounded">@{tx.person}</span>}
                      </div>
                      <p className="text-[10px] opacity-40 uppercase font-bold tracking-tighter flex items-center gap-1">
                        <Calendar size={10}/> {tx.date} • {tx.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={`font-bold font-mono ${isPositive ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                      {tx.type === 'expense' || tx.type === 'debt_given' ? '-' : '+'}₹{tx.amount.toLocaleString()}
                    </span>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteId(tx.id)} className="h-8 w-8 text-muted-foreground hover:text-destructive transition-all">
                      <Trash2 size={14}/>
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default MoneyManager;
