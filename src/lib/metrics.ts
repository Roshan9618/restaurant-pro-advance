import { AnalyticsEvent, ContactMessage, Customer, Order, OrderItem, Reservation, VisitorSession } from "@/models";
import { REVENUE_MATCH } from "./scope";
import { TZ, bucketFormat } from "./dates";

type Range = { from: Date; to: Date; bucket: "hour" | "day" | "month" };
type Scope = Record<string, any>;

const dts = (b: Range["bucket"], field = "$createdAt") => ({ $dateToString: { format: bucketFormat(b), date: field, timezone: TZ } });
const r2 = (n: number) => Math.round((n ?? 0) * 100) / 100;

/** Money breakdown. Net revenue = gross sales − discounts − refunds (taxes & delivery shown separately). */
export async function revenueSummary(range: { from: Date; to: Date }, scope: Scope) {
  const [a] = await Order.aggregate([
    { $match: { ...scope, ...REVENUE_MATCH, createdAt: { $gte: range.from, $lt: range.to } } },
    { $group: { _id: null, orders: { $sum: 1 }, gross: { $sum: "$subtotal" }, discounts: { $sum: "$discount" }, taxes: { $sum: "$taxAmount" }, delivery: { $sum: "$deliveryCharge" }, refunds: { $sum: "$refundedAmount" }, collected: { $sum: "$total" } } },
  ]);
  const x = a ?? { orders: 0, gross: 0, discounts: 0, taxes: 0, delivery: 0, refunds: 0, collected: 0 };
  return {
    orders: x.orders,
    grossSales: r2(x.gross), discounts: r2(x.discounts), taxes: r2(x.taxes), deliveryCharges: r2(x.delivery), refunds: r2(x.refunds),
    netRevenue: r2(x.gross - x.discounts - x.refunds),
    totalCollected: r2(x.collected - x.refunds),
    averageOrderValue: x.orders ? r2((x.gross - x.discounts) / x.orders) : 0,
  };
}

async function traffic(range: Range, scope: Scope) {
  const match = { ...scope, type: "page_view", at: { $gte: range.from, $lt: range.to } };
  const [t] = await AnalyticsEvent.aggregate([
    { $match: match },
    { $group: { _id: null, views: { $sum: 1 }, visitors: { $addToSet: "$visitorId" }, sessions: { $addToSet: "$sessionId" } } },
    { $project: { views: 1, unique: { $size: "$visitors" }, sessions: { $size: "$sessions" } } },
  ]);
  return { pageViews: t?.views ?? 0, uniqueVisitors: t?.unique ?? 0, totalVisitors: t?.sessions ?? 0 };
}

async function eventCounts(range: Range, scope: Scope) {
  const rows = await AnalyticsEvent.aggregate([{ $match: { ...scope, at: { $gte: range.from, $lt: range.to } } }, { $group: { _id: "$type", n: { $sum: 1 } } }]);
  const m: Record<string, number> = {};
  rows.forEach((r) => (m[r._id] = r.n));
  return m;
}

export async function dashboardOverview(range: Range, scope: Scope, today: { from: Date; to: Date }, month: { from: Date; to: Date }) {
  const [rev, revToday, revMonth, tr, ev, statusRows, todayOrders, resv, custTotal, custNew, contacts] = await Promise.all([
    revenueSummary(range, scope),
    revenueSummary(today, scope),
    revenueSummary(month, scope),
    traffic(range, scope),
    eventCounts(range, scope),
    Order.aggregate([{ $match: { ...scope, createdAt: { $gte: range.from, $lt: range.to } } }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
    Order.countDocuments({ ...scope, createdAt: { $gte: today.from, $lt: today.to } }),
    Reservation.aggregate([{ $match: { ...scope, createdAt: { $gte: range.from, $lt: range.to } } }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
    Customer.countDocuments(scope),
    Customer.countDocuments({ ...scope, createdAt: { $gte: range.from, $lt: range.to } }),
    ContactMessage.countDocuments({ ...scope, createdAt: { $gte: range.from, $lt: range.to } }),
  ]);
  const st: Record<string, number> = {};
  statusRows.forEach((r) => (st[r._id] = r.n));
  const rs: Record<string, number> = {};
  resv.forEach((r) => (rs[r._id] = r.n));
  const totalOrders = Object.values(st).reduce((a, b) => a + b, 0);
  return {
    traffic: tr,
    orders: { total: totalOrders, today: todayOrders, pending: st.pending ?? 0, completed: st.delivered ?? 0, cancelled: st.cancelled ?? 0 },
    revenue: { range: rev, today: revToday, month: revMonth },
    reservations: { total: Object.values(rs).reduce((a, b) => a + b, 0), pending: rs.pending ?? 0 },
    customers: { total: custTotal, new: custNew },
    engagement: { contactInquiries: contacts, whatsappClicks: ev.whatsapp_click ?? 0, cartAdditions: ev.add_to_cart ?? 0, checkoutStarts: ev.checkout_start ?? 0, successfulPurchases: rev.orders },
  };
}

export async function analyticsBundle(range: Range, scope: Scope) {
  const timeMatch = { $gte: range.from, $lt: range.to };
  const orderMatch = { ...scope, ...REVENUE_MATCH, createdAt: timeMatch };

  const [dailyVisitors, revenueSeries, ordersSeries, categoryPerf, topItems, acquisition, devices, sources, cartSeries, payMethods, resvStats, repeat, funnelCounts, popularViews] = await Promise.all([
    AnalyticsEvent.aggregate([
      { $match: { ...scope, type: "page_view", at: timeMatch } },
      { $group: { _id: dts(range.bucket, "$at"), views: { $sum: 1 }, visitors: { $addToSet: "$visitorId" } } },
      { $project: { views: 1, visitors: { $size: "$visitors" } } }, { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: orderMatch },
      { $group: { _id: dts(range.bucket), gross: { $sum: "$subtotal" }, discounts: { $sum: "$discount" }, taxes: { $sum: "$taxAmount" }, refunds: { $sum: "$refundedAmount" }, orders: { $sum: 1 } } },
      { $project: { gross: 1, discounts: 1, taxes: 1, refunds: 1, orders: 1, net: { $subtract: [{ $subtract: ["$gross", "$discounts"] }, "$refunds"] }, aov: { $cond: [{ $gt: ["$orders", 0] }, { $divide: [{ $subtract: ["$gross", "$discounts"] }, "$orders"] }, 0] } } },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: { ...scope, createdAt: timeMatch } },
      { $group: { _id: dts(range.bucket), placed: { $sum: 1 }, cancelled: { $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] } } } }, { $sort: { _id: 1 } },
    ]),
    OrderItem.aggregate([
      { $lookup: { from: "orders", localField: "order", foreignField: "_id", as: "o" } }, { $unwind: "$o" },
      { $match: { "o.createdAt": timeMatch, "o.isDemo": scope.isDemo === true ? true : { $ne: true }, "o.status": { $ne: "cancelled" }, $or: [{ "o.paymentMethod": { $ne: "razorpay" } }, { "o.paymentStatus": { $in: ["paid", "refunded", "partially_refunded"] } }] } },
      { $group: { _id: "$category", revenue: { $sum: "$lineTotal" }, qty: { $sum: "$quantity" } } },
      { $lookup: { from: "menucategories", localField: "_id", foreignField: "_id", as: "c" } },
      { $project: { name: { $ifNull: [{ $arrayElemAt: ["$c.name", 0] }, "Other"] }, revenue: 1, qty: 1 } }, { $sort: { revenue: -1 } },
    ]),
    OrderItem.aggregate([
      { $lookup: { from: "orders", localField: "order", foreignField: "_id", as: "o" } }, { $unwind: "$o" },
      { $match: { "o.createdAt": timeMatch, "o.isDemo": scope.isDemo === true ? true : { $ne: true }, "o.status": { $ne: "cancelled" }, $or: [{ "o.paymentMethod": { $ne: "razorpay" } }, { "o.paymentStatus": { $in: ["paid", "refunded", "partially_refunded"] } }] } },
      { $group: { _id: "$name", qty: { $sum: "$quantity" }, revenue: { $sum: "$lineTotal" } } }, { $sort: { qty: -1 } }, { $limit: 10 },
    ]),
    Customer.aggregate([{ $match: { ...scope, createdAt: timeMatch } }, { $group: { _id: dts(range.bucket), customers: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    VisitorSession.aggregate([{ $match: { ...scope, firstSeenAt: timeMatch } }, { $group: { _id: "$device", n: { $sum: 1 } } }]),
    VisitorSession.aggregate([{ $match: { ...scope, firstSeenAt: timeMatch } }, { $group: { _id: "$source", n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 8 }]),
    AnalyticsEvent.aggregate([
      { $match: { ...scope, type: { $in: ["add_to_cart", "checkout_start"] }, at: timeMatch } },
      { $group: { _id: { t: dts(range.bucket, "$at"), type: "$type" }, n: { $sum: 1 } } }, { $sort: { "_id.t": 1 } },
    ]),
    Order.aggregate([{ $match: orderMatch }, { $group: { _id: "$paymentMethod", orders: { $sum: 1 }, revenue: { $sum: "$total" } } }]),
    Reservation.aggregate([{ $match: { ...scope, createdAt: timeMatch } }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
    Order.aggregate([{ $match: orderMatch }, { $group: { _id: "$customer", n: { $sum: 1 } } }, { $group: { _id: null, customers: { $sum: 1 }, repeat: { $sum: { $cond: [{ $gte: ["$n", 2] }, 1, 0] } } } }]),
    eventCounts(range, scope),
    AnalyticsEvent.aggregate([{ $match: { ...scope, type: "item_view", at: timeMatch } }, { $group: { _id: "$refId", views: { $sum: 1 } } }, { $sort: { views: -1 } }, { $limit: 8 }]),
  ]);

  // cart activity merge
  const cart: Record<string, any> = {};
  cartSeries.forEach((r) => { cart[r._id.t] ??= { date: r._id.t, addToCart: 0, checkoutStarts: 0 }; r._id.type === "add_to_cart" ? (cart[r._id.t].addToCart = r.n) : (cart[r._id.t].checkoutStarts = r.n); });
  const purchases = revenueSeries.reduce((a, b) => a + b.orders, 0);
  const checkoutStarts = funnelCounts.checkout_start ?? 0;
  const itemViewIds = popularViews.map((v) => v._id);

  return {
    dailyVisitors: dailyVisitors.map((r) => ({ date: r._id, visitors: r.visitors, pageViews: r.views })),
    revenueSeries: revenueSeries.map((r) => ({ date: r._id, gross: r2(r.gross), discounts: r2(r.discounts), taxes: r2(r.taxes), refunds: r2(r.refunds), net: r2(r.net), orders: r.orders, aov: r2(r.aov) })),
    ordersSeries: ordersSeries.map((r) => ({ date: r._id, placed: r.placed, cancelled: r.cancelled })),
    categoryPerformance: categoryPerf.map((r) => ({ name: r.name, revenue: r2(r.revenue), qty: r.qty })),
    topItems: topItems.map((r) => ({ name: r._id, qty: r.qty, revenue: r2(r.revenue) })),
    customerAcquisition: acquisition.map((r) => ({ date: r._id, customers: r.customers })),
    devices: devices.map((r) => ({ name: r._id, value: r.n })),
    trafficSources: sources.map((r) => ({ name: r._id, value: r.n })),
    cartActivity: Object.values(cart),
    funnel: [
      { stage: "Page views", value: funnelCounts.page_view ?? 0 },
      { stage: "Menu views", value: funnelCounts.menu_view ?? 0 },
      { stage: "Added to cart", value: funnelCounts.add_to_cart ?? 0 },
      { stage: "Checkout started", value: checkoutStarts },
      { stage: "Purchased", value: purchases },
    ],
    checkoutConversion: checkoutStarts ? Math.round((purchases / checkoutStarts) * 1000) / 10 : 0,
    paymentMethods: payMethods.map((r) => ({ name: r._id, orders: r.orders, revenue: r2(r.revenue) })),
    reservationStats: resvStats.map((r) => ({ name: r._id, value: r.n })),
    repeatPurchase: { customers: repeat[0]?.customers ?? 0, repeatCustomers: repeat[0]?.repeat ?? 0, rate: repeat[0]?.customers ? Math.round((repeat[0].repeat / repeat[0].customers) * 1000) / 10 : 0 },
    mostViewedItemIds: itemViewIds,
  };
}
