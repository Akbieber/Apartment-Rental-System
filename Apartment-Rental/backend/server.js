
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();
const authRoutes = require("./routes/authRoutes");
const propertyRoutes = require("./routes/propertyRoutes");
const rentalRequestRoutes = require("./routes/rentalRequestRoutes");
const aiRoutes = require("./routes/aiRoutes");

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/properties", propertyRoutes);
app.use("/api/requests", rentalRequestRoutes);
app.use("/api/ai", aiRoutes);

app.get("/", function (req, res) {
    res.send("Apartment Rental API is running!");
});

mongoose.connect(process.env.MONGO_URI)
    .then(function () {
        console.log("MongoDB connected successfully!");

        app.listen(process.env.PORT || 5000, function () {
            console.log("Server is running on port 5000");
        });
    })
    .catch(function (error) {
        console.log("MongoDB connection failed:");
        console.log(error.message);
    });
