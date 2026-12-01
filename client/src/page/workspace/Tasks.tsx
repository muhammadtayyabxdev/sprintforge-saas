import { LayoutGrid, Table2 } from "lucide-react";
import CreateTaskDialog from "@/components/workspace/task/create-task-dialog";
import TaskTable from "@/components/workspace/task/task-table";
import TaskKanbanBoard from "@/components/workspace/task/task-kanban-board";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Tasks() {
  return (
    <div className="w-full h-full flex-col space-y-6 pt-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">All Tasks</h2>
          <p className="text-muted-foreground">
            Manage tasks across Table view or drag-and-drop Kanban board.
          </p>
        </div>
        <CreateTaskDialog />
      </div>

      <Tabs defaultValue="table" className="w-full space-y-4">
        <TabsList>
          <TabsTrigger value="table" className="gap-1.5">
            <Table2 className="h-4 w-4" />
            Table View
          </TabsTrigger>
          <TabsTrigger value="kanban" className="gap-1.5">
            <LayoutGrid className="h-4 w-4" />
            Kanban Board
          </TabsTrigger>
        </TabsList>

        <TabsContent value="table">
          <TaskTable />
        </TabsContent>
        <TabsContent value="kanban">
          <TaskKanbanBoard />
        </TabsContent>
      </Tabs>
    </div>
  );
}
