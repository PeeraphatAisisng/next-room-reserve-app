import prisma from "@/lib/prisma";
import { error, toId } from "@/lib/http";

// API 13: GET /api/bookings/upcoming => แสดงการจองที่เวลาเริ่มอยู่ตั้งแต่ปัจจุบันถึงอีก days วัน
// ?days= ค่าเริ่มต้น 7 รับจำนวนเต็ม 1-30, กรองด้วย ?roomId= ได้, เรียงรายการที่เริ่มก่อนขึ้นก่อน
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;

  const days = q.get("days") ? Number(q.get("days")) : 7;
  if (!Number.isInteger(days) || days < 1 || days > 30) return error("days must be an integer from 1 to 30");

  let roomId: number | null = null;
  if (q.get("roomId")) {
    roomId = toId(q.get("roomId"));
    if (!roomId) return error("roomId must be an integer greater than 0");
  }

  const now = new Date();
  const until = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  const bookings = await prisma.booking.findMany({
    where: { startTime: { gte: now, lte: until }, ...(roomId ? { roomId } : {}) },
    include: { room: true },
    orderBy: { startTime: "asc" },
  });

  return Response.json({ days, from: now, to: until, count: bookings.length, data: bookings }, { status: 200 });
}
