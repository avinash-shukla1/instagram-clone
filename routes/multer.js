const multer = require("multer");
const { randomUUID } = require("node:crypto");
const path = require("node:path");
const fs = require("node:fs/promises");
const folder = path.join(__dirname, "../public/images/uploads");
const receive = multer({
  storage: multer.memoryStorage(),
  limits: { files: 1, fileSize: 5 * 1024 * 1024, fields: 4, fieldSize: 4096 },
}).single("image");

function extension(buffer) {
  if (buffer.subarray(0, 3).toString("hex") === "ffd8ff") return "jpg";
  if (buffer.subarray(0, 8).toString("hex") === "89504e470d0a1a0a")
    return "png";
  if (
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  )
    return "webp";
  return null;
}
async function saveImage(file) {
  const ext = extension(file.buffer);
  if (!ext)
    throw Object.assign(new Error(), {
      publicMessage: "Select a JPEG, PNG or WebP image.",
    });
  const name = randomUUID() + "." + ext;
  await fs.mkdir(folder, { recursive: true });
  await fs.writeFile(path.join(folder, name), file.buffer, { flag: "wx" });
  return name;
}
module.exports = { saveImage, receive, extension };
