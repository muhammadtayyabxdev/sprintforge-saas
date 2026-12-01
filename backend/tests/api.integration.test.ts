import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app";
import { ensureDemoWorkspaceAndUser } from "../src/services/demo.service";
import UserModel from "../src/models/user.model";

async function registerAndLogin(
  agent: ReturnType<typeof request.agent>,
  user: { name: string; email: string; password: string }
) {
  const regRes = await agent.post("/api/auth/register").send(user);
  expect(regRes.status).toBe(201);

  const loginRes = await agent
    .post("/api/auth/login")
    .send({ email: user.email, password: user.password });
  expect(loginRes.status).toBe(200);
  expect(loginRes.body.user).toBeDefined();
  return loginRes.body.user;
}

describe("SprintForge API Integration Suite", () => {
  it("serves /health and root metadata without tutorial promo strings", async () => {
    const healthRes = await request(app).get("/health");
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.status).toBe("UP");
    expect(healthRes.body.service).toBe("SprintForge API");

    const rootRes = await request(app).get("/");
    expect(rootRes.status).toBe(200);
    expect(rootRes.body.service).toBe("SprintForge API");
    expect(JSON.stringify(rootRes.body)).not.toContain("Subscribe");
  });

  it("enforces strong passwords and full session auth lifecycle", async () => {
    const weakRes = await request(app).post("/api/auth/register").send({
      name: "Weak User",
      email: "weak@sprintforge.dev",
      password: "123",
    });
    expect(weakRes.status).toBe(400);

    const agent = request.agent(app);
    await registerAndLogin(agent, {
      name: "Alice Owner",
      email: "alice@sprintforge.dev",
      password: "Password123!",
    });

    const currentRes = await agent.get("/api/user/current");
    expect(currentRes.status).toBe(200);
    expect(currentRes.body.user.email).toBe("alice@sprintforge.dev");
    expect(currentRes.body.user.password).toBeUndefined();

    const logoutRes = await agent.post("/api/auth/logout");
    expect(logoutRes.status).toBe(200);

    const afterLogout = await agent.get("/api/user/current");
    expect(afterLogout.status).toBe(401);
  });

  it("enforces multi-tenant workspace isolation, RBAC, invite join, and owner guards", async () => {
    const ownerAgent = request.agent(app);
    const memberAgent = request.agent(app);

    const owner = await registerAndLogin(ownerAgent, {
      name: "Owner One",
      email: "owner1@sprintforge.dev",
      password: "Password123!",
    });
    const member = await registerAndLogin(memberAgent, {
      name: "Member Two",
      email: "member2@sprintforge.dev",
      password: "Password123!",
    });

    const workspaceId = owner.currentWorkspace;

    // Non-member is blocked from reading Owner's workspace
    const forbiddenRead = await memberAgent.get(`/api/workspace/${workspaceId}`);
    expect(forbiddenRead.status).toBe(401);

    // Fetch workspace invite code as Owner
    const wsRes = await ownerAgent.get(`/api/workspace/${workspaceId}`);
    expect(wsRes.status).toBe(200);
    const inviteCode = wsRes.body.workspace.inviteCode;
    expect(inviteCode).toBeTruthy();

    // Member joins via invite code
    const joinRes = await memberAgent.post(
      `/api/member/workspace/${inviteCode}/join`
    );
    expect(joinRes.status).toBe(200);
    expect(joinRes.body.role).toBe("MEMBER");

    // Member can view workspace tasks, but cannot reset invite code or delete workspace
    const tasksRead = await memberAgent.get(
      `/api/task/workspace/${workspaceId}/all`
    );
    expect(tasksRead.status).toBe(200);

    const resetDenied = await memberAgent.post(
      `/api/workspace/reset-invite/${workspaceId}`
    );
    expect(resetDenied.status).toBe(401);

    const deleteDenied = await memberAgent.delete(
      `/api/workspace/delete/${workspaceId}`
    );
    expect(deleteDenied.status).toBe(401);

    // Owner can reset invite code and remove Member, but cannot remove self
    const resetAllowed = await ownerAgent.post(
      `/api/workspace/reset-invite/${workspaceId}`
    );
    expect(resetAllowed.status).toBe(200);
    expect(resetAllowed.body.inviteCode).not.toBe(inviteCode);

    const selfRemove = await ownerAgent.delete(
      `/api/workspace/member/${workspaceId}/${owner._id}`
    );
    expect(selfRemove.status).toBe(400);

    const removeMember = await ownerAgent.delete(
      `/api/workspace/member/${workspaceId}/${member._id}`
    );
    expect(removeMember.status).toBe(200);
  });

  it("supports project/task CRUD, Kanban PATCH status, ReDoS-safe search, $facet analytics, and activity audit log", async () => {
    const agent = request.agent(app);
    const user = await registerAndLogin(agent, {
      name: "Sprint Lead",
      email: "lead@sprintforge.dev",
      password: "Password123!",
    });
    const workspaceId = user.currentWorkspace;

    // Invalid ObjectId returns clean 400 validation error
    const badIdRes = await agent.get("/api/workspace/not-a-valid-id");
    expect(badIdRes.status).toBe(400);

    // Create project
    const projRes = await agent
      .post(`/api/project/workspace/${workspaceId}/create`)
      .send({ name: "Core Platform", emoji: "code:blue", description: "API v2" });
    expect(projRes.status).toBe(201);
    const projectId = projRes.body.project._id;

    // Create task with URGENT priority
    const taskRes = await agent
      .post(`/api/task/project/${projectId}/workspace/${workspaceId}/create`)
      .send({
        title: "Harden auth (a+)+$ pipeline",
        priority: "URGENT",
        status: "TODO",
        assignedTo: user._id,
      });
    expect(taskRes.status).toBe(200);
    const taskId = taskRes.body.task._id;

    // Assigning non-member must fail with 400
    const badAssigneeRes = await agent
      .post(`/api/task/project/${projectId}/workspace/${workspaceId}/create`)
      .send({
        title: "Invalid assignee test",
        priority: "MEDIUM",
        status: "TODO",
        assignedTo: "507f1f77bcf86cd799439011",
      });
    expect(badAssigneeRes.status).toBe(400);

    // Kanban PATCH status update
    const patchRes = await agent
      .patch(
        `/api/task/${taskId}/project/${projectId}/workspace/${workspaceId}/status`
      )
      .send({ status: "IN_PROGRESS" });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.task.status).toBe("IN_PROGRESS");

    // ReDoS-safe keyword search with regex metacharacters
    const searchRes = await agent.get(
      `/api/task/workspace/${workspaceId}/all?keyword=${encodeURIComponent(
        "(a+)+$"
      )}`
    );
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.tasks).toHaveLength(1);

    // $facet analytics reflects status breakdown
    const analyticsRes = await agent.get(
      `/api/workspace/analytics/${workspaceId}`
    );
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.analytics.totalTasks).toBe(1);
    expect(analyticsRes.body.analytics.inProgressTasks).toBe(1);
    expect(analyticsRes.body.analytics.statusBreakdown.IN_PROGRESS).toBe(1);
    expect(analyticsRes.body.analytics.priorityBreakdown.URGENT).toBe(1);

    // Activity audit log records actions
    const activityRes = await agent.get(
      `/api/workspace/activity/${workspaceId}`
    );
    expect(activityRes.status).toBe(200);
    const actions = activityRes.body.activities.map((a: any) => a.action);
    expect(actions).toContain("PROJECT_CREATED");
    expect(actions).toContain("TASK_CREATED");
    expect(actions).toContain("TASK_STATUS_CHANGED");
  });

  it("supports subtasks, task comments, real-time notifications, and seeded demo credentials login", async () => {
    const ownerAgent = request.agent(app);
    const memberAgent = request.agent(app);

    const owner = await registerAndLogin(ownerAgent, {
      name: "Owner Notify",
      email: "owner.notify@sprintforge.dev",
      password: "Password123!",
    });
    const member = await registerAndLogin(memberAgent, {
      name: "Member Notify",
      email: "member.notify@sprintforge.dev",
      password: "Password123!",
    });

    const workspaceId = owner.currentWorkspace;
    const wsRes = await ownerAgent.get(`/api/workspace/${workspaceId}`);
    const inviteCode = wsRes.body.workspace.inviteCode;
    await memberAgent.post(`/api/member/workspace/${inviteCode}/join`);

    const projRes = await ownerAgent
      .post(`/api/project/workspace/${workspaceId}/create`)
      .send({ name: "Collab Stream", emoji: "layers:teal" });
    const projectId = projRes.body.project._id;

    // Assigning task to Member triggers TASK_ASSIGNED notification
    const taskRes = await ownerAgent
      .post(`/api/task/project/${projectId}/workspace/${workspaceId}/create`)
      .send({
        title: "Build subtasks drawer",
        priority: "HIGH",
        status: "TODO",
        assignedTo: member._id,
      });
    expect(taskRes.status).toBe(200);
    const taskId = taskRes.body.task._id;

    // Subtask add, toggle, delete
    const addSub = await ownerAgent
      .post(`/api/task/${taskId}/workspace/${workspaceId}/subtasks`)
      .send({ title: "Create checklist schema" });
    expect(addSub.status).toBe(201);
    const subtaskId = addSub.body.task.subtasks[0]._id;

    const toggleSub = await ownerAgent
      .patch(
        `/api/task/${taskId}/workspace/${workspaceId}/subtasks/${subtaskId}`
      )
      .send({ completed: true });
    expect(toggleSub.status).toBe(200);
    expect(toggleSub.body.task.subtasks[0].completed).toBe(true);

    // Owner posts comment -> notifies assigned Member
    const commentRes = await ownerAgent
      .post(`/api/task/${taskId}/workspace/${workspaceId}/comments`)
      .send({ content: "Ready for review!" });
    expect(commentRes.status).toBe(201);
    const commentId = commentRes.body.comment._id;

    const listComments = await memberAgent.get(
      `/api/task/${taskId}/workspace/${workspaceId}/comments`
    );
    expect(listComments.status).toBe(200);
    expect(listComments.body.comments).toHaveLength(1);

    // Member receives both TASK_ASSIGNED and TASK_COMMENTED notifications
    const notifRes = await memberAgent.get("/api/notification");
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.unreadCount).toBe(2);

    const markAll = await memberAgent.patch("/api/notification/read-all");
    expect(markAll.status).toBe(200);

    const notifAfter = await memberAgent.get("/api/notification");
    expect(notifAfter.body.unreadCount).toBe(0);

    // Cleanup subtask & comment
    const delSub = await ownerAgent.delete(
      `/api/task/${taskId}/workspace/${workspaceId}/subtasks/${subtaskId}`
    );
    expect(delSub.status).toBe(200);
    expect(delSub.body.task.subtasks).toHaveLength(0);

    const delComment = await ownerAgent.delete(
      `/api/task/${taskId}/workspace/${workspaceId}/comments/${commentId}`
    );
    expect(delComment.status).toBe(200);

    // Public unauthenticated /api/auth/demo bypass is removed
    const demoBypass = await request(app).post("/api/auth/demo");
    expect(demoBypass.status).toBe(404);

    // Demo seeder is idempotent and authenticates via standard email/password login
    await ensureDemoWorkspaceAndUser();
    await ensureDemoWorkspaceAndUser();

    const demoAgent = request.agent(app);
    const demoLogin = await demoAgent
      .post("/api/auth/login")
      .send({ email: "demo@sprintforge.dev", password: "DemoUser!2026" });
    expect(demoLogin.status).toBe(200);
    expect(demoLogin.body.user.email).toBe("demo@sprintforge.dev");
    const demoWs = demoLogin.body.user.currentWorkspace;

    const demoTasks = await demoAgent.get(`/api/task/workspace/${demoWs}/all`);
    expect(demoTasks.status).toBe(200);
    expect(demoTasks.body.pagination.totalCount).toBe(10);
  });

  it("does not mark today's due tasks overdue, supports Sprint lifecycle, Reports, Attachments, and Forgot/Reset password", async () => {
    const agent = request.agent(app);
    const user = await registerAndLogin(agent, {
      name: "Sprint Master",
      email: "master@sprintforge.dev",
      password: "Password123!",
    });
    const workspaceId = user.currentWorkspace;

    const projRes = await agent
      .post(`/api/project/workspace/${workspaceId}/create`)
      .send({ name: "Release Train", emoji: "rocket:blue" });
    expect(projRes.status).toBe(201);
    const projectId = projRes.body.project._id;

    // Task due TODAY at 00:00 UTC must NOT be overdue
    const todayMidnight = new Date();
    todayMidnight.setUTCHours(0, 0, 0, 0);

    const taskRes = await agent
      .post(`/api/task/project/${projectId}/workspace/${workspaceId}/create`)
      .send({
        title: "Verify same-day due date boundary",
        priority: "HIGH",
        status: "TODO",
        dueDate: todayMidnight.toISOString(),
        assignedTo: user._id,
      });
    expect(taskRes.status).toBe(200);
    const taskId = taskRes.body.task._id;

    const analyticsRes = await agent.get(
      `/api/workspace/analytics/${workspaceId}`
    );
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.analytics.overdueTasks).toBe(0);

    // Sprint CRUD, task assignment, start, complete rollover
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const sprintRes = await agent
      .post(`/api/sprint/workspace/${workspaceId}/create`)
      .send({
        name: "Sprint Alpha",
        goal: "Ship v2 launch",
        startDate: new Date(now).toISOString(),
        endDate: new Date(now + 14 * dayMs).toISOString(),
      });
    expect(sprintRes.status).toBe(201);
    const sprintId = sprintRes.body.sprint._id;

    const assignRes = await agent
      .patch(`/api/sprint/${sprintId}/workspace/${workspaceId}/assign-task`)
      .send({ taskId, assign: true });
    expect(assignRes.status).toBe(200);
    expect(assignRes.body.task.sprint).toBe(sprintId);

    const startRes = await agent
      .patch(`/api/sprint/${sprintId}/workspace/${workspaceId}/status`)
      .send({ status: "ACTIVE" });
    expect(startRes.status).toBe(200);
    expect(startRes.body.sprint.status).toBe("ACTIVE");

    const completeRes = await agent
      .patch(`/api/sprint/${sprintId}/workspace/${workspaceId}/status`)
      .send({ status: "COMPLETED" });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.sprint.status).toBe("COMPLETED");
    // Unfinished TODO task moved back to backlog (sprint: null)
    expect(completeRes.body.movedToBacklogCount).toBe(1);

    // Workspace reports endpoint returns full breakdown and matches 0 overdue
    const reportsRes = await agent.get(
      `/api/workspace/reports/${workspaceId}`
    );
    expect(reportsRes.status).toBe(200);
    expect(reportsRes.body.reports.overview.totalTasks).toBe(1);
    expect(reportsRes.body.reports.overview.overdueTasks).toBe(0);
    expect(reportsRes.body.reports.projectBreakdown).toHaveLength(1);
    expect(reportsRes.body.reports.sprintVelocity).toHaveLength(1);

    // Solo sprint milestones populate real notifications
    const soloNotifRes = await agent.get("/api/notification");
    expect(soloNotifRes.status).toBe(200);
    expect(soloNotifRes.body.unreadCount).toBeGreaterThanOrEqual(2);

    // Stale/null currentWorkspace is auto-repaired by /api/user/current when membership exists
    await UserModel.updateOne(
      { _id: user._id },
      { $set: { currentWorkspace: null } }
    );
    const repairedRes = await agent.get("/api/user/current");
    expect(repairedRes.status).toBe(200);
    expect(repairedRes.body.user.currentWorkspace?._id).toBe(workspaceId);

    // Attachments: spoofed executable/random bytes must fail 400
    const badUpload = await agent
      .post(`/api/task/${taskId}/workspace/${workspaceId}/attachments`)
      .attach("file", Buffer.from([0x4d, 0x5a, 0x90, 0x00]), "evil.png");
    expect(badUpload.status).toBe(400);

    // Valid PNG magic bytes succeed, download safely, and delete cleanly
    const pngBytes = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const uploadRes = await agent
      .post(`/api/task/${taskId}/workspace/${workspaceId}/attachments`)
      .attach("file", pngBytes, "spec-mockup.png");
    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.task.attachments).toHaveLength(1);
    const attachmentId = uploadRes.body.task.attachments[0]._id;

    const downloadRes = await agent.get(
      `/api/task/${taskId}/workspace/${workspaceId}/attachments/${attachmentId}/download`
    );
    expect(downloadRes.status).toBe(200);
    expect(downloadRes.headers["content-disposition"]).toContain(
      'attachment; filename="spec-mockup.png"'
    );

    const delAtt = await agent.delete(
      `/api/task/${taskId}/workspace/${workspaceId}/attachments/${attachmentId}`
    );
    expect(delAtt.status).toBe(200);
    expect(delAtt.body.task.attachments).toHaveLength(0);

    // Forgot & Reset Password lifecycle
    const forgotRes = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "master@sprintforge.dev" });
    expect(forgotRes.status).toBe(200);
    expect(forgotRes.body.resetToken).toBeTruthy();

    const resetRes = await request(app)
      .post("/api/auth/reset-password")
      .send({
        token: forgotRes.body.resetToken,
        password: "NewPassword123!",
      });
    expect(resetRes.status).toBe(200);

    const newLoginRes = await request(app)
      .post("/api/auth/login")
      .send({ email: "master@sprintforge.dev", password: "NewPassword123!" });
    expect(newLoginRes.status).toBe(200);
  });
});
