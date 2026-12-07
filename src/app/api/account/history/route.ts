import { customerRoute, ok } from "@/lib/api";
import { Order, Reservation } from "@/models";

export const GET = customerRoute(async (_req, _ctx, id) => {
  const [orders, reservations] = await Promise.all([
    Order.find({ customer: id }).sort({ createdAt: -1 }).limit(50).select("orderNumber trackingToken status total type paymentMethod paymentStatus createdAt").lean(),
    Reservation.find({ customer: id }).sort({ date: -1 }).limit(50).select("date time guests status").lean(),
  ]);
  return ok({ orders: JSON.parse(JSON.stringify(orders)), reservations: JSON.parse(JSON.stringify(reservations)) });
});
