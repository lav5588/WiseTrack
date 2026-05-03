import React from 'react';
import { Wallet, CheckSquare, ListTodo } from 'lucide-react';

// Pure Shadcn UI Imports
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Your custom components
import MoneyManager from './components/MoneyManager';
import HabitTracker from './components/HabitTracker';
import TaskManager from './components/TaskManager';

function App() {
  return (
    
      <div className="px-4">
      <Tabs defaultValue="habits" className="min-h-screen">
            <TabsContent value="money" className="mt-0">
              <MoneyManager />
            </TabsContent>
            
            <TabsContent value="tasks" className="mt-0">
              <TaskManager />
            </TabsContent>
            
            <TabsContent value="habits" className="mt-0">
              <HabitTracker />
            </TabsContent>
        
          <TabsList className="sticky bottom-4 w-full max-w-sm ">
            <TabsTrigger value="habits">
              <CheckSquare size={14} className="mr-2" />
              Habits
            </TabsTrigger>
            
            <TabsTrigger value="tasks">
              <ListTodo size={14} className="mr-2" />
              Tasks
            </TabsTrigger>
            

              <TabsTrigger value="money">
              <Wallet size={14} className="mr-2" />
              Finance
            </TabsTrigger>
          </TabsList>
      </Tabs>
      </div>
  );
}

export default App;
