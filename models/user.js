const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const userSchema = new Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {            // stores the bcrypt HASH, never the plain password
        type: String,
        required: true
    }
});

module.exports = mongoose.model("User", userSchema);