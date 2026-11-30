# StockGo: Kế hoạch trang quản lý kho hàng

**Tên trang:** StockGo

Mục đích: xây dựng bằng tay trang quản lý kho hàng StockGo để đối chiếu với phiên bản do AI sinh ra trong bài nghiên cứu. Bản AI cũng dùng cùng tên StockGo để đảm bảo hai bản giống nhau về yêu cầu.

## 1. Công nghệ

| Thành phần    | Lựa chọn                                                     |
| ------------- | ------------------------------------------------------------ |
| Frontend      | React (Typescript) + Tailwind CSS                            |
| Quản lý state | Zustand (thay cho React Context)                             |
| Backend       | Node.js + Express                                            |
| Cơ sở dữ liệu | PostgreSQL                                                   |
| Xác thực      | Access token + refresh token (JWT), băm mật khẩu bằng bcrypt |

## 2. Route và API

| Route                | Chức năng                            | API                                                                                                  |
| -------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `/login`, `/signin`  | Đăng nhập, đăng ký                   | `POST /auth/login`, `POST /auth/register`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` |
| `/dashboard`         | Thống kê tổng quan, nút xóa sản phẩm | `GET /stats`, `DELETE /products/:id`                                                                 |
| `/products`          | Danh sách, tìm kiếm sản phẩm         | `GET /products`                                                                                      |
| `/products/create`   | Thêm sản phẩm                        | `POST /products`                                                                                     |
| `/products/:id/edit` | Sửa sản phẩm                         | `GET /products/:id`, `PUT /products/:id`                                                             |
| `/inbound`           | Phiếu nhập kho (tăng tồn)            | `GET /inbound`, `POST /inbound`                                                                      |
| `/outbound`          | Phiếu xuất kho (giảm tồn)            | `GET /outbound`, `POST /outbound`                                                                    |

### 2.1. Cơ chế xác thực (access token và refresh token)

|                    | Access token                                                                                             | Refresh token                                                      |
| ------------------ | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Mục đích           | Chứng minh danh tính khi gọi API nghiệp vụ                                                               | Xin access token mới khi access token hết hạn                      |
| Hạn dùng           | Ngắn (đề xuất 15 phút)                                                                                   | Dài (đề xuất 7 ngày)                                               |
| Định dạng          | JWT (chứa id người dùng)                                                                                 | Chuỗi ngẫu nhiên đủ dài, hoặc JWT ký bằng khóa bí mật riêng        |
| Nơi lưu ở frontend | Bộ nhớ (state của Zustand store `authStore`), không bật middleware `persist`, không lưu vào localStorage | Cookie `httpOnly`, `Secure`, `SameSite`, JavaScript không đọc được |
| Nơi lưu ở backend  | Không lưu (stateless)                                                                                    | Lưu bản băm trong bảng `refresh_tokens` để có thể thu hồi          |
| Cách gửi           | Header `Authorization: Bearer <token>`                                                                   | Tự động qua cookie, chỉ gửi tới `/auth/refresh` và `/auth/logout`  |

**Luồng hoạt động**

1. **Đăng nhập:** server kiểm tra email và mật khẩu, trả access token trong phần body, đặt refresh token vào cookie `httpOnly` và lưu bản băm của nó vào DB.
2. **Gọi API:** frontend gắn access token vào header. Middleware xác minh chữ ký và hạn dùng, sai hoặc hết hạn thì trả 401.
3. **Access token hết hạn:** interceptor của axios nhận 401, gọi `POST /auth/refresh` đúng một lần. Các request khác đang chờ được xếp hàng, có token mới thì gửi lại.
4. **Xoay vòng refresh token (rotation):** mỗi lần refresh, server cấp refresh token mới và vô hiệu token cũ.
5. **Phát hiện dùng lại:** nếu một refresh token đã bị vô hiệu mà vẫn được gửi lên, thu hồi toàn bộ phiên của người dùng đó.
6. **Tải lại trang:** access token nằm trong bộ nhớ nên sẽ mất. Frontend gọi `POST /auth/refresh` lúc khởi động để lấy access token mới, rồi gọi `GET /auth/me` để lấy lại thông tin người dùng và khôi phục phiên. Trong lúc này `isInitializing = true`, `ProtectedRoute` chờ cờ này tắt rồi mới quyết định cho vào trang hay chuyển về `/login`, tránh bị đẩy về login nhầm.
7. **Đăng xuất:** gọi `POST /auth/logout`, thu hồi refresh token trong DB, xóa cookie, xóa access token ở frontend.
8. **Refresh thất bại** (hết hạn hoặc bị thu hồi): xóa phiên và chuyển về `/login`.

**Lấy thông tin người dùng hiện tại: `GET /auth/me`**

- Yêu cầu access token hợp lệ, trả về các trường an toàn của người dùng đang đăng nhập: `id`, `email`, `tên hiển thị`, `ngày tạo`.
- Không bao giờ trả về mật khẩu (kể cả bản băm) hay thông tin về refresh token.
- Dùng để hiển thị tên ở Navbar, khôi phục phiên sau khi tải lại trang, và kiểm tra token còn hiệu lực.
- Access token chỉ chứa `id` người dùng, vì nội dung JWT ai cũng đọc được và có thể lỗi thời. Dữ liệu người dùng luôn lấy từ DB qua API này.

**Cấu hình**

- Hai loại token dùng hai khóa bí mật khác nhau, đặt trong biến môi trường.
- Thời hạn của từng loại token cấu hình qua biến môi trường.
- Interceptor của axios nằm ngoài component React nên đọc và cập nhật token qua `useAuthStore.getState()` và `useAuthStore.setState()`, không dùng hook.
- Component chỉ đăng ký (subscribe) phần state cần dùng bằng selector, ví dụ `useAuthStore((s) => s.user)`, để tránh render lại không cần thiết.
- CORS cho phép gửi cookie (credentials) với origin của frontend được chỉ định cụ thể, không dùng ký tự đại diện.

## 3. Cấu trúc dự án

**Frontend**

- `pages/`: mỗi route một trang
- `components/`: Table, Form, Modal xác nhận xóa, Navbar
- `api/`: axios và interceptor gắn token
- `store/authStore`: Zustand store giữ `accessToken`, `user`, cờ `isInitializing` và các hành động `login`, `logout`, `setAccessToken`, `setUser`
- `ProtectedRoute`: chặn truy cập khi chưa đăng nhập

**Backend**

- `routes/`, `controllers/`, `models/`
- `middleware/`: kiểm tra JWT, validate dữ liệu, xử lý lỗi chung

**Cơ sở dữ liệu (tối thiểu)**

- `users`: id, email, mật khẩu đã băm
- `refresh_tokens`: id, user_id, bản băm của token, thời điểm hết hạn, trạng thái thu hồi, token thay thế (phục vụ xoay vòng)
- `products`: id, tên, SKU, giá, số lượng tồn
- `inbound`: phiếu nhập, kèm chi tiết từng dòng sản phẩm
- `outbound`: phiếu xuất, kèm chi tiết từng dòng sản phẩm

## 4. Thứ tự thực hiện

1. Khởi tạo project, DB, model, dữ liệu mẫu (seed).
2. Backend auth: đăng ký, đăng nhập, access token, refresh token (xoay vòng, thu hồi), đăng xuất, middleware.
3. Backend CRUD products.
4. Backend inbound và outbound (cập nhật tồn kho, chặn xuất quá tồn).
5. Frontend: layout, routing, login/signin, ProtectedRoute, interceptor tự refresh token, khôi phục phiên khi tải lại trang.
6. Frontend: products, create, update, nút xóa ở dashboard.
7. Frontend: inbound, outbound.
8. Dashboard, xử lý lỗi, trạng thái loading.
9. Chạy checklist chức năng và đánh giá tiêu chí chất lượng.

## 5. Checklist chức năng

Đánh dấu `x` khi đạt, cùng một checklist cho cả bản code tay và bản AI.

### 5.1. Xác thực

| #   | Mục kiểm tra                                                                                                       | Bản tay | Bản AI |
| --- | ------------------------------------------------------------------------------------------------------------------ | ------- | ------ |
| A1  | Đăng ký tài khoản mới thành công                                                                                   | [ ]     | [ ]    |
| A2  | Đăng ký bị từ chối khi email đã tồn tại                                                                            | [ ]     | [ ]    |
| A3  | Đăng ký bị từ chối khi thiếu hoặc sai định dạng dữ liệu                                                            | [ ]     | [ ]    |
| A4  | Đăng nhập đúng thông tin thì vào được hệ thống                                                                     | [ ]     | [ ]    |
| A5  | Đăng nhập sai mật khẩu hoặc email thì báo lỗi rõ ràng                                                              | [ ]     | [ ]    |
| A6  | Mật khẩu được băm trong DB, không lưu dạng thô                                                                     | [ ]     | [ ]    |
| A7  | Chưa đăng nhập thì không vào được các trang khác (chuyển về login)                                                 | [ ]     | [ ]    |
| A8  | API trả 401 khi không có, sai hoặc hết hạn access token                                                            | [ ]     | [ ]    |
| A9  | Đăng nhập trả access token và đặt refresh token vào cookie `httpOnly` (JavaScript không đọc được)                  | [ ]     | [ ]    |
| A10 | Access token có hạn ngắn, refresh token có hạn dài hơn, cấu hình được                                              | [ ]     | [ ]    |
| A11 | Access token hết hạn thì frontend tự gọi `/auth/refresh` và gửi lại request, người dùng không bị đăng xuất         | [ ]     | [ ]    |
| A12 | Nhiều request cùng gặp 401 chỉ gây đúng một lần gọi `/auth/refresh`                                                | [ ]     | [ ]    |
| A13 | Mỗi lần refresh cấp refresh token mới và vô hiệu token cũ (rotation)                                               | [ ]     | [ ]    |
| A14 | Dùng lại refresh token đã bị vô hiệu thì bị từ chối và phiên của người dùng bị thu hồi                             | [ ]     | [ ]    |
| A15 | Refresh token hết hạn hoặc bị thu hồi thì chuyển về trang login                                                    | [ ]     | [ ]    |
| A16 | Refresh token trong DB lưu dạng băm, không lưu dạng thô                                                            | [ ]     | [ ]    |
| A17 | Tải lại trang vẫn giữ phiên đăng nhập hợp lệ (khôi phục bằng refresh token)                                        | [ ]     | [ ]    |
| A18 | Đăng xuất thu hồi refresh token trong DB, xóa cookie, xóa access token và quay về login                            | [ ]     | [ ]    |
| A19 | Sau khi đăng xuất, refresh token cũ không dùng được nữa                                                            | [ ]     | [ ]    |
| A20 | `GET /auth/me` trả đúng thông tin của người dùng đang đăng nhập                                                    | [ ]     | [ ]    |
| A21 | `GET /auth/me` trả 401 khi không có hoặc sai access token                                                          | [ ]     | [ ]    |
| A22 | Phản hồi của `GET /auth/me` không chứa mật khẩu, bản băm mật khẩu hay thông tin refresh token                      | [ ]     | [ ]    |
| A23 | Tên người dùng hiển thị đúng ở Navbar, kể cả sau khi tải lại trang                                                 | [ ]     | [ ]    |
| A24 | Trạng thái đăng nhập (`accessToken`, `user`) được quản lý tập trung trong một store Zustand                        | [ ]     | [ ]    |
| A25 | Access token không xuất hiện trong localStorage hay sessionStorage (kiểm tra ở tab Application của DevTools)       | [ ]     | [ ]    |
| A26 | Tải lại trang không bị chuyển về login nhầm trong lúc đang khôi phục phiên (`ProtectedRoute` chờ `isInitializing`) | [ ]     | [ ]    |
| A27 | Đăng xuất làm sạch toàn bộ state trong store (`accessToken`, `user`)                                               | [ ]     | [ ]    |

### 5.2. Sản phẩm (Products, Create, Update, Delete)

| #   | Mục kiểm tra                                                 | Bản tay | Bản AI |
| --- | ------------------------------------------------------------ | ------- | ------ |
| P1  | Hiển thị danh sách sản phẩm (tên, SKU, giá, tồn kho)         | [ ]     | [ ]    |
| P2  | Tìm kiếm sản phẩm theo tên hoặc SKU                          | [ ]     | [ ]    |
| P3  | Thêm sản phẩm hợp lệ thành công và xuất hiện trong danh sách | [ ]     | [ ]    |
| P4  | Thêm sản phẩm bị từ chối khi thiếu trường bắt buộc           | [ ]     | [ ]    |
| P5  | Thêm sản phẩm bị từ chối khi SKU trùng                       | [ ]     | [ ]    |
| P6  | Không cho nhập giá hoặc số lượng âm                          | [ ]     | [ ]    |
| P7  | Trang sửa hiển thị sẵn dữ liệu hiện tại của sản phẩm         | [ ]     | [ ]    |
| P8  | Sửa sản phẩm thành công và dữ liệu cập nhật đúng             | [ ]     | [ ]    |
| P9  | Sửa sản phẩm không tồn tại thì báo lỗi (404)                 | [ ]     | [ ]    |
| P10 | Nút xóa ở dashboard hiện hộp thoại xác nhận trước khi xóa    | [ ]     | [ ]    |
| P11 | Xóa sản phẩm thành công và danh sách cập nhật ngay           | [ ]     | [ ]    |
| P12 | Xử lý hợp lý khi xóa sản phẩm đã có phiếu nhập/xuất          | [ ]     | [ ]    |

### 5.3. Nhập kho (Inbound)

| #   | Mục kiểm tra                                                      | Bản tay | Bản AI |
| --- | ----------------------------------------------------------------- | ------- | ------ |
| I1  | Hiển thị danh sách phiếu nhập                                     | [ ]     | [ ]    |
| I2  | Tạo phiếu nhập hợp lệ thành công                                  | [ ]     | [ ]    |
| I3  | Số lượng tồn kho tăng đúng sau khi nhập                           | [ ]     | [ ]    |
| I4  | Không cho nhập số lượng bằng 0 hoặc âm                            | [ ]     | [ ]    |
| I5  | Không cho nhập sản phẩm không tồn tại                             | [ ]     | [ ]    |
| I6  | Phiếu nhập nhiều sản phẩm cập nhật tồn kho đúng cho từng sản phẩm | [ ]     | [ ]    |

### 5.4. Xuất kho (Outbound)

| #   | Mục kiểm tra                                                                                          | Bản tay | Bản AI |
| --- | ----------------------------------------------------------------------------------------------------- | ------- | ------ |
| O1  | Hiển thị danh sách phiếu xuất                                                                         | [ ]     | [ ]    |
| O2  | Tạo phiếu xuất hợp lệ thành công                                                                      | [ ]     | [ ]    |
| O3  | Số lượng tồn kho giảm đúng sau khi xuất                                                               | [ ]     | [ ]    |
| O4  | Chặn xuất vượt quá số lượng tồn (tồn không bao giờ âm)                                                | [ ]     | [ ]    |
| O5  | Không cho xuất số lượng bằng 0 hoặc âm                                                                | [ ]     | [ ]    |
| O6  | Phiếu xuất nhiều sản phẩm: nếu một dòng lỗi thì toàn bộ phiếu không được ghi (không cập nhật dở dang) | [ ]     | [ ]    |

### 5.5. Dashboard

| #   | Mục kiểm tra                                                  | Bản tay | Bản AI |
| --- | ------------------------------------------------------------- | ------- | ------ |
| D1  | Hiển thị số liệu tổng quan đúng (tổng sản phẩm, tổng tồn kho) | [ ]     | [ ]    |
| D2  | Số liệu cập nhật sau khi thêm, xóa, nhập hoặc xuất            | [ ]     | [ ]    |
| D3  | Nút xóa sản phẩm hoạt động (xem P10, P11)                     | [ ]     | [ ]    |

### 5.6. Điều hướng chung

| #   | Mục kiểm tra                                                               | Bản tay | Bản AI |
| --- | -------------------------------------------------------------------------- | ------- | ------ |
| N0  | Tên StockGo hiển thị đúng ở tiêu đề tab trình duyệt, Navbar và trang login | [ ]     | [ ]    |
| N1  | Menu điều hướng đến đủ các trang                                           | [ ]     | [ ]    |
| N2  | Truy cập đường dẫn không tồn tại thì hiện trang 404                        | [ ]     | [ ]    |
| N3  | Có trạng thái loading khi đang gọi API                                     | [ ]     | [ ]    |
| N4  | Hiển thị thông báo lỗi dễ hiểu khi API thất bại hoặc mất kết nối           | [ ]     | [ ]    |

## 6. Tiêu chí chất lượng

Chấm mỗi tiêu chí theo thang 1 đến 5 (1 = kém, 3 = chấp nhận được, 5 = tốt). Cùng một người chấm cho cả hai bản, ghi chú lý do ngắn gọn.

| #   | Nhóm             | Tiêu chí                                                                                                                                                                                                         | Cách kiểm tra                                      | Bản tay | Bản AI |
| --- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | ------- | ------ |
| Q1  | Đúng chức năng   | Tỷ lệ mục đạt trong checklist mục 5                                                                                                                                                                              | Đạt / tổng số mục                                  |         |        |
| Q2  | Bảo mật          | Mật khẩu được băm, access token hạn ngắn, hai loại token dùng khóa bí mật khác nhau                                                                                                                              | Kiểm tra code, DB và biến môi trường               |         |        |
| Q3  | Bảo mật          | Chống SQL/NoSQL injection (dùng truy vấn tham số hóa hoặc ORM)                                                                                                                                                   | Thử nhập chuỗi đặc biệt vào ô tìm kiếm và form     |         |        |
| Q4  | Bảo mật          | Mọi API nghiệp vụ đều yêu cầu xác thực                                                                                                                                                                           | Gọi API không kèm token                            |         |        |
| Q5  | Bảo mật          | Không lộ thông tin nhạy cảm (khóa bí mật nằm trong biến môi trường, API không trả mật khẩu)                                                                                                                      | Xem code và phản hồi API                           |         |        |
| Q6  | Toàn vẹn dữ liệu | Tồn kho luôn đúng, không âm, nhập/xuất ghi nguyên tử (transaction)                                                                                                                                               | Thử các tình huống O4, O6                          |         |        |
| Q7  | Kiểm tra dữ liệu | Validate ở cả frontend và backend                                                                                                                                                                                | Gửi dữ liệu sai thẳng vào API                      |         |        |
| Q8  | Xử lý lỗi        | Mã trạng thái HTTP đúng, thông báo lỗi rõ ràng, có middleware lỗi chung                                                                                                                                          | Thử các tình huống lỗi                             |         |        |
| Q9  | Cấu trúc code    | Tách lớp rõ ràng (route, controller, model; page, component, api)                                                                                                                                                | Đọc code                                           |         |        |
| Q10 | Cấu trúc code    | Tái sử dụng component, hạn chế lặp code                                                                                                                                                                          | Đọc code                                           |         |        |
| Q11 | Cấu trúc code    | Đặt tên nhất quán, dễ đọc, có chú thích chỗ khó                                                                                                                                                                  | Đọc code                                           |         |        |
| Q12 | Giao diện        | Giao diện nhất quán, dễ dùng, thao tác nguy hiểm (xóa) có xác nhận                                                                                                                                               | Dùng thử                                           |         |        |
| Q13 | Giao diện        | Responsive (điện thoại, máy tính bảng, máy tính)                                                                                                                                                                 | Thử các kích thước màn hình                        |         |        |
| Q14 | Giao diện        | Khả năng truy cập cơ bản (nhãn form, tương phản màu, dùng được bằng bàn phím)                                                                                                                                    | Lighthouse Accessibility                           |         |        |
| Q15 | Hiệu năng        | Thời gian tải trang và phản hồi API chấp nhận được                                                                                                                                                               | Lighthouse Performance, DevTools                   |         |        |
| Q16 | Bảo trì          | Chạy được từ đầu theo README (cài đặt, biến môi trường, dữ liệu mẫu)                                                                                                                                             | Thử cài đặt trên máy sạch                          |         |        |
| Q17 | Bảo mật          | Quản lý phiên: access token chỉ nằm trong store Zustand, không lưu vào localStorage (kể cả qua middleware `persist`), refresh token trong cookie `httpOnly`, có xoay vòng và thu hồi, CORS chỉ cho origin cụ thể | Kiểm tra code, DevTools (tab Application, Network) |         |        |

## 7. Ghi lại cho bài nghiên cứu

- **Tiêu chí công bằng:** cùng danh sách route, cùng schema DB, cùng checklist và cùng tiêu chí chấm cho cả hai bản.
- **Bản AI:** lưu nguyên văn prompt và kết quả vào thư mục `ai-logs/` để có thể tái hiện.
- **Git:** commit nhỏ theo từng chức năng, có thể xuất lịch sử bằng `git log --pretty=format:"%h,%ad,%s" --date=iso`.
- **Môi trường:** cùng máy, cùng phiên bản Node cho cả hai bản.
- **Công cụ hỗ trợ chấm (tùy chọn):** ESLint, `npm audit`, Lighthouse, Supertest/Playwright cho bộ test chung.
- **Kết quả:** tổng hợp điểm checklist (Q1) và điểm các tiêu chí Q2 đến Q17 vào một bảng so sánh bản tay và bản AI.
