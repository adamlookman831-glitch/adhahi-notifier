require("dotenv").config();
const axios = require("axios");
const cron = require("node-cron");

// ENV variables
const BOT_TOKEN = process.env.BOT_TOKEN;
const CHAT_ID = process.env.CHAT_ID;
const API_URL = process.env.API_URL;
const TARGET_WILAYA = process.env.TARGET_WILAYA;

// State to avoid duplicate alerts
let lastStatus = null;

async function fetchWilayas() {
  try {
    const { data } = await axios.get(API_URL);
    return data;
  } catch (error) {
    console.error("❌ API Error:", error.message);
    return null;
  }
}

async function sendTelegramMessage(message) {
  try {
    const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;

    await axios.post(url, {
      chat_id: CHAT_ID,
      text: message,
    });

    console.log("✅ Telegram message sent");
  } catch (error) {
    console.error("❌ Telegram Error:", error.response?.data || error.message);
  }
}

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

  // Notify only when status changes to TRUE
  if (wilaya.available === true && lastStatus !== true) {
    await sendTelegramMessage(
      `🚨 AVAILABLE!\nWilaya: ${wilaya.wilayaNameFr} (${wilaya.wilayaCode})`
    );
  }

  lastStatus = wilaya.available;
}

// Run every 30 seconds
cron.schedule("*/30 * * * * *", checkAvailability);

// Run immediately on start
checkAvailability();