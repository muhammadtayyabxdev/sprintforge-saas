import { LayoutGrid, Table2 } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import ProjectAnalytics from "@/components/workspace/project/project-analytics";
import ProjectHeader from "@/components/workspace/project/project-header";
import TaskTable from "@/components/workspace/task/task-table";
import TaskKanbanBoard from "@/components/workspace/task/task-kanban-board";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const ProjectDetails = () => {
  return (
    <div className="w-full space-y-6 py-4 md:pt-3">
      <ProjectHeader />
      <div className="space-y-5">
        <ProjectAnalytics />
        <Separator />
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
    </div>
  );
};

export default ProjectDetails;
