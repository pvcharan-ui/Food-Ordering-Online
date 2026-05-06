const mongoose = require("mongoose");

const PaymentSchema = new mongoose.Schema({
    username: { 
        type: String, 
        required: true 
    },
    orderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order'
    },
    items: [
        {
            item: String,
            price: Number,
            quantity: { type: Number, default: 1 }
        }
    ],
    subtotal: Number,
    discountCode: String,
    discountAmount: {
        type: Number,
        default: 0
    },
    totalAmount: Number,
    deliveryAddress: {
        type: String,
        required: true
    },
    paymentMethod: {
        type: String,
        enum: ['Credit Card', 'Debit Card', 'UPI', 'Net Banking', 'Wallet'],
        default: 'Credit Card'
    },
    paymentStatus: {
        type: String,
        enum: ['Pending', 'Completed', 'Failed', 'Cancelled'],
        default: 'Pending'
    },
    transactionId: String,
    createdAt: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });

module.exports = mongoose.model("Payment", PaymentSchema);
