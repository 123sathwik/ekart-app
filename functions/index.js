const functions = require("firebase-functions");
const admin = require("firebase-admin");
const nodemailer = require("nodemailer");

admin.initializeApp();

// Configure your email transport
// For Gmail, you'll need to enable "Less secure app access" or use App Passwords
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "maddalisathwik@gmail.com", // Replace with your email
    pass: "ymcemmmtssiymclp", // Replace with your app password
  },
});

exports.sendOrderConfirmation = functions.firestore
  .document("orders/{orderId}")
  .onCreate(async (snap, context) => {
    try {
      const order = snap.data();
      const orderId = context.params.orderId;

      // Check if order has user email
      if (!order.userEmail) {
        console.log("No email found in order document");
        return null;
      }

      // Compose email
      const mailOptions = {
        from: "eKart <your-email@gmail.com>", // Replace with your email
        to: order.userEmail,
        subject: "Order Confirmed",
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px;">
            <h2 style="color: #007AFF;">Order Confirmation</h2>
            <p>Thank you for your order!</p>
            
            <div style="background-color: #f5f5f5; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Order ID:</strong> ${orderId}</p>
              <p><strong>Total:</strong> ₹${order.total}</p>
              <p><strong>Status:</strong> ${order.status}</p>
            </div>

            <h3>Order Items:</h3>
            <ul>
              ${order.items?.map((item) => `
                <li>${item.name} - Qty: ${item.quantity || item.qty} × ₹${item.price}</li>
              `).join("") || "<li>No items</li>"}
            </ul>

            <p style="margin-top: 30px;">We'll notify you once your order is packed and shipped.</p>
            
            <p style="color: #666; font-size: 12px; margin-top: 40px;">
              This is an automated message. Please do not reply to this email.
            </p>
          </div>
        `,
      };

      // Send email
      await transporter.sendMail(mailOptions);
      console.log(`Order confirmation email sent to ${order.userEmail}`);

      return null;
    } catch (error) {
      console.error("Error sending order confirmation email:", error);
      return null;
    }
  });
