import { create } from "zustand";
import { TaskType } from "@/types/api.type";

interface TaskDetailDrawerState {
  selectedTask: TaskType | null;
  openTask: (task: TaskType) => void;
  closeTask: () => void;
}

export const useTaskDetailDrawer = create<TaskDetailDrawerState>((set) => ({
  selectedTask: null,
  openTask: (task) => set({ selectedTask: task }),
  closeTask: () => set({ selectedTask: null }),
}));
