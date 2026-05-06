# 🍕 Food Ordering Online

A full-stack web application for ordering food online with user authentication, admin dashboard, and integrated payment system.

## Features

✨ **User Features:**
- User registration and login with JWT authentication
- Browse food items and add to cart
- Place food orders with delivery address
- Multiple payment methods (Card, Wallet, UPI)
- View order history
- Track orders

👨‍💼 **Admin Features:**
- Admin dashboard with analytics
- View all orders and users
- Monitor total revenue
- User and order management

🔐 **Security:**
- Password hashing with bcrypt
- JWT token-based authentication
- Role-based access control (User/Admin)

## Technologies Used

- **Frontend:** HTML5, CSS3, JavaScript (Vanilla)
- **Backend:** Node.js, Express.js
- **Database:** MongoDB
- **Authentication:** JWT (JSON Web Tokens), bcrypt
- **Others:** CORS, Mongoose ODM

## Installation

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (running on localhost:27017)
- Git

### Setup Steps

1. **Clone the repository:**
```bash
git clone https://github.com/pvcharan-ui/Food-Ordering-Online.git
cd Food-Ordering-Online
```

2. **Install dependencies:**
```bash
npm install
```

3. **Create admin user (optional):**
If you want to create an admin account, run:
```bash
node resetAdmin.js
```
Default admin credentials:
- Username: `admin`
- Password: `admin`

4. **Start MongoDB:**
Make sure MongoDB is running on `mongodb://127.0.0.1:27017/foodapp`

5. **Start the server:**
```bash
npm start
# or
node server.js
```

The server will run on **http://localhost:3000**

## Usage

### Accessing the Application

1. Open your browser and go to: **http://localhost:3000**
2. Choose to Login or Register
3. Browse and order food items
4. Complete payment
5. View your order history

### Admin Access

1. Login with admin credentials
2. Click on admin menu (if available)
3. View all orders, users, and revenue statistics

## Project Structure

```
Food-Ordering-Online/
├── public/
│   ├── index.html          # Home page with food menu
│   ├── login.html          # Login page
│   ├── register.html       # Registration page
│   ├── cart.html           # Shopping cart page
│   ├── payment.html        # Payment page
│   ├── admin.html          # Admin dashboard
│   └── style.css           # Global styles
├── models/
│   ├── user.js             # User schema
│   ├── order.js            # Order schema
│   └── payment.js          # Payment schema
├── server.js               # Main server file with API endpoints
├── package.json            # Project dependencies
├── .gitignore             # Git ignore file
└── README.md              # This file
```

## API Endpoints

### Authentication
- `POST /register` - Register a new user
- `POST /login` - Login user

### Orders
- `POST /order` - Create a new order
- `GET /orders/:username` - Get user's orders

### Payments
- `POST /create-payment` - Create payment order
- `GET /payment-status/:orderId` - Get payment status

### Admin Endpoints
- `GET /admin/all-orders` - Get all orders (Admin only)
- `GET /admin/all-users` - Get all users (Admin only)
- `GET /admin/dashboard` - Get dashboard statistics (Admin only)

## Database Schema

### User
```javascript
{
  username: String (unique, min 3),
  password: String (hashed, min 6),
  role: String (user/admin),
  orders: Array,
  createdAt: Date
}
```

### Order
```javascript
{
  username: String,
  items: Array,
  total: Number,
  deliveryAddress: String,
  date: Date
}
```

### Payment
```javascript
{
  username: String,
  orderId: ObjectId,
  items: Array,
  totalAmount: Number,
  paymentMethod: String,
  paymentStatus: String,
  transactionId: String,
  date: Date
}
```

## Default Admin Credentials

```
Username: admin
Password: admin
```

⚠️ **Note:** Change these credentials in production!

## Configuration

### Environment Variables
Create a `.env` file if needed (currently not required):
```
MONGODB_URI=mongodb://127.0.0.1:27017/foodapp
JWT_SECRET=your-secret-key-change-this-in-production
PORT=3000
```

## Common Issues

### Login/Registration Failed
- Ensure the server is running on `http://localhost:3000`
- Access the app via **http://localhost:3000**, not as a local file
- Check MongoDB is running

### MongoDB Connection Error
- Verify MongoDB is installed and running
- Default connection: `mongodb://127.0.0.1:27017/foodapp`

### Port Already in Use
- Change the port in `server.js` or kill the process using port 3000

## Future Enhancements

- [ ] Email notifications for orders
- [ ] Real-time order tracking with WebSockets
- [ ] Payment gateway integration (Stripe, PayPal)
- [ ] Rating and review system
- [ ] Discount coupons
- [ ] Mobile app version
- [ ] Order filtering and search
- [ ] Delivery partner tracking

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is open source and available under the ISC License.

## Author

**pvcharan-ui**

## Support

For issues or questions, please open an issue on GitHub.

---

**Happy Ordering! 🍕🍔🍟**
