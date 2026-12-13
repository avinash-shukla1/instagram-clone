const express = require("express");
const path = require("node:path");
const passport = require("passport");
const session = require("express-session");
const { Strategy } = require("passport-local");
const router = require("./routes/index");
const User = require("./routes/users");

passport.use(new Strategy(User.authenticate()));
// A handle can change. A session must still refer to the same account.
passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser((id, done) =>
  User.findById(id).then((user) => done(null, user || false), done),
);

module.exports = function createApp({ store, secret }) {
  const app = express();
  app.disable("x-powered-by");
  app.set("views", path.join(__dirname, "views"));
  app.set("view engine", "ejs");
  app.use((req, res, next) => {
    res.set("X-Content-Type-Options", "nosniff");
    res.set(
      "Content-Security-Policy",
      "default-src 'self'; img-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    );
    if (req.method === "POST" && req.get("Sec-Fetch-Site") === "cross-site")
      return res.sendStatus(403);
    next();
  });
  app.use(express.static(path.join(__dirname, "public")));
  app.use(express.urlencoded({ extended: false, limit: "16kb" }));
  app.use(
    session({
      name: "frame.sid",
      store,
      secret,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 86400000,
      },
    }),
  );
  app.use(passport.initialize(), passport.session());
  app.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    res.locals.viewer = req.user;
    res.locals.current = req.path;
    next();
  });
  app.use(router);
  app.use((req, res) =>
    res.status(404).render("error", { message: "Page not found." }),
  );
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const message =
      error.name === "MulterError"
        ? "Choose one image under 5 MB."
        : error.publicMessage;
    res
      .status(message ? 400 : 500)
      .render("error", {
        message: message || "Something went wrong. Please try again.",
      });
  });
  return app;
};
