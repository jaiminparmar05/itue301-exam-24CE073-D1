const parcelEvents = require("../events/parcelEvents");

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatTime() {
  return new Date().toTimeString().split(" ")[0];
}

parcelEvents.on("parcel-booked", async (payload) => {
  const { trackingId, destinationCity, email } = payload || {};
  try {
    console.log(
      `[NOTIFY] start - Tracking ID: ${trackingId} | To: ${email} (${destinationCity}) - ${formatTime()}`
    );
    await delay(2000);
    console.log(`[NOTIFY] done - Tracking ID: ${trackingId} - ${formatTime()}`);
  } catch (err) {
    console.error(
      `[NOTIFY] error - Tracking ID: ${trackingId} - ${err.message}`
    );
  }
});
