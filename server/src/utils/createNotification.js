import Notification from "../models/Notification.js";

const createNotification = async ({
  recipient,
  title,
  message,
  type = "system",
  sourceModel = "",
  sourceId = null,
  eventKey = null
}) => {
  try {
    if (!recipient || !title || !message) {
      return null;
    }

    const notificationData = {
      recipient,
      title,
      message,
      type,
      sourceModel,
      sourceId
    };

    if (eventKey) {
      notificationData.eventKey = eventKey;
    }

    return await Notification.findOneAndUpdate(
      eventKey ? { eventKey } : {
        recipient,
        title,
        message,
        sourceId
      },
      {
        $setOnInsert: notificationData
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true
      }
    );
  } catch (error) {
    // Notification failures must not interrupt the main workflow.
    console.error("Notification creation failed:", error.message);
    return null;
  }
};

export default createNotification;