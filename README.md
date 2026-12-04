# next-room-reserve-app

Assignment08: ระบบห้องประชุมและการจอง (API) ด้วย Next.js, Prisma และ MySQL

พีรภัทร อิสิสิงห์ 6752410001

## ฐานข้อมูล

ฐานข้อมูล `room_reserve_db` มี 2 ตาราง (ดู `prisma/schema.prisma`)

- **Room** ห้องประชุม: id, roomCode (ห้ามว่าง ห้ามซ้ำ), roomName, capacity (> 0), location, createdAt, updatedAt
- **Booking** การจอง: id, bookerName, purpose, startTime, endTime, attendeeCount (> 0), roomId (FK), createdAt, updatedAt

ความสัมพันธ์: ห้องหนึ่งมีการจองได้หลายรายการ การจองหนึ่งรายการอยู่ในห้องเดียว

## API ทั้ง 15 ตัว

| # | Method | Path | หน้าที่ |
|---|---|---|---|
| 1 | POST | /api/rooms | เพิ่มห้อง |
| 2 | GET | /api/rooms?search=&minCapacity= | รายการห้อง ค้นหาชื่อห้อง/สถานที่ กรองความจุขั้นต่ำ |
| 3 | GET | /api/rooms/[id] | รายละเอียดห้อง (ไม่พบ 404) |
| 4 | PATCH | /api/rooms/[id] | แก้ไขบางฟิลด์ รหัสห้องห้ามซ้ำ ห้ามลดความจุต่ำกว่าการจองที่ยังไม่สิ้นสุด |
| 5 | DELETE | /api/rooms/[id] | ลบห้องที่ไม่มีการจอง (มีการจอง 409) |
| 6 | GET | /api/rooms/[id]/bookings?from=&to= | การจองของห้อง ที่เวลาทับกับช่วง from-to เรียงตามเวลาเริ่ม |
| 7 | GET | /api/rooms/available?startTime=&endTime=&attendeeCount= | ห้องว่างที่ความจุพอ |
| 8 | POST | /api/bookings | เพิ่มการจอง ตรวจห้อง เวลาอนาคต เริ่ม < สิ้นสุด ความจุ และเวลาทับซ้อน |
| 9 | GET | /api/bookings?search=&roomId=&from=&to=&page=&limit= | รายการจองพร้อมข้อมูลห้อง ค้นหา กรอง แบ่งหน้า |
| 10 | GET | /api/bookings/[id] | รายละเอียดการจองพร้อมข้อมูลห้อง (ไม่พบ 404) |
| 11 | PATCH | /api/bookings/[id] | แก้ไข/ย้ายห้อง/เปลี่ยนเวลา เฉพาะที่ยังไม่เริ่ม ตรวจทับซ้อนยกเว้นตัวเอง |
| 12 | DELETE | /api/bookings/[id] | ยกเลิกการจองที่ยังไม่เริ่ม (เริ่มแล้ว 409) |
| 13 | GET | /api/bookings/upcoming?days=&roomId= | การจองที่เริ่มภายใน days วัน (1-30, ค่าเริ่มต้น 7) |
| 14 | GET | /api/bookings/stats?from=&to=&roomId= | จำนวนการจองและชั่วโมงแยกตามห้อง |
| 15 | DELETE | /api/bookings/expired?roomId=&before= | ลบประวัติที่ endTime < before (before ไม่เกินปัจจุบัน) คืนจำนวนที่ลบ |

Status code: 200 สำเร็จ, 201 เพิ่มสำเร็จ, 400 ข้อมูลไม่ถูกต้อง, 404 ไม่พบ, 409 ขัดกับเงื่อนไข (ซ้ำ ทับซ้อน มีการจองอยู่ เริ่มแล้ว)

## วิธีรัน

1. เปิด MySQL (เช่น XAMPP) แล้วสร้างฐานข้อมูล `room_reserve_db`
2. คัดลอก `.env.example` เป็น `.env` แล้วแก้ค่าให้ตรงกับเครื่อง
3. ติดตั้งและสร้างตาราง

```bash
npm install
npx prisma migrate deploy
npx prisma generate
npm run dev
```

4. ทดสอบ API ด้วยไฟล์ `api.http` (ส่วนขยาย REST Client ใน VS Code)
