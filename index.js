require("dotenv").config();
const axios = require("axios");
const cron = require("node-cron");
const express = require("express");

// Express (for Render)
const app = express();
const PORT = process.env.PORT || 3000;

// ENV
const BOT_TOKEN = process.env.BOT_TOKEN;
const CHAT_ID = process.env.CHAT_ID;
const API_URL = process.env.API_URL;
const TARGET_WILAYA = process.env.TARGET_WILAYA;

// Axios with timeout
const axiosInstance = axios.create({
  timeout: 10000,
});

// State
let lastStatus = null;

// Fetch data
async function fetchWilayas() {
  try {
    const { data } = await axiosInstance.get(API_URL);
    return data;
  } catch (error) {
    console.error("❌ API Error:", error.code || error.message);
    return null;
  }
}

// Send Telegram
async function sendTelegramMessage(message) {
  try {
    await axios.post(
      `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`,
      {
        chat_id: CHAT_ID,
        text: message,
      }
    );

    console.log("✅ Telegram message sent");
  } catch (error) {
    console.error("❌ Telegram Error:", error.response?.data || error.message);
  }
}

// Check logic
async function checkAvailability() {
  console.log("🔍 Checking wilaya...");

  const data = await fetchWilayas();
  if (!data) return;

  const wilaya = data.find(
    (w) => w.wilayaCode === TARGET_WILAYA
  );

  if (!wilaya) {
    console.log("⚠️ Wilaya not found");
    return;
  }

  console.log(
    `➡️ ${wilaya.wilayaNameFr} (${wilaya.wilayaCode}) = ${wilaya.available}`
  );

  if (wilaya.available === true && lastStatus !== true) {
    await sendTelegramMessage(
      `🚨 AVAILABLE!\nWilaya: ${wilaya.wilayaNameFr} (${wilaya.wilayaCode})`
    );
  }

  lastStatus = wilaya.available;
}

// Cron every 15 min
cron.schedule("*/15 * * * *", checkAvailability);

// Run once at start
checkAvailability();

// Express route
app.get("/", (req, res) => {
  res.send("Bot is running...");
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});