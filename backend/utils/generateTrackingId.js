function generateTrackingId() {
  const timestamp = Date.now();
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `SP${timestamp}${randomDigits}`;
}

module.exports = generateTrackingId;
