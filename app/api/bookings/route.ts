import prisma from "@/lib/prisma";
import { error, isFilledText, isPositiveInt, overlapWhere, readJson, toDate, toId } from "@/lib/http";
import { checkBooking } from "@/lib/bookingRules";

// API 8: POST /api/bookings => เพิ่มการจอง
// ต้องส่ง roomId, bookerName, purpose, startTime, endTime, attendeeCount
// ตรวจว่าห้องมีจริง เวลาเริ่มเป็นอนาคต เวลาเริ่มน้อยกว่าเวลาสิ้นสุด จำนวนคนไม่เกินความจุ และไม่มีเวลาจองทับซ้อน
export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return error("Body must be JSON");

  const roomId = typeof body.roomId === "number" ? toId(String(body.roomId)) : null;
  if (!roomId) return error("roomId must be an integer greater than 0");
  if (!isFilledText(body.bookerName)) return error("bookerName is required");
  if (body.purpose !== undefined && typeof body.purpose !== "string") return error("purpose must be text");
  const startTime = toDate(body.startTime);
  const endTime = toDate(body.endTime);
  if (!startTime || !endTime) return error("startTime and endTime must be valid dates");
  if (!isPositiveInt(body.attendeeCount)) return error("attendeeCount must be an integer greater than 0");

  const problem = await checkBooking({ roomId, startTime, endTime, attendeeCount: body.attendeeCount });
  if (problem) return error(problem.message, problem.status);

  const booking = await prisma.booking.create({
    data: {
      roomId,
      bookerName: body.bookerName.trim(),
      purpose: (body.purpose ?? "").trim(),
      startTime,
      endTime,
      attendeeCount: body.attendeeCount,
    },
    include: { room: true },
  });

  return Response.json(booking, { status: 201 });
}

// API 9: GET /api/bookings => แสดงรายการจองพร้อมข้อมูลห้อง
// ค้นหา: ?search= (ชื่อผู้จอง หรือ วัตถุประสงค์)
// กรอง:  ?roomId= , ?from= และ ?to= (รายการที่เวลาทับกับช่วงนี้)
// แบ่งหน้า: ?page= (เริ่ม 1) ?limit= (ค่าเริ่มต้น 10 สูงสุด 100)
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const search = q.get("search")?.trim();

  let roomId: number | null = null;
  if (q.get("roomId")) {
    roomId = toId(q.get("roomId"));
    if (!roomId) return error("roomId must be an integer greater than 0");
  }

  let range = {};
  const fromText = q.get("from");
  const toText = q.get("to");
  if (fromText || toText) {
    const from = toDate(fromText);
    const to = toDate(toText);
    if (!from || !to) return error("from and to must be sent together as valid dates");
    if (from >= to) return error("from must be before to");
    range = overlapWhere(from, to);
  }

  const page = q.get("page") ? Number(q.get("page")) : 1;
  const limit = q.get("limit") ? Number(q.get("limit")) : 10;
  if (!Number.isInteger(page) || page < 1) return error("page must be an integer from 1");
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) return error("limit must be an integer from 1 to 100");

  const where = {
    ...(search ? { OR: [{ bookerName: { contains: search } }, { purpose: { contains: search } }] } : {}),
    ...(roomId ? { roomId } : {}),
    ...range,
  };

  // นับทั้งหมดและดึงหน้าที่ต้องการพร้อมกัน
  const [total, data] = await Promise.all([
    prisma.booking.count({ where }),
    prisma.booking.findMany({
      where,
      include: { room: true },
      orderBy: { startTime: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  return Response.json(
    { data, page, limit, total, totalPages: Math.ceil(total / limit) },
    { status: 200 },
  );
}
