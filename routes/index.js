const router = require("express").Router();
const passport = require("passport");
const User = require("./users");
const Post = require("./post");
const { receive, saveImage } = require("./multer");
const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
const clean = (value) => (typeof value === "string" ? value.trim() : "");
const handle = (value) => /^[\w.]{3,30}$/.test(value);
const fail = (res, message, status = 400) =>
  res.status(status).render("error", { message });
const duplicate = (e) => e.name === "UserExistsError" || e.code === 11000;
const protectedRoute = (req, res, next) =>
  req.isAuthenticated() ? next() : res.redirect("/login");
const publicFields = "username name profileImage bio";
router.get(["/", "/login"], (req, res) => {
  if (req.user) return res.redirect("/feed");
  res.render("account", {
    signup: req.path === "/",
    error: req.query.retry ? "Check your username and password." : "",
  });
});
router.post(
  "/register",
  wrap(async (req, res, next) => {
    const username = clean(req.body.username),
      name = clean(req.body.name),
      email = clean(req.body.email);
    const password = req.body.password;
    if (
      !handle(username) ||
      !name ||
      name.length > 60 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 128
    )
      return res
        .status(400)
        .render("account", {
          signup: true,
          error:
            "Check your name, email and handle. Use at least eight password characters.",
        });
    try {
      const user = await User.register({ username, name, email }, password);
      req.login(user, (error) =>
        error ? next(error) : res.redirect("/profile"),
      );
    } catch (error) {
      if (duplicate(error))
        return res
          .status(409)
          .render("account", { signup: true, error: "This handle is taken." });
      throw error;
    }
  }),
);
router.post(
  "/login",
  passport.authenticate("local", {
    successRedirect: "/feed",
    failureRedirect: "/login?retry=1",
  }),
);
router.use(protectedRoute);
router.post("/logout", (req, res, next) =>
  req.logout((err) =>
    err
      ? next(err)
      : req.session.destroy((err) =>
          err ? next(err) : res.redirect("/login"),
        ),
  ),
);
router.get(
  "/feed",
  wrap(async (req, res) => {
    const posts = await Post.find()
      .sort({ date: -1 })
      .populate("user", publicFields);
    res.render("feed", { posts: posts.filter((post) => post.user) });
  }),
);
router.get(
  ["/profile", "/profile/:username"],
  wrap(async (req, res) => {
    const profile = req.params.username
      ? await User.findOne({ username: req.params.username }).select(
          publicFields,
        )
      : req.user;
    if (!profile) return fail(res, "Profile not found.", 404);
    const posts = await Post.find({ user: profile._id }).sort({ date: -1 });
    res.render("profile", { profile, posts });
  }),
);
router.get("/edit", (req, res) => res.render("edit"));
router.post(
  "/update",
  receive,
  wrap(async (req, res) => {
    const username = clean(req.body.username),
      name = clean(req.body.name),
      bio = clean(req.body.bio);
    if (!handle(username) || !name || name.length > 60 || bio.length > 200)
      return fail(res, "Please check the profile fields.");
    try {
      Object.assign(req.user, { username, name, bio });
      if (req.file) req.user.profileImage = await saveImage(req.file);
      await req.user.save();
      res.redirect("/profile");
    } catch (error) {
      if (duplicate(error)) return fail(res, "This handle is taken.", 409);
      throw error;
    }
  }),
);
router.get("/upload", (req, res) => res.render("upload"));
router.post(
  "/upload",
  receive,
  wrap(async (req, res) => {
    if (!req.file) return fail(res, "Choose a photo first.");
    const caption = clean(req.body.caption);
    if (caption.length > 500)
      return fail(res, "Please keep your caption under 500 characters.");
    const picture = await saveImage(req.file);
    const post = await Post.create({ caption, picture, user: req.user._id });
    await User.updateOne(
      { _id: req.user._id },
      { $addToSet: { posts: post._id } },
    );
    res.redirect("/feed");
  }),
);
async function search(term) {
  const prefix = clean(term).slice(0, 30);
  if (!prefix || !/^[\w.]+$/.test(prefix)) return [];
  return User.find({
    username: new RegExp("^" + prefix.replaceAll(".", "\\."), "i"),
  })
    .select(publicFields)
    .sort({ username: 1 })
    .limit(25)
    .lean();
}
router.get(
  "/search",
  wrap(async (req, res) => {
    const query = clean(req.query.q);
    res.render("search", { query, users: await search(query) });
  }),
);
router.get(
  "/username/:username",
  wrap(async (req, res) => res.json(await search(req.params.username))),
);
router.post(
  "/like/post/:id",
  wrap(async (req, res) => {
    if (!/^[0-9a-f]{24}$/i.test(req.params.id))
      return fail(res, "Post not found.", 404);
    const update =
      req.body.action === "unlike"
        ? { $pull: { likes: req.user._id } }
        : { $addToSet: { likes: req.user._id } };
    const result = await Post.updateOne({ _id: req.params.id }, update);
    if (!result.matchedCount) return fail(res, "Post not found.", 404);
    res.redirect("/feed#post-" + req.params.id);
  }),
);
module.exports = router;
