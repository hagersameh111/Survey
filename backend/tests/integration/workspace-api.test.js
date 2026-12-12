import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import app from "../../src/app.js";
import User from "../../src/modules/user/user.model.js";
import Workspace from "../../src/modules/workspace/workspace.model.js";
import Membership from "../../src/modules/workspace/membership.model.js";
import Subscription from "../../src/modules/workspace/subscription.model.js";
import Invitation from "../../src/modules/workspace/invitation.model.js";
import { workspaceCreationLimiter } from "../../src/middlewares/workspace-rate-limit.middleware.js";
import { startTestDatabase, stopTestDatabase } from "../support/mongo-memory.js";

const TEST_SECRET = "workspace-api-test-secret";

const makeUser = (email, overrides = {}) => User.create({
  firstName: "Test",
  lastName: "User",
  email,
  password: "test-password-123",
  ...overrides,
});

const makeJwt = (userId, role = "user") => jwt.sign({ id: userId.toString(), role }, TEST_SECRET);

const resetLimiter = () => {
  for (const key of ["::ffff:127.0.0.1", "::1", "127.0.0.1"]) {
    workspaceCreationLimiter.resetKey(key);
  }
};

describe("Workspace API", () => {
  let previousJwtSecret;

  beforeAll(async () => {
    await startTestDatabase();
    await Promise.all([User.init(), Workspace.init(), Membership.init(), Subscription.init(), Invitation.init()]);
    previousJwtSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = TEST_SECRET;
  });

  afterAll(async () => {
    if (previousJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousJwtSecret;
    }
    resetLimiter();
    await stopTestDatabase();
  });

  beforeEach(async () => {
    resetLimiter();
    await Promise.all([
      User.deleteMany({}),
      Workspace.deleteMany({}),
      Membership.deleteMany({}),
      Subscription.deleteMany({}),
      Invitation.deleteMany({}),
    ]);
  });

  it("creates a workspace with a pending_activation subscription and an owner Membership", async () => {
    const owner = await makeUser("owner@example.test");

    const created = await request(app)
      .post("/api/v1/workspaces")
      .set("Authorization", `Bearer ${makeJwt(owner._id)}`)
      .send({ name: "Acme Research", plan: "premium" })
      .expect(201);

    expect(created.body.data).toMatchObject({ name: "Acme Research", plan: "premium" });
    const workspaceId = created.body.data._id;

    const subscription = await Subscription.findOne({ workspace: workspaceId });
    expect(subscription.status).toBe("pending_activation");

    const membership = await Membership.findOne({ workspace: workspaceId, user: owner._id });
    expect(membership).toMatchObject({ role: "owner", status: "active" });
  });

  it("never allows a client-supplied plan other than premium or ultra", async () => {
    const owner = await makeUser("owner2@example.test");

    await request(app)
      .post("/api/v1/workspaces")
      .set("Authorization", `Bearer ${makeJwt(owner._id)}`)
      .send({ name: "Acme", plan: "free" })
      .expect(400);

    await request(app)
      .post("/api/v1/workspaces")
      .set("Authorization", `Bearer ${makeJwt(owner._id)}`)
      .send({ name: "Acme", plan: "active" })
      .expect(400);
  });

  it("rejects access to a workspace the caller is not an active member of (IDOR-safe 404)", async () => {
    const owner = await makeUser("owner3@example.test");
    const outsider = await makeUser("outsider@example.test");

    const workspace = await request(app)
      .post("/api/v1/workspaces")
      .set("Authorization", `Bearer ${makeJwt(owner._id)}`)
      .send({ plan: "premium" })
      .expect(201);

    await request(app)
      .get(`/api/v1/workspaces/${workspace.body.data._id}`)
      .set("Authorization", `Bearer ${makeJwt(outsider._id)}`)
      .expect(404);

    await request(app)
      .get(`/api/v1/workspaces/${workspace.body.data._id}/members`)
      .set("Authorization", `Bearer ${makeJwt(outsider._id)}`)
      .expect(404);
  });

  it("returns mutually exclusive owned and joined workspace lists with owner and member metadata", async () => {
    const owner = await makeUser("scope-owner@example.test", { firstName: "Rana", lastName: "Owner" });
    const member = await makeUser("scope-member@example.test");
    const token = makeJwt(member._id);
    const owned = await request(app)
      .post("/api/v1/workspaces")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Member's own space", plan: "premium" })
      .expect(201);
    const invitedWorkspace = await request(app)
      .post("/api/v1/workspaces")
      .set("Authorization", `Bearer ${makeJwt(owner._id)}`)
      .send({ name: "Joined space", plan: "premium" })
      .expect(201);
    await Membership.create({ workspace: invitedWorkspace.body.data._id, user: member._id, role: "admin", status: "active" });

    const ownedResult = await request(app)
      .get("/api/v1/workspaces?scope=owned")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
    const joinedResult = await request(app)
      .get("/api/v1/workspaces?scope=member")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(ownedResult.body.data.map((workspace) => workspace._id)).toEqual([owned.body.data._id]);
    expect(joinedResult.body.data).toHaveLength(1);
    expect(joinedResult.body.data[0]).toMatchObject({
      _id: invitedWorkspace.body.data._id,
      role: "admin",
      ownerInfo: { firstName: "Rana", lastName: "Owner", email: owner.email },
      memberCount: 2,
    });
  });

  it("only lets the owner or an admin remove a member, and never the owner themselves", async () => {
    const owner = await makeUser("owner4@example.test");
    const member = await makeUser("member4@example.test");

    const workspace = await request(app)
      .post("/api/v1/workspaces")
      .set("Authorization", `Bearer ${makeJwt(owner._id)}`)
      .send({ plan: "premium" })
      .expect(201);
    const workspaceId = workspace.body.data._id;

    await Membership.create({ workspace: workspaceId, user: member._id, role: "member", status: "active" });
    await Workspace.updateOne({ _id: workspaceId }, { $inc: { activeMemberCount: 1 } });

    // A plain member cannot remove another member.
    await request(app)
      .delete(`/api/v1/workspaces/${workspaceId}/members/${owner._id}`)
      .set("Authorization", `Bearer ${makeJwt(member._id)}`)
      .expect(403);

    // The owner cannot be removed, even by themselves.
    await request(app)
      .delete(`/api/v1/workspaces/${workspaceId}/members/${owner._id}`)
      .set("Authorization", `Bearer ${makeJwt(owner._id)}`)
      .expect(400);

    // The owner can remove a regular member; the counter decrements.
    await request(app)
      .delete(`/api/v1/workspaces/${workspaceId}/members/${member._id}`)
      .set("Authorization", `Bearer ${makeJwt(owner._id)}`)
      .expect(204);

    const removedMembership = await Membership.findOne({ workspace: workspaceId, user: member._id });
    expect(removedMembership.status).toBe("removed");
    expect((await Workspace.findById(workspaceId)).activeMemberCount).toBe(0);
  });

  it("scopes member pause, resume, and password reset to authorized workspace managers", async () => {
    const owner = await makeUser("member-controls-owner@example.test");
    const member = await makeUser("member-controls-user@example.test");
    const workspace = await request(app)
      .post("/api/v1/workspaces")
      .set("Authorization", `Bearer ${makeJwt(owner._id)}`)
      .send({ name: "Controls workspace", plan: "premium" })
      .expect(201);
    const workspaceId = workspace.body.data._id;
    await Membership.create({ workspace: workspaceId, user: member._id, role: "member", status: "active" });
    await Workspace.updateOne({ _id: workspaceId }, { $inc: { activeMemberCount: 1 } });

    await request(app)
      .patch(`/api/v1/workspaces/${workspaceId}/members/${member._id}/status`)
      .set("Authorization", `Bearer ${makeJwt(member._id)}`)
      .send({ status: "paused" })
      .expect(403);
    await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/members/${member._id}/password-reset`)
      .set("Authorization", `Bearer ${makeJwt(member._id)}`)
      .expect(403);

    const paused = await request(app)
      .patch(`/api/v1/workspaces/${workspaceId}/members/${member._id}/status`)
      .set("Authorization", `Bearer ${makeJwt(owner._id)}`)
      .send({ status: "paused" })
      .expect(200);
    expect(paused.body.data.status).toBe("paused");

    const visibleToOwner = await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/members`)
      .set("Authorization", `Bearer ${makeJwt(owner._id)}`)
      .expect(200);
    expect(visibleToOwner.body.data.find(({ user: listedUser }) => listedUser.email === member.email).status).toBe("paused");
    await request(app)
      .get(`/api/v1/workspaces/${workspaceId}/members`)
      .set("Authorization", `Bearer ${makeJwt(member._id)}`)
      .expect(404);

    await request(app)
      .patch(`/api/v1/workspaces/${workspaceId}/members/${member._id}/status`)
      .set("Authorization", `Bearer ${makeJwt(owner._id)}`)
      .send({ status: "active" })
      .expect(200);
    const reset = await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/members/${member._id}/password-reset`)
      .set("Authorization", `Bearer ${makeJwt(owner._id)}`)
      .expect(201);
    await request(app)
      .post("/api/v1/auth/reset-password")
      .send({ token: reset.body.data.token, password: "NewPassword123" })
      .expect(200);
    const updatedMember = await User.findById(member._id).select("+password");
    expect(await bcrypt.compare("NewPassword123", updatedMember.password)).toBe(true);
    await request(app)
      .post("/api/v1/auth/reset-password")
      .send({ token: reset.body.data.token, password: "AnotherPassword123" })
      .expect(400);
    await request(app)
      .delete(`/api/v1/workspaces/${workspaceId}/members/${member._id}`)
      .set("Authorization", `Bearer ${makeJwt(owner._id)}`)
      .expect(204);
    expect((await Workspace.findById(workspaceId)).activeMemberCount).toBe(0);
  });

  it("resends only a pending invitation from the selected workspace", async () => {
    const owner = await makeUser("resend-owner@example.test");
    const otherOwner = await makeUser("resend-other-owner@example.test");
    const first = await request(app).post("/api/v1/workspaces").set("Authorization", `Bearer ${makeJwt(owner._id)}`).send({ plan: "premium" }).expect(201);
    const second = await request(app).post("/api/v1/workspaces").set("Authorization", `Bearer ${makeJwt(otherOwner._id)}`).send({ plan: "premium" }).expect(201);
    const invitation = await Invitation.create({
      workspace: first.body.data._id,
      email: "pending-member@example.test",
      role: "member",
      invitedBy: owner._id,
      tokenHash: "old-token-hash",
      expiresAt: new Date(Date.now() + 60_000),
    });

    await request(app)
      .post(`/api/v1/workspaces/${second.body.data._id}/invitations/${invitation._id}/resend`)
      .set("Authorization", `Bearer ${makeJwt(otherOwner._id)}`)
      .expect(404);
    const resent = await request(app)
      .post(`/api/v1/workspaces/${first.body.data._id}/invitations/${invitation._id}/resend`)
      .set("Authorization", `Bearer ${makeJwt(owner._id)}`)
      .expect(200);
    expect(resent.body.data.invitationToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const stored = await Invitation.findById(invitation._id).select("+tokenHash");
    expect(stored.tokenHash).not.toBe("old-token-hash");
    expect(stored.expiresAt.getTime()).toBeGreaterThan(invitation.expiresAt.getTime());
  });

  it("only activates a subscription through the platform-admin endpoint, never a self-upgrade", async () => {
    const owner = await makeUser("owner5@example.test");
    const platformAdmin = await makeUser("admin5@example.test", { role: "admin" });

    const workspace = await request(app)
      .post("/api/v1/workspaces")
      .set("Authorization", `Bearer ${makeJwt(owner._id)}`)
      .send({ plan: "premium" })
      .expect(201);
    const workspaceId = workspace.body.data._id;

    // The workspace owner is not a platform admin and cannot self-activate.
    await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/subscription/activate`)
      .set("Authorization", `Bearer ${makeJwt(owner._id, "user")}`)
      .send({ status: "active" })
      .expect(403);

    await request(app)
      .post(`/api/v1/workspaces/${workspaceId}/subscription/activate`)
      .set("Authorization", `Bearer ${makeJwt(platformAdmin._id, "admin")}`)
      .send({ status: "active" })
      .expect(200);

    expect((await Subscription.findOne({ workspace: workspaceId })).status).toBe("active");
  });

  it("rate-limits workspace creation per IP", async () => {
    const owner = await makeUser("owner6@example.test");
    const token = makeJwt(owner._id);

    for (let index = 0; index < 5; index += 1) {
      await request(app)
        .post("/api/v1/workspaces")
        .set("Authorization", `Bearer ${token}`)
        .send({ plan: "premium" })
        .expect(201);
    }

    const limited = await request(app)
      .post("/api/v1/workspaces")
      .set("Authorization", `Bearer ${token}`)
      .send({ plan: "premium" })
      .expect(429);

    expect(limited.body).toEqual({
      success: false,
      message: "Too many workspace-creation requests. Try again later.",
    });
    expect(await Workspace.countDocuments({ owner: owner._id })).toBe(5);
  });
});
