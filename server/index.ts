import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from 'cookie-parser';
import { handleDemo } from "./routes/demo";
import plantsRoutes from "./routes/plants";
import {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart
} from "./routes/cart";
import {
  sendOTP,
  verifyOTP,
  sendOrderConfirmation
} from "./routes/email";
import {
  submitContactForm,
  getContactMessages,
  updateMessageStatus
} from "./routes/contact";
import authRoutes from "./routes/auth";
import ordersRoutes from "./routes/orders";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  // Plant API routes (router)
  app.use('/api/plants', plantsRoutes);

  // Cart API routes (legacy handlers)
  app.get("/api/cart", getCart);
  app.post("/api/cart", addToCart);
  app.put("/api/cart", updateCartItem);
  app.delete("/api/cart/:plantId", removeFromCart);
  app.delete("/api/cart", clearCart);

  // Authentication routes
  app.use("/api/auth", authRoutes);

  // Orders routes
  app.use("/api/orders", ordersRoutes);

  // Email API routes
  app.post("/api/orders/send-confirmation", sendOrderConfirmation);

  // Contact form API routes
  app.post("/api/contact", submitContactForm);
  app.get("/api/contact/messages", getContactMessages);
  app.put("/api/contact/messages/:id", updateMessageStatus);

  return app;
}
