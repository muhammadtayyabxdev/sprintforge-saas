import { ProviderEnum } from "../enums/account-provider.enum";
import { Roles } from "../enums/role.enum";
import { TaskPriorityEnum, TaskStatusEnum } from "../enums/task.enum";
import AccountModel from "../models/account.model";
import ActivityLogModel, {
  ActivityActionEnum,
} from "../models/activity-log.model";
import MemberModel from "../models/member.model";
import NotificationModel, {
  NotificationTypeEnum,
} from "../models/notification.model";
import ProjectModel from "../models/project.model";
import RoleModel from "../models/roles-permission.model";
import SprintModel, { SprintStatusEnum } from "../models/sprint.model";
import TaskCommentModel from "../models/task-comment.model";
import TaskModel from "../models/task.model";
import UserModel from "../models/user.model";
import WorkspaceModel from "../models/workspace.model";
import { RolePermissions } from "../utils/role-permission";

const DEMO_OWNER_EMAIL = "demo@sprintforge.dev";

async function ensureSeededRoles() {
  for (const roleName of Object.keys(RolePermissions) as Array<
    keyof typeof RolePermissions
  >) {
    const existing = await RoleModel.findOne({ name: roleName });
    if (!existing) {
      await RoleModel.create({
        name: roleName,
        permissions: RolePermissions[roleName],
      });
    }
  }
}

export const ensureDemoWorkspaceAndUser = async () => {
  await ensureSeededRoles();

  const existingDemoUser = await UserModel.findOne({ email: DEMO_OWNER_EMAIL });
  if (existingDemoUser && existingDemoUser.currentWorkspace) {
    const sprintCount = await SprintModel.countDocuments({
      workspace: existingDemoUser.currentWorkspace,
    });
    if (sprintCount === 0) {
      const now = Date.now();
      const dayMs = 24 * 60 * 60 * 1000;
      const [sprint24, sprint25, sprint26] = await SprintModel.create([
        {
          name: "Sprint 24 — Core Hardening",
          goal: "Harden auth, ReDoS search guards, and database indexes.",
          workspace: existingDemoUser.currentWorkspace,
          status: SprintStatusEnum.COMPLETED,
          startDate: new Date(now - 21 * dayMs),
          endDate: new Date(now - 7 * dayMs),
          completedAt: new Date(now - 7 * dayMs),
          createdBy: existingDemoUser._id,
        },
        {
          name: "Sprint 25 — Collaboration & Analytics",
          goal: "Ship Task Detail Drawer, Socket.IO sync, and Reports.",
          workspace: existingDemoUser.currentWorkspace,
          status: SprintStatusEnum.ACTIVE,
          startDate: new Date(now - 6 * dayMs),
          endDate: new Date(now + 8 * dayMs),
          createdBy: existingDemoUser._id,
        },
        {
          name: "Sprint 26 — Scale & Performance",
          goal: "Evaluate Redis Socket.IO adapter and route code-splitting.",
          workspace: existingDemoUser.currentWorkspace,
          status: SprintStatusEnum.PLANNING,
          startDate: new Date(now + 9 * dayMs),
          endDate: new Date(now + 23 * dayMs),
          createdBy: existingDemoUser._id,
        },
      ]);

      const wsTasks = await TaskModel.find({
        workspace: existingDemoUser.currentWorkspace,
      }).sort({ createdAt: 1 });
      if (wsTasks.length > 0) {
        await Promise.all(
          wsTasks.map((t, idx) => {
            const targetSprint =
              t.status === TaskStatusEnum.DONE
                ? sprint24._id
                : idx < 7
                ? sprint25._id
                : sprint26._id;
            return TaskModel.updateOne(
              { _id: t._id },
              { $set: { sprint: targetSprint } }
            );
          })
        );
      }
    }
    return existingDemoUser.omitPassword();
  }

  const [ownerRole, adminRole, memberRole] = await Promise.all([
    RoleModel.findOne({ name: Roles.OWNER }),
    RoleModel.findOne({ name: Roles.ADMIN }),
    RoleModel.findOne({ name: Roles.MEMBER }),
  ]);

  if (!ownerRole || !adminRole || !memberRole) {
    throw new Error("Required RBAC roles could not be initialized");
  }

  const demoPassword = "DemoUser!2026";

  const owner =
    existingDemoUser ||
    (await UserModel.create({
      name: "Alex Rivera",
      email: DEMO_OWNER_EMAIL,
      password: demoPassword,
    }));

  const sarah =
    (await UserModel.findOne({ email: "sarah@sprintforge.dev" })) ||
    (await UserModel.create({
      name: "Sarah Chen",
      email: "sarah@sprintforge.dev",
      password: demoPassword,
    }));

  const omar =
    (await UserModel.findOne({ email: "omar@sprintforge.dev" })) ||
    (await UserModel.create({
      name: "Omar Farooq",
      email: "omar@sprintforge.dev",
      password: demoPassword,
    }));

  await Promise.all(
    [owner, sarah, omar].map(async (u) => {
      const exists = await AccountModel.exists({
        provider: ProviderEnum.EMAIL,
        providerId: u.email,
      });
      if (!exists) {
        await AccountModel.create({
          userId: u._id,
          provider: ProviderEnum.EMAIL,
          providerId: u.email,
        });
      }
    })
  );

  const workspace = await WorkspaceModel.create({
    name: "Acme Engineering",
    description: "Core product delivery, platform reliability, and release ops.",
    owner: owner._id,
  });

  await MemberModel.create([
    { userId: owner._id, workspaceId: workspace._id, role: ownerRole._id },
    { userId: sarah._id, workspaceId: workspace._id, role: adminRole._id },
    { userId: omar._id, workspaceId: workspace._id, role: memberRole._id },
  ]);

  owner.currentWorkspace = workspace._id as any;
  sarah.currentWorkspace = workspace._id as any;
  omar.currentWorkspace = workspace._id as any;
  await Promise.all([owner.save(), sarah.save(), omar.save()]);

  const [coreApi, webConsole, cloudInfra] = await ProjectModel.create([
    {
      name: "Core API v2",
      emoji: "code:blue",
      description: "Multi-tenant gateway, rate limiting, and RBAC guards",
      workspace: workspace._id,
      createdBy: owner._id,
    },
    {
      name: "Web Console",
      emoji: "layers:teal",
      description: "Swiss-monochrome workspace dashboard and Kanban board",
      workspace: workspace._id,
      createdBy: sarah._id,
    },
    {
      name: "Cloud Infrastructure",
      emoji: "cpu:amber",
      description: "Replica set failover, CI pipelines, and observability",
      workspace: workspace._id,
      createdBy: owner._id,
    },
  ]);

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const [sprint24, sprint25, sprint26] = await SprintModel.create([
    {
      name: "Sprint 24 — Core Hardening",
      goal: "Harden auth, ReDoS search guards, and database indexes.",
      workspace: workspace._id,
      project: coreApi._id,
      status: SprintStatusEnum.COMPLETED,
      startDate: new Date(now - 21 * dayMs),
      endDate: new Date(now - 7 * dayMs),
      completedAt: new Date(now - 7 * dayMs),
      createdBy: owner._id,
    },
    {
      name: "Sprint 25 — Collaboration & Analytics",
      goal: "Ship Task Detail Drawer, Socket.IO sync, and Reports.",
      workspace: workspace._id,
      project: webConsole._id,
      status: SprintStatusEnum.ACTIVE,
      startDate: new Date(now - 6 * dayMs),
      endDate: new Date(now + 8 * dayMs),
      createdBy: owner._id,
    },
    {
      name: "Sprint 26 — Scale & Performance",
      goal: "Evaluate Redis Socket.IO adapter and route code-splitting.",
      workspace: workspace._id,
      project: cloudInfra._id,
      status: SprintStatusEnum.PLANNING,
      startDate: new Date(now + 9 * dayMs),
      endDate: new Date(now + 23 * dayMs),
      createdBy: owner._id,
    },
  ]);

  const createdTasks = await TaskModel.create([
    {
      title: "Enforce Socket.IO room membership handshake",
      description:
        "Verify MemberModel membership before joining workspace WebSocket rooms.",
      project: coreApi._id,
      workspace: workspace._id,
      sprint: sprint24._id,
      status: TaskStatusEnum.DONE,
      priority: TaskPriorityEnum.HIGH,
      assignedTo: owner._id,
      createdBy: owner._id,
      dueDate: new Date(now + 2 * dayMs),
      subtasks: [
        { title: "Bridge Express cookie-session middleware", completed: true },
        { title: "Validate 24-hex workspaceId on join", completed: true },
      ],
    },
    {
      title: "Migrate search pipeline to ReDoS-safe regex escaping",
      description: "Sanitize untrusted keyword queries prior to MongoDB $regex.",
      project: coreApi._id,
      workspace: workspace._id,
      sprint: sprint24._id,
      status: TaskStatusEnum.DONE,
      priority: TaskPriorityEnum.URGENT,
      assignedTo: sarah._id,
      createdBy: owner._id,
      dueDate: new Date(now + 1 * dayMs),
    },
    {
      title: "Ship Task Detail slide-over drawer with subtasks",
      description:
        "Allow inline checklist creation, completion tracking, and threaded comments.",
      project: webConsole._id,
      workspace: workspace._id,
      sprint: sprint25._id,
      status: TaskStatusEnum.IN_PROGRESS,
      priority: TaskPriorityEnum.HIGH,
      assignedTo: owner._id,
      createdBy: sarah._id,
      dueDate: new Date(now + 3 * dayMs),
      subtasks: [
        { title: "Build subtask checklist API endpoints", completed: true },
        { title: "Wire optimistic toggle & progress bar", completed: true },
        { title: "Add real-time comment broadcasting", completed: false },
      ],
    },
    {
      title: "Implement global Cmd+K command palette",
      description:
        "Instant keyboard navigation across projects, tasks, and theme switches.",
      project: webConsole._id,
      workspace: workspace._id,
      sprint: sprint25._id,
      status: TaskStatusEnum.IN_REVIEW,
      priority: TaskPriorityEnum.MEDIUM,
      assignedTo: sarah._id,
      createdBy: owner._id,
      dueDate: new Date(now + 4 * dayMs),
    },
    {
      title: "Configure MongoDB Atlas production replica set URI",
      description:
        "Enable multi-document ACID transactions on primary production cluster.",
      project: cloudInfra._id,
      workspace: workspace._id,
      sprint: sprint25._id,
      status: TaskStatusEnum.IN_PROGRESS,
      priority: TaskPriorityEnum.URGENT,
      assignedTo: omar._id,
      createdBy: owner._id,
      dueDate: new Date(now - 2 * dayMs),
      subtasks: [
        { title: "Verify network IP allowlist", completed: true },
        { title: "Run role seeder on production DB", completed: false },
      ],
    },
    {
      title: "Add compound indexes for task filtering & overdue queries",
      project: coreApi._id,
      workspace: workspace._id,
      sprint: sprint24._id,
      status: TaskStatusEnum.DONE,
      priority: TaskPriorityEnum.MEDIUM,
      assignedTo: omar._id,
      createdBy: sarah._id,
      dueDate: new Date(now + 5 * dayMs),
    },
    {
      title: "Audit Dark Mode contrast across modal form controls",
      project: webConsole._id,
      workspace: workspace._id,
      sprint: sprint25._id,
      status: TaskStatusEnum.IN_REVIEW,
      priority: TaskPriorityEnum.HIGH,
      assignedTo: sarah._id,
      createdBy: owner._id,
      dueDate: new Date(now + 3 * dayMs),
    },
    {
      title: "Set up automated Supertest RBAC regression suite in CI",
      project: cloudInfra._id,
      workspace: workspace._id,
      sprint: sprint25._id,
      status: TaskStatusEnum.TODO,
      priority: TaskPriorityEnum.HIGH,
      assignedTo: omar._id,
      createdBy: owner._id,
      dueDate: new Date(now + 6 * dayMs),
    },
    {
      title: "Add route-level React.lazy code-splitting in Vite",
      project: webConsole._id,
      workspace: workspace._id,
      sprint: sprint26._id,
      status: TaskStatusEnum.TODO,
      priority: TaskPriorityEnum.LOW,
      assignedTo: owner._id,
      createdBy: sarah._id,
      dueDate: new Date(now + 7 * dayMs),
    },
    {
      title: "Evaluate Redis Pub/Sub adapter for multi-node Socket.IO",
      project: cloudInfra._id,
      workspace: workspace._id,
      sprint: null,
      status: TaskStatusEnum.BACKLOG,
      priority: TaskPriorityEnum.LOW,
      assignedTo: null,
      createdBy: owner._id,
      dueDate: new Date(now + 12 * dayMs),
    },
  ]);

  const drawerTask = createdTasks[2];
  const infraTask = createdTasks[4];

  await TaskCommentModel.create([
    {
      task: drawerTask._id,
      workspace: workspace._id,
      author: sarah._id,
      content:
        "Subtask endpoints are live. Ready to connect the Sheet drawer UI.",
    },
    {
      task: drawerTask._id,
      workspace: workspace._id,
      author: owner._id,
      content:
        "Looks crisp in both light and dark modes—finalizing comment sync next.",
    },
    {
      task: infraTask._id,
      workspace: workspace._id,
      author: omar._id,
      content:
        "Atlas cluster provisioned; testing ACID rollback scenarios right now.",
    },
  ]);

  await ActivityLogModel.create([
    {
      workspace: workspace._id,
      actor: owner._id,
      action: ActivityActionEnum.PROJECT_CREATED,
      entityType: "PROJECT",
      entityId: coreApi._id.toString(),
      summary: 'Created project "Core API v2"',
    },
    {
      workspace: workspace._id,
      actor: sarah._id,
      action: ActivityActionEnum.TASK_STATUS_CHANGED,
      entityType: "TASK",
      entityId: createdTasks[3]._id.toString(),
      summary: 'Moved "Implement global Cmd+K command palette" to IN REVIEW',
    },
    {
      workspace: workspace._id,
      actor: omar._id,
      action: ActivityActionEnum.MEMBER_JOINED,
      entityType: "MEMBER",
      entityId: omar._id.toString(),
      summary: "Joined the workspace via invite link",
    },
  ]);

  await NotificationModel.create([
    {
      recipient: owner._id,
      actor: sarah._id,
      workspace: workspace._id,
      type: NotificationTypeEnum.TASK_ASSIGNED,
      title: "Task assigned to you",
      message: `Sarah Chen assigned "${drawerTask.title}" to you.`,
      entityId: drawerTask._id.toString(),
      isRead: false,
    },
    {
      recipient: owner._id,
      actor: sarah._id,
      workspace: workspace._id,
      type: NotificationTypeEnum.TASK_COMMENTED,
      title: `New comment on ${drawerTask.taskCode}`,
      message: 'Sarah Chen: "Subtask endpoints are live. Ready to connect..."',
      entityId: drawerTask._id.toString(),
      isRead: false,
    },
  ]);

  return owner.omitPassword();
};
