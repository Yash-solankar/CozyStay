const jwt = require("jsonwebtoken");
const User = require("./models/user");
const Listing = require("./models/listing");
const Review = require("./models/review");
const ExpressError = require("./utilis/ExpressError.js");
const { listingSchema, reviewSchema } = require("./schema.js");  // Joi

const shortCookie = { maxAge: 10 * 60 * 1000, httpOnly: true, sameSite: "lax" }; // 10 minutes

// Runs on EVERY request: reads the token cookie, verifies it, attaches the user
module.exports.loadUser = async (req, res, next) => {
    req.user = null;
    const token = req.cookies.token;

    if (token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.user = await User.findById(decoded.id).select("-password");
        } catch (err) {
            res.clearCookie("token");   // expired or tampered token
        }
    }

    res.locals.currUser = req.user;
    next();
};

module.exports.isLoggedIn = (req, res, next) => {
    if (!req.user) {
        if (req.method === "POST" && req.originalUrl.endsWith("/reserve")) {
            res.cookie("redirectUrl", `/listings/${req.params.id}`, shortCookie);
            res.cookie("action", "reserve", shortCookie);
            req.flash("error", "Please log in to reserve this stay.");
        } else {
            if (req.method === "GET") {
                res.cookie("redirectUrl", req.originalUrl, shortCookie);
            }
            req.flash("error", "You must be logged in to do that.");
        }
        return res.redirect("/login");
    }
    next();
};

// kept so existing route imports don't break (login controller reads cookies directly)
module.exports.saveRedirectUrl = (req, res, next) => next();

module.exports.isOwner = async (req, res, next) => {
    let { id } = req.params;
    let listing = await Listing.findById(id);
    if (!listing) {
        req.flash("error", "Listing does not exist!");
        return res.redirect("/listings");
    }
    if (!listing.owner || !listing.owner.equals(req.user._id)) {
        req.flash("error", "You are not the owner of this listing");
        return res.redirect(`/listings/${id}`);
    }
    next();
};

module.exports.isReviewAuthor = async (req, res, next) => {
    let { id, reviewId } = req.params;
    let review = await Review.findById(reviewId);
    if (!review) {
        req.flash("error", "Review does not exist!");
        return res.redirect(`/listings/${id}`);
    }
    if (!review.author.equals(req.user._id)) {
        req.flash("error", "You are not the author of this review");
        return res.redirect(`/listings/${id}`);
    }
    next();
};

module.exports.validateListing = (req, res, next) => {
    let { error } = listingSchema.validate(req.body);
    if (error) {
        let errMsg = error.details.map((el) => el.message).join(",");
        throw new ExpressError(400, errMsg);
    } else {
        next();
    }
};

module.exports.validateReview = (req, res, next) => {
    let { error } = reviewSchema.validate(req.body);
    if (error) {
        let errMsg = error.details.map((el) => el.message).join(",");
        throw new ExpressError(400, errMsg);
    } else {
        next();
    }
};