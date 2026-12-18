
const mongoose = require("mongoose");

const rentalRequestSchema = new mongoose.Schema({
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    property: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Property",
        required: true
    },
    status: {
        type: String,
        enum: ["Pending", "Accepted", "Rejected"],
        default: "Pending"
    }
});

const RentalRequest = mongoose.model("RentalRequest", rentalRequestSchema);

module.exports = RentalRequest;
