
const express = require("express");
const RentalRequest = require("../models/RentalRequest");
const Property = require("../models/Property");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", authMiddleware, async function (req, res) {
    try {
        if (req.user.role !== "Tenant") {
            return res.status(403).json({
                message: "Only tenants can request rentals"
            });
        }

        const { propertyId } = req.body;

        const property = await Property.findById(propertyId);

        if (!property) {
            return res.status(404).json({
                message: "Property not found"
            });
        }

        const existingRequest = await RentalRequest.findOne({
            tenant: req.user.id,
            property: propertyId
        });

        if (existingRequest) {
            return res.status(400).json({
                message: "You have already requested this property"
            });
        }

        const newRequest = await RentalRequest.create({
            tenant: req.user.id,
            property: propertyId,
            status: "Pending"
        });

        res.status(201).json({
            message: "Rental request submitted successfully!",
            request: newRequest
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Unable to submit rental request"
        });
    }
});

router.get("/my-requests", authMiddleware, async function (req, res) {
    try {
        if (req.user.role !== "Tenant") {
            return res.status(403).json({
                message: "Only tenants can view their requests"
            });
        }

        const requests = await RentalRequest.find({
            tenant: req.user.id
        }).populate("property", "title location price");

        res.status(200).json(requests);

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Unable to get your rental requests"
        });
    }
});

router.get("/my-properties", authMiddleware, async function (req, res) {
    try {
        if (req.user.role !== "Landlord") {
            return res.status(403).json({
                message: "Only landlords can view rental requests"
            });
        }

        const properties = await Property.find({
            landlord: req.user.id
        });

        const propertyIds = properties.map(property => property._id);

        const requests = await RentalRequest.find({
            property: { $in: propertyIds }
        })
            .populate("tenant", "name email")
            .populate("property", "title location price");

        res.status(200).json(requests);

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Unable to get rental requests"
        });
    }
});

router.put("/:id/status", authMiddleware, async function (req, res) {
    try {
        if (req.user.role !== "Landlord") {
            return res.status(403).json({
                message: "Only landlords can update requests"
            });
        }

        const { status } = req.body;

        if (!["Accepted", "Rejected"].includes(status)) {
            return res.status(400).json({
                message: "Invalid request status"
            });
        }

        const rentalRequest = await RentalRequest.findById(req.params.id)
            .populate("property");

        if (!rentalRequest || !rentalRequest.property) {
            return res.status(404).json({
                message: "Rental request not found"
            });
        }

        if (String(rentalRequest.property.landlord) !== String(req.user.id)) {
            return res.status(403).json({
                message: "You cannot update this request"
            });
        }

        rentalRequest.status = status;
        await rentalRequest.save();

        res.status(200).json({
            message: "Request status updated successfully"
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Unable to update request status"
        });
    }
});

module.exports = router;
