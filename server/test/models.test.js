import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import User from "../models/User.js";
import Room from "../models/Room.js";
import Booking from "../models/Booking.js";
import Favourite from "../models/Favourite.js";

let mongo;
before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all([User.init(), Room.init(), Booking.init(), Favourite.init()]);
});
after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test("user email is normalized and unique", async () => {
  const user = await User.create({ name: "Renter One", email: "RENTER@example.com" });
  assert.equal(user.email, "renter@example.com");
  await assert.rejects(User.create({ name: "Renter Two", email: "renter@example.com" }), { code: 11000 });
});

test("room model rejects invalid room types and rent", async () => {
  const owner = new mongoose.Types.ObjectId();
  const room = new Room({
    owner,
    title: "Lovely private room",
    description: "A comfortable room with excellent nearby transport and shops.",
    rent: -100,
    deposit: 0,
    location: { city: "Pune", locality: "Koregaon Park", address: "Street 1" },
    roomType: "mansion",
    furnishing: "Unfurnished",
    availableFrom: new Date()
  });
  await assert.rejects(room.validate());
});

test("only one accepted booking can exist per room", async () => {
  const [owner, tenant, room] = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
  await Booking.create({ owner, tenant, room, moveInDate: new Date(), status: "accepted" });
  await assert.rejects(
    Booking.create({ owner, tenant: new mongoose.Types.ObjectId(), room, moveInDate: new Date(), status: "accepted" }),
    { code: 11000 }
  );
});

test("a tenant cannot keep two active requests for the same room", async () => {
  const [owner, tenant, room] = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
  await Booking.create({ owner, tenant, room, moveInDate: new Date(), status: "pending" });
  await assert.rejects(
    Booking.create({ owner, tenant, room, moveInDate: new Date(), status: "pending" }),
    { code: 11000 }
  );
});

test("favourite is unique for each user and room pair", async () => {
  const user = new mongoose.Types.ObjectId();
  const room = new mongoose.Types.ObjectId();
  await Favourite.create({ user, room });
  await assert.rejects(Favourite.create({ user, room }), { code: 11000 });
});
