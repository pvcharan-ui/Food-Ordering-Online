const express = require("express");
const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const cors = require("cors");
const jwt = require("jsonwebtoken");

const app = express();
const JWT_SECRET = "your-secret-key-change-this-in-production";

app.use(express.json());
app.use(cors());
app.use(express.static("public"));

mongoose.connect("mongodb://127.0.0.1:27017/foodapp")
    .then(() => console.log("MongoDB Connected"))
    .catch(err => console.error(err));

const User = require("./models/user");
const Order = require("./models/order");
const Payment = require("./models/payment");

async function fixMissingDeliveryAddress() {
    try {
        const orderResult = await Order.updateMany(
            { deliveryAddress: { $exists: false } },
            { $set: { deliveryAddress: "Not provided" } }
        );
        const paymentResult = await Payment.updateMany(
            { deliveryAddress: { $exists: false } },
            { $set: { deliveryAddress: "Not provided" } }
        );
        if (orderResult.modifiedCount > 0 || paymentResult.modifiedCount > 0) {
            console.log(`Legacy address fix applied: orders=${orderResult.modifiedCount}, payments=${paymentResult.modifiedCount}`);
        }
    } catch (err) {
        console.error("Error fixing missing delivery addresses:", err);
    }
}

// Middleware to verify JWT token
function verifyToken(req, res, next) {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
        return res.status(401).json({ success: false, message: "Token required" });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ success: false, message: "Invalid or expired token" });
    }
}

// Middleware to verify admin role
function verifyAdmin(req, res, next) {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: "Admin access required" });
    }
    next();
}

app.post("/register", async (req, res) => {
    const { username, password } = req.body;
    console.log("POST /register", { username, passwordLength: password?.length });
    
    // Validation
    if (!username || !password) {
        console.log("Missing fields");
        return res.status(400).json({ success: false, message: "Username and password required" });
    }
    
    if (username.length < 3) {
        console.log("Username too short");
        return res.status(400).json({ success: false, message: "Username must be at least 3 characters" });
    }
    
    if (password.length < 6) {
        console.log("Password too short");
        return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });
    }

    try {
        const existingUser = await User.findOne({ username });

        if (existingUser) {
            console.log("User already exists:", username);
            return res.json({ success: false, message: "User already exists" });
        }

        const newUser = new User({
            username,
            password: await bcrypt.hash(password, 10),
            role: 'user',
            orders: []
        });

        await newUser.save();

        res.json({ success: true, message: "Registered successfully" });

    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

app.post("/login", async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ success: false, message: "Username and password required" });
    }

    try {
        const user = await User.findOne({ username });
        if (!user) return res.json({ success: false, message: "Invalid credentials" });

        const match = await bcrypt.compare(password, user.password);
        if (match) {
            const token = jwt.sign(
                { userId: user._id, username: user.username, role: user.role },
                JWT_SECRET,
                { expiresIn: "24h" }
            );
            res.json({ success: true, token, role: user.role });
        } else {
            res.json({ success: false, message: "Invalid credentials" });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

app.post("/order", verifyToken, async (req, res) => {
    console.log("POST /order", req.body);

    const { cart, deliveryAddress } = req.body;
    const username = req.user.username;

    if (!Array.isArray(cart) || cart.length === 0) {
        return res.status(400).json({ success: false, message: "Cart is empty" });
    }

    if (!deliveryAddress || deliveryAddress.trim().length < 10) {
        return res.status(400).json({ success: false, message: "Delivery address is required and must be at least 10 characters" });
    }

    const items = cart.map(i => ({
        item: i.item || i.name,
        price: Number(i.price) || 0
    }));

    const total = items.reduce((sum, item) => sum + item.price, 0);

    try {
        const order = new Order({ username, items, total, deliveryAddress: deliveryAddress.trim() });
        await order.save();

        const user = await User.findOne({ username });
        if (user) {
            user.orders.push({ items, total, deliveryAddress: deliveryAddress.trim() });
            await user.save();
        }

        res.json({ success: true, order });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

app.get("/orders/:username", verifyToken, async (req, res) => {
    const username = req.params.username;

    // Verify user is accessing their own orders
    if (req.user.username !== username && req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    try {
        const user = await User.findOne({ username });

        if (!user) {
            return res.json([]);
        }

        res.json(user.orders);

    } catch (err) {
        console.error(err);
        res.status(500).json([]);
    }
});

// Admin endpoints
app.get("/admin/all-orders", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const orders = await Order.find().lean();
        res.json({ success: true, orders });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

app.get("/admin/all-users", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const users = await User.find().select("-password").lean();
        res.json({ success: true, users });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

app.get("/admin/dashboard", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const totalOrders = await Order.countDocuments();
        const totalUsers = await User.countDocuments();
        const totalRevenue = await Order.aggregate([
            { $group: { _id: null, total: { $sum: "$total" } } }
        ]);

        res.json({
            success: true,
            stats: {
                totalOrders,
                totalUsers,
                totalRevenue: totalRevenue[0]?.total || 0
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

// ============ PAYMENT ENDPOINTS ============

// Create payment
app.post("/create-payment", verifyToken, async (req, res) => {
    const { cart, paymentMethod } = req.body;
    const rawDeliveryAddress = req.body.deliveryAddress;
    const deliveryAddress = typeof rawDeliveryAddress === 'string' ? rawDeliveryAddress.trim() : '';
    const username = req.user.username;
    
    console.log("/create-payment request body", req.body);

    if (!Array.isArray(cart) || cart.length === 0) {
        return res.status(400).json({ success: false, message: "Cart is empty" });
    }
    
    if (!paymentMethod) {
        return res.status(400).json({ success: false, message: "Payment method required" });
    }

    if (!deliveryAddress || deliveryAddress.length < 10) {
        return res.status(400).json({ success: false, message: "Delivery address is required and must be at least 10 characters" });
    }
    
    try {
        const items = cart.map(i => ({
            item: i.item || i.name,
            price: Number(i.price) || 0
        }));
        
        const subtotal = items.reduce((sum, item) => sum + item.price, 0);
        const totalAmount = subtotal;
        
        console.log("/create-payment payload", { username, paymentMethod, deliveryAddress, totalAmount });
        
        const order = new Order({ username, items, total: totalAmount, deliveryAddress });
        await order.save();

        const transactionId = "TXN-" + Date.now() + "-" + Math.random().toString(36).substr(2, 9);
        
        const payment = new Payment({
            username,
            orderId: order._id,
            items,
            subtotal,
            discountCode: null,
            discountAmount: 0,
            totalAmount,
            deliveryAddress,
            paymentMethod,
            paymentStatus: paymentMethod === 'Wallet' ? 'Completed' : 'Pending',
            transactionId
        });
        
        const savedPayment = await payment.save();
        
        const user = await User.findOne({ username });
        if (user) {
            user.orders.push({ items, total: totalAmount, deliveryAddress });
            await user.save();
        }
        
        res.json({ 
            success: true, 
            message: "Payment successful",
            payment: savedPayment,
            order 
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

// Get user payments
app.get("/payments", verifyToken, async (req, res) => {
    try {
        const payments = await Payment.find({ username: req.user.username }).sort({ createdAt: -1 });
        res.json({ success: true, payments });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

// Admin: Get all payments
app.get("/admin/payments", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const payments = await Payment.find().sort({ createdAt: -1 });
        res.json({ success: true, payments });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

// Admin: Update payment status
app.put("/admin/payment/:id", verifyToken, verifyAdmin, async (req, res) => {
    const { paymentStatus } = req.body;
    
    try {
        const payment = await Payment.findByIdAndUpdate(
            req.params.id,
            { paymentStatus },
            { new: true }
        );
        res.json({ success: true, payment });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

app.listen(3000, async () => {
    console.log("Server running on port 3000");
    await fixMissingDeliveryAddress();
});