if (process.env.NODE_ENV != "production") {
    require("dotenv").config();
}

const express = require("express");
const app = express();
const port = process.env.PORT;
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const cookieParser = require("cookie-parser");
const ExpressError = require("./utilis/ExpressError.js");
const { loadUser } = require("./middleware.js");

const listingRouter = require("./routes/listing.js");
const reviewRouter = require("./routes/review.js");
const userRouter = require("./routes/user.js");

main().then(() => {
    console.log("Connected to DB");
}).catch((err) => {
    console.log(err);
});

async function main() {
    await mongoose.connect(process.env.ATLASDB_URL);
}

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.engine("ejs", ejsMate);
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "/public")));
app.use(cookieParser());

// ---- Flash messages using cookies (replaces connect-flash, no session needed) ----
app.use((req, res, next) => {
    // same call style as before: req.flash("success", "message")
    req.flash = (type, message) => {
        res.cookie(`flash_${type}`, message, { maxAge: 10 * 1000, httpOnly: true, sameSite: "lax" });
    };

    res.locals.success = [];
    res.locals.error = [];
    for (const type of ["success", "error"]) {
        const message = req.cookies[`flash_${type}`];
        if (message) {
            res.locals[type] = [message];
            res.clearCookie(`flash_${type}`);
        }
    }
    next();
});

// ---- Auth: reads JWT cookie, sets req.user and res.locals.currUser ----
app.use(loadUser);

app.use((req, res, next) => {
    res.locals.currentPath = req.path;
    next();
});

app.use("/listings", listingRouter);
app.use("/listings/:id/reviews", reviewRouter);
app.use("/", userRouter);

app.all(/.*/, (req, res, next) => {
    next(new ExpressError(404, "Page Not Found!"));
});

app.use((err, req, res, next) => {
    let { statusCode = 500, message = "Something went wrong" } = err;
    res.status(statusCode).render("error.ejs", { message });
});

app.listen(port, () => {
    console.log(`Server is listening on port ${port}`);
});