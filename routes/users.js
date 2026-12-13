const mongoose = require("mongoose");
const passportLocalMongoose = require("passport-local-mongoose").default;
const schema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  name: { type: String, required: true, trim: true, maxlength: 60 },
  email: { type: String, required: true, trim: true, lowercase: true },
  profileImage: String,
  bio: { type: String, maxlength: 200 },
  posts: [{ type: mongoose.Schema.Types.ObjectId, ref: "post" }],
});
schema.plugin(passportLocalMongoose);
module.exports = mongoose.model("user", schema);
