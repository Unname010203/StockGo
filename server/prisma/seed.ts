import bcrypt from "bcrypt";
import { prisma } from "../src/lib/prisma";
import { text } from "node:stream/consumers";

const users = [
	{
		email: "admin@stockgo.local",
		name: "Quản trị viên",
		password: process.env.SEED_ADMIN_PASSWORD ?? "Admin@123456",
	},
	{
		email: "staff@stockgo.local",
		name: "Nhân viên kho",
		password: process.env.SEED_STAFF_PASSWORD ?? "Staff@123456",
	},
];

const products = [
	{ sku: "KB-001", name: "Bàn phím cơ không dây", description: "Switch đỏ, kết nối Bluetooth", price: 850000 },
	{ sku: "MS-001", name: "Chuột không dây", description: "Cảm biến quang 1600 DPI", price: 250000 },
	{ sku: "MN-001", name: "Màn hình 24 inch", description: "Full HD, tấm nền IPS", price: 3200000 },
	{ sku: "SSD-001", name: "Ổ cứng SSD 512GB", description: "Chuẩn NVMe M.2", price: 1100000 },
	{ sku: "RAM-001", name: "RAM DDR4 16GB", description: "Bus 3200MHz", price: 950000 },
	{ sku: "CB-001", name: "Cáp HDMI 2m", description: "Hỗ trợ 4K 60Hz", price: 60000 },
	{ sku: "HP-001", name: "Tai nghe chụp tai", description: "Có micro, jack 3.5mm", price: 480000 },
	{ sku: "WC-001", name: "Webcam Full HD", description: "Tích hợp micro", price: 520000 },
	{ sku: "USB-001", name: "USB 64GB", description: "USB 3.0", price: 120000 },
	{ sku: "PW-001", name: "Sạc dự phòng 10000mAh", description: "Sạc nhanh 20W", price: 350000 },
];

type Line = { sku: string; quantity: number };

const inboundReceipts: { note: string; items: Line[] }[] = [
	{
		note: "Nhập hàng đợt 1",
		items: [
			{ sku: "KB-001", quantity: 50 },
			{ sku: "MS-001", quantity: 100 },
			{ sku: "MN-001", quantity: 20 },
			{ sku: "SSD-001", quantity: 40 },
		],
	},
	{
		note: "Nhập hàng đợt 2",
		items: [
			{ sku: "RAM-001", quantity: 60 },
			{ sku: "CB-001", quantity: 200 },
			{ sku: "HP-001", quantity: 30 },
			{ sku: "WC-001", quantity: 25 },
			{ sku: "USB-001", quantity: 150 },
		],
	},
	{
		note: "Bổ sung bàn phím và chuột",
		items: [
			{ sku: "KB-001", quantity: 20 },
			{ sku: "MS-001", quantity: 50 },
		],
	},
];

const outboundReceipts: { note: string; items: Line[] }[] = [
	{
		note: "Xuất cho đơn hàng #1001",
		items: [
			{ sku: "KB-001", quantity: 15 },
			{ sku: "MS-001", quantity: 40 },
			{ sku: "MN-001", quantity: 5 },
		],
	},
	{
		note: "Xuất cho đơn hàng #1002",
		items: [
			{ sku: "SSD-001", quantity: 10 },
			{ sku: "RAM-001", quantity: 20 },
			{ sku: "CB-001", quantity: 80 },
		],
	},
	{
		note: "Xuất cho đơn hàng #1003",
		items: [
			{ sku: "HP-001", quantity: 12 },
			{ sku: "WC-001", quantity: 8 },
			{ sku: "USB-001", quantity: 60 },
		],
	},
];

async function main() {
	if (process.env.NODE_ENV === "production") {
		throw new Error("Không được chạy seed ở production!!!");
	}

	// Thêm/cập nhật người dùng
	const userIds = new Map<string, number>();
	await Promise.all(
		users.map(async (u, _) => {
			const passwordHash = await bcrypt.hash(u.password, 10);
			const saved = await prisma.user.upsert({
				where: { email: u.email },
				update: { name: u.name },
				create: { email: u.email, name: u.name, passwordHash },
			});

			userIds.set(u.email, saved.id);
		}),
	);
	const adminId = userIds.get("admin@stockgo.local")!;

	// Thêm/cập nhật sản phẩm
	const productIds = new Map<string, number>();
	await Promise.all(
		products.map(async (p, _) => {
			const saved = await prisma.product.upsert({
				where: { sku: p.sku },
				update: { name: p.name, description: p.description, price: p.price },
				create: { ...p, stock: 0 },
			});

			productIds.set(p.sku, saved.id);
		}),
	);

	const idOfSku = (sku: string): number => productIds.get(sku)!;
	// Khởi tạo phiếu nhập/xuất kho

	// Kiểm tra số lượng phiếu nhập xuất kho, tránh nhân đôi khi chạy lại
	const existingReceipts = (await prisma.inbound.count()) + (await prisma.outbound.count());
	if (existingReceipts > 0) {
		console.log("Đã có phiếu nhập/xuất hàng, bỏ qua không tạo lại phiếu mẫu.");
	} else {
		for (const i of inboundReceipts) {
			await prisma.$transaction(async (tx) => {
				await tx.inbound.create({
					data: {
						note: i.note,
						createdById: adminId,
						items: {
							create: i.items.map((it, _) => ({
								productId: idOfSku(it.sku),
								quantity: it.quantity,
							})),
						},
					},
				});

				await Promise.all(
					i.items.map(async (it, _) => {
						await tx.product.update({
							where: { id: idOfSku(it.sku) },
							data: { stock: { increment: it.quantity } },
						});
					}),
				);
			});
		}

		for (const o of outboundReceipts) {
			await prisma.$transaction(async (tx) => {
				await tx.outbound.create({
					data: {
						note: o.note,
						createdById: adminId,
						items: {
							create: o.items.map((it, _) => ({
								productId: idOfSku(it.sku),
								quantity: it.quantity,
							})),
						},
					},
				});

				await Promise.all(
					o.items.map(async (it, _) => {
						await tx.product.update({
							where: { id: idOfSku(it.sku) },
							data: { stock: { decrement: it.quantity } },
						});
					}),
				);
			});
		}
	}

	console.log(`Đã seed xong! Tổng cộng: ${userIds.size} người dùng, ${productIds.size} sản phẩm`);
}

main()
	.catch((e) => {
		console.error(e);
		process.exitCode = 1;
	})
	.finally(async () => {
		await prisma.$disconnect();
	});
