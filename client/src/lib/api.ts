import API from "./axios-client";
import {
  AllMembersInWorkspaceResponseType,
  AllProjectPayloadType,
  AllProjectResponseType,
  AllTaskPayloadType,
  AllTaskResponseType,
  AnalyticsResponseType,
  WorkspaceActivityResponseType,
  ChangeWorkspaceMemberRoleType,
  CreateProjectPayloadType,
  CreateTaskPayloadType,
  EditTaskPayloadType,
  CreateWorkspaceResponseType,
  EditProjectPayloadType,
  NotificationsResponseType,
  ProjectByIdPayloadType,
  ProjectResponseType,
  SprintStatusType,
  SprintType,
  TaskCommentType,
  TaskType,
  WorkspaceReportsResponseType,
} from "../types/api.type";
import {
  AllWorkspaceResponseType,
  CreateWorkspaceType,
  CurrentUserResponseType,
  LoginResponseType,
  loginType,
  registerType,
  WorkspaceByIdResponseType,
  EditWorkspaceType,
} from "@/types/api.type";

export const loginMutationFn = async (
  data: loginType
): Promise<LoginResponseType> => {
  const response = await API.post("/auth/login", data);
  return response.data;
};

export const registerMutationFn = async (data: registerType) =>
  await API.post("/auth/register", data);

export const forgotPasswordMutationFn = async (data: {
  email: string;
}): Promise<{ message: string; resetToken?: string }> => {
  const response = await API.post("/auth/forgot-password", data);
  return response.data;
};

export const resetPasswordMutationFn = async (data: {
  token: string;
  password: string;
}): Promise<{ message: string }> => {
  const response = await API.post("/auth/reset-password", data);
  return response.data;
};

export const logoutMutationFn = async () => await API.post("/auth/logout");

export const getCurrentUserQueryFn =
  async (): Promise<CurrentUserResponseType> => {
    const response = await API.get(`/user/current`);
    return response.data;
  };

//********* WORKSPACE ****************
//************* */

export const createWorkspaceMutationFn = async (
  data: CreateWorkspaceType
): Promise<CreateWorkspaceResponseType> => {
  const response = await API.post(`/workspace/create/new`, data);
  return response.data;
};

export const editWorkspaceMutationFn = async ({
  workspaceId,
  data,
}: EditWorkspaceType) => {
  const response = await API.put(`/workspace/update/${workspaceId}`, data);
  return response.data;
};

export const getAllWorkspacesUserIsMemberQueryFn =
  async (): Promise<AllWorkspaceResponseType> => {
    const response = await API.get(`/workspace/all`);
    return response.data;
  };

export const getWorkspaceByIdQueryFn = async (
  workspaceId: string
): Promise<WorkspaceByIdResponseType> => {
  const response = await API.get(`/workspace/${workspaceId}`);
  return response.data;
};

export const getMembersInWorkspaceQueryFn = async (
  workspaceId: string
): Promise<AllMembersInWorkspaceResponseType> => {
  const response = await API.get(`/workspace/members/${workspaceId}`);
  return response.data;
};

export const getWorkspaceAnalyticsQueryFn = async (
  workspaceId: string
): Promise<AnalyticsResponseType> => {
  const response = await API.get(`/workspace/analytics/${workspaceId}`);
  return response.data;
};

export const getWorkspaceActivityQueryFn = async (
  workspaceId: string
): Promise<WorkspaceActivityResponseType> => {
  const response = await API.get(`/workspace/activity/${workspaceId}`);
  return response.data;
};

export const resetWorkspaceInviteCodeMutationFn = async (
  workspaceId: string
): Promise<{ message: string; inviteCode: string }> => {
  const response = await API.post(`/workspace/reset-invite/${workspaceId}`);
  return response.data;
};

export const removeWorkspaceMemberMutationFn = async ({
  workspaceId,
  memberId,
}: {
  workspaceId: string;
  memberId: string;
}): Promise<{ message: string }> => {
  const response = await API.delete(
    `/workspace/member/${workspaceId}/${memberId}`
  );
  return response.data;
};

export const changeWorkspaceMemberRoleMutationFn = async ({
  workspaceId,
  data,
}: ChangeWorkspaceMemberRoleType) => {
  const response = await API.put(
    `/workspace/change/member/role/${workspaceId}`,
    data
  );
  return response.data;
};

export const deleteWorkspaceMutationFn = async (
  workspaceId: string
): Promise<{
  message: string;
  currentWorkspace: string;
}> => {
  const response = await API.delete(`/workspace/delete/${workspaceId}`);
  return response.data;
};

//*******MEMBER ****************

export const invitedUserJoinWorkspaceMutationFn = async (
  iniviteCode: string
): Promise<{
  message: string;
  workspaceId: string;
}> => {
  const response = await API.post(`/member/workspace/${iniviteCode}/join`);
  return response.data;
};

//********* */
//********* PROJECTS
export const createProjectMutationFn = async ({
  workspaceId,
  data,
}: CreateProjectPayloadType): Promise<ProjectResponseType> => {
  const response = await API.post(
    `/project/workspace/${workspaceId}/create`,
    data
  );
  return response.data;
};

export const editProjectMutationFn = async ({
  projectId,
  workspaceId,
  data,
}: EditProjectPayloadType): Promise<ProjectResponseType> => {
  const response = await API.put(
    `/project/${projectId}/workspace/${workspaceId}/update`,
    data
  );
  return response.data;
};

export const getProjectsInWorkspaceQueryFn = async ({
  workspaceId,
  pageSize = 10,
  pageNumber = 1,
}: AllProjectPayloadType): Promise<AllProjectResponseType> => {
  const response = await API.get(
    `/project/workspace/${workspaceId}/all?pageSize=${pageSize}&pageNumber=${pageNumber}`
  );
  return response.data;
};

export const getProjectByIdQueryFn = async ({
  workspaceId,
  projectId,
}: ProjectByIdPayloadType): Promise<ProjectResponseType> => {
  const response = await API.get(
    `/project/${projectId}/workspace/${workspaceId}`
  );
  return response.data;
};

export const getProjectAnalyticsQueryFn = async ({
  workspaceId,
  projectId,
}: ProjectByIdPayloadType): Promise<AnalyticsResponseType> => {
  const response = await API.get(
    `/project/${projectId}/workspace/${workspaceId}/analytics`
  );
  return response.data;
};

export const deleteProjectMutationFn = async ({
  workspaceId,
  projectId,
}: ProjectByIdPayloadType): Promise<{
  message: string;
}> => {
  const response = await API.delete(
    `/project/${projectId}/workspace/${workspaceId}/delete`
  );
  return response.data;
};

//*******TASKS ********************************
//************************* */

export const createTaskMutationFn = async ({
  workspaceId,
  projectId,
  data,
}: CreateTaskPayloadType) => {
  const response = await API.post(
    `/task/project/${projectId}/workspace/${workspaceId}/create`,
    data
  );
  return response.data;
};


export const editTaskMutationFn = async ({
  taskId,
  projectId,
  workspaceId,
  data,
}: EditTaskPayloadType): Promise<{ message: string }> => {
  const response = await API.put(
    `/task/${taskId}/project/${projectId}/workspace/${workspaceId}/update/`,
    data
  );
  return response.data;
};

export const updateTaskStatusMutationFn = async ({
  taskId,
  projectId,
  workspaceId,
  status,
}: {
  taskId: string;
  projectId: string;
  workspaceId: string;
  status: string;
}): Promise<{ message: string }> => {
  const response = await API.patch(
    `/task/${taskId}/project/${projectId}/workspace/${workspaceId}/status`,
    { status }
  );
  return response.data;
};

export const getAllTasksQueryFn = async ({
  workspaceId,
  keyword,
  projectId,
  sprintId,
  assignedTo,
  priority,
  status,
  dueDate,
  pageNumber,
  pageSize,
}: AllTaskPayloadType): Promise<AllTaskResponseType> => {
  const baseUrl = `/task/workspace/${workspaceId}/all`;

  const queryParams = new URLSearchParams();
  if (keyword) queryParams.append("keyword", keyword);
  if (projectId) queryParams.append("projectId", projectId);
  if (sprintId) queryParams.append("sprintId", sprintId);
  if (assignedTo) queryParams.append("assignedTo", assignedTo);
  if (priority) queryParams.append("priority", priority);
  if (status) queryParams.append("status", status);
  if (dueDate) queryParams.append("dueDate", dueDate);
  if (pageNumber) queryParams.append("pageNumber", pageNumber?.toString());
  if (pageSize) queryParams.append("pageSize", pageSize?.toString());

  const url = queryParams.toString() ? `${baseUrl}?${queryParams}` : baseUrl;
  const response = await API.get(url);
  return response.data;
};

export const deleteTaskMutationFn = async ({
  workspaceId,
  taskId,
}: {
  workspaceId: string;
  taskId: string;
}): Promise<{
  message: string;
}> => {
  const response = await API.delete(
    `/task/${taskId}/workspace/${workspaceId}/delete`
  );
  return response.data;
};

export const getTaskByIdQueryFn = async ({
  workspaceId,
  projectId,
  taskId,
}: {
  workspaceId: string;
  projectId: string;
  taskId: string;
}): Promise<{ message: string; task: TaskType }> => {
  const response = await API.get(
    `/task/${taskId}/project/${projectId}/workspace/${workspaceId}`
  );
  return response.data;
};

export const addSubtaskMutationFn = async ({
  workspaceId,
  taskId,
  title,
}: {
  workspaceId: string;
  taskId: string;
  title: string;
}): Promise<{ message: string; task: TaskType }> => {
  const response = await API.post(
    `/task/${taskId}/workspace/${workspaceId}/subtasks`,
    { title }
  );
  return response.data;
};

export const toggleSubtaskMutationFn = async ({
  workspaceId,
  taskId,
  subtaskId,
  completed,
}: {
  workspaceId: string;
  taskId: string;
  subtaskId: string;
  completed: boolean;
}): Promise<{ message: string; task: TaskType }> => {
  const response = await API.patch(
    `/task/${taskId}/workspace/${workspaceId}/subtasks/${subtaskId}`,
    { completed }
  );
  return response.data;
};

export const deleteSubtaskMutationFn = async ({
  workspaceId,
  taskId,
  subtaskId,
}: {
  workspaceId: string;
  taskId: string;
  subtaskId: string;
}): Promise<{ message: string; task: TaskType }> => {
  const response = await API.delete(
    `/task/${taskId}/workspace/${workspaceId}/subtasks/${subtaskId}`
  );
  return response.data;
};

export const getTaskCommentsQueryFn = async ({
  workspaceId,
  taskId,
}: {
  workspaceId: string;
  taskId: string;
}): Promise<{ message: string; comments: TaskCommentType[] }> => {
  const response = await API.get(
    `/task/${taskId}/workspace/${workspaceId}/comments`
  );
  return response.data;
};

export const createTaskCommentMutationFn = async ({
  workspaceId,
  taskId,
  content,
}: {
  workspaceId: string;
  taskId: string;
  content: string;
}): Promise<{ message: string; comment: TaskCommentType }> => {
  const response = await API.post(
    `/task/${taskId}/workspace/${workspaceId}/comments`,
    { content }
  );
  return response.data;
};

export const deleteTaskCommentMutationFn = async ({
  workspaceId,
  taskId,
  commentId,
}: {
  workspaceId: string;
  taskId: string;
  commentId: string;
}): Promise<{ message: string }> => {
  const response = await API.delete(
    `/task/${taskId}/workspace/${workspaceId}/comments/${commentId}`
  );
  return response.data;
};

//******* NOTIFICATIONS ********************************
export const getNotificationsQueryFn =
  async (): Promise<NotificationsResponseType> => {
    const response = await API.get("/notification");
    return response.data;
  };

export const markNotificationReadMutationFn = async (
  notificationId: string
): Promise<{ message: string }> => {
  const response = await API.patch(`/notification/${notificationId}/read`);
  return response.data;
};

export const markAllNotificationsReadMutationFn = async (): Promise<{
  message: string;
}> => {
  const response = await API.patch("/notification/read-all");
  return response.data;
};

//******* ATTACHMENTS **********************************
export const uploadTaskAttachmentMutationFn = async ({
  workspaceId,
  taskId,
  file,
}: {
  workspaceId: string;
  taskId: string;
  file: File;
}): Promise<{ message: string; task: TaskType }> => {
  const formData = new FormData();
  formData.append("file", file);
  const response = await API.post(
    `/task/${taskId}/workspace/${workspaceId}/attachments`,
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
    }
  );
  return response.data;
};

export const deleteTaskAttachmentMutationFn = async ({
  workspaceId,
  taskId,
  attachmentId,
}: {
  workspaceId: string;
  taskId: string;
  attachmentId: string;
}): Promise<{ message: string; task: TaskType }> => {
  const response = await API.delete(
    `/task/${taskId}/workspace/${workspaceId}/attachments/${attachmentId}`
  );
  return response.data;
};

export const getTaskAttachmentDownloadUrl = (
  workspaceId: string,
  taskId: string,
  attachmentId: string
) => {
  const baseURL = import.meta.env.VITE_API_BASE_URL || "";
  return `${baseURL}/task/${taskId}/workspace/${workspaceId}/attachments/${attachmentId}/download`;
};

//******* SPRINTS & REPORTS ****************************
export const getWorkspaceSprintsQueryFn = async (
  workspaceId: string
): Promise<{ message: string; sprints: SprintType[] }> => {
  const response = await API.get(`/sprint/workspace/${workspaceId}/all`);
  return response.data;
};

export const createSprintMutationFn = async ({
  workspaceId,
  data,
}: {
  workspaceId: string;
  data: {
    name: string;
    goal?: string;
    projectId?: string | null;
    startDate: string;
    endDate: string;
  };
}): Promise<{ message: string; sprint: SprintType }> => {
  const response = await API.post(`/sprint/workspace/${workspaceId}/create`, data);
  return response.data;
};

export const updateSprintStatusMutationFn = async ({
  workspaceId,
  sprintId,
  status,
}: {
  workspaceId: string;
  sprintId: string;
  status: SprintStatusType;
}): Promise<{
  message: string;
  sprint: SprintType;
  movedToBacklogCount: number;
}> => {
  const response = await API.patch(
    `/sprint/${sprintId}/workspace/${workspaceId}/status`,
    { status }
  );
  return response.data;
};

export const assignTaskToSprintMutationFn = async ({
  workspaceId,
  sprintId,
  taskId,
  assign,
}: {
  workspaceId: string;
  sprintId: string;
  taskId: string;
  assign: boolean;
}): Promise<{ message: string; task: TaskType }> => {
  const response = await API.patch(
    `/sprint/${sprintId}/workspace/${workspaceId}/assign-task`,
    { taskId, assign }
  );
  return response.data;
};

export const deleteSprintMutationFn = async ({
  workspaceId,
  sprintId,
}: {
  workspaceId: string;
  sprintId: string;
}): Promise<{ message: string }> => {
  const response = await API.delete(
    `/sprint/${sprintId}/workspace/${workspaceId}/delete`
  );
  return response.data;
};

export const getWorkspaceReportsQueryFn = async (
  workspaceId: string
): Promise<WorkspaceReportsResponseType> => {
  const response = await API.get(`/workspace/reports/${workspaceId}`);
  return response.data;
};
