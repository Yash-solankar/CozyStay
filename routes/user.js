const express = require("express");
const router = express.Router();
const wrapAsync = require("../utilis/wrapAsync.js");
const usersController = require("../controllers/users.js");

router.route("/signup")
    .get(usersController.renderSignupPage)
    .post(wrapAsync(usersController.signup));

router.route("/login")
    .get(usersController.renderLoginPage)
    .post(wrapAsync(usersController.login));

router.get("/logout", usersController.logout);

module.exports = router;