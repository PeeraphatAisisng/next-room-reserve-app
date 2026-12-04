import prisma from "@/lib/prisma";
import { error, isFilledText, isPositiveInt, readJson, toId } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

// API 3: GET /api/rooms/[id] => แสดงรายละเอียดห้องหนึ่งรายการ หากไม่พบให้ตอบ 404
export async function GET(_request: Request, { params }: Ctx) {
  const id = toId((await params).id);
  if (!id) return error("Room not found", 404);

  const room = await prisma.room.findUnique({ where: { id } });
  if (!room) return error("Room not found", 404);

  return Response.json(room, { status: 200 });
}

// API 4: PATCH /api/rooms/[id] => แก้ไขบางฟิลด์ ฟิลด์ที่ไม่ส่งมาต้องคงเดิม
// รหัสห้องห้ามซ้ำ และห้ามลดความจุต่ำกว่าจำนวนผู้เข้าร่วมของรายการจองที่ยังไม่สิ้นสุด
export async function PATCH(request: Request, { params }: Ctx) {
  const id = toId((await params).id);
  if (!id) return error("Room not found", 404);

  const room = await prisma.room.findUnique({ where: { id } });
  if (!room) return error("Room not found", 404);

  const body = await readJson(request);
  if (!body) return error("Body must be JSON");

  const data: { roomCode?: string; roomName?: string; capacity?: number; location?: string } = {};

  if (body.roomCode !== undefined) {
    if (!isFilledText(body.roomCode)) return error("roomCode cannot be empty");
    const code = body.roomCode.trim();
    const duplicate = await prisma.room.findFirst({ where: { roomCode: code, id: { not: id } } });
    if (duplicate) return error("roomCode already exists", 409);
    data.roomCode = code;
  }

  if (body.roomName !== undefined) {
    if (!isFilledText(body.roomName)) return error("roomName cannot be empty");
    data.roomName = body.roomName.trim();
  }

  if (body.location !== undefined) {
    if (typeof body.location !== "string") return error("location must be text");
    data.location = body.location.trim();
  }

  if (body.capacity !== undefined) {
    if (!isPositiveInt(body.capacity)) return error("capacity must be an integer greater than 0");
    // หาการจองที่ยังไม่สิ้นสุดที่มีผู้เข้าร่วมมากที่สุด
    const biggest = await prisma.booking.findFirst({
      where: { roomId: id, endTime: { gt: new Date() } },
      orderBy: { attendeeCount: "desc" },
    });
    if (biggest && body.capacity < biggest.attendeeCount) {
      return error(`capacity cannot be lower than ${biggest.attendeeCount} (booking #${biggest.id} not finished yet)`, 409);
    }
    data.capacity = body.capacity;
  }

  const updated = await prisma.room.update({ where: { id }, data });
  return Response.json(updated, { status: 200 });
}

// API 5: DELETE /api/rooms/[id] => ลบห้องได้เฉพาะห้องที่ไม่มีรายการจองเลย หากมีรายการจองให้ตอบ 409
export async function DELETE(_request: Request, { params }: Ctx) {
  const id = toId((await params).id);
  if (!id) return error("Room not found", 404);

  const room = await prisma.room.findUnique({ where: { id } });
  if (!room) return error("Room not found", 404);

  const count = await prisma.booking.count({ where: { roomId: id } });
  if (count > 0) return error(`Room has ${count} booking(s) and cannot be deleted`, 409);

  await prisma.room.delete({ where: { id } });
  return Response.json({ message: "Room deleted successfully" }, { status: 200 });
}
