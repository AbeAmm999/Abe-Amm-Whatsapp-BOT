const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");
const TelegraPh = a => {
  return new Promise(async (b, c) => {
    if (!fs.existsSync(a)) {
      return c(new Error("File not found"));
    }
    try {
      const d = new FormData();
      d.append("file", fs.createReadStream(a));
      const {
        data: e
      } = await axios({
        url: "https://telegra.ph/upload",
        method: "POST",
        headers: d.getHeaders(),
        data: d
      });
      b("https://telegra.ph" + e[0].src);
    } catch (f) {
      c(new Error(String(f)));
    }
  });
};
const UploadFileUgu = g => {
  return new Promise(async (h, i) => {
    try {
      const j = new FormData();
      j.append("files[]", fs.createReadStream(g));
      const {
        data: k
      } = await axios({
        url: "https://uguu.se/upload.php",
        method: "POST",
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          ...j.getHeaders()
        },
        data: j
      });
      h(k.files[0]);
    } catch (l) {
      i(l);
    }
  });
};
module.exports = {
  TelegraPh: TelegraPh,
  UploadFileUgu: UploadFileUgu
};