function validateParcel(req, res, next) {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body || {};

  if (!originHubId || typeof originHubId !== "string" || !originHubId.trim()) {
    return res.status(400).json({
      success: false,
      message: "originHubId is required.",
    });
  }

  if (typeof destinationCity !== "string" || !destinationCity.trim()) {
    return res.status(400).json({
      success: false,
      message: "destinationCity must be a non-empty string.",
    });
  }

  const weight = Number(weightKg);
  if (weightKg === undefined || weightKg === null || Number.isNaN(weight) || typeof weightKg === "boolean") {
    return res.status(400).json({
      success: false,
      message: "weightKg must be a valid number.",
    });
  }

  if (weight < 0.1 || weight > 30) {
    return res.status(400).json({
      success: false,
      message: "weightKg must be between 0.1 and 30.",
    });
  }

  if (serviceType !== "standard" && serviceType !== "express") {
    return res.status(400).json({
      success: false,
      message: "serviceType must be either 'standard' or 'express'.",
    });
  }

  return next();
}

module.exports = validateParcel;
