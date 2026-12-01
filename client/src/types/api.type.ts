import {
  PermissionType,
  TaskPriorityEnumType,
  TaskStatusEnumType,
} from "@/constant";

export type loginType = { email: string; password: string };
export type LoginResponseType = {
  message: string;
  user: {
    _id: string;
    currentWorkspace: string | null;
  };
};

export type registerType = {
  name: string;
  email: string;
  password: string;
};

// USER TYPE
export type UserType = {
  _id: string;
  name: string;
  email: string;
  profilePicture: string | null;
  isActive: true;
  lastLogin: null;
  createdAt: Date;
  updatedAt: Date;
  currentWorkspace: {
    _id: string;
    name: string;
    owner: string;
    inviteCode: string;
  } | null;
};

export type CurrentUserResponseType = {
  message: string;
  user: UserType;
};

//******** */ WORLSPACE TYPES ****************
// ******************************************
export type WorkspaceType = {
  _id: string;
  name: string;
  description?: string;
  owner: string;
  inviteCode: string;
};

export type CreateWorkspaceType = {
  name: string;
  description: string;
};

export type EditWorkspaceType = {
  workspaceId: string;
  data: {
    name: string;
    description: string;
  };
};

export type CreateWorkspaceResponseType = {
  message: string;
  workspace: WorkspaceType;
};

export type AllWorkspaceResponseType = {
  message: string;
  workspaces: WorkspaceType[];
};

export type WorkspaceWithMembersType = WorkspaceType & {
  members: {
    _id: string;
    userId: string;
    workspaceId: string;
    role: {
      _id: string;
      name: string;
      permissions: PermissionType[];
    };
    joinedAt: string;
    createdAt: string;
  }[];
};

export type WorkspaceByIdResponseType = {
  message: string;
  workspace: WorkspaceWithMembersType;
};

export type ChangeWorkspaceMemberRoleType = {
  workspaceId: string;
  data: {
    roleId: string;
    memberId: string;
  };
};

export type AllMembersInWorkspaceResponseType = {
  message: string;
  members: {
    _id: string;
    userId: {
      _id: string;
      name: string;
      email: string;
      profilePicture: string | null;
    };
    workspaceId: string;
    role: {
      _id: string;
      name: string;
    };
    joinedAt: string;
    createdAt: string;
  }[];
  roles: RoleType[];
};

export type AnalyticsResponseType = {
  message: string;
  analytics: {
    totalTasks: number;
    overdueTasks: number;
    completedTasks: number;
    inProgressTasks?: number;
    statusBreakdown?: Record<string, number>;
    priorityBreakdown?: Record<string, number>;
  };
};

export type ActivityLogType = {
  _id: string;
  workspace: string;
  actor: {
    _id: string;
    name: string;
    email: string;
    profilePicture: string | null;
  };
  action: string;
  entityType: "TASK" | "PROJECT" | "WORKSPACE" | "MEMBER";
  entityId?: string | null;
  summary: string;
  createdAt: string;
};

export type WorkspaceActivityResponseType = {
  message: string;
  activities: ActivityLogType[];
};

export type PaginationType = {
  totalCount: number;
  pageSize: number;
  pageNumber: number;
  totalPages: number;
  skip: number;
  limit: number;
};

export type RoleType = {
  _id: string;
  name: string;
};
// *********** MEMBER ****************

//******** */ PROJECT TYPES ****************
//****************************************** */
export type ProjectType = {
  _id: string;
  name: string;
  emoji: string;
  description: string;
  workspace: string;
  createdBy: {
    _id: string;
    name: string;
    profilePicture: string;
  };
  createdAt: string;
  updatedAt: string;
};

export type CreateProjectPayloadType = {
  workspaceId: string;
  data: {
    emoji: string;
    name: string;
    description: string;
  };
};

export type ProjectResponseType = {
  message: "Project created successfully";
  project: ProjectType;
};

export type EditProjectPayloadType = {
  workspaceId: string;
  projectId: string;
  data: {
    emoji: string;
    name: string;
    description: string;
  };
};

//ALL PROJECTS IN WORKSPACE TYPE
export type AllProjectPayloadType = {
  workspaceId: string;
  pageNumber?: number;
  pageSize?: number;
  keyword?: string;
  skip?: boolean;
};

export type AllProjectResponseType = {
  message: string;
  projects: ProjectType[];
  pagination: PaginationType;
};

// SINGLE PROJECT IN WORKSPACE TYPE
export type ProjectByIdPayloadType = {
  workspaceId: string;
  projectId: string;
};

//********** */ TASK TYPES ************************
//************************************************* */

export type CreateTaskPayloadType = {
  workspaceId: string;
  projectId: string;
  data: {
    title: string;
    description: string;
    priority: TaskPriorityEnumType;
    status: TaskStatusEnumType;
    assignedTo: string;
    dueDate: string;
    sprint?: string | null;
  };
};


//added new for edtiting of task
export type EditTaskPayloadType = {
  taskId: string;
  workspaceId: string;
  projectId: string;
  data: Partial<{
    title: string;
    description: string;
    priority: TaskPriorityEnumType;
    status: TaskStatusEnumType;
    assignedTo: string | null;
    dueDate: string | null;
    sprint: string | null;
  }>;
};


export type SubtaskType = {
  _id: string;
  title: string;
  completed: boolean;
  createdAt?: string;
};

export type AttachmentType = {
  _id: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  size: number;
  uploadedBy: string;
  createdAt?: string;
};

export type TaskCommentType = {
  _id: string;
  task: string;
  workspace: string;
  author: {
    _id: string;
    name: string;
    email: string;
    profilePicture: string | null;
  };
  content: string;
  createdAt: string;
  updatedAt: string;
};

export type NotificationType = {
  _id: string;
  recipient: string;
  actor: {
    _id: string;
    name: string;
    profilePicture: string | null;
  };
  workspace: string;
  type:
    | "TASK_ASSIGNED"
    | "TASK_COMMENTED"
    | "TASK_STATUS_CHANGED"
    | "MEMBER_JOINED"
    | "SPRINT_UPDATED";
  title: string;
  message: string;
  entityId?: string | null;
  isRead: boolean;
  createdAt: string;
};

export type NotificationsResponseType = {
  message: string;
  notifications: NotificationType[];
  unreadCount: number;
};

export type TaskType = {
  _id: string;
  title: string;
  description?: string;
  project?: {
    _id: string;
    emoji: string;
    name: string;
  };
  priority: TaskPriorityEnumType;
  status: TaskStatusEnumType;
  assignedTo: {
    _id: string;
    name: string;
    profilePicture: string | null;
  } | null;
  createdBy?: string;
  dueDate: string;
  taskCode: string;
  sprint?: {
    _id: string;
    name: string;
    status: "PLANNING" | "ACTIVE" | "COMPLETED";
    startDate?: string;
    endDate?: string;
  } | null;
  subtasks?: SubtaskType[];
  attachments?: AttachmentType[];
  createdAt?: string;
  updatedAt?: string;
};

export type AllTaskPayloadType = {
  workspaceId: string;
  projectId?: string | null;
  sprintId?: string | null;
  keyword?: string | null;
  priority?: TaskPriorityEnumType | null;
  status?: TaskStatusEnumType | null;
  assignedTo?: string | null;
  dueDate?: string | null;
  pageNumber?: number | null;
  pageSize?: number | null;
};

export type AllTaskResponseType = {
  message: string;
  tasks: TaskType[];
  pagination: PaginationType;
};

export type SprintStatusType = "PLANNING" | "ACTIVE" | "COMPLETED";

export type SprintBurndownPointType = {
  day: string;
  idealRemaining: number;
  actualRemaining: number | null;
};

export type SprintType = {
  _id: string;
  name: string;
  goal?: string;
  workspace: string;
  project?: {
    _id: string;
    name: string;
    emoji: string;
  } | null;
  status: SprintStatusType;
  startDate: string;
  endDate: string;
  completedAt?: string | null;
  createdBy?: {
    _id: string;
    name: string;
    profilePicture: string | null;
  };
  taskStats?: {
    total: number;
    done: number;
    inProgress: number;
    remaining: number;
  };
  burndown?: SprintBurndownPointType[];
};

export type WorkspaceReportsResponseType = {
  message: string;
  reports: {
    overview: AnalyticsResponseType["analytics"];
    projectBreakdown: Array<{
      projectId: string;
      name: string;
      emoji: string;
      total: number;
      completed: number;
      inProgress: number;
      overdue: number;
      completionRate: number;
    }>;
    memberWorkload: Array<{
      userId: string;
      name: string;
      email: string;
      role: string;
      assigned: number;
      completed: number;
      inProgress: number;
      completionRate: number;
    }>;
    sprintVelocity: Array<{
      sprintId: string;
      name: string;
      status: SprintStatusType;
      planned: number;
      completed: number;
    }>;
  };
};
