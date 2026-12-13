import express from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";

const router = express.Router();

router.post(
  "/estimate",
  asyncHandler(async (req, res) => {
    const { destination, nights, groupSize, budgetPerPerson } = req.body;
    const nightsNum = Number(nights);
    const groupSizeNum = Number(groupSize);
    const budgetNum = Number(budgetPerPerson);
    if (
      ![nightsNum, groupSizeNum, budgetNum].every((n) => Number.isFinite(n) && n > 0)
    ) {
      return res
        .status(400)
        .json({ message: "nights, groupSize and budgetPerPerson must be positive numbers" });
    }
    const destinationLabel =
      typeof destination === "string" && destination.trim() ? destination.trim() : "your destination";
    const estimate = budgetNum * nightsNum * groupSizeNum;

    res.json({
      estimate,
      breakdown: {
        accommodation: estimate * 0.4,
        food: estimate * 0.35,
        activities: estimate * 0.15,
        transport: estimate * 0.1,
      },
      tips: [
        `Book accommodation in advance for ${destinationLabel}`,
        "Consider group discounts for activities",
        "Set daily budget limits to avoid overspending",
      ],
    });
  })
);

export default router;
