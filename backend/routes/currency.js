import express from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";

const router = express.Router();

// INR value of one unit of each currency
const rates = { INR: 1, USD: 83, EUR: 92, GBP: 104, AUD: 55 };

router.post(
  "/convert",
  asyncHandler(async (req, res) => {
    const { amount, from, to } = req.body;
    const amountNum = Number(amount);
    if (!Number.isFinite(amountNum) || amountNum < 0) {
      return res.status(400).json({ message: "Amount must be a non-negative number" });
    }
    const fromCode = String(from || "INR").toUpperCase();
    const toCode = String(to || "INR").toUpperCase();
    if (!(fromCode in rates) || !(toCode in rates)) {
      return res.status(400).json({ message: "Unsupported currency" });
    }
    if (fromCode === toCode) return res.json({ result: amountNum, rate: 1 });

    const fromRate = rates[fromCode];
    const toRate = rates[toCode];
    // rates[x] = INR per unit of x, so: foreign -> INR -> target
    const result = (amountNum * fromRate) / toRate;

    res.json({ result: Math.round(result * 100) / 100, rate: fromRate / toRate });
  })
);

router.get("/rates", asyncHandler(async (req, res) => {
  const base = String(req.query.base || "INR").toUpperCase();
  if (!(base in rates)) {
    return res.status(400).json({ message: "Unsupported base currency" });
  }
  const baseRate = rates[base];
  const converted = Object.fromEntries(
    Object.entries(rates).map(([code, rate]) => [code, Number((rate / baseRate).toFixed(6))])
  );
  res.json(converted);
}));

export default router;
