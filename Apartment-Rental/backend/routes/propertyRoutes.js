
const express = require("express");
const Property = require("../models/Property");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", async function (req, res) {
    try {
        const properties = await Property.find();

        res.status(200).json(properties);
    } catch (error) {
        res.status(500).json({
            message: "Unable to get properties"
        });
    }
});

router.post("/", authMiddleware, async function (req, res) {
    try {
        if (req.user.role !== "Landlord") {
            return res.status(403).json({
                message: "Only landlords can add properties"
            });
        }
        console.log("Received description:", req.body.description);
        
        const newProperty = new Property({
    title: req.body.title,
    location: req.body.location,
    price: req.body.price,
    description: req.body.description || "",
    landlord: req.user.id
});

        await newProperty.save();

        res.status(201).json({
            message: "Property added successfully",
            property: newProperty
        });
    } catch (error) {
        res.status(500).json({
            message: "Unable to add property"
        });
    }
});

module.exports = router;
