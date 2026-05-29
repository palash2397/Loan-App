import "dotenv/config";
import OSS from "ali-oss";


const client = new OSS({
  region: process.env.OSS_REGION,
  bucket: process.env.OSS_BUCKET,
  endpoint: process.env.OSS_ENDPOINT,
  accessKeyId: process.env.OSS_ACCESS_KEY_ID,
  accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET,
  internal: true,
});

// console.log(`client ------>`, client)

(async () => {
  try {
    const result = await client.list({ "max-keys": 5 });
    console.log("✅ OSS Connected. Found objects:", result.objects);
  } catch (err) {
    console.error("❌ OSS Connection Failed:", err.message);
  }
})();
export default client;
