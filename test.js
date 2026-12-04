const { google } = require("googleapis");

async function testDrive() {
  const auth = new google.auth.GoogleAuth({
    keyFile: "./service-account.json",
    scopes: ["https://www.googleapis.com/auth/drive"]
  });

  const drive = google.drive({
    version: "v3",
    auth
  });

  try {
    const response = await drive.files.get({
      fileId: "1rdbopC2ueabxr5QzOOpirxvLRsdCg-8r",
      fields: "id,name,mimeType,owners"
    });

    console.log("SUCCESS!");
    console.log(response.data);

  } catch (error) {
    console.log("FAILED:", error.message);
    console.log("STATUS:", error.code);
  }
}

testDrive();