const fetch = require("node-fetch");
const FormData = require("form-data");
const FileType = require("file-type");
const fs = require("fs");
const path = require("path");
const {
  get
} = require("./configContext");

function getTmpDir() {
  const a = get().baseDir || path.join(__dirname, "..");
  const b = path.join(a, "tmp");
  if (!fs.existsSync(b)) {
    fs.mkdirSync(b, {
      recursive: true
    });
  }
  return b;
}
async function uploadImage(c) {
  try {
    const d = getTmpDir();
    const e = await FileType.fromBuffer(c);
    const {
      ext: f,
      mime: g
    } = e || {
      ext: "png",
      mime: "image/png"
    };
    const h = path.join(d, "temp_" + Date.now() + "." + f);
    fs.writeFileSync(h, c);
    const i = new FormData();
    i.append("files[]", fs.createReadStream(h));
    const j = await fetch("https://qu.ax/upload.php", {
      method: "POST",
      body: i,
      headers: i.getHeaders()
    });
    fs.unlinkSync(h);
    const k = await j.json();
    if (k && k.success) {
      return k.files[0].url;
    } else {
      const l = new FormData();
      l.append("file", c, {
        filename: "upload." + f,
        contentType: g
      });
      const m = await fetch("https://telegra.ph/upload", {
        method: "POST",
        body: l
      });
      const n = await m.json();
      if (n[0]?.src) {
        return "https://telegra.ph" + n[0].src;
      }
      throw new Error("Failed to upload image to both services");
    }
  } catch (o) {
    console.error("Upload error:", o);
    throw o;
  }
}
module.exports = {
  uploadImage: uploadImage
};