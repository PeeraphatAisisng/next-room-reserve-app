import prisma from "@/lib/prisma";
import { error, isFilledText, isPositiveInt, readJson, toDate, toId } from "@/lib/http";
import { checkBooking } from "@/lib/bookingRules";

type Ctx = { params: Promise<{ id: string }> };

// API 10: GET /api/bookings/[id] => แสดงรายละเอียดการจองหนึ่งรายการพร้อมข้อมูลห้อง หากไม่พบให้ตอบ 404
export async function GET(_request: Request, { params }: Ctx) {
  const id = toId((await params).id);
  if (!id) return error("Booking not found", 404);

  const booking = await prisma.booking.findUnique({ where: { id }, include: { room: true } });
  if (!booking) return error("Booking not found", 404);

  return Response.json(booking, { status: 200 });
}

// API 11: PATCH /api/bookings/[id] => แก้ไขบางฟิลด์ รวมถึงย้ายห้องหรือเปลี่ยนเวลา
// อนุญาตเฉพาะรายการที่ยังไม่เริ่มใช้งาน
// ต้องตรวจข้อมูลหลังรวมค่าใหม่กับค่าเดิม และตรวจเวลาทับซ้อนโดยยกเว้นรายการตัวเอง
export async function PATCH(request: Request, { params }: Ctx) {
  const id = toId((await params).id);
  if (!id) return error("Booking not found", 404);

  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) return error("Booking not found", 404);
  if (booking.startTime.getTime() <= Date.now()) return error("Booking has already started and cannot be changed", 409);

  const body = await readJson(request);
  if (!body) return error("Body must be JSON");

  // รวมค่าใหม่กับค่าเดิม: ฟิลด์ที่ไม่ได้ส่งมาใช้ค่าเดิม
  let roomId = booking.roomId;
  if (body.roomId !== undefined) {
    const r = typeof body.roomId === "number" ? toId(String(body.roomId)) : null;
    if (!r) return error("roomId must be an integer greater than 0");
    roomId = r;
  }

  let bookerName = booking.bookerName;
  if (body.bookerName !== undefined) {
    if (!isFilledText(body.bookerName)) return error("bookerName cannot be empty");
    bookerName = body.bookerName.trim();
  }

  let purpose = booking.purpose;
  if (body.purpose !== undefined) {
    if (typeof body.purpose !== "string") return error("purpose must be text");
    purpose = body.purpose.trim();
  }

  let startTime = booking.startTime;
  if (body.startTime !== undefined) {
    const d = toDate(body.startTime);
    if (!d) return error("startTime must be a valid date");
    startTime = d;
  }

  let endTime = booking.endTime;
  if (body.endTime !== undefined) {
    const d = toDate(body.endTime);
    if (!d) return error("endTime must be a valid date");
    endTime = d;
  }

  let attendeeCount = booking.attendeeCount;
  if (body.attendeeCount !== undefined) {
    if (!isPositiveInt(body.attendeeCount)) return error("attendeeCount must be an integer greater than 0");
    attendeeCount = body.attendeeCount;
  }

  // ตรวจกฎทั้งหมดอีกครั้งกับค่าที่รวมแล้ว ยกเว้นรายการตัวเอง
  const problem = await checkBooking({ roomId, startTime, endTime, attendeeCount, ignoreBookingId: id });
  if (problem) return error(problem.message, problem.status);

  const updated = await prisma.booking.update({
    where: { id },
    data: { roomId, bookerName, purpose, startTime, endTime, attendeeCount },
    include: { room: true },
  });

  return Response.json(updated, { status: 200 });
}

// API 12: DELETE /api/bookings/[id] => ยกเลิกโดยลบรายการจอง
// อนุญาตเฉพาะรายการที่ยังไม่เริ่มใช้งาน หากเริ่มแล้วให้ตอบ 409
export async function DELETE(_request: Request, { params }: Ctx) {
  const id = toId((await params).id);
  if (!id) return error("Booking not found", 404);

  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) return error("Booking not found", 404);
  if (booking.startTime.getTime() <= Date.now()) return error("Booking has already started and cannot be cancelled", 409);

  await prisma.booking.delete({ where: { id } });
  return Response.json({ message: "Booking cancelled successfully" }, { status: 200 });
}
