const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/user.js");

const WEEK = 7 * 24 * 60 * 60 * 1000;

const tokenCookieOptions = {
    httpOnly: true,                                   // JS in browser cannot read it
    sameSite: "lax",                                  // basic CSRF protection
    secure: process.env.NODE_ENV === "production",    // HTTPS only in production
    maxAge: WEEK
};

const createToken = (user) => {
    return jwt.sign({ id: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

module.exports.renderSignupPage = (req, res) => {
    res.render("users/signup.ejs");
};

module.exports.signup = async (req, res) => {
    try {
        const { username, email, password } = req.body;

        if (!password || password.length < 6) {
            req.flash("error", "Password must be at least 6 characters");
            return res.redirect("/signup");
        }

        const hashedPassword = await bcrypt.hash(password, 10);   // 10 salt rounds
        const user = await User.create({ username, email, password: hashedPassword });

        res.cookie("token", createToken(user), tokenCookieOptions);
        req.flash("success", "Welcome to CozyStay!");
        res.redirect("/listings");
    } catch (e) {
        if (e.code === 11000) {   // duplicate key (username or email already exists)
            req.flash("error", "Username or email already exists");
        } else {
            req.flash("error", e.message);
        }
        res.redirect("/signup");
    }
};

module.exports.renderLoginPage = (req, res) => {
    res.render("users/login.ejs");
};

module.exports.login = async (req, res) => {
    const { username, password } = req.body;

    const user = await User.findOne({ username });
    // same message for wrong username and wrong password (don't reveal which one failed)
    const isMatch = user ? await bcrypt.compare(password, user.password) : false;

    if (!isMatch) {
        req.flash("error", "Invalid username or password");
        return res.redirect("/login");
    }

    res.cookie("token", createToken(user), tokenCookieOptions);

    if (req.cookies.action === "reserve") {
        req.flash("success", "You're back! Click Reserve to confirm your booking.");
    } else {
        req.flash("success", "Welcome back to CozyStay! You are logged in!");
    }

    const redirectUrl = req.cookies.redirectUrl || "/listings";
    res.clearCookie("redirectUrl");
    res.clearCookie("action");
    res.redirect(redirectUrl);
};

module.exports.logout = (req, res) => {
    res.clearCookie("token");
    req.flash("success", "You are logged out!");
    res.redirect("/listings");
};