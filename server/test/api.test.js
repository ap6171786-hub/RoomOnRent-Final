import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import app from "../app.js";
import Room from "../models/Room.js";

let mongo;
before(async () => {
  process.env.JWT_ACCESS_SECRET = "test-access-secret-at-least-32-characters";
  process.env.JWT_REFRESH_SECRET = "test-refresh-secret-at-least-32-characters";
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});
after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test("health endpoint reports API status", async () => {
  const response = await request(app).get("/api/health");
  assert.equal(response.status, 200);
  assert.equal(response.body.status, "ok");
});

test("registration validates passwords and does not create invalid accounts", async () => {
  const response = await request(app).post("/api/auth/signup").send({
    name: "Test renter",
    email: "invalid-password@example.com",
    password: "short"
  });
  assert.equal(response.status, 400);
  assert.equal(await mongoose.model("User").countDocuments(), 0);
});

test("protected booking history rejects anonymous requests", async () => {
  const response = await request(app).get("/api/bookings/mine");
  assert.equal(response.status, 401);
  assert.equal(response.body.code, "AUTH_REQUIRED");
});

test("booking lifecycle enforces ownership, prevents duplicates, and hides private addresses", async () => {
  const owner = request.agent(app);
  const renter = request.agent(app);
  const otherRenter = request.agent(app);
  const account = (email) => ({
    name: "Test member",
    email,
    password: "Asecurepassword123"
  });
  const ownerSignup = await owner.post("/api/auth/signup").send(account("owner@example.com"));
  const renterSignup = await renter.post("/api/auth/signup").send(account("renter@example.com"));
  const otherSignup = await otherRenter.post("/api/auth/signup").send(account("other@example.com"));
  assert.equal(ownerSignup.status, 201);
  assert.equal(renterSignup.status, 201);
  assert.equal(otherSignup.status, 201);

  const roomData = {
    title: "Sunny private room near the park",
    description: "A bright, welcoming room close to transit, cafes, and everyday neighbourhood essentials.",
    rent: 18000,
    deposit: 36000,
    location: { city: "Pune", locality: "Koregaon Park", address: "42 Example Road", landmark: "Garden entrance" },
    roomType: "Private room",
    furnishing: "Semi-furnished",
    availableFrom: new Date(Date.now() - 24 * 60 * 60 * 1000)
  };
  const created = await owner.post("/api/rooms").send({ ...roomData, owner: otherSignup.body.user.id });
  assert.equal(created.status, 201);
  assert.equal(String(created.body.room.owner), ownerSignup.body.user.id);
  const roomId = created.body.room._id;

  const publicDetails = await request(app).get(`/api/rooms/${roomId}`);
  assert.equal(publicDetails.status, 200);
  assert.equal(publicDetails.body.room.location.address, undefined);
  const updateByOther = await otherRenter.patch(`/api/rooms/${roomId}`).send({ status: "paused" });
  assert.equal(updateByOther.status, 404);

  const booking = {
    moveInDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    message: "I would love to learn more about the room."
  };
  const firstRequest = await renter.post(`/api/rooms/${roomId}/bookings`).send(booking);
  assert.equal(firstRequest.status, 201);
  const duplicate = await renter.post(`/api/rooms/${roomId}/bookings`).send(booking);
  assert.equal(duplicate.status, 409);

  const accepted = await owner.patch(`/api/bookings/${firstRequest.body.booking._id}`).send({ status: "accepted" });
  assert.equal(accepted.status, 200);
  const privateDetails = await renter.get(`/api/rooms/${roomId}`);
  assert.equal(privateDetails.body.room.location.address, "42 Example Road");
  assert.equal((await Room.findById(roomId)).status, "rented");

  const unavailable = await otherRenter.post(`/api/rooms/${roomId}/bookings`).send(booking);
  assert.equal(unavailable.status, 404);
  const unavailableEdit = await owner.patch(`/api/rooms/${roomId}`).send({ status: "paused" });
  assert.equal(unavailableEdit.status, 409);
  const unavailableDelete = await owner.delete(`/api/rooms/${roomId}`);
  assert.equal(unavailableDelete.status, 409);
});

test("assistant asks for essential search criteria instead of recommending arbitrary rooms", async () => {
  const member = request.agent(app);
  await member.post("/api/auth/signup").send({
    name: "Assistant test",
    email: "assistant@example.com",
    password: "Asecurepassword123"
  });
  const response = await member.post("/api/assistant/recommend").send({ message: "I would like to find a comfortable place" });
  assert.equal(response.status, 200);
  assert.deepEqual(response.body.rooms, []);
  assert.match(response.body.message, /which city or neighbourhood/i);
});
