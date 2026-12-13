import express from "express";
import Trip from "../models/Trip.js";
import Expense from "../models/Expense.js";
import Booking from "../models/Booking.js";
import User from "../models/User.js";
import TripInvite from "../models/TripInvite.js";
import Notification from "../models/Notification.js";
import { authMiddleware } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { generateInviteCode, generateToken } from "../utils/helpers.js";
import { sendInviteEmail } from "../utils/email.js";
import { settleExpenses } from "../utils/algorithms.js";

const router = express.Router();

const getEntityId = (value) => {
  if (!value) return "";
  if (typeof value === "string") return value;
  return String(value._id || value.id || value);
};

const isTripOrganizer = (trip, userId) => getEntityId(trip.createdBy) === userId;

const normalizeTripMembers = async (trip) => {
  const organizerId = getEntityId(trip.createdBy);
  const seenMemberIds = new Set();
  const normalizedMembers = [];

  for (const member of trip.members) {
    const memberId = getEntityId(member.userId);
    if (!memberId || seenMemberIds.has(memberId)) {
      continue;
    }

    seenMemberIds.add(memberId);
    normalizedMembers.push({
      userId: member.userId,
      name: member.name,
      email: member.email,
      avatar: member.avatar,
      role: memberId === organizerId ? "organizer" : member.role || "member",
      joinedAt: member.joinedAt,
      totalContributed: member.totalContributed ?? 0,
    });
  }

  if (organizerId && !seenMemberIds.has(organizerId)) {
    const organizer = await User.findById(organizerId).select("_id name email avatar");
    if (organizer) {
      normalizedMembers.unshift({
        userId: organizer._id,
        name: organizer.name,
        email: organizer.email,
        avatar: organizer.avatar,
        role: "organizer",
        joinedAt: trip.createdAt,
        totalContributed: 0,
      });
    }
  }

  const hasChanged =
    normalizedMembers.length !== trip.members.length ||
    normalizedMembers.some((member, index) => getEntityId(member.userId) !== getEntityId(trip.members[index]?.userId));

  if (hasChanged) {
    trip.members = normalizedMembers;
    await trip.save();
  }

  return trip;
};

const ensureOrganizerInMembers = async (trip) => {
  await normalizeTripMembers(trip);
  return true;
};

const markExpiredInviteIfNeeded = async (invite) => {
  if (invite.status === "pending" && invite.expiresAt && invite.expiresAt.getTime() < Date.now()) {
    invite.status = "expired";
    await invite.save();
    return true;
  }
  return false;
};

const acceptMatchingInvite = async (tripId, user) => {
  const pendingInvite = await TripInvite.findOne({
    tripId,
    status: "pending",
    $or: [
      { inviteeUserId: user._id },
      { inviteeEmail: user.email.toLowerCase() },
    ],
  }).sort({ createdAt: -1 });

  if (!pendingInvite) {
    return false;
  }

  if (pendingInvite.expiresAt && pendingInvite.expiresAt.getTime() < Date.now()) {
    pendingInvite.status = "expired";
    await pendingInvite.save();
    return false;
  }

  pendingInvite.status = "accepted";
  if (!pendingInvite.inviteeUserId) {
    pendingInvite.inviteeUserId = user._id;
  }
  await pendingInvite.save();
  return true;
};

const reconcileTripInvites = async (trip) => {
  const membersByEmail = new Set(trip.members.map((member) => (member.email || "").toLowerCase()).filter(Boolean));
  const memberIds = new Set(trip.members.map((member) => getEntityId(member.userId)).filter(Boolean));
  const pendingInvites = await TripInvite.find({ tripId: trip._id, status: "pending" });

  let changed = false;
  for (const invite of pendingInvites) {
    const inviteeUserId = getEntityId(invite.inviteeUserId);
    const inviteEmail = (invite.inviteeEmail || "").toLowerCase();
    const alreadyJoined = (inviteeUserId && memberIds.has(inviteeUserId)) || (inviteEmail && membersByEmail.has(inviteEmail));

    if (alreadyJoined) {
      invite.status = "accepted";
      if (!invite.inviteeUserId) {
        const matchingMember = trip.members.find((member) => (member.email || "").toLowerCase() === inviteEmail || getEntityId(member.userId) === inviteeUserId);
        if (matchingMember?.userId) {
          invite.inviteeUserId = matchingMember.userId;
        }
      }
      await invite.save();
      changed = true;
    }
  }

  return changed;
};

router.post(
  "/",
  authMiddleware,
  asyncHandler(async (req, res) => {
    const { title, destination, country, checkIn, checkOut, groupSize, budgetPerPerson, currency } = req.body;
    const inviteCode = generateInviteCode();
    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);
    const nights = Math.ceil((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24));

    const user = await User.findById(req.userId);
    const trip = new Trip({
      title,
      destination,
      country,
      checkIn: checkInDate,
      checkOut: checkOutDate,
      nights,
      groupSize,
      budgetPerPerson,
      currency,
      createdBy: req.userId,
      inviteCode,
      members: [{ userId: req.userId, name: user.name, email: user.email, avatar: user.avatar, role: "organizer" }],
    });

    await trip.save();
    res.status(201).json(trip);
  })
);

router.get("/", authMiddleware, asyncHandler(async (req, res) => {
  const trips = await Trip.find({
    $or: [{ "members.userId": req.userId }, { createdBy: req.userId }],
  }).populate("createdBy", "_id name email avatar");

  await Promise.all(trips.map((trip) => ensureOrganizerInMembers(trip)));
  res.json(trips);
}));

router.get("/:id", authMiddleware, asyncHandler(async (req, res) => {
  const trip = await Trip.findById(req.params.id).populate("createdBy", "_id name email avatar");
  if (!trip) return res.status(404).json({ message: "Trip not found" });

  await ensureOrganizerInMembers(trip);

  const isMember = trip.members.some((member) => member.userId.toString() === req.userId);
  if (!isMember) {
    return res.status(403).json({ message: "You do not have access to this trip" });
  }
  res.json(trip);
}));

router.delete("/:id", authMiddleware, asyncHandler(async (req, res) => {
  const trip = await Trip.findById(req.params.id).populate("createdBy", "_id name email avatar");
  if (!trip) return res.status(404).json({ message: "Trip not found" });

  if (!isTripOrganizer(trip, req.userId)) {
    return res.status(403).json({ message: "Only organizer can delete trip" });
  }

  await Promise.all([
    TripInvite.deleteMany({ tripId: trip._id }),
    Expense.deleteMany({ tripId: trip._id }),
    Notification.deleteMany({ tripId: trip._id }),
    Booking.updateMany({ tripId: trip._id }, { $unset: { tripId: 1 } }),
  ]);

  await Trip.deleteOne({ _id: trip._id });
  res.json({ message: "Trip deleted", tripId: req.params.id });
}));

router.get(
  "/:id/invites",
  authMiddleware,
  asyncHandler(async (req, res) => {
    const trip = await Trip.findById(req.params.id).populate("createdBy", "_id name email avatar");
    if (!trip) return res.status(404).json({ message: "Trip not found" });
    if (!isTripOrganizer(trip, req.userId)) {
      return res.status(403).json({ message: "Only organizer can view trip invites" });
    }

    await ensureOrganizerInMembers(trip);
    await reconcileTripInvites(trip);

    const invites = await TripInvite.find({ tripId: trip._id })
      .sort({ createdAt: -1 })
      .limit(50);

    res.json(invites);
  })
);

router.delete(
  "/:id/invites/:inviteId",
  authMiddleware,
  asyncHandler(async (req, res) => {
    const trip = await Trip.findById(req.params.id).populate("createdBy", "_id name email avatar");
    if (!trip) return res.status(404).json({ message: "Trip not found" });
    if (!isTripOrganizer(trip, req.userId)) {
      return res.status(403).json({ message: "Only organizer can delete trip invites" });
    }

    const invite = await TripInvite.findOne({ _id: req.params.inviteId, tripId: trip._id });
    if (!invite) {
      return res.status(404).json({ message: "Invite not found" });
    }

    if (invite.status !== "pending") {
      return res.status(400).json({ message: "Only pending invites can be deleted" });
    }

    await TripInvite.deleteOne({ _id: invite._id });
    res.json({ message: "Invite deleted", inviteId: invite._id });
  })
);

router.post(
  "/:id/invites",
  authMiddleware,
  asyncHandler(async (req, res) => {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ message: "Trip not found" });
    if (!isTripOrganizer(trip, req.userId)) {
      return res.status(403).json({ message: "Only organizer can invite collaborators" });
    }

    const rawEmail = (req.body.email || "").toString().trim().toLowerCase();
    if (!rawEmail || !rawEmail.includes("@")) {
      return res.status(400).json({ message: "Valid invite email is required" });
    }

    const existingMember = trip.members.find((m) => m.email?.toLowerCase() === rawEmail);
    if (existingMember) {
      return res.status(400).json({ message: "User is already a trip member" });
    }

    const pendingCount = await TripInvite.countDocuments({ tripId: trip._id, status: "pending" });
    if (trip.members.length + pendingCount >= trip.groupSize) {
      return res.status(400).json({ message: "Trip member limit reached" });
    }

    const pendingInvite = await TripInvite.findOne({ tripId: trip._id, inviteeEmail: rawEmail, status: "pending" });
    if (pendingInvite) {
      await markExpiredInviteIfNeeded(pendingInvite);
      if (pendingInvite.status === "pending") {
        return res.status(400).json({ message: "Pending invite already exists for this email" });
      }
    }

    const inviteeUser = await User.findOne({ email: rawEmail }).select("_id name email");
    const invite = await TripInvite.create({
      tripId: trip._id,
      inviterId: req.userId,
      inviteeUserId: inviteeUser?._id,
      inviteeEmail: rawEmail,
      token: generateInviteCode(),
    });

    if (inviteeUser) {
      await Notification.create({
        userId: inviteeUser._id,
        tripId: trip._id,
        type: "member",
        message: `You were invited to join \"${trip.title}\"`,
        link: `/trips/${trip._id}`,
      });
    }

    const emailSent = await sendInviteEmail(rawEmail, trip.title, trip.inviteCode);

    res.status(201).json({
      ...invite.toObject(),
      emailSent,
    });
  })
);

router.post(
  "/invites/:inviteId/respond",
  authMiddleware,
  asyncHandler(async (req, res) => {
    const action = (req.body.action || "").toString();
    if (!["accept", "decline"].includes(action)) {
      return res.status(400).json({ message: "Invalid action" });
    }

    const invite = await TripInvite.findById(req.params.inviteId);
    if (!invite) return res.status(404).json({ message: "Invite not found" });

    await markExpiredInviteIfNeeded(invite);
    if (invite.status !== "pending") {
      return res.status(400).json({ message: `Invite is already ${invite.status}` });
    }

    const user = await User.findById(req.userId).select("_id name email avatar");
    if (!user) return res.status(404).json({ message: "User not found" });

    const isInvitee =
      (invite.inviteeUserId && invite.inviteeUserId.toString() === req.userId) ||
      invite.inviteeEmail === user.email.toLowerCase();
    if (!isInvitee) {
      return res.status(403).json({ message: "You are not allowed to respond to this invite" });
    }

    const trip = await Trip.findById(invite.tripId);
    if (!trip) return res.status(404).json({ message: "Trip not found" });

    if (action === "accept") {
      const alreadyMember = trip.members.find((m) => m.userId.toString() === req.userId);
      if (!alreadyMember) {
        if (trip.members.length >= trip.groupSize) {
          return res.status(400).json({ message: "Trip member limit reached" });
        }

        trip.members.push({
          userId: user._id,
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          role: "member",
        });
        await trip.save();
      }
      invite.status = "accepted";
      await acceptMatchingInvite(trip._id, user);
    } else {
      invite.status = "declined";
    }

    await invite.save();
    res.json({ invite, tripId: trip._id });
  })
);

router.post(
  "/join-code",
  authMiddleware,
  asyncHandler(async (req, res) => {
    const { code } = req.body;
    const trip = await Trip.findOne({ inviteCode: code });
    if (!trip) return res.status(404).json({ message: "Trip not found" });

    const user = await User.findById(req.userId);
    if (!trip.members.find((m) => m.userId.equals(req.userId))) {
      trip.members.push({ userId: req.userId, name: user.name, email: user.email, avatar: user.avatar });
      await trip.save();
    }

    await acceptMatchingInvite(trip._id, user);

    res.json(trip);
  })
);

router.post(
  "/:tripId/properties",
  authMiddleware,
  asyncHandler(async (req, res) => {
    const { propertyId } = req.body;
    const savedPropertyId = (propertyId || "").toString().trim();
    if (!savedPropertyId) {
      return res.status(400).json({ message: "Property ID is required" });
    }

    const trip = await Trip.findById(req.params.tripId);
    if (!trip) return res.status(404).json({ message: "Trip not found" });

    const isMember = trip.members.some((member) => member.userId.toString() === req.userId);
    if (!isMember) {
      return res.status(403).json({ message: "You must be part of the trip to save properties" });
    }

    trip.savedProperties = trip.savedProperties || [];
    const alreadySaved = trip.savedProperties.some((saved) => saved.propertyId.toString() === savedPropertyId);

    if (!alreadySaved) {
      trip.savedProperties.push({ propertyId: savedPropertyId, addedBy: req.userId });
      await trip.save();
    }

    res.json(trip);
  })
);

router.delete(
  "/:tripId/properties/:propertyId",
  authMiddleware,
  asyncHandler(async (req, res) => {
    const propertyId = (req.params.propertyId || "").toString().trim();
    if (!propertyId) {
      return res.status(400).json({ message: "Property ID is required" });
    }

    const trip = await Trip.findById(req.params.tripId);
    if (!trip) return res.status(404).json({ message: "Trip not found" });

    const isMember = trip.members.some((member) => member.userId.toString() === req.userId);
    if (!isMember) {
      return res.status(403).json({ message: "You must be part of the trip to remove shortlisted properties" });
    }

    const beforeCount = trip.savedProperties?.length || 0;
    trip.savedProperties = (trip.savedProperties || []).filter((saved) => saved.propertyId.toString() !== propertyId);

    if (trip.savedProperties.length === beforeCount) {
      return res.status(404).json({ message: "Property is not shortlisted" });
    }

    await trip.save();
    res.json(trip);
  })
);

const loadTripForMember = async (tripId, userId, res) => {
  const trip = await Trip.findById(tripId);
  if (!trip) {
    res.status(404).json({ message: "Trip not found" });
    return null;
  }
  const isMember = trip.members.some((member) => getEntityId(member.userId) === String(userId));
  if (!isMember) {
    res.status(403).json({ message: "You must be a trip member to access expenses" });
    return null;
  }
  return trip;
};

router.post(
  "/:tripId/expenses",
  authMiddleware,
  asyncHandler(async (req, res) => {
    const trip = await loadTripForMember(req.params.tripId, req.userId, res);
    if (!trip) return;

    const { description, amount, category, currency, paidBy, splitWith, receipt } = req.body;
    const amountNum = Number(amount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      return res.status(400).json({ message: "Expense amount must be a positive number" });
    }
    if (typeof description !== "string" || !description.trim()) {
      return res.status(400).json({ message: "Expense description is required" });
    }

    const memberIds = trip.members.map((member) => getEntityId(member.userId)).filter(Boolean);
    const payerId = paidBy ? String(paidBy) : String(req.userId);
    if (!memberIds.includes(payerId)) {
      return res.status(400).json({ message: "paidBy must be a trip member" });
    }

    let splitIds = memberIds;
    if (Array.isArray(splitWith) && splitWith.length > 0) {
      splitIds = splitWith.map((id) => String(id)).filter((id) => memberIds.includes(id));
      if (!splitIds.length) {
        return res.status(400).json({ message: "splitWith must include at least one trip member" });
      }
    }

    const payer = await User.findById(payerId).select("name");
    const payerMember = trip.members.find((member) => getEntityId(member.userId) === payerId);

    const expense = new Expense({
      tripId: trip._id,
      description: description.trim(),
      amount: amountNum,
      category: category || "other",
      currency: typeof currency === "string" && currency ? currency : trip.currency || "INR",
      paidBy: payerId,
      paidByName: payer?.name || payerMember?.name || "Member",
      splitAmong: splitIds,
      receipt,
    });

    await expense.save();
    await Trip.findByIdAndUpdate(trip._id, { $inc: { totalExpenses: amountNum } });
    res.status(201).json(expense);
  })
);

router.get(
  "/:tripId/expenses",
  authMiddleware,
  asyncHandler(async (req, res) => {
    const trip = await loadTripForMember(req.params.tripId, req.userId, res);
    if (!trip) return;

    const expenses = await Expense.find({ tripId: trip._id });
    res.json(expenses);
  })
);

router.post(
  "/:tripId/expenses/settle",
  authMiddleware,
  asyncHandler(async (req, res) => {
    const trip = await loadTripForMember(req.params.tripId, req.userId, res);
    if (!trip) return;

    const expenses = await Expense.find({ tripId: trip._id });
    const memberIds = trip.members.map((m) => getEntityId(m.userId)).filter(Boolean);
    const settlements = settleExpenses(expenses, memberIds);
    res.json({ settlements });
  })
);

export default router;
