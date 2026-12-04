// หน้าแรก: สรุป API ทั้ง 15 ตัวของระบบห้องประชุมและการจอง
const APIS: [string, string, string][] = [
  ["POST", "/api/rooms", "เพิ่มห้อง"],
  ["GET", "/api/rooms?search=&minCapacity=", "รายการห้อง ค้นหาชื่อห้อง/สถานที่ กรองความจุขั้นต่ำ"],
  ["GET", "/api/rooms/[id]", "รายละเอียดห้อง"],
  ["PATCH", "/api/rooms/[id]", "แก้ไขบางฟิลด์ของห้อง"],
  ["DELETE", "/api/rooms/[id]", "ลบห้องที่ไม่มีการจอง"],
  ["GET", "/api/rooms/[id]/bookings?from=&to=", "การจองของห้อง"],
  ["GET", "/api/rooms/available?startTime=&endTime=&attendeeCount=", "ค้นหาห้องว่าง"],
  ["POST", "/api/bookings", "เพิ่มการจอง"],
  ["GET", "/api/bookings?search=&roomId=&from=&to=&page=&limit=", "รายการจอง ค้นหา กรอง แบ่งหน้า"],
  ["GET", "/api/bookings/[id]", "รายละเอียดการจอง"],
  ["PATCH", "/api/bookings/[id]", "แก้ไขการจองที่ยังไม่เริ่ม"],
  ["DELETE", "/api/bookings/[id]", "ยกเลิกการจองที่ยังไม่เริ่ม"],
  ["GET", "/api/bookings/upcoming?days=&roomId=", "การจองที่จะถึงใน 1-30 วัน"],
  ["GET", "/api/bookings/stats?from=&to=&roomId=", "สรุปจำนวนการจองและชั่วโมงแยกตามห้อง"],
  ["DELETE", "/api/bookings/expired?roomId=&before=", "ลบประวัติการจองที่สิ้นสุดก่อน before"],
];

const COLOR: Record<string, string> = {
  GET: "bg-emerald-100 text-emerald-700",
  POST: "bg-sky-100 text-sky-700",
  PATCH: "bg-amber-100 text-amber-700",
  DELETE: "bg-rose-100 text-rose-700",
};

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-12">
      <h1 className="text-3xl font-bold">next-room-reserve-app</h1>
      <p className="mt-2 text-zinc-600">API ระบบห้องประชุมและการจอง ด้วย Next.js, Prisma และ MySQL (ฐานข้อมูล room_reserve_db)</p>
      <ol className="mt-8 divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
        {APIS.map(([method, path, text], i) => (
          <li key={i} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
            <span className="w-6 text-zinc-400">{i + 1}.</span>
            <span className={`w-16 rounded px-2 py-0.5 text-center text-xs font-bold ${COLOR[method]}`}>{method}</span>
            <code className="font-mono">{path}</code>
            <span className="text-zinc-500">{text}</span>
          </li>
        ))}
      </ol>
      <p className="mt-6 text-sm text-zinc-500">ทดสอบทุก API ได้จากไฟล์ api.http (ส่วนขยาย REST Client ใน VS Code)</p>
    </main>
  );
}
